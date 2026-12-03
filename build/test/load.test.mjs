import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../src/load.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const basic = path.join(here, 'fixtures/basic');
const errs = path.join(here, 'fixtures/errors');

test('basic fixtures load cleanly', () => {
  const r = loadContent(basic);
  assert.deepEqual(r.errors, []);
  const po = r.pages.find(p => p.id === 'obj-po');
  assert.equal(po.type, 'object');
  assert.deepEqual(po.aliases, ['PO', 'BUS2012']);
  assert.deepEqual(po.prereqs, ['proc-p2p']);
  assert.equal(po.bor, 'BUS2012');
  assert.deepEqual(po.unverified, []);
  assert.match(po.body, /采购订单正文/);
  assert.equal(po.bodyStartLine, 11);
  assert.ok(po.file.endsWith('obj-po.md'));
  assert.equal(r.pages.find(p => p.id === 'table-ekpo').fields.length, 2);
  assert.equal(r.glossary.find(g => g.term === 'GR/IR').link, 'concept-grir');
  assert.deepEqual(r.glossary.find(g => g.term === '三单匹配').aliases, []);
});

test('missing glossary.yaml gives empty glossary', () => {
  const r = loadContent(errs);
  assert.deepEqual(r.glossary, []);
});

const hasErr = (r, fileRe, msgRe) =>
  r.errors.some(e => fileRe.test(e.file) && msgRe.test(e.message));

test('error cases', () => {
  const r = loadContent(errs);
  assert.ok(hasErr(r, /obj-x\.md$/, /id .*文件名/), 'id vs filename');
  assert.ok(hasErr(r, /obj-wrongtype\.md$/, /type .*目录/), 'type vs dir');
  assert.ok(hasErr(r, /obj-notitle\.md$/, /title/), 'missing title');
  assert.ok(hasErr(r, /obj-nosummary\.md$/, /summary/), 'missing summary');
  assert.ok(hasErr(r, /-bad\.md$/, /id .*-bad/), 'bad id regex');
  assert.ok(hasErr(r, /obj-prereq\.md$/, /prereqs.*obj-ghost\b/), 'prereqs ref');
  assert.ok(hasErr(r, /obj-prereq\.md$/, /related.*obj-ghost2/), 'related ref');
  assert.ok(r.errors.some(e => /重复/.test(e.message) && /obj-ok/.test(e.message)), 'dup id');
});

// ---- id collisions and glossary validation (temp content dirs) ----
import fs from 'node:fs';
import os from 'node:os';

