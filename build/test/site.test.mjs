import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildSite } from '../src/site.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const basic = path.join(here, 'fixtures/basic');
const cli = path.join(here, '../src/cli.mjs');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'kb-site-'));

/** Copy basic fixtures and add a page with a dead link. */
function brokenContent() {
  const dir = path.join(tmp(), 'content');
  fs.cpSync(basic, dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'object/obj-bad.md'),
    '---\nid: obj-bad\ntype: object\ntitle: 坏页\nsummary: s\n---\n见 [[obj-ghost]]。\n');
  return dir;
}

/** Fake archify runner (no Chrome): writes a minimal diagram HTML; records calls. */
function fakeRunner() {
  const calls = [];
  const run = ({ outHtml, type }) => { calls.push(type); fs.writeFileSync(outHtml, '<html><head></head><body>dia</body></html>'); };
  run.calls = calls;
  return run;
}

/** buildSite with a fake runner and a throwaway cache, so tests never start archify/Chrome. */
const fakeBuild = opts => buildSite({ cacheDir: path.join(tmp(), 'cache'), runner: fakeRunner(), ...opts });

let built;
function buildOnce() {
  if (!built) {
    const out = path.join(tmp(), 'site');
    const r = buildSite({ contentDir: basic, outDir: out, cacheDir: path.join(tmp(), 'cache'), runner: fakeRunner() });
    built = { out, r };
  }
  return built;
}
const read = (out, f) => fs.readFileSync(path.join(out, f), 'utf8');

test('builds every page plus index, assets and search index', () => {
  const { out, r } = buildOnce();
  assert.deepEqual(r.errors, []);
  assert.equal(r.pages, 6);
  for (const id of ['obj-po', 'proc-p2p', 'table-ekpo', 'table-ekbe', 'basics-sap', 'concept-grir'])
    assert.ok(fs.existsSync(path.join(out, `${id}.html`)), id);
  for (const f of ['index.html', 'assets/site.css', 'assets/site.js', 'search-index.js'])
    assert.ok(fs.existsSync(path.join(out, f)), f);
  // no leftover temp dirs next to outDir
  assert.deepEqual(fs.readdirSync(path.dirname(out)), ['site']);
});

