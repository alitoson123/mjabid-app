'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');

const file = resolve(resolve(__dirname, '..'), 'www', 'plus-period.js');
const browser = { window: {} };
runInNewContext(readFileSync(file, 'utf8'), browser, { filename: file, timeout: 1000 });
const { summary, preview, nextUpdate } = browser.window.PlusPeriod;
const day = 86400000;
const now = Date.parse('2026-12-29T11:00:00Z');
const sub = (overrides = {}) => Object.freeze({
  ok: true, ready: true, active: true, store: 'app_store', plan: 'monthly',
  expiresAt: now + 50 * day, ...overrides
});
const latin = value => value.replace(/[٠-٩]/g, ch => '٠١٢٣٤٥٦٧٨٩'.indexOf(ch)).replace(/[\u200e\u200f]/g, '');

test('real status uses the server expiry, date only, with no projected duration or clock', () => {
  const text = latin(summary(sub(), now));
  assert.match(text, /شهري/);
  assert.match(text, /متبقي في اشتراكك 50 يوم/);
  assert.match(text, /ينتهي في 17 فبراير 2027/);
  assert.doesNotMatch(text, /:|الرياض|السعودية|توقيت|GMT|المتوقع|هجري/);
});
test('plan type does not depend on time remaining', () => {
  for (const [plan, label] of [['monthly', 'شهري'], ['quarterly', '٣ أشهر'], ['yearly', 'سنوي']]) {
    const text = summary(sub({ plan, expiresAt:now+7*day }), now);
    assert.ok(text.includes(label));
    assert.ok(latin(text).includes('7 أيام'));
    assert.ok(!text.includes('أسبوعي'));
  }
});
test('old coin subscription is displayed at its real expiry and does not preview stacking', () => {
  for (const plan of ['daily', 'monthly', 'yearly']) {
    const data = sub({ plan, store:'gold', expiresAt:now+day });
    assert.match(summary(data, now), /بالذهب/);
    assert.match(summary(data, now), /يوم واحد/);
    if (plan === 'daily') assert.match(summary(data, now), /يومي/);
    assert.equal(preview('quarterly', data, now), '');
  }
});
test('server clock controls rounding at a whole day and at expiry', () => {
  const data = sub({ expiresAt:now+day+17 });
  assert.match(summary(data, now), /يومان/);
  assert.equal(nextUpdate(data, now), 17);
  assert.match(summary(data, now+17), /يوم واحد/);
  assert.equal(nextUpdate(data, now+17), day);
  assert.equal(nextUpdate(data, data.expiresAt-1), 1);
  assert.equal(nextUpdate(data, data.expiresAt), null);
  assert.equal(summary(data, data.expiresAt), 'لا يوجد اشتراك نشط');
  assert.equal(nextUpdate(sub(), now), day);
});
test('Saudi midnight moves displayed expiry into the next Gregorian year', () => {
  const change = Date.parse('2026-12-31T21:00:00Z');
  assert.match(latin(summary(sub({ expiresAt:change-1 }), now)), /31 ديسمبر 2026/);
  assert.match(latin(summary(sub({ expiresAt:change }), now)), /1 يناير 2027/);
});
test('grace is not a prepaid period and uses the grace check timer', () => {
  const data = sub({gracePeriod:true, expiresAt:now-1, accessUntil:now+60000});
  assert.match(summary(data, now), /مهلة التجديد/);
  assert.doesNotMatch(summary(data, now), /ينتهي|متبقي/);
  assert.equal(nextUpdate(data, now), 60000);
  assert.equal(nextUpdate(data, now+60000), null);
  assert.equal(preview('quarterly', data, now), '');
});
test('expired or missing data cannot imply a purchase', () => {
  for (const status of [null, {}, sub({ok:false}), sub({ready:false}), sub({active:false}),
      sub({expiresAt:now-1}),sub({expiresAt:Infinity}),sub({expiresAt:null})]) {
    assert.doesNotMatch(summary(status, now), /مفعّل|متبقي|ينتهي في/);
    assert.equal(nextUpdate(status, now), null);
  }
});
for (const [plan, start, target] of [
  ['monthly','2026-01-31T11:00Z','28 فبراير 2026'],
  ['monthly','2028-01-31T11:00Z','29 فبراير 2028'],
  ['quarterly','2027-11-30T11:00Z','29 فبراير 2028'],
  ['yearly','2028-02-29T11:00Z','28 فبراير 2029'],
  ['monthly','2026-12-31T20:59:59.999Z','31 يناير 2027'],
  ['monthly','2026-12-31T21:00:00Z','1 فبراير 2027']
]) {
  test('conditional preview '+plan+' from '+start, () => {
    const text = latin(preview(plan,null,Date.parse(start)));
    assert.ok(text.includes(target),text);
    assert.match(text,/إذا اشتركت اليوم.*المتوقع/);
    assert.doesNotMatch(text,/مفعّل|متبقي|ينتهي في|الرياض|:/);
  });
}
test('a pending crossgrade projects from renewal and keeps current entitlement unchanged', () => {
  const data = sub({ planChangePending:true, expiresAt:Date.parse('2027-11-30T14:00:00Z') });
  const before = summary(data,now);
  const text = latin(preview('quarterly',data,now));
  assert.match(text,/عند التجديد.*المتوقع.*29 فبراير 2028/);
  assert.equal(summary(data,now),before);
  assert.match(before,/تغيير الباقة عند التجديد/);
  assert.match(latin(before),/30 نوفمبر 2027/);
  assert.doesNotMatch(before,/المتوقع|٣ أشهر/);
  assert.doesNotMatch(summary(sub({renews:true}),now),/تغيير الباقة/);
});
test('no renewal preview when plan is unchanged, unsupported or explicitly in Sandbox', () => {
  assert.equal(preview('monthly',sub(),now),'');
  assert.equal(preview('weekly',null,now),'');
  assert.equal(preview('yearly',sub({store:'other'}),now),'');
  assert.equal(preview('quarterly',sub({environment:'SANDBOX'}),now),'');
  assert.equal(preview('monthly',{active:false,ready:false},now),'');
  assert.match(preview('yearly',{active:false},now),/المتوقع/);
});
