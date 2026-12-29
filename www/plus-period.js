// Display only. Access, renewals and expiry come from the signed-in player's server status.
window.PlusPeriod = (() => {
  'use strict';
  const DAY = 86400000;
  const applePlans = new Map([
    ['monthly', { label: 'شهري', months: 1 }],
    ['quarterly', { label: '3 أشهر', months: 3 }],
    ['yearly', { label: 'سنوي', months: 12 }]
  ]);
  const zone = 'Asia/Riyadh';
  const displayDate = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
    timeZone: zone, year: 'numeric', month: 'long', day: 'numeric'
  });
  const calendar = new Intl.DateTimeFormat('en-GB-u-ca-gregory-nu-latn', {
    timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric'
  });
  const digits = new Intl.NumberFormat('ar-SA-u-nu-latn', { useGrouping: false });
  const valid = n => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
  const unavailable = d => !d || d.ready === false || d.ok === false || typeof d.active !== 'boolean';
  const legacy = d => d.store === 'gold' || (!d.store && d.currency === 'gold');
  function title(d) {
    const name = legacy(d) && d.plan === 'daily' ? 'يومي' : applePlans.get(d.plan)?.label;
    return ['بلس مفعّل', name, legacy(d) ? 'بالذهب' : ''].filter(Boolean).join(' · ');
  }
  function daysText(days) {
    if (days === 1) return 'يوم واحد';
    if (days === 2) return 'يومان';
    const tail = days % 100;
    const unit = tail >= 3 && tail <= 10 ? 'أيام' : tail <= 2 ? 'يوم' : 'يومًا';
    return digits.format(days) + ' ' + unit;
  }
  function summary(data, nowMs = Date.now()) {
    const unknown = 'تعذّر التحقق من الاشتراك';
    const inactive = 'لا يوجد اشتراك نشط';
    if (unavailable(data) || !Number.isFinite(nowMs)) return unknown;
    if (!data.active) return inactive;
    const until = data.accessUntil ?? data.expiresAt;
    if (!valid(until)) return unknown;
    if (until <= nowMs) return inactive;
    if (data.gracePeriod === true) return title(data) + ' · مهلة التجديد';
    if (!valid(data.expiresAt)) return unknown;
    if (data.expiresAt <= nowMs) return inactive;
    const days = Math.ceil((data.expiresAt - nowMs) / DAY);
    const lines = [title(data), 'متبقي في اشتراكك ' + daysText(days), 'ينتهي في ' + displayDate.format(data.expiresAt)];
    if (data.planChangePending === true && !legacy(data)) lines.push('تغيير الباقة عند التجديد');
    return lines.join('\n');
  }
  // The preview starts at the Saudi civil date of purchase or the current period's end.
  // Use noon solely for rendering that date. It is never a grant or an expiry timestamp.
  function expectedDate(base, months) {
    const parts = Object.fromEntries(calendar.formatToParts(base).map(p => [p.type, Number(p.value)]));
    const month = parts.month - 1 + months;
    const last = new Date(Date.UTC(parts.year, month + 1, 0)).getUTCDate();
    const projected = Date.UTC(parts.year, month, Math.min(parts.day, last), 12);
    return valid(projected) ? displayDate.format(projected) : '';
  }
  function preview(planKey, data, nowMs = Date.now()) {
    const plan = applePlans.get(planKey);
    if (!plan || !valid(nowMs)) return '';
    if (data && (unavailable(data) || data.sandbox === true || data.environment?.toLowerCase?.() === 'sandbox')) return '';
    if (data?.active) {
      if (legacy(data) || data.store !== 'app_store' || data.gracePeriod || !applePlans.has(data.plan) ||
          data.plan === planKey || !valid(data.expiresAt) || data.expiresAt <= nowMs) return '';
      const end = expectedDate(data.expiresAt, plan.months);
      return end ? 'إذا تغيّرت الباقة عند التجديد، فموعد انتهاء الفترة الجديدة المتوقع هو ' + end : '';
    }
    const end = expectedDate(nowMs, plan.months);
    return end ? 'إذا اشتركت اليوم، فتاريخ انتهاء الفترة المتوقع هو ' + end : '';
  }
  // Repaint without polling once per day. Recheck entitlement when access actually expires.
  function nextUpdate(data, nowMs = Date.now()) {
    if (unavailable(data) || !data.active || !Number.isFinite(nowMs)) return null;
    const until = data.accessUntil ?? data.expiresAt;
    if (!valid(until) || until <= nowMs) return null;
    if (data.gracePeriod) return Math.ceil(Math.min(DAY, until - nowMs));
    if (!valid(data.expiresAt) || data.expiresAt <= nowMs) return null;
    const remaining = data.expiresAt - nowMs;
    return Math.ceil(Math.min(until - nowMs, remaining % DAY || DAY));
  }
  return Object.freeze({ summary, preview, nextUpdate });
})();