test('all href/src are relative', () => {
  const { out } = buildOnce();
  const htmls = fs.readdirSync(out).filter(f => f.endsWith('.html'));
  for (const f of htmls) {
    const html = read(out, f);
    for (const m of html.matchAll(/\b(?:href|src)="([^"]*)"/g))
      assert.doesNotMatch(m[1], /^(\/|file:|https?:\/\/localhost)/i, `${f}: ${m[1]}`);
  }
  // no network resources (fonts, CDN) in pages or CSS
  for (const f of [...htmls, 'assets/site.css'])
    assert.doesNotMatch(read(out, f), /<link[^>]+https?:|@import|url\(\s*['"]?https?:|<script[^>]+src="https?:/i, f);
});

test('backlinks list referencing pages', () => {
  const { out } = buildOnce();
  const html = read(out, 'table-ekbe.html');
  const sec = html.slice(html.indexOf('被这些页面引用'));
  assert.ok(html.includes('被这些页面引用'));
  assert.match(sec, /href="basics-sap\.html"/);
  assert.match(sec, /href="concept-grir\.html"/);
  assert.doesNotMatch(sec, /href="table-ekbe\.html"/);
  // a page nobody links to has no backlinks section
  assert.ok(!read(out, 'basics-sap.html').includes('被这些页面引用'));
});

test('page structure: chip, verified badge, prereqs, summary, diagram placeholder, sources, related', () => {
  const { out, r } = buildOnce();
  const html = read(out, 'basics-sap.html');
  const order = ['class="chip', '<h1', 'S/4HANA 2022 (S4CORE 107) 已核对', '未核对：BAPI_X、ME_Y',
    'SAP 是企业用来', 'class="term"', '流程图', '图未生成', '出处', 'id="src-1"', '相关页面'];
  let pos = -1;
  for (const s of order) {
    const i = html.indexOf(s, pos + 1);
    assert.ok(i > pos, `"${s}" missing or out of order`);
    pos = i;
  }
  assert.match(html, />基础</);
  assert.match(html, /href="index\.html"[^>]*>SAP 业务知识库/);
  assert.match(html, /<table/);
  assert.ok(r.warnings.some(w => w.includes('d-sap')), 'missing diagram is reported as warning');
  const po = read(out, 'obj-po.html');
  assert.ok(po.indexOf('读这页之前要懂') < po.indexOf('向供应商下达'));
  assert.match(po.slice(po.indexOf('读这页之前要懂')), /href="proc-p2p\.html"/);
  assert.ok(!po.includes('流程图') && !po.includes('出处') && !po.includes('已核对'));
});

test('index groups pages in fixed order and omits empty groups', () => {
  const { out } = buildOnce();
  const html = read(out, 'index.html');
  const order = ['L0 基础', 'basics-sap.html', 'L1 端到端流程', 'proc-p2p.html', '业务概念', 'concept-grir.html',
    'L2 业务对象', 'obj-po.html', 'L3 技术参考', '>表<', 'table-ekbe.html'];
  let pos = -1;
  for (const s of order) {
    const i = html.indexOf(s, pos + 1);
    assert.ok(i > pos, `"${s}" missing or out of order`);
    pos = i;
  }
  assert.ok(html.includes('table-ekpo.html'));
  assert.ok(!html.includes('>增强<') && !html.includes('>BAPI<'));
});

test('search-index.js shape and matching', () => {
  const { out } = buildOnce();
  const js = read(out, 'search-index.js');
  assert.ok(js.startsWith('window.SEARCH_INDEX ='));
  const win = {};
  new Function('window', js)(win);
  const po = win.SEARCH_INDEX.find(e => e.id === 'obj-po');
  for (const k of ['id', 'title', 'aliases', 'summary', 'type']) assert.ok(k in po, k);
  assert.deepEqual(po.aliases, ['PO', 'BUS2012']);
});

test('site.js search: case-insensitive substring over title/aliases/summary', () => {
  const { out } = buildOnce();
  const win = {};
  new Function('window', read(out, 'search-index.js'))(win);
  // site.js is a classic script (file:// cannot load modules); evaluate it without a DOM
  new Function('window', 'document', read(out, 'assets/site.js'))(win, undefined);
  const { searchIndex } = win.KB;
  const ids = q => searchIndex(win.SEARCH_INDEX, q).map(e => e.id);
  assert.ok(ids('采购').includes('obj-po'));
  assert.ok(ids('采购').includes('proc-p2p'));
  assert.ok(ids('ekpo').includes('table-ekpo'));
  assert.ok(ids('bus2012').includes('obj-po'));
  assert.ok(ids('过渡科目').includes('concept-grir'));
  assert.deepEqual(ids('   '), []);
  assert.ok(ids('EKBE')[0] === 'table-ekbe', 'title hits rank first');
});

test('build errors: outDir not created, existing outDir untouched', () => {
  const content = brokenContent();
  const out = path.join(tmp(), 'site');
  const r = fakeBuild({ contentDir: content, outDir: out });
  assert.ok(r.errors.some(e => e.file.endsWith('obj-bad.md') && e.line === 7 && /obj-ghost/.test(e.message)));
  assert.ok(!fs.existsSync(out));
  fs.mkdirSync(out);
  fs.writeFileSync(path.join(out, 'keep.txt'), 'x');
  fakeBuild({ contentDir: content, outDir: out });
  assert.deepEqual(fs.readdirSync(out), ['keep.txt']);
});

test('rebuild replaces outDir contents', () => {
  const out = path.join(tmp(), 'site');
  fs.mkdirSync(out);
  fs.writeFileSync(path.join(out, 'stale.html'), 'x');
  const r = fakeBuild({ contentDir: basic, outDir: out });
  assert.deepEqual(r.errors, []);
  assert.ok(!fs.existsSync(path.join(out, 'stale.html')));
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
});

test('reviewed.json mismatch fails the build', () => {
  const dir = path.join(tmp(), 'content');
  fs.cpSync(basic, dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'reviewed.json'), JSON.stringify({ r1: { page: 'obj-po', sha256: 'x', date: '2026-01-01' } }));
  const out = path.join(tmp(), 'site');
  const r = fakeBuild({ contentDir: dir, outDir: out });
  assert.ok(r.errors.some(e => /r1/.test(e.message)));
  assert.ok(!fs.existsSync(out));
});

test('table pages render 重点字段 after the summary card', () => {
  const { out } = buildOnce();
  const ekbe = read(out, 'table-ekbe.html');
  const i = ekbe.indexOf('重点字段');
  assert.ok(i > ekbe.indexOf('记录收货与发票') && i < ekbe.indexOf('<article'), 'after summary, before body');
  const sec = ekbe.slice(i, ekbe.indexOf('<article'));
  assert.match(sec, /class="table-scroll"/);
  for (const h of ['字段', '说明', '检查表']) assert.ok(sec.includes(`<th>${h}</th>`), h);
  assert.match(sec, /<tr id="f-VGABE">.*<code>VGABE<\/code>.*主键/s);
  assert.match(sec, /<tr id="f-EBELN">.*采购凭证号.*<a href="table-ekpo\.html">EKPO<\/a>/s);
  const ekpo = read(out, 'table-ekpo.html');
  const s2 = ekpo.slice(ekpo.indexOf('重点字段'));
  assert.match(s2, /<td>MARA<\/td>/);
  assert.doesNotMatch(s2.slice(s2.indexOf('f-EBELN'), s2.indexOf('</tr>', s2.indexOf('f-EBELN'))), /<a /);
  assert.ok(!read(out, 'obj-po.html').includes('重点字段'));
});

test('table pages with a system field list render 全部字段 after the body', () => {
  const { out } = buildOnce();
  const ekbe = read(out, 'table-ekbe.html');
  assert.match(ekbe, /<tr id="f-VGABE">.*系统说明：交易\/事件类型/s, 'system text under the plain-language desc');
  const i = ekbe.indexOf('全部字段（4 个）');
  assert.ok(i > ekbe.indexOf('</article>'), 'after body');
  const sec = ekbe.slice(i);
  assert.match(sec, /<details class="all-fields">/);
  assert.match(sec, /<tr id="af-VGABE" class="is-picked">.*重点/s);
  assert.match(sec, /<tr id="af-BELNR"><td><code>BELNR<\/code> <span class="chip chip-key">主键<\/span><\/td><td>物料凭证编号<\/td><td><code>MBLNR<\/code><\/td><td>CHAR 10<\/td>/);
  assert.match(sec, /<tr id="af-DMBTR">.*CURR 13,2/s);
  assert.match(sec, /<tr id="af-EBELN".*<a href="table-ekko\.html">EKKO<\/a>|<tr id="af-EBELN".*<td>EKKO<\/td>/s);
  assert.match(ekbe, /<span class="term" tabindex="0" data-def="物料凭证编号（系统字段说明）">EKBE-BELNR<\/span>/);
  assert.ok(!read(out, 'table-ekpo.html').includes('全部字段'), 'no list without a table-fields file');
});

test('object pages show BOR next to the type chip', () => {
  const { out } = buildOnce();
  const po = read(out, 'obj-po.html');
  assert.match(po, /class="chip[^"]*"[^<]*<\/span>\s*<span class="bor">BOR: BUS2012<\/span>/);
  assert.ok(!read(out, 'proc-p2p.html').includes('BOR:'));
});

test('missing-diagram warning uses a content-relative path', () => {
  const { r } = buildOnce();
  const w = r.warnings.find(x => x.includes('d-sap'));
  assert.ok(w.startsWith(path.join('basics', 'basics-sap.md')), w);
});

const runCli = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('cli build: exit 1 with file:line on errors, writes nothing', () => {
  const content = brokenContent();
  const out = path.join(tmp(), 'site');
  const p = runCli('build', '--no-diagrams', '--content', content, '--out', out);
  assert.equal(p.status, 1);
  assert.match(p.stdout + p.stderr, /obj-bad\.md:7 .*obj-ghost/);
  assert.ok(!fs.existsSync(out));
});

test('cli build success and check', () => {
  const out = path.join(tmp(), 'site');
  const p = runCli('build', '--no-diagrams', '--content', basic, '--out', out);
  assert.equal(p.status, 0, p.stderr);
  assert.match(p.stdout, /6/);
  assert.match(p.stdout, /d-sap/);
  assert.ok(fs.existsSync(path.join(out, 'index.html')));
  const out2 = path.join(tmp(), 'site');
  const c = runCli('check', '--content', basic, '--out', out2);
  assert.equal(c.status, 0, c.stderr);
  assert.ok(!fs.existsSync(out2));
  assert.equal(runCli('check', '--content', brokenContent()).status, 1);
});

test('cli lock: writes reviewed.json, unknown rid exits 1', () => {
  const dir = path.join(tmp(), 'content');
  fs.cpSync(basic, dir, { recursive: true });
  fs.appendFileSync(path.join(dir, 'process/proc-p2p.md'), '\n<!-- reviewed:p2p-1 -->已审核的话。<!-- /reviewed -->\n');
  const p = runCli('lock', 'p2p-1', '--content', dir);
  assert.equal(p.status, 0, p.stderr);
  assert.ok(JSON.parse(fs.readFileSync(path.join(dir, 'reviewed.json'), 'utf8'))['p2p-1']);
  const bad = runCli('lock', 'nope', '--content', dir);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /nope/);
});

test('pages with a diagram embed the archify iframe; dia-<id>.html is copied with <base target="_top">', () => {
  const { out, r } = buildOnce();
  const p2p = read(out, 'proc-p2p.html');
  assert.match(p2p, /<figure class="diagram" data-diagram-type="workflow"><div class="diagram-stage"><iframe class="diagram-frame" src="dia-d-p2p\.html" title="采购到付款 \(Procure to Pay\) 流程图"/);
  assert.match(p2p, /<a href="dia-d-p2p\.html">全屏打开<\/a>/);
  assert.match(p2p, /<nav class="diagram-links" aria-label="图中对象">.*<a href="obj-po\.html">采购订单<\/a><a href="table-ekbe\.html">EKBE<\/a>/);
  assert.match(read(out, 'dia-d-p2p.html'), /<head><base target="_top">/);
  assert.ok(!r.warnings.some(w => w.includes('d-p2p')), r.warnings.join('\n'));
  assert.equal(r.warnings.filter(w => w.includes('d-sap')).length, 1, 'one warning per missing diagram');
});

test('diagrams: false uses the cache only and never runs archify', () => {
  const cacheDir = path.join(tmp(), 'cache');
  const never = () => { throw new Error('runner must not run'); };
  let r = buildSite({ contentDir: basic, outDir: path.join(tmp(), 'site'), diagrams: false, cacheDir, runner: never });
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some(w => w.includes('d-p2p') && w.includes('--no-diagrams')), r.warnings.join('\n'));
  buildSite({ contentDir: basic, outDir: path.join(tmp(), 'site'), cacheDir, runner: fakeRunner() });
  const out = path.join(tmp(), 'site');
  r = buildSite({ contentDir: basic, outDir: out, diagrams: false, cacheDir, runner: never });
  assert.ok(!r.warnings.some(w => w.includes('d-p2p')));
  assert.ok(fs.existsSync(path.join(out, 'dia-d-p2p.html')));
});

