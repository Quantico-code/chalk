(() => {
  'use strict';
  const RELEASE = Date.parse('2026-12-18T08:00:00Z'); // Dec 18, 2026, 12:00 AM Pacific (PST)
  const LAUNCH_URL = 'https://quantico-code.github.io/chalk/launch/';
  const PH_URL = 'https://www.producthunt.com/products/chalk-ef0b7d1a-7951-4e01-b553-12b2efce18c5?launch=chalk-10'; // Product Hunt launch page, scheduled for Dec 18, 2026.
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

  const header = $('.site-head');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Countdown and automatic live state.
  const units = { days: $$('[data-unit="days"]'), hours: $$('[data-unit="hours"]'), minutes: $$('[data-unit="minutes"]'), seconds: $$('[data-unit="seconds"]') };
  let live = null;
  function tick() {
    const now = Date.now();
    const isLive = now >= RELEASE;
    const left = Math.max(0, RELEASE - now);
    const values = {
      days: Math.floor(left / 86400000),
      hours: Math.floor(left / 3600000) % 24,
      minutes: Math.floor(left / 60000) % 60,
      seconds: Math.floor(left / 1000) % 60,
    };
    for (const key of Object.keys(values)) {
      const text = String(values[key]).padStart(2, '0');
      for (const el of units[key]) if (el.textContent !== text) el.textContent = text;
    }
    if (isLive !== live) {
      live = isLive;
      document.body.classList.toggle('is-live', isLive);
      for (const el of $$('[data-before]')) el.hidden = isLive;
      for (const el of $$('[data-after]')) el.hidden = !isLive;
    }
  }
  tick();
  window.setInterval(tick, 1000);

  if (PH_URL) {
    for (const el of $$('[data-ph-link]')) { el.href = PH_URL; el.hidden = false; }
  }

  let toastTimer;
  const toastEl = $('.toast');
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  // Calendar download for launch day.
  function downloadCalendar() {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Chalk//Launch//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:chalk-launch-20261218@quantico-code.github.io',
      'DTSTAMP:' + stamp, 'DTSTART:20261218T080000Z', 'DTEND:20261218T090000Z',
      'SUMMARY:Chalk launches on Product Hunt',
      'DESCRIPTION:Try Chalk: https://quantico-code.github.io/chalk/ — Launch page: ' + LAUNCH_URL,
      'URL:' + LAUNCH_URL,
      'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:Chalk launch day', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chalk-launch-dec-18.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Calendar file downloaded. See you on December 18.');
  }
  for (const b of $$('[data-calendar]')) b.addEventListener('click', downloadCalendar);

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }
  for (const b of $$('[data-copy]')) b.addEventListener('click', async () => {
    try {
      const ok = await copyText(LAUNCH_URL);
      toast(ok ? 'Launch link copied. Thanks for sharing!' : 'Copy this link: ' + LAUNCH_URL);
    } catch (e) {
      toast('Copy this link: ' + LAUNCH_URL);
    }
  });

  // Flashcard demo.
  const front = $('[data-demo-front]');
  const back = $('[data-demo-back]');
  if (front && back) {
    const flipToBack = $('[data-demo-flip]', front);
    const flipToFront = $('[data-demo-back-flip]', back);
    const easier = $('[data-demo-easier]', back);
    const panel = $('[data-demo-easier-panel]', back);
    flipToBack.addEventListener('click', () => {
      front.hidden = true;
      back.hidden = false;
      flipToBack.setAttribute('aria-expanded', 'true');
      flipToFront.focus({ preventScroll: true });
    });
    flipToFront.addEventListener('click', () => {
      back.hidden = true;
      front.hidden = false;
      flipToBack.setAttribute('aria-expanded', 'false');
      easier.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      easier.textContent = 'Explain simpler';
      flipToBack.focus({ preventScroll: true });
    });
    easier.addEventListener('click', () => {
      const open = panel.hidden;
      panel.hidden = !open;
      easier.setAttribute('aria-expanded', String(open));
      easier.textContent = open ? 'Hide simpler explanation' : 'Explain simpler';
    });
  }

  // Reveal on scroll.
  const reveals = $$('.reveal');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    for (const el of reveals) el.classList.add('in');
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    for (const el of reveals) io.observe(el);
  }

  // Subtle pointer parallax on the hero illustration.
  const art = $('.art-stage');
  if (art && window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced) {
    const artWrap = art.closest('.hero-art') || art;
    artWrap.addEventListener('pointermove', (event) => {
      const r = art.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width - 0.5;
      const y = (event.clientY - r.top) / r.height - 0.5;
      art.style.transform = `translate3d(${(x * 10).toFixed(1)}px, ${(y * 8).toFixed(1)}px, 0)`;
    });
    artWrap.addEventListener('pointerleave', () => { art.style.transform = ''; });
  }
})();
