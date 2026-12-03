import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { renderDiagrams, MISSING_HTML } from '../src/diagrams.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'kb-dia-'));

/** content dir with diagrams/<id>.<type>.json files; returns { contentDir, outDir, cacheDir }. */
function setup(files = { 'd-p2p.workflow.json': '{"nodes":[]}' }) {
  const root = tmp();
  const contentDir = path.join(root, 'content');
  fs.mkdirSync(path.join(contentDir, 'diagrams'), { recursive: true });
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(contentDir, 'diagrams', name), body);
  const outDir = path.join(root, 'out');
  fs.mkdirSync(outDir);
  return { contentDir, outDir, cacheDir: path.join(root, 'cache') };
}

const page = (id, diagram, contentDir) => ({
  id, title: `标题 ${id}`, diagram, file: path.join(contentDir, 'process', `${id}.md`),
});

/** Fake runner: records calls and writes a minimal archify-like HTML. */
function fakeRunner() {
  const calls = [];
  const run = ({ type, jsonPath, outHtml }) => {
    calls.push({ type, jsonPath, outHtml });
    fs.writeFileSync(outHtml, '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="UTF-8">\n</head><body>dia</body></html>');
  };
  run.calls = calls;
  return run;
}

test('renders via runner, copies with <base target="_top">, returns iframe embed', () => {
  const env = setup();
  const runner = fakeRunner();
  const r = renderDiagrams([page('proc-p2p', 'd-p2p', env.contentDir)], { ...env, runner });
  assert.deepEqual(r.warnings, []);
  assert.equal(runner.calls.length, 1);
  assert.equal(runner.calls[0].type, 'workflow');
  assert.equal(runner.calls[0].jsonPath, path.join(env.contentDir, 'diagrams', 'd-p2p.workflow.json'));
  assert.equal(path.basename(runner.calls[0].outHtml), 'dia-d-p2p.html');
  assert.ok(runner.calls[0].outHtml.startsWith(env.cacheDir + path.sep));

  const out = fs.readFileSync(path.join(env.outDir, 'dia-d-p2p.html'), 'utf8');
  assert.match(out, /<meta charset="UTF-8"><base target="_top"><script data-kb="top-nav">/, 'injected after <meta charset>');
  assert.equal((out.match(/<base /g) || []).length, 1);

  const embed = r.embeds.get('d-p2p');
  assert.match(embed, /^<figure class="diagram" data-diagram-type="workflow">/);
  assert.match(embed, /<iframe class="diagram-frame" src="dia-d-p2p\.html" title="标题 proc-p2p 流程图" loading="lazy"><\/iframe>/);
  assert.match(embed, /<figcaption><a href="dia-d-p2p\.html">全屏打开<\/a><\/figcaption><\/figure>$/);
});

test('cache hit: runner not called again for unchanged JSON', () => {
  const env = setup();
  const runner = fakeRunner();
  const pages = [page('proc-p2p', 'd-p2p', env.contentDir)];
  renderDiagrams(pages, { ...env, runner });
  const out2 = path.join(path.dirname(env.outDir), 'out2');
  fs.mkdirSync(out2);
  const r = renderDiagrams(pages, { ...env, outDir: out2, runner });
  assert.equal(runner.calls.length, 1);
  assert.deepEqual(r.warnings, []);
  assert.ok(fs.existsSync(path.join(out2, 'dia-d-p2p.html')));
});

test('changed JSON re-runs the runner into a new cache entry', () => {
  const env = setup();
  const runner = fakeRunner();
  const pages = [page('proc-p2p', 'd-p2p', env.contentDir)];
  renderDiagrams(pages, { ...env, runner });
  fs.writeFileSync(path.join(env.contentDir, 'diagrams', 'd-p2p.workflow.json'), '{"nodes":[1]}');
  renderDiagrams(pages, { ...env, runner });
  assert.equal(runner.calls.length, 2);
  assert.notEqual(path.dirname(runner.calls[0].outHtml), path.dirname(runner.calls[1].outHtml));
});

test('runner failure → placeholder + warning with first error line, no throw, no cache entry', () => {
  const env = setup();
  const pages = [page('proc-p2p', 'd-p2p', env.contentDir)];
  const r = renderDiagrams(pages, {
    ...env, runner: () => { throw new Error('Chrome 未找到\n详细堆栈'); },
  });
  assert.equal(r.embeds.get('d-p2p'), MISSING_HTML);
  assert.match(MISSING_HTML, /图未生成/);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /d-p2p/);
  assert.match(r.warnings[0], /Chrome 未找到/);
  assert.ok(!r.warnings[0].includes('详细堆栈'));
  assert.ok(!fs.existsSync(path.join(env.outDir, 'dia-d-p2p.html')));
  // a later good run is not mistaken for a cache hit of the failed attempt
  const runner = fakeRunner();
  renderDiagrams(pages, { ...env, runner });
  assert.equal(runner.calls.length, 1);
});