test('archify failure keeps the build going with a placeholder', () => {
  const out = path.join(tmp(), 'site');
  const r = buildSite({ contentDir: basic, outDir: out, cacheDir: path.join(tmp(), 'cache'),
    runner: () => { throw new Error('Chrome not found'); } });
  assert.deepEqual(r.errors, []);
  assert.match(read(out, 'proc-p2p.html'), /图未生成/);
  assert.ok(r.warnings.some(w => w.includes('d-p2p') && w.includes('Chrome not found')));
  assert.ok(fs.existsSync(path.join(out, 'obj-po.html')));
});

test('dead diagram node href fails the build and writes nothing', () => {
  const dir = path.join(tmp(), 'content');
  fs.cpSync(basic, dir, { recursive: true });
  const f = path.join(dir, 'diagrams/d-p2p.workflow.json');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('"obj-po.html"', '"obj-ghost.html"'));
  const out = path.join(tmp(), 'site');
  for (const diagrams of [true, false]) {
    const r = fakeBuild({ contentDir: dir, outDir: out, diagrams });
    assert.ok(r.errors.some(e => /d-p2p\.workflow\.json$/.test(e.file) && /obj-ghost\.html/.test(e.message)), JSON.stringify(r.errors));
    assert.ok(!fs.existsSync(out));
    assert.deepEqual(fs.readdirSync(path.dirname(out)).filter(n => n.includes('.tmp-')), [], 'temp dir cleaned');
  }
  const p = runCli('check', '--content', dir);
  assert.equal(p.status, 1);
  assert.match(p.stdout + p.stderr, /d-p2p\.workflow\.json:\d+ .*obj-ghost\.html/);
});