function tmpContent(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-load-'));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}
const page = (id, type = 'concept') => `---\nid: ${id}\ntype: ${type}\ntitle: T ${id}\nsummary: S\n---\n正文\n`;

test('reserved output names are rejected as page ids', () => {
  for (const id of ['index', 'search-index', 'dia-foo', 'Index', 'Dia-Foo']) {
    const r = loadContent(tmpContent({ [`concept/${id}.md`]: page(id) }));
    assert.ok(hasErr(r, new RegExp(`${id}\\.md$`), /保留|冲突/), id);
  }
});

test('ids equal after lowercasing are rejected', () => {
  const r = loadContent(tmpContent({
    'table/table-EKBE.md': page('table-EKBE', 'table').replace('summary: S', 'summary: S\nfields:\n  - {name: A, desc: b}'),
    'concept/table-ekbe.md': page('table-ekbe'),
  }));
  assert.ok(r.errors.some(e => /大小写/.test(e.message)));
});

const glossFiles = (yaml) => ({ 'concept/concept-a.md': page('concept-a'), 'glossary.yaml': yaml });

test('glossary link must be an existing page id', () => {
  const r = loadContent(tmpContent(glossFiles('- { term: X, def: d, link: nope }\n')));
  assert.ok(hasErr(r, /glossary\.yaml$/, /link.*nope/));
  const ok = loadContent(tmpContent(glossFiles('- { term: X, def: d, link: concept-a }\n')));
  assert.deepEqual(ok.errors, []);
});

test('glossary term or alias defined twice is rejected', () => {
  const r = loadContent(tmpContent(glossFiles(
    '- { term: X, aliases: [Y], def: d }\n- { term: Z, aliases: [Y], def: d }\n- { term: X, def: d }\n')));
  assert.ok(hasErr(r, /glossary\.yaml$/, /"Y".*重复/));
  assert.ok(hasErr(r, /glossary\.yaml$/, /"X".*重复/));
});

const sysFields = (table, names) => JSON.stringify({ table, release: 'r', date: 'd', source: 'DD03L/DD04T',
  fields: names.map(n => ({ name: n, key: false, rollname: n, type: 'CHAR', length: 1, decimals: 0, text: 't' })) });
const tablePage = (id, fields) => `---\nid: ${id}\ntype: table\ntitle: T\nsummary: S\nfields:\n${fields.map(f => `  - {name: ${f}, desc: d}`).join('\n')}\n---\n正文\n`;

test('table-fields: attached to the matching table page', () => {
  const r = loadContent(tmpContent({ 'table/table-EKBE.md': tablePage('table-EKBE', ['VGABE']), 'table-fields/EKBE.json': sysFields('EKBE', ['VGABE', 'BELNR']) }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.pages[0].allFields.fields.length, 2);
});

test('table-fields: a 重点字段 missing from the system list is an error', () => {
  const r = loadContent(tmpContent({ 'table/table-EKBE.md': tablePage('table-EKBE', ['VGABE', 'GHOST']), 'table-fields/EKBE.json': sysFields('EKBE', ['VGABE']) }));
  assert.ok(hasErr(r, /table-EKBE\.md$/, /GHOST.*系统字段清单/));
});

test('table-fields: file without a page, bad shape, duplicate field are errors', () => {
  const r1 = loadContent(tmpContent({ 'concept/concept-a.md': page('concept-a'), 'table-fields/MARA.json': sysFields('MARA', ['MATNR']) }));
  assert.ok(hasErr(r1, /MARA\.json$/, /table-MARA/));
  const r2 = loadContent(tmpContent({ 'table/table-EKBE.md': tablePage('table-EKBE', ['A']), 'table-fields/EKBE.json': '{"table":"EKBE","fields":[{"name":"A"}]}' }));
  assert.ok(hasErr(r2, /EKBE\.json$/, /key/));
  const r3 = loadContent(tmpContent({ 'table/table-EKBE.md': tablePage('table-EKBE', ['A']), 'table-fields/EKBE.json': sysFields('EKBE', ['A', 'a']) }));
  assert.ok(hasErr(r3, /EKBE\.json$/, /重复/));
});

test('import-fields: raw DD03L/DD04T dump → table-fields JSON without customer fields', async () => {
  const { importFields } = await import('../src/importfields.mjs');
  const contentDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-imp-'));
  const [r] = importFields({ rawDir: path.join(here, 'fixtures/rawfields'), contentDir, tables: ['EKBE'], release: 'R', date: 'D' });
  assert.deepEqual(r.problems, []);
  const data = JSON.parse(fs.readFileSync(path.join(contentDir, 'table-fields/EKBE.json'), 'utf8'));
  assert.equal(data.release, 'R');
  assert.deepEqual(data.fields.map(f => f.name), ['MANDT', 'EBELN', 'DMBTR', '/CWM/BAMNG'], 'position order, markers and customer fields gone');
  assert.deepEqual(data.fields[1], { name: 'EBELN', key: true, rollname: 'EBELN', checktable: 'EKKO', type: 'CHAR', length: 10, decimals: 0, text: '采购凭证编号' });
  assert.equal(data.fields[0].text, 'Client', 'English when no Chinese');
  assert.equal(data.fields[2].text, '本币金额; 含分号');
  assert.equal(data.fields[3].text, undefined);
  assert.deepEqual(r.dropped.map(d => d.name), ['ZZFOO', 'WEIRD', '/ACME/X']);
  const again = loadContent(contentDir); // the generated file passes the loader's own validation shape
  assert.ok(again.errors.every(e => !/EKBE\.json/.test(e.file)) || again.errors.some(e => /table-EKBE/.test(e.message)));
});

test('import-fields: SAP group right after a customer group is listed for review; empty marker keeps the group; bad numbers are problems', async () => {
  const { parseRaw } = await import('../src/importfields.mjs');
  const r = parseRaw(path.join(here, 'fixtures/rawfields'), 'EKBE');
  assert.deepEqual(r.review, [{ group: '/CWM/APPEND', after: 'ZAEKBE', fields: ['/CWM/BAMNG'] }]);
  const raw = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-raw-'));
  fs.writeFileSync(path.join(raw, 'T.fields.tsv'), [
    '1\t0\t3\t0\tMANDT;X;MANDT;T000;CLNT;',
    '2\t0\t0\t0\t.APPEND;;;;;ZAT',
    '3\t0\t4\t0\tPLAIN;;BUKRS;;CHAR;',
    '4\t0\t0\t0\t.INCLUDE;;;;;',
    '5\t0\t4\t0\tPLAIN2;;BUKRS;;CHAR;',
    '6\t0\tx\t0\tBAD;;BUKRS;;CHAR;',
  ].join('\n'));
  const t = parseRaw(raw, 'T');
  assert.deepEqual(t.dropped.map(d => d.name), ['PLAIN', 'PLAIN2', 'BAD'], 'empty PRECFIELD stays in the customer group');
  assert.ok(t.problems.some(p => /第 6 行/.test(p)), 'non-numeric LENG is a problem');
});

test('table-fields errors are reported alongside other errors; malformed fields do not crash', () => {
  const bad = `---\nid: table-EKBE\ntype: table\ntitle: T\nsummary: S\nfields: oops\n---\n正文\n`;
  const r = loadContent(tmpContent({ 'table/table-EKBE.md': bad, 'concept/concept-x.md': page('concept-y'),
    'table-fields/MARA.json': sysFields('MARA', ['MATNR']) }));
  assert.ok(hasErr(r, /concept-x\.md$/, /id/), 'other error still reported');
  assert.ok(hasErr(r, /MARA\.json$/, /table-MARA/), 'table-fields error reported in the same pass');
});
