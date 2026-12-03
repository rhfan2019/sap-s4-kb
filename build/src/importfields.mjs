// Convert raw DD03L/DD04T query dumps into content/table-fields/<TABLE>.json, dropping customer fields.
// Raw files per table X (written verbatim from the queries in skill references/verification.md §1a):
//   X.fields.tsv  POSITION \t DEPTH \t LENG \t DECIMALS \t fieldname;keyflag;rollname;checktable;datatype;precfield
//   X.zh.txt      rollname;ddtext   (DD04T, language 1)
//   X.en.txt      rollname;ddtext   (DD04T, language E)
import fs from 'node:fs';
import path from 'node:path';

/** SAP namespaces whose append/include fields are standard (anything else under /…/ is treated as customer). */
export const SAP_NAMESPACES = ['/CWM/', '/SAPNEA/', '/SAPMP/', '/NFM/', '/BEV1/', '/BEV3/', '/BEV4/', '/SAPCEM/',
  '/SCWM/', '/SAPAPO/', '/SAPSLL/', '/IBP/', '/OPT/', '/DMBE/', '/STTPEC/', '/SCMB/', '/SPE/', '/ISDFPS/', '/ILE/', '/SAPPSPRO/', '/SCMTMS/', '/DSD/', '/VSO/', '/CPD/'];

const nsOf = name => (/^(\/[^/]+\/)/.exec(name) ?? [])[1];
const sapNs = name => SAP_NAMESPACES.includes(nsOf(name)?.toUpperCase());

/** Why a structure (include/append) name is customer-owned, or null. */
export function customerGroup(name) {
  if (!name) return null;
  if (/^(Z|Y|CI_)/i.test(name)) return 'Z/Y/CI_ 结构';
  if (name.startsWith('/') && !sapNs(name)) return '非 SAP 命名空间结构';
  return null;
}

/** Why a field is customer-owned, or null. */
export function customerField(f) {
  if (/^(ZZ|YY)/i.test(f.name)) return '字段名 ZZ/YY';
  if (/^[ZY]/i.test(f.rollname ?? '')) return '数据元素 Z/Y';
  if (f.name.startsWith('/') && !sapNs(f.name)) return '非 SAP 命名空间字段';
  if ((f.rollname ?? '').startsWith('/') && !sapNs(f.rollname)) return '非 SAP 命名空间数据元素';
  return null;
}

const readLines = file => fs.existsSync(file)
  ? fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(l => l.trim() !== '') : [];

/** rollname → text from "rollname;text" lines (first ';' splits; the text may contain ';'). */
function textMap(lines) {
  const m = new Map();
  for (const l of lines) {
    const i = l.indexOf(';');
    if (i > 0) m.set(l.slice(0, i).trim().toUpperCase(), l.slice(i + 1).trim());
  }
  return m;
}

/**
 * Parse one table's raw dump. Returns { fields, dropped: [{name, reason}], problems: string[] }.
 * Field order is DD03L POSITION; marker rows (.INCLUDE/.APPEND…) only set the current structure.
 */
export function parseRaw(rawDir, table) {
  const problems = [];
  const rows = readLines(path.join(rawDir, `${table}.fields.tsv`)).map((l, i) => {
    const [pos, depth, leng, dec, r = ''] = l.split('\t');
    const [name = '', keyflag = '', rollname = '', checktable = '', datatype = '', precfield = ''] = r.split(';');
    if (!name || [pos, depth, leng, dec].some(v => v === undefined || v.trim() === '' || Number.isNaN(Number(v))))
      problems.push(`${table}.fields.tsv 第 ${i + 1} 行格式不对`);
    return { pos: Number(pos), depth: Number(depth), leng: Number(leng), dec: Number(dec), name: name.trim(),
      keyflag: keyflag.trim(), rollname: rollname.trim(), checktable: checktable.trim(), datatype: datatype.trim(),
      precfield: precfield.trim() };
  }).sort((a, b) => a.pos - b.pos);
  if (!rows.length) problems.push(`${table}.fields.tsv 没有数据`);
  const zh = textMap(readLines(path.join(rawDir, `${table}.zh.txt`)));
  const en = textMap(readLines(path.join(rawDir, `${table}.en.txt`)));

  const fields = [];
  const dropped = [];
  // review: SAP groups that start right after a customer group. DD03L flattens nested includes (DEPTH 0), so a
  // customer append that itself includes an SAP structure looks the same; a person checks these fields.
  const review = [];
  let group = null;
  let reviewing = null;
  for (const r of rows) {
    if (r.name.startsWith('.')) {
      if (!r.precfield) continue; // a marker without a structure name keeps the current group
      reviewing = customerGroup(group) && !customerGroup(r.precfield) ? { group: r.precfield, after: group, fields: [] } : null;
      if (reviewing) review.push(reviewing);
      group = r.precfield;
      continue;
    }
    const f = { name: r.name, key: r.keyflag === 'X', rollname: r.rollname || undefined,
      checktable: r.checktable || undefined, type: r.datatype, length: r.leng, decimals: r.dec };
    const reason = customerField(f) ?? customerGroup(group);
    if (reason) { dropped.push({ name: r.name, reason }); continue; }
    reviewing?.fields.push(r.name);
    const t = zh.get(r.rollname.toUpperCase()) || en.get(r.rollname.toUpperCase());
    if (t) f.text = t;
    fields.push(f);
  }
  return { fields, dropped, problems, review: review.filter(x => x.fields.length) };
}

/** Write content/table-fields/<TABLE>.json for each table. Returns per-table summaries. */
export function importFields({ rawDir, contentDir, tables, release, date }) {
  const outDir = path.join(contentDir, 'table-fields');
  fs.mkdirSync(outDir, { recursive: true });
  return tables.map(table => {
    const r = parseRaw(rawDir, table);
    if (!r.problems.length) {
      const data = { table, release, date, source: 'DD03L/DD04T', fields: r.fields };
      fs.writeFileSync(path.join(outDir, `${table}.json`), JSON.stringify(data, null, 1) + '\n');
    }
    return { table, count: r.fields.length, untexted: r.fields.filter(f => !f.text).map(f => f.name), ...r };
  });
}