test('runner that writes nothing counts as failure', () => {
  const env = setup();
  const r = renderDiagrams([page('proc-p2p', 'd-p2p', env.contentDir)], { ...env, runner: () => {} });
  assert.equal(r.embeds.get('d-p2p'), MISSING_HTML);
  assert.equal(r.warnings.length, 1);
});

test('cacheOnly (--no-diagrams): uses cache, never runs; uncached → placeholder + warning', () => {
  const env = setup();
  const pages = [page('proc-p2p', 'd-p2p', env.contentDir)];
  const never = () => { throw new Error('runner must not be called'); };
  let r = renderDiagrams(pages, { ...env, runner: never, cacheOnly: true });
  assert.equal(r.embeds.get('d-p2p'), MISSING_HTML);
  assert.match(r.warnings[0], /--no-diagrams/);
  assert.ok(!r.warnings[0].includes('must not'));

  renderDiagrams(pages, { ...env, runner: fakeRunner() });
  r = renderDiagrams(pages, { ...env, runner: never, cacheOnly: true });
  assert.deepEqual(r.warnings, []);
  assert.match(r.embeds.get('d-p2p'), /<iframe/);
});

test('missing or ambiguous diagram file → placeholder + warning with content-relative paths', () => {
  const env = setup({ 'd-two.workflow.json': '{}', 'd-two.sequence.json': '{}' });
  const runner = fakeRunner();
  const r = renderDiagrams([
    page('proc-a', 'd-none', env.contentDir),
    page('proc-b', 'd-two', env.contentDir),
  ], { ...env, runner });
  assert.equal(runner.calls.length, 0);
  assert.equal(r.embeds.get('d-none'), MISSING_HTML);
  assert.equal(r.embeds.get('d-two'), MISSING_HTML);
  const wNone = r.warnings.find(w => w.includes('d-none'));
  assert.ok(wNone.startsWith(path.join('process', 'proc-a.md')), wNone);
  assert.ok(wNone.includes(path.join('diagrams', 'd-none.<type>.json')), wNone);
  const wTwo = r.warnings.find(w => w.includes('d-two'));
  assert.ok(wTwo.includes(path.join('diagrams', 'd-two.sequence.json')) && wTwo.includes('d-two.workflow.json'), wTwo);
  assert.ok(!wTwo.includes(env.contentDir), 'paths are content-relative');
});

test('only referenced diagrams are rendered/copied; shared id rendered once', () => {
  const env = setup({ 'd-p2p.workflow.json': '{}', 'd-unused.workflow.json': '{}' });
  const runner = fakeRunner();
  const r = renderDiagrams([
    page('proc-a', 'd-p2p', env.contentDir),
    page('proc-b', 'd-p2p', env.contentDir),
    { ...page('proc-c', undefined, env.contentDir) },
  ], { ...env, runner });
  assert.equal(runner.calls.length, 1);
  assert.deepEqual([...r.embeds.keys()], ['d-p2p']);
  assert.ok(!fs.existsSync(path.join(env.outDir, 'dia-d-unused.html')));
});

test('unsafe diagram id is rejected with a warning, not used as a path', () => {
  const env = setup();
  const runner = fakeRunner();
  const r = renderDiagrams([page('proc-a', '../evil', env.contentDir)], { ...env, runner });
  assert.equal(runner.calls.length, 0);
  assert.equal(r.embeds.get('../evil'), MISSING_HTML);
  assert.equal(r.warnings.length, 1);
});

test('archifyFailure: first diagnostic from --json stdout, else first stderr line', async () => {
  const { archifyFailure } = await import('../src/diagrams.mjs');
  const stdout = JSON.stringify({ ok: false, failedStage: 'validate',
    diagnostics: [{ message: '/lanes must NOT have fewer than 1 items' }, { message: 'second' }] });
  assert.equal(archifyFailure(stdout, ''), 'archify validate 未通过：/lanes must NOT have fewer than 1 items');
  assert.equal(archifyFailure('', '\nChrome executable not found\nat x'), 'archify：Chrome executable not found');
});

