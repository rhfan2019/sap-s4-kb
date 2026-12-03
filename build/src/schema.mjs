export const TYPES = ['basics', 'process', 'object', 'concept', 'table', 'bapi', 'enhancement', 'tcode'];
export const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

const isStr = v => typeof v === 'string' && v.trim() !== '';
const isStrList = v => Array.isArray(v) && v.every(x => typeof x === 'string');

/** Validate one page's frontmatter. Returns array of message strings. */
export function validateMeta(meta, { fileId, dirType }) {
  const errs = [];
  const m = meta && typeof meta === 'object' && !Array.isArray(meta) ? meta : {};
  if (!isStr(m.id)) errs.push('缺少必填字段 id');
  else {
    if (!ID_RE.test(m.id)) errs.push(`id "${m.id}" 不符合格式 ${ID_RE}`);
    if (m.id !== fileId) errs.push(`id "${m.id}" 与文件名 "${fileId}" 不一致`);
  }
  if (!isStr(m.type)) errs.push('缺少必填字段 type');
  else if (!TYPES.includes(m.type)) errs.push(`type "${m.type}" 不是合法类型 (${TYPES.join('/')})`);
  else if (m.type !== dirType) errs.push(`type "${m.type}" 与所在目录 "${dirType}" 不一致`);
  if (!isStr(m.title)) errs.push('缺少必填字段 title');
  if (!isStr(m.summary)) errs.push('缺少必填字段 summary');
  for (const k of ['aliases', 'prereqs', 'related', 'unverified'])
    if (m[k] !== undefined && !isStrList(m[k])) errs.push(`字段 ${k} 必须是字符串列表`);
  if (m.sources !== undefined &&
      !(Array.isArray(m.sources) && m.sources.every(s => s && isStr(s.title) && isStr(s.url))))
    errs.push('字段 sources 必须是 [{title, url}] 列表');
  if (m.fields !== undefined &&
      !(Array.isArray(m.fields) && m.fields.every(f => f && isStr(f.name) && isStr(f.desc))))
    errs.push('字段 fields 必须是 [{name, desc, key?, check?}] 列表');
  if (m.type === 'table' && !Array.isArray(m.fields)) errs.push('table 类型必须有 fields');
  if (m.verified !== undefined && (typeof m.verified !== 'object' || m.verified === null))
    errs.push('字段 verified 必须是对象');
  return errs;
}

export function validateGlossaryEntry(e) {
  if (!e || typeof e !== 'object') return '术语条目必须是对象';
  if (!isStr(e.term)) return '术语条目缺少 term';
  if (!isStr(e.def)) return `术语 "${e.term}" 缺少 def`;
  if (e.aliases !== undefined && !isStrList(e.aliases)) return `术语 "${e.term}" 的 aliases 必须是字符串列表`;
  return null;
}
