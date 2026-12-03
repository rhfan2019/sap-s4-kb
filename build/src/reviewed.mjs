import fs from 'node:fs';
import crypto from 'node:crypto';

const RID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const OPEN = /<!--\s*reviewed:([^\s>]+?)\s*-->/;
const BLOCK = /<!--\s*reviewed:([^\s>]+?)\s*-->([\s\S]*?)<!--\s*\/reviewed\s*-->/g;

const sha = text => crypto.createHash('sha256').update(text, 'utf8').digest('hex');

/** Blank out fenced code blocks (keeping newlines) so markers inside them are ignored. */
function maskFences(body) {
  const lines = body.split('\n');
  let fence = null;
  return lines.map(l => {
    const m = /^\s{0,3}(`{3,}|~{3,})/.exec(l);
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && /^\s*$/.test(l.slice(m[0].length))) fence = null;
      return ' '.repeat(l.length);
    }
    if (m) { fence = m[1]; return ' '.repeat(l.length); }
    return l;
  }).join('\n');
}

/** Extract well-formed reviewed blocks; malformed ones are skipped (markup.mjs reports them). */
export function extractReviewed(page) {
  const masked = maskFences(page.body);
  const out = [];
  BLOCK.lastIndex = 0;
  let m;
  while ((m = BLOCK.exec(masked))) {
    const [, rid, inner] = m;
    if (OPEN.test(inner)) { // nested/unclosed open: retry from the inner open marker
      BLOCK.lastIndex = m.index + m[0].indexOf(inner) + inner.search(OPEN);
      continue;
    }
    if (/\n\s*\n/.test(inner)) continue; // multi-paragraph
    if (!RID_RE.test(rid)) continue;
    const start = m.index + m[0].indexOf(inner);
    out.push({
      rid,
      text: page.body.slice(start, start + inner.length).trim(),
      line: (page.bodyStartLine ?? 1) + masked.slice(0, m.index).split('\n').length - 1,
    });
  }
  return out;
}

function readRegistry(registryPath) {
  if (!fs.existsSync(registryPath)) return {};
  return JSON.parse(fs.readFileSync(registryPath, 'utf8'));
}

function collect(pages) {
  const byRid = new Map(); // rid -> [{page, text, line}]
  for (const page of pages)
    for (const b of extractReviewed(page)) {
      if (!byRid.has(b.rid)) byRid.set(b.rid, []);
      byRid.get(b.rid).push({ page, text: b.text, line: b.line });
    }
  return byRid;
}

export function lockReviewed(pages, registryPath, rids) {
  const byRid = collect(pages);
  const reg = readRegistry(registryPath);
  const date = new Date().toISOString().slice(0, 10);
  for (const rid of rids) {
    const hits = byRid.get(rid);
    if (!RID_RE.test(rid) || !hits) throw new Error(`未找到已审核块 "${rid}"（没有页面包含 <!-- reviewed:${rid} -->）`);
    if (hits.length > 1) throw new Error(`已审核块 "${rid}" 在多个页面重复：${hits.map(h => h.page.file).join(', ')}`);
    reg[rid] = { page: hits[0].page.id, sha256: sha(hits[0].text), date };
  }
  const sorted = Object.fromEntries(Object.keys(reg).sort().map(k => [k, reg[k]]));
  fs.writeFileSync(registryPath, JSON.stringify(sorted, null, 2) + '\n');
}

export function checkReviewed(pages, registryPath) {
  const errors = [];
  const byRid = collect(pages);
  let reg;
  try { reg = readRegistry(registryPath); }
  catch (e) { return [{ file: registryPath, message: `reviewed.json 无法解析: ${e.message}` }]; }

  for (const [rid, hits] of byRid)
    if (hits.length > 1)
      for (const h of hits)
        errors.push({ file: h.page.file, line: h.line, message: `已审核块 rid "${rid}" 在全站重复（${hits.map(x => x.page.id).join(', ')}）` });

  for (const rid of Object.keys(reg).sort()) {
    const hits = byRid.get(rid);
    if (!hits) {
      errors.push({ file: registryPath, message: `已审核块 "${rid}"（页面 ${reg[rid].page}）已被删除或标记损坏；如确需移除，请从 reviewed.json 删除该条目` });
      continue;
    }
    if (hits.length > 1) continue;
    const h = hits[0];
    if (sha(h.text) !== reg[rid].sha256)
      errors.push({ file: h.page.file, line: h.line, message: `已审核块 "${rid}" 的内容被改动（与 ${reg[rid].date} 锁定的哈希不符）；请恢复原文，或重新审核后 lock` });
  }
  return errors;
}