test('fallback "图中对象" list under the figure, from JSON node href + label (base target=_top is not enough)', () => {
  const json = JSON.stringify({ nodes: [
    { id: 'a', label: '采购订单', href: 'obj-po.html' },
    { id: 'b', label: 'EKBE <历史>', href: 'table-ekbe.html#f' },
    { id: 'c', label: '无链接' },
    { id: 'd', label: '重复', href: 'obj-po.html' },
    { id: 'e', label: '多目标', drilldowns: [{ href: 'proc-p2p.html', label: 'P2P' }, { href: 'table-ekbe.html', label: 'EKBE 表' }, { href: 'obj-po.html', label: '重复' }] },
    { id: 'f', label: '坏', href: 'javascript:alert(1)' },
  ] });
  const env = setup({ 'd-p2p.workflow.json': json });
  const pages = [page('proc-p2p', 'd-p2p', env.contentDir), page('obj-po', undefined, env.contentDir),
    page('table-ekbe', undefined, env.contentDir)];
  const r = renderDiagrams(pages, { ...env, runner: fakeRunner() });
  assert.deepEqual(r.warnings, []);
  const embed = r.embeds.get('d-p2p');
  const list = embed.slice(embed.indexOf('</figure>'));
  assert.match(list, /class="diagram-links"/);
  assert.match(list, /图中对象/);
  assert.deepEqual([...list.matchAll(/<a href="([^"]+)">([^<]*)<\/a>/g)].map(m => [m[1], m[2]]), [
    ['obj-po.html', '采购订单'], ['table-ekbe.html#f', 'EKBE &lt;历史&gt;'], ['proc-p2p.html', '多目标'], ['table-ekbe.html', 'EKBE 表'],
  ]);
  assert.ok(!embed.includes('javascript:'));
});

test('no linked nodes → no "图中对象" list', () => {
  const env = setup({ 'd-p2p.workflow.json': JSON.stringify({ nodes: [{ id: 'a', label: 'x' }] }) });
  const r = renderDiagrams([page('proc-p2p', 'd-p2p', env.contentDir)], { ...env, runner: fakeRunner() });
  assert.ok(!r.embeds.get('d-p2p').includes('图中对象'));
});

test('dead node href → BuildError (content-relative JSON path + line), even on cache hit and cacheOnly', () => {
  const json = '{\n  "nodes": [\n    { "label": "ok", "href": "proc-p2p.html" },\n    { "label": "ghost", "href": "obj-ghost.html?x=1" }\n  ]\n}\n';
  const env = setup({ 'd-p2p.workflow.json': json });
  const pages = [page('proc-p2p', 'd-p2p', env.contentDir)];
  const check = r => {
    assert.equal(r.errors.length, 1, JSON.stringify(r.errors));
    assert.equal(r.errors[0].file, path.join('diagrams', 'd-p2p.workflow.json'));
    assert.equal(r.errors[0].line, 4);
    assert.match(r.errors[0].message, /obj-ghost\.html/);
  };
  const runner = fakeRunner();
  check(renderDiagrams(pages, { ...env, runner }));                       // miss
  check(renderDiagrams(pages, { ...env, runner }));                       // hit
  const never = () => { throw new Error('no'); };
  check(renderDiagrams(pages, { ...env, runner: never, cacheOnly: true })); // cache only
  const fresh = setup({ 'd-p2p.workflow.json': json });
  check(renderDiagrams(pages.map(p => ({ ...p, file: path.join(fresh.contentDir, 'process/proc-p2p.md') })),
    { ...fresh, runner: never })); // runner failure still validates links
});

test('valid run returns errors: []', () => {
  const env = setup();
  assert.deepEqual(renderDiagrams([page('proc-p2p', 'd-p2p', env.contentDir)], { ...env, runner: fakeRunner() }).errors, []);
});

test('cache key includes the archify version', () => {
  const env = setup();
  const runner = fakeRunner();
  const pages = [page('proc-p2p', 'd-p2p', env.contentDir)];
  renderDiagrams(pages, { ...env, runner, archifyVersion: '3.3.0' });
  renderDiagrams(pages, { ...env, runner, archifyVersion: '3.3.0' });
  assert.equal(runner.calls.length, 1);
  renderDiagrams(pages, { ...env, runner, archifyVersion: '3.3.4' });
  assert.equal(runner.calls.length, 2);
});

test('copied diagram gets a top-navigation click script for drilldown links (after <base>)', () => {
  const env = setup();
  renderDiagrams([page('proc-p2p', 'd-p2p', env.contentDir)], { ...env, runner: fakeRunner() });
  const out = fs.readFileSync(path.join(env.outDir, 'dia-d-p2p.html'), 'utf8');
  const i = out.indexOf('<base target="_top">');
  const j = out.indexOf('<script data-kb="top-nav">');
  assert.ok(i >= 0 && j > i && j < out.indexOf('</head>'), 'script right after <base> in <head>');
  const script = out.slice(j, out.indexOf('</script>', j));
  assert.match(script, /archify-drilldown-link/);
  assert.match(script, /window\.top/);
  assert.match(script, /addEventListener\('click'/);
  assert.match(script, /true\)/, 'capture phase');
});

