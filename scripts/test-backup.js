'use strict';
const assert = require('node:assert');
const nodeCrypto = require('node:crypto');
const HB = require('../backup.js');
const PW = 'correct horse battery', IT = 200000;
const DATA = {
  'notes-and-todo:v1': JSON.stringify({ notes: [{ t: 'a' }] }), 'md-history': '[]', 'heytools.expenses.v1': '{"e":[1,2]}',
  'heytools.habits.v1': '{"h":[]}', 'heytools.prefs.v2': '{"theme":"dark"}', 'hs1:secret': 'never', 'heytools.iid': 'x', 'bad key!': 'x'
};
const mk = (obj = {}) => { const m = new Map(Object.entries(obj)); let fail = null, n = 0;
  return { m, failAt: i => { fail = i; n = 0; }, read: async k => m.has(k) ? m.get(k) : undefined,
    write: async (k, v) => { if (fail !== null && ++n === fail) throw new Error('disk full'); m.set(k, v); }, remove: async k => { m.delete(k); } }; };
const make = (o = {}) => HB.create(Object.assign({ data: DATA, password: PW, iterations: IT, build: 7, now: new Date('2026-11-01T10:00:00Z') }, o));
const code = (p, c) => p.then(() => assert.fail('expected ' + c), e => assert.strictEqual(e.code, c, e.code + ': ' + e.message));
const reseal = async (text, edit) => { // decrypt with the password, edit the payload, encrypt again (what an attacker with the password could do)
  const env = JSON.parse(text), b = s => Buffer.from(s, 'base64');
  const key = await nodeCrypto.webcrypto.subtle.importKey('raw', Buffer.from(PW), 'PBKDF2', false, ['deriveKey']);
  const k = await nodeCrypto.webcrypto.subtle.deriveKey({ name: 'PBKDF2', salt: b(env.salt), iterations: env.iterations, hash: 'SHA-256' }, key, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const ad = new TextEncoder().encode('heytools-backup-v1');
  const plain = JSON.parse(Buffer.from(await nodeCrypto.webcrypto.subtle.decrypt({ name: 'AES-GCM', iv: b(env.iv), additionalData: ad }, k, b(env.ciphertext))).toString());
  edit(plain);
  env.ciphertext = Buffer.from(await nodeCrypto.webcrypto.subtle.encrypt({ name: 'AES-GCM', iv: b(env.iv), additionalData: ad }, k, Buffer.from(JSON.stringify(plain)))).toString('base64');
  return JSON.stringify(env);
};
(async () => {
  // round trip + manifest + verification
  const r = await make();
  assert.strictEqual(r.verifiedItems, 5, 'skips tokens and unsafe keys');
  assert.ok(!r.text.includes('notes') && !r.text.includes('hs1:'), 'file is encrypted');
  let o = await HB.open(r.text, PW);
  assert.deepStrictEqual(o.data, Object.fromEntries(Object.entries(DATA).filter(([k]) => HB.KEY_OK.test(k) && !HB.SKIP.test(k))));
  assert.strictEqual(o.manifest.format, HB.FORMAT); assert.strictEqual(o.manifest.build, 7);
  assert.strictEqual(o.manifest.created, '2026-11-01T10:00:00.000Z'); assert.match(o.manifest.sha256, /^[0-9a-f]{64}$/);
  assert.deepStrictEqual(o.manifest.counts, { notes: 2, money: 1, habits: 1, settings: 1 });
  const pv = HB.preview(o); assert.strictEqual(pv.total, 5); assert.strictEqual(pv.groups.find(g => g.id === 'notes').count, 2);
  const stages = []; await make({ onProgress: (s, f) => stages.push(s + f) }); assert.ok(stages.length >= 5 && stages.at(-1) === 'done1');
  // password rules
  await code(make({ password: 'short' }), 'weak');
  // wrong password vs damaged vs not a backup
  await code(HB.open(r.text, 'wrong password here'), 'wrong-password');
  const env = JSON.parse(r.text), flip = (s, i) => { const b = Buffer.from(s, 'base64'); b[i] ^= 1; return b.toString('base64'); };
  await code(HB.open(JSON.stringify({ ...env, ciphertext: flip(env.ciphertext, 20) }), PW), 'damaged');
  await code(HB.open(JSON.stringify({ ...env, iv: flip(env.iv, 3) }), PW), 'damaged');
  await code(HB.open(r.text.slice(0, r.text.length >> 1), PW), 'damaged');
  await code(HB.open(JSON.stringify({ ...env, ciphertext: env.ciphertext.slice(0, 12) }), PW), 'damaged');
  await code(HB.open(JSON.stringify({ ...env, salt: 'AAAA' }), PW), 'damaged');
  await code(HB.open('hello world', PW), 'not-backup');
  await code(HB.open('{"hello":1}', PW), 'not-backup');
  await code(HB.open('[1,2]', PW), 'not-backup');
  // tampered manifest / data (attacker who knows the password)
  await code(HB.open(await reseal(r.text, p => { p.manifest.items = 99; }), PW), 'damaged');
  await code(HB.open(await reseal(r.text, p => { p.manifest.counts.notes = 9; }), PW), 'damaged');
  await code(HB.open(await reseal(r.text, p => { p.manifest.sha256 = '0'.repeat(64); }), PW), 'damaged');
  await code(HB.open(await reseal(r.text, p => { p.data['md-history'] = '[1]'; }), PW), 'damaged');
  // newer format: clear error, nothing written
  await code(HB.open(await reseal(r.text, p => { p.manifest.format = 4; p.v = 4; }), PW), 'newer');
  await code(HB.open(JSON.stringify({ ...env, v: 2 }), PW), 'newer');
  await code(HB.open(JSON.stringify({ app: 'heytools', v: 9, data: { a: '1' } }), PW), 'newer');
  // old formats: encrypted v2 payload without manifest, and plain v1
  const legacyPlain = { app: 'heytools', v: 2, saved: '2025-05-05T00:00:00Z', build: 3, data: { 'wc-text': 'old', 'heytools.prefs.v2': '{}' } };
  const b = s => Buffer.from(s, 'base64'), salt = nodeCrypto.randomBytes(16), iv = nodeCrypto.randomBytes(12);
  const kk = nodeCrypto.pbkdf2Sync(PW, salt, 310000, 32, 'sha256'), ci = nodeCrypto.createCipheriv('aes-256-gcm', kk, iv); ci.setAAD(Buffer.from('heytools-backup-v1'));
  const ct = Buffer.concat([ci.update(JSON.stringify(legacyPlain)), ci.final(), ci.getAuthTag()]);
  const oldFile = JSON.stringify({ app: 'heytools-encrypted-backup', v: 1, cipher: 'AES-256-GCM', kdf: 'PBKDF2-SHA-256', iterations: 310000, salt: salt.toString('base64'), iv: iv.toString('base64'), ciphertext: ct.toString('base64') });
  o = await HB.open(oldFile, PW); assert.strictEqual(o.legacy, true); assert.strictEqual(o.items, 2); assert.strictEqual(o.date, '2025-05-05T00:00:00Z');
  await code(HB.open(oldFile, 'wrong password here'), 'wrong-password');   // old files cannot tell wrong password from damage, but never succeed
  let a = mk(); await HB.restore(o, a, { mode: 'replace' }); assert.strictEqual(a.m.get('wc-text'), 'old');
  o = await HB.open(JSON.stringify(legacyPlain)); assert.strictEqual(o.legacy, true); assert.strictEqual(o.unencrypted, true);
  // selective backup
  const s = await make({ groups: ['notes'] }); o = await HB.open(s.text, PW);
  assert.deepStrictEqual(Object.keys(o.data).sort(), ['md-history', 'notes-and-todo:v1']); assert.deepStrictEqual(o.manifest.counts, { notes: 2 });
  await code(make({ groups: ['games'] }), 'empty');
  // restore only some groups of a full backup
  o = await HB.open(r.text, PW); a = mk(); await HB.restore(o, a, { groups: ['money'] }); assert.deepStrictEqual([...a.m.keys()], ['heytools.expenses.v1']);
  // merge keeps existing, adds missing; replace overwrites; nothing written before restore()
  a = mk({ 'heytools.expenses.v1': 'MINE', 'zz.other': 'keep' });
  const before = [...a.m.entries()]; await HB.open(r.text, PW); assert.deepStrictEqual([...a.m.entries()], before, 'open/preview writes nothing');
  let res = await HB.restore(o, a, { mode: 'merge' });
  assert.strictEqual(a.m.get('heytools.expenses.v1'), 'MINE'); assert.strictEqual(a.m.get('md-history'), '[]'); assert.strictEqual(res.kept, 1); assert.strictEqual(res.written, 4);
  a = mk({ 'heytools.expenses.v1': 'MINE', 'zz.other': 'keep' });
  res = await HB.restore(o, a, { mode: 'replace' });
  assert.strictEqual(a.m.get('heytools.expenses.v1'), '{"e":[1,2]}'); assert.strictEqual(a.m.get('zz.other'), 'keep'); assert.strictEqual(res.written, 5);
  // rollback on failure: existing values back, new keys removed
  a = mk({ 'heytools.expenses.v1': 'MINE', 'notes-and-todo:v1': 'OLDNOTES' });
  const snap = JSON.stringify([...a.m.entries()]); a.failAt(3);
  await HB.restore(o, a, { mode: 'replace' }).then(() => assert.fail('should fail'), e => { assert.strictEqual(e.code, 'rollback'); assert.strictEqual(e.rolledBack, true); });
  assert.strictEqual(JSON.stringify([...a.m.entries()]), snap, 'storage identical after rollback');
  // rollback that itself cannot finish is reported
  a = mk({ 'heytools.expenses.v1': 'MINE', 'notes-and-todo:v1': 'N', 'md-history': 'H', 'heytools.habits.v1': 'X', 'heytools.prefs.v2': 'P' }); const w = a.write; let c = 0; a.write = async (k, v) => { if (++c >= 2) throw new Error('boom'); return w(k, v); };
  await HB.restore(o, a, {}).then(() => assert.fail(), e => assert.strictEqual(e.rolledBack, false));
  console.log('backup tests passed');
})().catch(e => { console.error(e); process.exit(1); });
