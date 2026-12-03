// Full field lists of table pages: content/table-fields/<TABLE>.json, generated from the system's DD03L/DD04T
// (see skill references/verification.md). Each file belongs to the table page table-<TABLE> (case-insensitive).
import fs from 'node:fs';
import path from 'node:path';

const isStr = v => typeof v === 'string' && v.trim() !== '';
const isNum = v => Number.isInteger(v) && v >= 0;

/** null if f is a valid field entry, else the problem. */
function fieldProblem(f) {
  if (!f || typeof f !== 'object' || Array.isArray(f)) return '字段条目必须是对象';
  if (!isStr(f.name)) return '字段条目缺少 name';
  if (typeof f.key !== 'boolean') return `字段 ${f.name} 的 key 必须是 true/false`;
  if (!isStr(f.type)) return `字段 ${f.name} 缺少 type`;
  if (!isNum(f.length) || !isNum(f.decimals)) return `字段 ${f.name} 的 length/decimals 必须是非负整数`;
  for (const k of ['rollname', 'checktable', 'text'])
    if (f[k] !== undefined && typeof f[k] !== 'string') return `字段 ${f.name} 的 ${k} 必须是字符串`;
  return null;
}

/**
 * Read every content/table-fields/*.json and attach it to its table page as page.allFields
 * ({ table, release, date, source, fields[] }). Returns BuildErrors ({file, line?, message}).
 * Also checks that every hand-written key field (page.fields) exists in the system list.
 */
export function attachTableFields(contentDir, pages) {
  const errors = [];
  const dir = path.join(contentDir, 'table-fields');
  if (!fs.existsSync(dir)) return errors;
  const tablePages = new Map(pages.filter(p => p.type === 'table').map(p => [p.id.toLowerCase(), p]));

  for (const name of fs.readdirSync(dir).filter(n => n.endsWith('.json')).sort()) {
    const file = path.join(dir, name);
    const stem = name.slice(0, -'.json'.length);
    let data;
    try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) { errors.push({ file, message: `JSON 解析失败: ${e.message}` }); continue; }
    if (!data || typeof data !== 'object' || !isStr(data.table) || !Array.isArray(data.fields)) {
      errors.push({ file, message: '必须是 {table, release, date, source, fields: [...]}' }); continue;
    }
    if (data.table.toLowerCase() !== stem.toLowerCase()) {
      errors.push({ file, message: `table "${data.table}" 与文件名 "${stem}" 不一致` }); continue;
    }
    const bad = data.fields.map(fieldProblem).find(Boolean);
    if (bad) { errors.push({ file, message: bad }); continue; }
    const seen = new Set();
    const dup = data.fields.find(f => seen.has(f.name.toLowerCase()) || !seen.add(f.name.toLowerCase()));
    if (dup) { errors.push({ file, message: `字段 ${dup.name} 重复` }); continue; }
    const page = tablePages.get(`table-${stem}`.toLowerCase());
    if (!page) { errors.push({ file, message: `没有对应的表页 table-${stem}` }); continue; }
    page.allFields = data;
  }

  for (const page of tablePages.values()) {
    if (!page.allFields) continue;
    const names = new Set(page.allFields.fields.map(f => f.name.toLowerCase()));
    for (const f of Array.isArray(page.fields) ? page.fields : [])
      if (typeof f?.name === 'string' && !names.has(f.name.toLowerCase()))
        errors.push({ file: page.file, line: 1, message: `重点字段 ${f.name} 不在系统字段清单 table-fields/${page.allFields.table}.json 中` });
  }
  return errors;
}

/** The system entry of field `name` on a table page, or undefined. */
export const systemField = (page, name) =>
  page?.allFields?.fields.find(f => f.name.toLowerCase() === String(name).toLowerCase());