/** basic fixtures with proc-p2p's body replaced. */
function withP2pBody(body) {
  const dir = path.join(tmp(), 'content');
  fs.cpSync(basic, dir, { recursive: true });
  const f = path.join(dir, 'process/proc-p2p.md');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('流程正文。\n', body));
  return dir;
}

test('<!-- diagram --> marker places the 流程图 section between body sections', () => {
  const dir = withP2pBody('## 在 SAP 里怎么体现\n\n体现正文。\n\n<!-- diagram -->\n\n## 技术细节\n\n细节正文。\n');
  const out = path.join(tmp(), 'site');
  const r = fakeBuild({ contentDir: dir, outDir: out });
  assert.deepEqual(r.errors, []);
  const html = read(out, 'proc-p2p.html');
  const dia = html.indexOf('<section class="section diagram">');
  assert.ok(dia > html.indexOf('体现正文') && dia < html.indexOf('技术细节'), html);
  assert.equal(html.split('<section class="section diagram">').length, 2, 'diagram rendered once');
  assert.ok(html.indexOf('细节正文') < html.indexOf('</article>', html.indexOf('细节正文')), 'tail stays in a body card');
  assert.ok(!html.includes(''), 'no placeholder leaks');
});

test('diagram section follows the body when there is no marker', () => {
  const { out } = buildOnce();
  const html = read(out, 'proc-p2p.html');
  assert.ok(html.indexOf('<section class="section diagram">') > html.indexOf('</article>'));
});

