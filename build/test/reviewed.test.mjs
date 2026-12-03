import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { extractReviewed, lockReviewed, checkReviewed } from '../src/reviewed.mjs';

const mk = (id, body) => ({
  id, type: 'object', title: id, summary: '', aliases: [], prereqs: [], related: [],
  unverified: [], sources: [], fields: [], body, file: `/c/${id}.md`, bodyStartLine: 10,
});
const tmpReg = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rev-')), 'reviewed.json');
const A = body => mk('obj-a', body);
const body1 = '前言\n\n采购订单是 <!-- reviewed:r1 -->  PO 是采购凭证  <!-- /reviewed --> 之一。\n\n尾部';

test('extractReviewed: trims, skips fenced code, skips malformed', () => {
  const body = [
    '<!-- reviewed:a.1 -->  hello  <!-- /reviewed -->',
    '```',
    '<!-- reviewed:code -->x<!-- /reviewed -->',
    '```',
    '<!-- reviewed:open -->never closed',
    '',
    '<!-- reviewed:b -->两行',
    '内容<!-- /reviewed -->',
  ].join('\n');
  const r = extractReviewed(A(body));
  assert.deepEqual(r.map(x => [x.rid, x.text]), [['a.1', 'hello'], ['b', '两行\n内容']]);
});

test('lock then unchanged -> no errors; sha256 of trimmed text', () => {
  const reg = tmpReg();
  const pages = [A(body1)];
  lockReviewed(pages, reg, ['r1']);
  const raw = fs.readFileSync(reg, 'utf8');
  assert.ok(raw.endsWith('\n'));
  const j = JSON.parse(raw);
  assert.equal(j.r1.page, 'obj-a');
  assert.equal(j.r1.sha256, crypto.createHash('sha256').update('PO 是采购凭证', 'utf8').digest('hex'));
  assert.match(j.r1.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(checkReviewed(pages, reg), []);
});

test('change inside block -> error with rid and file; outside -> none', () => {
  const reg = tmpReg();
  lockReviewed([A(body1)], reg, ['r1']);
  const outside = checkReviewed([A(body1.replace('前言', '序言'))], reg);
  assert.deepEqual(outside, []);
  const errs = checkReviewed([A(body1.replace('采购凭证', '采购单据'))], reg);
  assert.equal(errs.length, 1);
  assert.equal(errs[0].file, '/c/obj-a.md');
  assert.equal(errs[0].line, 12);
  assert.match(errs[0].message, /r1/);
});

test('registered but block deleted -> error on registry path', () => {
  const reg = tmpReg();
  lockReviewed([A(body1)], reg, ['r1']);
  const errs = checkReviewed([A('没有了')], reg);
  assert.equal(errs.length, 1);
  assert.equal(errs[0].file, reg);
  assert.match(errs[0].message, /r1/);
});

test('rid duplicated across pages -> error even if not locked', () => {
  const reg = tmpReg();
  const b = mk('obj-b', '<!-- reviewed:r1 -->x<!-- /reviewed -->');
  const errs = checkReviewed([A(body1), b], reg);
  assert.ok(errs.length >= 1);
  assert.ok(errs.every(e => /r1/.test(e.message)));
  assert.ok(errs.some(e => e.file === '/c/obj-b.md'));
});

test('lock unknown rid throws; relock updates; missing file = {}', () => {
  const reg = tmpReg();
  assert.deepEqual(checkReviewed([A('x')], reg), []);
  assert.throws(() => lockReviewed([A(body1)], reg, ['nope']), /nope/);
  assert.throws(() => lockReviewed([A(body1)], reg, ['bad rid!']), /bad rid!/);
  lockReviewed([A(body1)], reg, ['r1']);
  const changed = A(body1.replace('采购凭证', '采购单据'));
  assert.equal(checkReviewed([changed], reg).length, 1);
  lockReviewed([changed], reg, ['r1']);
  assert.deepEqual(checkReviewed([changed], reg), []);
});

test('registry keys sorted', () => {
  const reg = tmpReg();
  const p = A('<!-- reviewed:z -->1<!-- /reviewed --> <!-- reviewed:a -->2<!-- /reviewed -->');
  lockReviewed([p], reg, ['z', 'a']);
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(reg, 'utf8'))), ['a', 'z']);
});
