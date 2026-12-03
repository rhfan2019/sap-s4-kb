import { marked } from 'marked';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const TOKEN = new RegExp([
  '\\[\\[([^\\]|\\n]+)(?:\\|([^\\]\\n]+))?\\]\\]',   // 1,2 page link
  '\\{\\{([^}\\n]+)\\}\\}',                          // 3 term
  '\\{\\?(.+?)\\?\\}',                               // 4 unverified
  '\\[src:(\\d+)\\]',                                // 5 source
  '<!--\\s*reviewed:([^\\s>]+?)\\s*-->',             // 6 reviewed open
  '(<!--\\s*\\/reviewed\\s*-->)',                    // 7 reviewed close
].join('|'), 'g');

/** Split a line into [{text, code}] segments; inline code spans are code:true. */
function splitInlineCode(line) {
  const out = [];
  let i = 0, last = 0;
  while (i < line.length) {
    if (line[i] !== '`') { i++; continue; }
    let j = i; while (line[j] === '`') j++;
    const run = line.slice(i, j);
    const close = line.indexOf(run, j);
    // closing run must be exactly the same length
    let k = close;
    while (k >= 0 && (line[k + run.length] === '`' || line[k - 1] === '`' && k > j)) k = line.indexOf(run, k + 1);
    if (k < 0) { i = j; continue; }
    if (i > last) out.push({ text: line.slice(last, i), code: false });
    out.push({ text: line.slice(i, k + run.length), code: true });
    i = last = k + run.length;
  }
  if (last < line.length) out.push({ text: line.slice(last), code: false });
  return out;
}

export function renderBody(page, ctx) {
  const { pagesById, glossary } = ctx;
  const errors = [];
  const links = [];
  const holders = [];
  const addLink = id => { if (!links.includes(id)) links.push(id); };
  const lowerPages = new Map([...pagesById].map(([id, p]) => [id.toLowerCase(), p]));
  const termMap = new Map();
  for (const g of glossary) for (const t of [g.term, ...(g.aliases ?? [])]) if (!termMap.has(t)) termMap.set(t, g);

  let reviewedOpen = null; // { rid, line }
  const place = html => { holders.push(html); return `${holders.length - 1}`; };

  const handle = (m, line) => {
    const fail = msg => { errors.push({ file: page.file, line, message: msg }); return place(''); };
    const [raw, pid, ptext, term, unv, src, ropen, rclose] = m;
    if (pid !== undefined) {
      const id = pid.trim();
      const target = pagesById.get(id);
      if (!target) return fail(`引用了不存在的页面 [[${id}]]`);
      addLink(id);
      return place(`<a href="${esc(id)}.html">${esc(ptext ? ptext.trim() : target.title)}</a>`);
    }
    if (term !== undefined) {
      const x = term.trim();
      const g = termMap.get(x);
      if (g) {
        let inner = esc(x);
        if (g.link) {
          if (!pagesById.has(g.link)) return fail(`术语 {{${x}}} 的 link 指向不存在的页面 "${g.link}"`);
          addLink(g.link);
          inner = `<a href="${esc(g.link)}.html">${inner}</a>`;
        }
        return place(`<span class="term" tabindex="0" data-def="${esc(g.def)}">${inner}</span>`);
      }
      const fm = /^([^-]+)-(.+)$/.exec(x);
      if (fm) {
        const tp = lowerPages.get(`table-${fm[1]}`.toLowerCase());
        const f = tp?.fields?.find(f => f.name.toLowerCase() === fm[2].toLowerCase());
        if (f) return place(`<span class="term" tabindex="0" data-def="${esc(f.desc)}">${esc(x)}</span>`);
      }
      return fail(`术语 {{${x}}} 在术语表和表字段中都找不到`);
    }
    if (unv !== undefined) return place(`<mark class="unverified" title="待核实">${esc(unv)}</mark>`);
    if (src !== undefined) {
      const n = Number(src);
      if (n < 1 || n > page.sources.length) return fail(`出处 [src:${n}] 越界（本页共 ${page.sources.length} 个出处）`);
      return place(`<sup><a href="#src-${n}">[${n}]</a></sup>`);
    }
    if (ropen !== undefined) {
      if (reviewedOpen) return fail(`reviewed 块不能嵌套（"${reviewedOpen.rid}" 尚未关闭）`);
      reviewedOpen = { rid: ropen, line };
      return place(`<span class="reviewed" data-rid="${esc(ropen)}">`);
    }
    if (rclose !== undefined) {
      if (!reviewedOpen) return fail('<!-- /reviewed --> 没有对应的开始标记');
      reviewedOpen = null;
      return place('<span class="reviewed-badge">已审核</span></span>');
    }
    return raw;
  };

  let fence = null;
  const lines = page.body.split('\n').map((text, idx) => {
    const line = page.bodyStartLine + idx;
    const fm = /^\s{0,3}(`{3,}|~{3,})/.exec(text);
    if (reviewedOpen && !reviewedOpen.broken && text.trim() === '') {
      reviewedOpen.broken = true;
      errors.push({ file: page.file, line, message: `reviewed 块 "${reviewedOpen.rid}" 不得跨段落（中间出现空行）` });
    }
    if (fence) { if (fm && fm[1][0] === fence[0] && fm[1].length >= fence.length) fence = null; return text; }
    if (fm) { fence = fm[1]; return text; }
    return splitInlineCode(text).map(seg =>
      seg.code ? seg.text : seg.text.replace(TOKEN, (...a) => handle(a, line))).join('');
  });
  if (reviewedOpen)
    errors.push({ file: page.file, line: reviewedOpen.line, message: `reviewed 块 "${reviewedOpen.rid}" 没有结束标记 <!-- /reviewed -->` });

  let html = marked.parse(lines.join('\n'), { gfm: true });
  html = html.replace(/(\d+)/g, (_, i) => holders[Number(i)]);
  return { html, links, errors };
}
