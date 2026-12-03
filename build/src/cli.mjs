#!/usr/bin/env node
// node build/src/cli.mjs build [--no-diagrams] | lock <rid…> | check   [--content <dir>] [--out <dir>]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './load.mjs';
import { lockReviewed } from './reviewed.mjs';
import { buildSite, checkSite } from './site.mjs';
import { importFields } from './importfields.mjs';

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
const USAGE = `用法:
  node build/src/cli.mjs build [--no-diagrams] [--content <dir>] [--out <dir>]
  node build/src/cli.mjs check [--content <dir>]
  node build/src/cli.mjs lock <rid…> [--content <dir>]
  node build/src/cli.mjs import-fields --raw <dir> --release "<S/4HANA … (S4CORE …)>" <表…> [--content <dir>]`;

function parseArgs(argv) {
  const opts = { cmd: argv[0], rest: [], content: path.join(repo, 'content'), out: path.join(repo, 'site'), diagrams: true };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--content' || a === '--out' || a === '--raw') {
      if (!argv[i + 1]) throw new Error(`${a} 需要一个目录参数`);
      opts[a.slice(2)] = path.resolve(argv[++i]);
    } else if (a === '--release') {
      if (!argv[i + 1]) throw new Error('--release 需要一个值');
      opts.release = argv[++i];
    } else if (a === '--no-diagrams') opts.diagrams = false;
    else if (a.startsWith('--')) throw new Error(`未知参数 ${a}`);
    else opts.rest.push(a);
  }
  return opts;
}

const fmt = e => `${path.relative(process.cwd(), e.file) || e.file}${e.line ? `:${e.line}` : ''} ${e.message}`;
function fail(errors) {
  for (const e of errors) console.error(fmt(e));
  console.error(`\n构建失败：${errors.length} 个错误，未写入任何文件。`);
  return 1;
}
const printWarnings = ws => { for (const w of ws) console.log(`警告: ${w}`); };

function main(argv) {
  let o;
  try { o = parseArgs(argv); } catch (e) { console.error(`${e.message}\n${USAGE}`); return 2; }

  if (o.cmd === 'build') {
    const r = buildSite({ contentDir: o.content, outDir: o.out, diagrams: o.diagrams });
    if (r.errors.length) return fail(r.errors);
    printWarnings(r.warnings);
    console.log(`已生成 ${r.pages} 页 → ${o.out}${r.warnings.length ? `（${r.warnings.length} 条警告）` : ''}`);
    return 0;
  }
  if (o.cmd === 'check') {
    const r = checkSite({ contentDir: o.content });
    if (r.errors.length) return fail(r.errors);
    printWarnings(r.warnings);
    console.log(`检查通过：${r.pages.length} 页，无错误。`);
    return 0;
  }
  if (o.cmd === 'lock') {
    if (!o.rest.length) { console.error(`lock 需要至少一个 rid\n${USAGE}`); return 2; }
    const { pages, errors } = loadContent(o.content);
    if (errors.length) return fail(errors);
    try { lockReviewed(pages, path.join(o.content, 'reviewed.json'), o.rest); }
    catch (e) { console.error(e.message); return 1; }
    console.log(`已锁定：${o.rest.join('、')} → ${path.join(o.content, 'reviewed.json')}`);
    return 0;
  }
  if (o.cmd === 'import-fields') {
    if (!o.raw || !o.release || !o.rest.length) { console.error(`import-fields 需要 --raw、--release 和表名\n${USAGE}`); return 2; }
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; // local date
    let bad = 0;
    for (const r of importFields({ rawDir: o.raw, contentDir: o.content, tables: o.rest.map(t => t.toUpperCase()), release: o.release, date })) {
      if (r.problems.length) { bad++; for (const p of r.problems) console.error(`${r.table}: ${p}`); continue; }
      console.log(`${r.table}: ${r.count} 个字段；无说明 ${r.untexted.length} 个${r.untexted.length ? `（${r.untexted.join(', ')}）` : ''}`);
      if (r.dropped.length) console.log(`  已过滤 ${r.dropped.length} 个客户字段：${r.dropped.map(d => `${d.name}[${d.reason}]`).join(', ')}`);
      for (const v of r.review)
        console.log(`  需人工核对：SAP 结构 ${v.group} 紧跟在客户结构 ${v.after} 之后，保留了 ${v.fields.join(', ')}——确认它们属于 SAP 标准结构（verification.md §1a）`);
    }
    return bad ? 1 : 0;
  }
  console.error(USAGE);
  return 2;
}

process.exitCode = main(process.argv.slice(2));