test('injection without <meta charset> goes right after <head…>', async () => {
  const { injectBaseTop } = await import('../src/diagrams.mjs');
  assert.match(injectBaseTop('<html><head lang="x"><title>t</title></head></html>'), /^<html><head lang="x"><base target="_top"><script/);
  assert.match(injectBaseTop('<head>\n  <meta charset="UTF-8">\n  <title>'), /<meta charset="UTF-8"><base target="_top">/);
});

test('malformed node/drilldown hrefs are BuildErrors, not silently dropped; http(s) links are ignored', () => {
  const json = JSON.stringify({ nodes: [
    { label: 'ok', href: 'obj-po.html#x' },
    { label: 'no ext', href: 'obj-po' },
    { label: 'htm', href: 'obj-po.htm' },
    { label: 'dir', href: 'process/proc-p2p.html' },
    { label: 'up', drilldowns: [{ label: 'up', href: '../x.html' }] },
    { label: 'web', href: 'https://help.sap.com/a.html' },
  ] }, null, 2);
  const env = setup({ 'd-p2p.workflow.json': json });
  const pages = [page('proc-p2p', 'd-p2p', env.contentDir), page('obj-po', undefined, env.contentDir)];
  const r = renderDiagrams(pages, { ...env, runner: fakeRunner() });
  const bad = r.errors.map(e => e.message);
  assert.equal(r.errors.length, 4, bad.join('\n'));
  for (const h of ['obj-po', 'obj-po.htm', 'process/proc-p2p.html', '../x.html'])
    assert.ok(bad.some(m => m.includes(` ${h} `)), h);
  assert.ok(r.errors.every(e => e.file === path.join('diagrams', 'd-p2p.workflow.json') && e.line > 0));
  const embed = r.embeds.get('d-p2p');
  assert.ok(embed.includes('href="obj-po.html#x"') && !embed.includes('htm"') && !embed.includes('help.sap.com'));
});

test('unwrapNodeLinks removes archify link wrappers but keeps the node group', async () => {
  const { unwrapNodeLinks } = await import('../src/diagrams.mjs');
  const html = '<svg><a class="archify-drilldown-link" data-archify-drilldown="1" href="obj-a.html?from=d.html">\n<g id="node-a" data-node-id="a" data-node-drilldowns="[]"><rect/></g>\n</a><g id="node-b"></g><a href="https://x">ext</a></svg>';
  const out = unwrapNodeLinks(html);
  assert.doesNotMatch(out, /archify-drilldown-link/);
  assert.match(out, /<svg>\n<g id="node-a" data-node-id="a" data-node-drilldowns="\[\]"><rect\/><\/g>\n<g id="node-b"><\/g><a href="https:\/\/x">ext<\/a><\/svg>/);
  assert.equal(unwrapNodeLinks('<p>no links</p>'), '<p>no links</p>');
});

test('ERD entities link to their table pages through data-node-drilldowns', async () => {
  const { erdEntityLinks, addEntityDrilldowns } = await import('../src/diagrams.mjs');
  const links = erdEntityLinks({ entities: [{ id: 'EKKO', label: 'EKKO' }, { id: 'T001', label: 'T001' }] }, new Set(['table-EKKO', 'obj-po']));
  assert.deepEqual(links, [{ id: 'EKKO', href: 'table-EKKO.html', label: '打开 EKKO 表页' }]);
  const out = addEntityDrilldowns('<g id="node-EKKO" data-node-id="EKKO" tabindex="0"><g id="node-T001" data-node-id="T001">', links);
  assert.match(out, /<g id="node-EKKO" data-node-id="EKKO" data-node-drilldowns="\[\{&quot;href&quot;:&quot;table-EKKO\.html&quot;,&quot;label&quot;:&quot;打开 EKKO 表页&quot;\}\]" tabindex="0">/);
  assert.match(out, /<g id="node-T001" data-node-id="T001">$/);
});

test('top-navigation script handles passport links and double-clicks', async () => {
  const { TOP_NAV_SCRIPT } = await import('../src/diagrams.mjs');
  assert.match(TOP_NAV_SCRIPT, /semantic-passport-drilldown/);
  assert.match(TOP_NAV_SCRIPT, /'dblclick'/);
  assert.match(TOP_NAV_SCRIPT, /window\.top === window\) return/);
});