test('diagram marker errors fail the build with file:line', () => {
  const dir = withP2pBody('a\n\n<!-- diagram -->\n\n<!-- diagram -->\n');
  const r = fakeBuild({ contentDir: dir, outDir: path.join(tmp(), 'site') });
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0].file, /proc-p2p\.md$/);
  assert.equal(typeof r.errors[0].line, 'number');
});

test('embedded diagram has a scroll overlay button inside figure.diagram', () => {
  const { out } = buildOnce();
  const html = read(out, 'proc-p2p.html');
  assert.match(html, /<figure class="diagram" data-diagram-type="[a-z]*"><div class="diagram-stage"><iframe class="diagram-frame"[^>]*><\/iframe><button type="button" class="diagram-overlay" hidden><span class="diagram-overlay-hint">点击以操作图<\/span><\/button><\/div><figcaption>/);
  assert.match(read(out, 'assets/site.js'), /diagram-overlay/);
});

test('diagram section is titled 表关系图 for an ERD embed, 流程图 otherwise', async () => {
  const { pageSections } = await import('../src/html.mjs');
  const page = { prereqs: [], diagram: 'x', sources: [], related: [], verified: {}, unverified: [], fields: [] };
  const opts = html => ({ pagesById: new Map(), backlinks: [], diagramHtml: html });
  assert.match(pageSections(page, opts('<figure class="diagram" data-diagram-type="erd"></figure>')).diagram, /表关系图/);
  assert.match(pageSections(page, opts('<figure class="diagram" data-diagram-type="workflow"></figure>')).diagram, /流程图/);
});

test('全部字段: a "*" check table (defined in the include structure) is shown as such, not left blank', async () => {
  const { allFieldsSection } = await import('../src/html.mjs');
  const page = { id: 'table-MATDOC', type: 'table', fields: [], allFields: { table: 'MATDOC', release: 'r', date: 'd', source: 's',
    fields: [{ name: 'EBELN', key: false, rollname: 'BSTNR', checktable: '*', type: 'CHAR', length: 10, decimals: 0, text: 't' }] } };
  assert.match(allFieldsSection(page, new Map()), /在结构中定义/);
});
