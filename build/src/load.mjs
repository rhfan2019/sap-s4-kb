import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { attachTableFields } from './tablefields.mjs';
import { TYPES, validateMeta, validateGlossaryEntry } from './schema.mjs';

/** Split "---\n<yaml>\n---\n<body>"; bodyStartLine is 1-based line of first body line. */
function splitFrontmatter(text) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/);
  if (lines[0].trim() !== '---') return null;
  const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
  if (end < 0) return null;
  return {
    yaml: lines.slice(1, end).join('\n'),
    body: lines.slice(end + 1).join('\n'),
    bodyStartLine: end + 2,
  };
}

/** Output file names written by site.mjs that a page id must not shadow. */
const RESERVED_IDS = ['index', 'search-index'];

export function loadContent(contentDir) {
  const pages = [];
  const errors = [];
  const err = (file, message, line) => errors.push(line ? { file, line, message } : { file, message });

  for (const type of TYPES) {
    const dir = path.join(contentDir, type);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir).filter(n => n.endsWith('.md')).sort()) {
      const file = path.join(dir, name);
      const fm = splitFrontmatter(fs.readFileSync(file, 'utf8'));
      if (!fm) { err(file, '缺少文件头 (--- ... ---)', 1); continue; }
      let meta;
      try { meta = YAML.parse(fm.yaml); }
      catch (e) { err(file, `文件头 YAML 解析失败: ${e.message}`, 1); continue; }
      const msgs = validateMeta(meta, { fileId: name.slice(0, -3), dirType: type });
      for (const m of msgs) err(file, m, 1);
      if (msgs.length) continue;
      pages.push({
        id: meta.id, type: meta.type, title: meta.title, summary: meta.summary,
        aliases: meta.aliases ?? [], prereqs: meta.prereqs ?? [], related: meta.related ?? [],
        bor: meta.bor, diagram: meta.diagram, verified: meta.verified,
        unverified: meta.unverified ?? [], sources: meta.sources ?? [], fields: meta.fields ?? [],
        body: fm.body, file, bodyStartLine: fm.bodyStartLine,
      });
    }
  }

  // duplicate ids, reserved output names, case-insensitive collisions
  const seen = new Map();
  const seenLower = new Map();
  for (const p of pages) {
    if (RESERVED_IDS.includes(p.id.toLowerCase()) || p.id.toLowerCase().startsWith('dia-'))
      err(p.file, `id "${p.id}" 是保留名，会与站点输出文件冲突（保留：${RESERVED_IDS.join('、')}，以及以 dia- 开头的 id，不分大小写）`, 1);
    if (seen.has(p.id)) err(p.file, `id "${p.id}" 重复，另见 ${seen.get(p.id)}`, 1);
    else {
      seen.set(p.id, p.file);
      const low = p.id.toLowerCase();
      if (seenLower.has(low))
        err(p.file, `id "${p.id}" 与 "${seenLower.get(low).id}" 仅大小写不同（macOS 文件名不区分大小写，输出会互相覆盖），另见 ${seenLower.get(low).file}`, 1);
      else seenLower.set(low, { id: p.id, file: p.file });
    }
  }

  // reference checks
  for (const p of pages)
    for (const field of ['prereqs', 'related'])
      for (const ref of p[field])
        if (!seen.has(ref)) err(p.file, `字段 ${field} 引用了不存在的页面 id "${ref}"`, 1);

  // glossary
  const glossary = [];
  const gfile = path.join(contentDir, 'glossary.yaml');
  if (fs.existsSync(gfile)) {
    let list;
    try { list = YAML.parse(fs.readFileSync(gfile, 'utf8')) ?? []; }
    catch (e) { err(gfile, `glossary.yaml 解析失败: ${e.message}`); list = []; }
    if (!Array.isArray(list)) { err(gfile, 'glossary.yaml 顶层必须是列表'); list = []; }
    const names = new Map(); // term/alias -> owning term
    for (const e of list) {
      const m = validateGlossaryEntry(e);
      if (m) { err(gfile, m); continue; }
      if (e.link !== undefined && !seen.has(e.link))
        err(gfile, `术语 "${e.term}" 的 link 引用了不存在的页面 id "${e.link}"`);
      for (const n of new Set([e.term, ...(e.aliases ?? [])])) {
        if (names.has(n)) err(gfile, `术语或别名 "${n}" 重复定义（"${names.get(n)}" 与 "${e.term}"）`);
        else names.set(n, e.term);
      }
      glossary.push({ term: e.term, aliases: e.aliases ?? [], def: e.def, link: e.link });
    }
  }
  if (!errors.length) errors.push(...attachTableFields(contentDir, pages));
  return { pages, glossary, errors };
}
