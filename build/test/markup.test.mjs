import test from 'node:test';
import assert from 'node:assert/strict';
import { renderBody, DIAGRAM_SLOT } from '../src/markup.mjs';

const mk = (id, extra = {}) => ({
  id, type: 'object', title: id, summary: '', aliases: [], prereqs: [], related: [],
  unverified: [], sources: [], fields: [], body: '', file: `${id}.md`, bodyStartLine: 10, ...extra,
});
const po = mk('obj-po', { title: '采购订单 (Purchase Order)' });
const ekbe = mk('table-EKBE', { type: 'table', fields: [{ name: 'VGABE', desc: '事务/事件类型 "x" <&>' }] });
const glossary = [
  { term: 'GR/IR', aliases: ['GR/IR 清账科目'], def: '收货/发票 "清账" <科目> & 其他', link: 'obj-po' },
  { term: '三单匹配', aliases: [], def: '三方匹配' },
];
const pagesById = new Map([po, ekbe].map(p => [p.id, p]));
const run = (body, extra = {}) => {
  const page = mk('proc-x', { body, ...extra });
  return renderBody(page, { pagesById, glossary });
};

test('page link default and custom text', () => {
  const r = run('见 [[obj-po]] 和 [[obj-po|订单]]');
  assert.match(r.html, /<a href="obj-po\.html">采购订单 \(Purchase Order\)<\/a>/);
  assert.match(r.html, /<a href="obj-po\.html">订单<\/a>/);
  assert.deepEqual(r.links, ['obj-po']);
  assert.equal(r.errors.length, 0);
});

test('missing page -> error with line', () => {
  const r = run('a\n\nb [[obj-nope]]');
  assert.equal(r.errors.length, 1);
  assert.equal(r.errors[0].file, 'proc-x.md');
  assert.equal(r.errors[0].line, 12);
  assert.match(r.errors[0].message, /obj-nope/);
});

test('glossary term, alias, escaping, link', () => {
  const r = run('{{GR/IR}} 与 {{GR/IR 清账科目}} 与 {{三单匹配}}');
  assert.match(r.html, /<span class="term" tabindex="0" data-def="收货\/发票 &quot;清账&quot; &lt;科目&gt; &amp; 其他"><a href="obj-po\.html">GR\/IR<\/a><\/span>/);
  assert.match(r.html, /<a href="obj-po\.html">GR\/IR 清账科目<\/a>/);
  assert.match(r.html, /<span class="term" tabindex="0" data-def="三方匹配">三单匹配<\/span>/);
  assert.deepEqual(r.links, ['obj-po']);
  assert.equal(r.errors.length, 0);
});

test('field term and errors', () => {
  const r = run('{{EKBE-VGABE}} {{ekbe-vgabe}}\n{{EKBE-NOPE}} {{未知}}');
  assert.match(r.html, /<span class="term" tabindex="0" data-def="事务\/事件类型 &quot;x&quot; &lt;&amp;&gt;">EKBE-VGABE<\/span>/);
  assert.equal(r.errors.length, 2);
  assert.equal(r.errors[0].line, 11);
  assert.match(r.errors[0].message, /EKBE-NOPE/);
  assert.match(r.errors[1].message, /未知/);
});

test('unverified mark', () => {
  const r = run('{?收货时借存货?}');
  assert.match(r.html, /<mark class="unverified" title="待核实">收货时借存货<\/mark>/);
});

test('source refs', () => {
  const ok = run('x [src:2]', { sources: [{ title: 'a', url: 'u' }, { title: 'b', url: 'v' }] });
  assert.match(ok.html, /<sup><a href="#src-2">\[2\]<\/a><\/sup>/);
  assert.equal(ok.errors.length, 0);
  const bad = run('x [src:2]', { sources: [{ title: 'a', url: 'u' }] });
  assert.equal(bad.errors.length, 1);
  assert.equal(bad.errors[0].line, 10);
});

test('reviewed block spanning lines', () => {
  const r = run('前 <!-- reviewed:r1 -->第一行\n第二行 [[obj-po]]<!-- /reviewed --> 后');
  assert.match(r.html, /<span class="reviewed" data-rid="r1">第一行\s*第二行 <a href="obj-po\.html">[^<]*<\/a><span class="reviewed-badge">已审核<\/span><\/span>/);
  assert.equal(r.errors.length, 0);
});

