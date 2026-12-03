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
