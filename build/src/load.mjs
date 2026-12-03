import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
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

  // duplicate ids
  const seen = new Map();
  for (const p of pages) {
    if (seen.has(p.id)) err(p.file, `id "${p.id}" 重复，另见 ${seen.get(p.id)}`, 1);
    else seen.set(p.id, p.file);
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
    for (const e of list) {
      const m = validateGlossaryEntry(e);
      if (m) err(gfile, m);
      else glossary.push({ term: e.term, aliases: e.aliases ?? [], def: e.def, link: e.link });
    }
  }
  return { pages, glossary, errors };
}