test('ERD diagrams: served copy links entities to table pages; 图中对象 lists them', () => {
  const env = setup({ 'p2p-tables.erd.json': JSON.stringify({ entities: [{ id: 'EKKO', label: 'EKKO' }, { id: 'T001', label: 'T001' }] }) });
  const runner = ({ outHtml }) => fs.writeFileSync(outHtml,
    '<html><head><meta charset="UTF-8"></head><body><svg><g id="node-EKKO" data-node-id="EKKO"></g><g id="node-T001" data-node-id="T001"></g></svg></body></html>');
  const pages = [page('proc-p2p-tables', 'p2p-tables', env.contentDir), { id: 'table-EKKO', title: 'EKKO', file: 'x' }];
  const r = renderDiagrams(pages, { ...env, runner });
  assert.deepEqual(r.errors, []);
  const out = fs.readFileSync(path.join(env.outDir, 'dia-p2p-tables.html'), 'utf8');
  assert.match(out, /<g id="node-EKKO" data-node-id="EKKO" data-node-drilldowns="[^"]*table-EKKO\.html/);
  assert.match(out, /<g id="node-T001" data-node-id="T001"><\/g>/);
  assert.match(r.embeds.get('p2p-tables'), /<nav class="diagram-links"[^>]*>.*<a href="table-EKKO\.html">EKKO<\/a>/s);
});

test('ERD attributes must exist in the table-fields list of their table page', () => {
  const env = setup({ 'p2p-tables.erd.json': JSON.stringify({ entities: [{ id: 'EKKO', attributes: [{ name: 'EBELN' }, { name: 'GHOST' }] }] }, null, 1) });
  const runner = ({ outHtml }) => fs.writeFileSync(outHtml, '<html><head></head><body></body></html>');
  const pages = [page('proc-p2p-tables', 'p2p-tables', env.contentDir),
    { id: 'table-EKKO', title: 'EKKO', file: 'x', allFields: { table: 'EKKO', fields: [{ name: 'EBELN' }] } }];
  const r = renderDiagrams(pages, { ...env, runner });
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0].message, /EKKO 的字段 GHOST 不在系统字段清单/);
  assert.ok(r.errors[0].line > 0);
});

test('archify quality follows meta.quality_profile (standard for dense ERDs), default showcase', async () => {
  const { archifyQuality } = await import('../src/diagrams.mjs');
  assert.equal(archifyQuality('{"meta":{"quality_profile":"standard"}}'), 'standard');
  assert.equal(archifyQuality('{"meta":{"quality_profile":"showcase"}}'), 'showcase');
  assert.equal(archifyQuality('{"meta":{}}'), 'showcase');
  assert.equal(archifyQuality('not json'), 'showcase');
  assert.equal(archifyQuality('{"meta":{"quality_profile":"weird"}}'), 'showcase');
});

test('ERD attribute type must match the system field; references must name an attribute drawn in the diagram', () => {
  const env = setup({ 'p2p-tables.erd.json': JSON.stringify({ entities: [
    { id: 'EKKO', attributes: [{ name: 'EBELN', type: 'CHAR(10)' }, { name: 'LIFNR', type: 'CHAR(12)' }] },
    { id: 'EKPO', attributes: [{ name: 'EBELN', type: 'CHAR(10)', key: 'fk', references: 'EKKO.EBELN' }, { name: 'MATNR', type: 'CHAR(40)', key: 'fk', references: 'MARA.MATNR' }] },
  ] }, null, 1) });
  const runner = ({ outHtml }) => fs.writeFileSync(outHtml, '<html><head></head><body></body></html>');
  const f = (name, type, length) => ({ name, type, length, decimals: 0 });
  const pages = [page('proc-p2p-tables', 'p2p-tables', env.contentDir),
    { id: 'table-EKKO', title: 'EKKO', file: 'x', allFields: { table: 'EKKO', fields: [f('EBELN', 'CHAR', 10), f('LIFNR', 'CHAR', 10)] } },
    { id: 'table-EKPO', title: 'EKPO', file: 'y', allFields: { table: 'EKPO', fields: [f('EBELN', 'CHAR', 10), f('MATNR', 'CHAR', 40)] } }];
  const r = renderDiagrams(pages, { ...env, runner });
  const msgs = r.errors.map(e => e.message);
  assert.equal(msgs.length, 2, msgs.join('\n'));
  assert.ok(msgs.some(m => /EKKO 的字段 LIFNR 类型 CHAR\(12\) 与系统 CHAR\(10\) 不一致/.test(m)));
  assert.ok(msgs.some(m => /EKPO-MATNR 的 references MARA\.MATNR 不是图中的字段/.test(m)));
});