test('unclosed reviewed -> error', () => {
  const r = run('a\n<!-- reviewed:r1 -->没关');
  assert.equal(r.errors.length, 1);
  assert.equal(r.errors[0].line, 11);
  assert.match(r.errors[0].message, /r1/);
});

test('code is not parsed', () => {
  const r = run('`[[obj-nope]]` 和 `{{未知}}`\n\n```\n[[obj-nope]]\n{{未知}}\n```\n');
  assert.equal(r.errors.length, 0);
  assert.match(r.html, /<code>\[\[obj-nope\]\]<\/code>/);
  assert.deepEqual(r.links, []);
});

test('reviewed block spanning paragraphs -> error', () => {
  const r = run('<!-- reviewed:r1 -->甲\n\n乙<!-- /reviewed -->');
  assert.equal(r.errors.length, 1);
  assert.equal(r.errors[0].line, 11);
  assert.match(r.errors[0].message, /r1.*段/);
});

test('markup inside {?…?} renders inside the unverified mark', () => {
  const r = run('{?见 {{GR/IR}} 与 [[obj-po]] [src:1]?}', { sources: [{ title: 'a', url: 'u' }] });
  const m = /<mark class="unverified" title="待核实">(.*?)<\/mark>/.exec(r.html);
  assert.ok(m, r.html);
  assert.match(m[1], /<span class="term" tabindex="0" data-def="[^"]*"><a href="obj-po\.html">GR\/IR<\/a><\/span>/);
  assert.match(m[1], /<a href="obj-po\.html">采购订单 \(Purchase Order\)<\/a>/);
  assert.match(m[1], /<sup><a href="#src-1">\[1\]<\/a><\/sup>/);
  assert.ok(!/\{\{|\[\[|\[src:/.test(r.html), r.html);
  assert.deepEqual(r.links, ['obj-po']);
  assert.equal(r.errors.length, 0);
});

test('errors inside {?…?} keep their line; plain text inside is escaped', () => {
  const r = run('a\n{?x < y {{未知}} [[obj-nope]]?}');
  assert.equal(r.errors.length, 2);
  assert.deepEqual(r.errors.map(e => e.line), [11, 11]);
  assert.match(r.html, /<mark class="unverified" title="待核实">x &lt; y  <\/mark>/);
});

test('reviewed markers inside {?…?} are an error', () => {
  const r = run('{?a <!-- reviewed:r1 -->b<!-- /reviewed -->?}');
  assert.ok(r.errors.length >= 1);
  assert.match(r.errors[0].message, /待核实/);
});

test('diagram marker: slot placeholder between sections, diagramSlot flag', () => {
  const r = run('## 在 SAP 里怎么体现\n\n正文\n<!-- diagram -->\n## 技术细节\n\n细节', { diagram: 'd-x' });
  assert.equal(r.errors.length, 0, JSON.stringify(r.errors));
  assert.equal(r.diagramSlot, true);
  const i = r.html.indexOf(DIAGRAM_SLOT);
  assert.ok(i > r.html.indexOf('正文') && i < r.html.indexOf('技术细节'), r.html);
  assert.ok(!r.html.includes('<!-- diagram -->'));
  assert.ok(!new RegExp(`<p>[^<]*${DIAGRAM_SLOT}`).test(r.html), 'slot is block level, not inside a paragraph');
});

test('no diagram marker -> diagramSlot false', () => {
  const r = run('正文', { diagram: 'd-x' });
  assert.equal(r.diagramSlot, false);
  assert.ok(!r.html.includes(DIAGRAM_SLOT));
});

test('diagram marker inside fenced code is ignored', () => {
  const r = run('```\n<!-- diagram -->\n```', { diagram: 'd-x' });
  assert.equal(r.diagramSlot, false);
  assert.equal(r.errors.length, 0);
  assert.match(r.html, /&lt;!-- diagram --&gt;/);
});

test('diagram marker without page diagram, or twice -> errors with line', () => {
  const none = run('a\n<!-- diagram -->');
  assert.equal(none.errors.length, 1);
  assert.equal(none.errors[0].line, 11);
  assert.match(none.errors[0].message, /diagram/);
  const twice = run('<!-- diagram -->\n\n<!-- diagram -->', { diagram: 'd-x' });
  assert.equal(twice.errors.length, 1);
  assert.equal(twice.errors[0].line, 12);
});
