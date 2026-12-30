/* The Edge preview. Plain JS, no libraries. Nothing typed here leaves the browser. */
(() => {
'use strict';

/* ---------- facts ---------- */
const ADDR = '49 E Bridge St NE, Rockford, MI 49341', TEL = '(616) 433-9093';
const HOURS = [null, [8, 20], [8, 20], [8, 20], [8, 20], [8, 16], [8, 14]]; // Sun..Sat
const SPECIAL = { '2026-12-31': [8, 14], '2027-01-01': null, '2027-01-02': null }; // posted by the shop
const PEOPLE = { kam: 'Kam', chris: 'Chris', shannon: 'Shannon', mandy: 'Mandy', serena: 'Serena' };
/* shifts the shop posted on Facebook on 2026-12-27 */
const POSTED = {
  '2026-12-29': { kam: [8, 16], chris: [10, 18], shannon: [10, 20], mandy: [12, 20], serena: [14, 20] },
  '2026-12-30': { mandy: [8, 16], shannon: [9, 19], chris: [12, 20], serena: [14, 20] },
  '2026-12-31': { mandy: [8, 14], shannon: [8, 14], serena: [10, 14] }
};
/* any other week is a SAMPLE: Mon to Wed copy their late December posts, Thu to Sat are made up to fit shop hours */
const SAMPLE = [{},
  { kam: [8, 17], chris: [10, 18], shannon: [11, 19], mandy: [10, 20], serena: [14, 20] },
  { kam: [8, 16], chris: [10, 18], shannon: [10, 20], mandy: [12, 20], serena: [14, 20] },
  { mandy: [8, 16], shannon: [9, 19], chris: [12, 20], serena: [14, 20] },
  { kam: [8, 16], chris: [10, 18], mandy: [12, 20], serena: [14, 20] },
  { kam: [8, 16], shannon: [8, 16], chris: [10, 16] },
  { mandy: [8, 14], shannon: [8, 14], serena: [10, 14] }];
const SERVICES = [
  { id: 'haircut', name: 'Haircut', note: 'Fades, tapers, flat tops and classics.', addon: true },
  { id: 'beard', name: 'Beard trim', note: 'Shape-up or full trim.' }
];
const ADDON = 'Eyebrow trim';
const SLOT = 30; // demo slot length; the shop does not publish how long a cut takes

/* ---------- helpers ---------- */
const main = document.getElementById('view'), body = document.body, $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const h12 = (h) => ((h + 11) % 12) + 1;
const ap = (h) => h12(h) + (h < 12 ? 'am' : 'pm');
const range = (r) => `${h12(r[0])} to ${h12(r[1])}`;
const clock = (m) => `${h12(Math.floor(m / 60))}:${pad(m % 60)} ${m < 720 ? 'AM' : 'PM'}`;
const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const mem = {
  get(k) { try { return sessionStorage.getItem('edge-' + k) || ''; } catch (e) { return ''; } },
  set(k, v) { try { sessionStorage.setItem('edge-' + k, v); } catch (e) { /* fine without it */ } }
};
const hoursFor = (d) => { const k = ymd(d); return k in SPECIAL ? SPECIAL[k] : HOURS[d.getDay()]; };
const shifts = (d) => (hoursFor(d) ? POSTED[ymd(d)] || SAMPLE[d.getDay()] : {});
const isToday = (d) => ymd(d) === ymd(new Date());
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const plus = (i) => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate() + i); };
const gone = (d, r) => isToday(d) && nowMin() >= r[1] * 60;
const dayName = (d) => (isToday(d) ? 'Today' : ymd(d) === ymd(plus(1)) ? 'Tomorrow' : DAY[d.getDay()]);
const shortDate = (d) => `${MON[d.getMonth()].slice(0, 3)} ${d.getDate()}`;

/* open slots sit inside the barber's shift; some are taken so it looks lived in */
function slotsFor(who, d) {
  const sh = shifts(d), out = {};
  for (const p of who === 'any' ? Object.keys(sh) : [who]) {
    if (!sh[p]) continue;
    for (let m = sh[p][0] * 60; m <= sh[p][1] * 60 - SLOT; m += SLOT) {
      if (isToday(d) && m < nowMin() + 15) continue;
      const free = hash(`${p}|${ymd(d)}|${m}`) % 100 >= 45;
      out[m] = out[m] || free;
    }
  }
  return Object.keys(out).map(Number).sort((a, b) => a - b).map((m) => ({ m, free: out[m] }));
}
const daysFor = (who) => Array.from({ length: 14 }, (_, i) => plus(i)).filter((d) => slotsFor(who, d).some((s) => s.free)).slice(0, 7);

/* ---------- home ---------- */
const link = (p) => { const q = new URLSearchParams(); ['barber', 'svc', 'add', 'd', 't', 'done'].forEach((k) => p[k] && q.set(k, p[k])); const s = String(q); return 'book.html' + (s ? '?' + s : ''); };
const openDays = () => Array.from({ length: 14 }, (_, i) => plus(i)).filter((d) => hoursFor(d) && !gone(d, hoursFor(d))).slice(0, 3);
const nextIn = (p, after) => Array.from({ length: 14 }, (_, i) => plus(i)).find((d) => (!after || ymd(d) > after) && shifts(d)[p] && !gone(d, shifts(d)[p]));

function board(pick) {
  const days = openDays(), d = days.find((x) => ymd(x) === pick) || days[0], sh = shifts(d), key = ymd(d);
  $('tabs').innerHTML = days.map((x) => `<button class="tab" type="button" data-day="${ymd(x)}" aria-pressed="${x === d}">${dayName(x)}<small>${shortDate(x)}</small></button>`).join('');
  const inn = Object.keys(PEOPLE).filter((p) => sh[p] && !gone(d, sh[p])).sort((a, b) => sh[a][0] - sh[b][0]);
  const out = Object.keys(PEOPLE).filter((p) => !inn.includes(p));
  $('rows').innerHTML = inn.map((p) => `<a class="row" href="${link({ barber: p, d: key })}"><span><b>${PEOPLE[p]}</b><small>In ${range(sh[p])}</small></span><i>Book</i></a>`).join('')
    + out.map((p) => { const n = nextIn(p, key); return `<a class="row off" href="${link({ barber: p })}"><span><b>${PEOPLE[p]}</b><small>${n ? `Next in ${DAY[n.getDay()]}, ${shortDate(n)}` : 'Off this week'}</small></span><i>Book</i></a>`; }).join('');
  const notes = [];
  if (key === '2026-12-31') notes.push("Closing at 2pm for New Year's Eve.");
  if (days.some((x) => !POSTED[ymd(x)]) || out.some((p) => { const n = nextIn(p, key); return n && !POSTED[ymd(n)]; })) notes.push(`Shifts ${POSTED[key] ? 'after Jan 2 ' : ''}are samples for this preview.`);
  $('rownote').textContent = notes.join(' ');
}
function initHome() {
  board(mem.get('day'));
  const h = hoursFor(new Date()), t = nowMin(), nx = openDays()[0];
  $('status').textContent = h && t >= h[0] * 60 && t < h[1] * 60 ? `Open till ${ap(h[1])}` : `Opens ${isToday(nx) ? 'today' : ymd(nx) === ymd(plus(1)) ? 'tomorrow' : DAY[nx.getDay()]} at ${ap(hoursFor(nx)[0])}`;
  document.querySelectorAll('[data-next]').forEach((el) => {
    const p = el.dataset.next, n = nextIn(p); if (!n) return;
    el.innerHTML = `${isToday(n) ? 'In today' : `Next in ${dayName(n) === 'Tomorrow' ? 'tomorrow' : DAY[n.getDay()] + ', ' + shortDate(n)}`}, <span class="nb">${range(shifts(n)[p])}</span>`;
  });
  document.querySelectorAll('tr[data-day]').forEach((r) => r.classList.toggle('today', +r.dataset.day === new Date().getDay()));
  if (ymd(new Date()) <= '2027-01-02') $('holiday').textContent = 'Holiday hours: Dec 31, 8am to 2pm. Closed Jan 1 and 2.';
}

/* ---------- booking ---------- */
const whoName = (b) => (b === 'any' ? 'First open barber' : PEOPLE[b]);
const svcOf = (s) => SERVICES.find((v) => v.id === s.svc);
const svcName = (s) => svcOf(s).name + (s.add ? ' + ' + ADDON.toLowerCase() : '');
const longDay = (s) => { const d = fromYmd(s.d); return `${DAY[d.getDay()]}, ${MON[d.getMonth()]} ${d.getDate()}`; };

function readState() {
  const q = new URLSearchParams(location.search), s = {};
  ['barber', 'svc', 'add', 'd', 't', 'done'].forEach((k) => { s[k] = q.get(k); });
  if (s.barber !== 'any' && !Object.hasOwn(PEOPLE, s.barber || '')) s.barber = null;
  if (!svcOf(s)) s.svc = null;
  if (!s.svc || !svcOf(s).addon) s.add = null;
  if (!s.barber || !/^\d{4}-\d\d-\d\d$/.test(s.d || '') || !daysFor(s.barber).some((d) => ymd(d) === s.d)) s.d = null;
  if (!s.svc || !s.d || !slotsFor(s.barber, fromYmd(s.d)).some((x) => x.free && String(x.m) === s.t)) s.t = null;
  if (!s.t) s.done = null;
  return s;
}
const steps = (n) => `<p class="demo">Demo: nothing is actually booked</p><ol class="steps" aria-label="Booking steps">${['Who', 'What', 'When', 'You'].map((x, i) => `<li class="${i + 1 < n ? 'done' : i + 1 === n ? 'now' : ''}"${i + 1 === n ? ' aria-current="step"' : ''}>${x}</li>`).join('')}</ol>`;
function picked(s, n) {
  const c = [[link({ d: s.d }), whoName(s.barber)]];
  if (n > 2) c.push([link({ barber: s.barber, d: s.d }), svcName(s)]);
  if (n > 3) c.push([link({ ...s, t: null, done: null }), `${DAY[fromYmd(s.d).getDay()].slice(0, 3)} ${shortDate(fromYmd(s.d))}, ${clock(+s.t)}`]);
  return `<div class="picked">${c.map(([u, t]) => `<a href="${u}">${t} <u>change</u></a>`).join('')}</div>`;
}
const row = (href, name, note, act) => `<a class="row" href="${href}"><span><b>${name}</b>${note ? `<small>${note}</small>` : ''}</span><i>${act}</i></a>`;

function renderBook() {
  const s = readState(), step = !s.barber ? 1 : !s.svc ? 2 : !s.t ? 3 : !s.done ? 4 : 5;
  let h = step < 5 ? steps(step) : '';
  if (step === 1) {
    h += `<h1>Who's cutting?</h1><div class="rows">${row(link({ barber: 'any' }), 'First open barber', 'Most times to choose from', 'Pick')}${Object.keys(PEOPLE).map((p) => { const n = nextIn(p); return row(link({ barber: p }), PEOPLE[p], n ? `${isToday(n) ? 'In today' : `Next in ${DAY[n.getDay()]}, ${shortDate(n)}`}` : '', 'Pick'); }).join('')}</div>`;
  }
  if (step === 2) {
    h += `<h1>What do you need?</h1>${picked(s, 2)}<div class="rows">${SERVICES.map((v) => row(link({ barber: s.barber, d: s.d, svc: v.id }), v.name, v.note, 'Pick')).join('')}
      <a class="row off" href="tel:+16164339093"><span><b>Straight razor</b><small>Set up by phone: ${TEL}</small></span><i>Call</i></a></div>`;
  }
  if (step === 3) {
    const days = daysFor(s.barber), day = s.d ? fromYmd(s.d) : days[0], base = { barber: s.barber, svc: s.svc, add: s.add };
    h += `<h1>Pick a time</h1>${picked(s, 3)}`;
    if (svcOf(s).addon) h += `<a class="add${s.add ? ' on' : ''}" data-replace role="checkbox" aria-checked="${!!s.add}" href="${link({ ...base, add: s.add ? null : '1', d: day && ymd(day) })}"><i>${s.add ? '✓' : ''}</i>Add an eyebrow trim</a>`;
    if (day) {
      h += `<div class="days">${days.map((d) => `<a class="day${ymd(d) === ymd(day) ? ' on' : ''}" data-replace href="${link({ ...base, d: ymd(d) })}">${isToday(d) ? 'Today' : DAY[d.getDay()].slice(0, 3)}<b>${d.getDate()}</b>${MON[d.getMonth()].slice(0, 3)}</a>`).join('')}</div>`;
      const all = slotsFor(s.barber, day);
      [['Morning', 0, 720], ['Afternoon', 720, 1020], ['Evening', 1020, 1440]].forEach(([n, a, b]) => {
        const part = all.filter((x) => x.m >= a && x.m < b); if (!part.length) return;
        h += `<p class="part">${n}</p><div class="slots">${part.map((x) => (x.free ? `<a class="slot" href="${link({ ...base, d: ymd(day), t: String(x.m) })}">${clock(x.m)}</a>` : `<span class="slot taken" aria-hidden="true">${clock(x.m)}</span>`)).join('')}</div>`;
      });
      h += `<p class="fine">Open times here are made up for the demo.</p>`;
    } else h += '<p class="lead">No open times in the next two weeks.</p>';
  }
  if (step === 4) {
    h += `<h1>Almost done</h1>${picked(s, 4)}<form id="details" novalidate>
      <div><label for="bk-name">Your name</label><input id="bk-name" name="name" autocomplete="name" value="${esc(mem.get('name'))}"></div>
      <div><label for="bk-phone">Mobile number</label><input id="bk-phone" name="tel" type="tel" autocomplete="tel" placeholder="(616) 555-0123" value="${esc(mem.get('phone'))}"></div>
      <div class="pay"><i></i><div>Pay at the shop<small>No card needed to book.</small></div></div>
      <p class="err" id="bk-err" role="alert"></p>
      <button class="btn big" type="submit">Confirm booking</button>
      <p class="fine">Nothing you type leaves this page.</p></form>`;
  }
  if (step === 5) {
    const name = mem.get('name'), cal = calendar(s);
    h += `<div class="ok"><h1>You're in.</h1><p class="lead">${name ? esc(name.split(' ')[0]) + ', see' : 'See'} you ${isToday(fromYmd(s.d)) ? 'today' : 'on ' + DAY[fromYmd(s.d).getDay()]}.</p></div>
      <div class="sign tick"><span class="the">THE</span><span class="edge" aria-label="Edge">EDGE</span><span class="shop">BARBER SHOP</span>
        <p class="when">${longDay(s)}<br>${clock(+s.t)}</p>
        <dl><dt>With</dt><dd>${whoName(s.barber)}</dd><dt>For</dt><dd>${svcName(s)}</dd><dt>Where</dt><dd>${ADDR}</dd><dt>Pay</dt><dd>At the shop</dd></dl></div>
      <div class="cal"><h2>Put it on your calendar</h2>
        <a class="btn big white" id="ics" href="${cal.ics}" download="the-edge-${s.d}.ics" type="text/calendar">Add to Apple Calendar</a>
        <a class="btn big alt" id="gcal" href="${cal.google}" target="_blank" rel="noopener">Add to Google Calendar</a>
        <p class="saved" id="saved" aria-live="polite"></p></div>
      <div class="after"><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('The Edge Barber Shop ' + ADDR)}" target="_blank" rel="noopener">Directions</a><a href="book.html">Book another</a><a href="index.html">Back to home</a></div>
      <p class="fine">Demo: nothing is actually booked. The calendar buttons are real, so you can see how it lands on your phone.</p>`;
  }
  main.innerHTML = `<div class="book">${h}</div>`;
  document.title = `${step === 5 ? 'Booked (demo)' : 'Book'} · The Edge Barber Shop (preview)`;
}

/* a real .ics file and Google Calendar link for the demo slot */
let icsUrl = null;
function calendar(s) {
  const at = (m) => `${s.d.replace(/-/g, '')}T${pad(Math.floor(m / 60))}${pad(m % 60)}00`, a = at(+s.t), b = at(+s.t + SLOT);
  const title = `${svcOf(s).name} at The Edge`, loc = `The Edge Barber Shop, ${ADDR}`;
  const desc = `With: ${whoName(s.barber)}\nService: ${svcName(s)}\nPay at the shop\nShop phone: ${TEL}\n\nDemo booking from a Beacon Solutions preview. Nothing is actually booked.`;
  const x = (t) => t.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = (l) => { let o = ''; while (l.length > 73) { o += l.slice(0, 73) + '\r\n '; l = l.slice(73); } return o + l; };
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Beacon Solutions//Barber Preview//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE', 'TZID:America/Detroit',
    'BEGIN:DAYLIGHT', 'DTSTART:20070311T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0400', 'TZNAME:EDT', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'DTSTART:20071104T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'TZOFFSETFROM:-0400', 'TZOFFSETTO:-0500', 'TZNAME:EST', 'END:STANDARD', 'END:VTIMEZONE',
    'BEGIN:VEVENT', `UID:edge-${hash(JSON.stringify(s))}@barber-preview.beacon`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;TZID=America/Detroit:${a}`, `DTEND;TZID=America/Detroit:${b}`, `SUMMARY:${x(title)}`, `LOCATION:${x(loc)}`, `DESCRIPTION:${x(desc)}`, 'STATUS:CONFIRMED',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Haircut in 1 hour', 'TRIGGER:-PT1H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  if (icsUrl) URL.revokeObjectURL(icsUrl);
  icsUrl = URL.createObjectURL(new Blob([lines.map(fold).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
  return { ics: icsUrl, google: 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${a}/${b}`, ctz: 'America/Detroit', details: desc, location: loc }) };
}

/* ---------- moving between pages and steps without a reload ---------- */
const isBook = (p) => /book\.html$/.test(p), isHome = (p) => /(\/|index\.html)$/.test(p), dir = (p) => p.replace(/[^/]*$/, '');
let homeHTML = isBook(location.pathname) ? null : main.innerHTML;
const scrolls = {};
history.scrollRestoration = 'manual';
if (homeHTML === null) fetch('index.html').then((r) => (r.ok ? r.text() : Promise.reject())).then((t) => {
  const v = new DOMParser().parseFromString(t, 'text/html').getElementById('view'); if (v) homeHTML = v.innerHTML;
}).catch(() => { /* links fall back to a normal page load */ });

function render(fresh) {
  const view = isBook(location.pathname) ? 'book' : 'home';
  if (view === 'home' && homeHTML === null) { location.reload(); return; }
  const changed = body.dataset.view !== view;
  const paint = () => {
    if (view === 'home') { if (changed) main.innerHTML = homeHTML; document.title = 'The Edge Barber Shop (preview)'; initHome(); } else renderBook();
    body.dataset.view = view;
    const t = fresh && location.hash && $(location.hash.slice(1));
    if (t) t.scrollIntoView(); else window.scrollTo({ top: fresh ? 0 : scrolls[location.href] || 0, behavior: 'instant' });
  };
  if (changed && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(paint); else paint();
}
function go(url, replace) {
  const y = window.scrollY; scrolls[location.href] = y;
  history[replace ? 'replaceState' : 'pushState']({}, '', url);
  render(true);
  if (replace) window.scrollTo({ top: y, behavior: 'instant' });
}
window.addEventListener('popstate', () => render(false));
document.addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (tab) { mem.set('day', tab.dataset.day); board(tab.dataset.day); document.querySelector('.tab[aria-pressed=true]').focus(); return; }
  const a = e.target.closest('a[href]'); if (!a) return;
  if (a.id === 'ics') { $('saved').textContent = 'Calendar file saved. Open it to add the appointment.'; return; }
  if (a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || dir(u.pathname) !== dir(location.pathname) || !(isBook(u.pathname) || isHome(u.pathname))) return;
  if (isHome(u.pathname) && !isBook(location.pathname)) { e.preventDefault(); const t = u.hash && $(u.hash.slice(1)); if (t) t.scrollIntoView(); else window.scrollTo(0, 0); return; }
  if (isHome(u.pathname) && homeHTML === null) return;
  e.preventDefault(); go(u.href, a.hasAttribute('data-replace'));
});
document.addEventListener('input', () => { if ($('bk-err')) $('bk-err').textContent = ''; });
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'details') return; e.preventDefault();
  const n = $('bk-name'), p = $('bk-phone'), err = $('bk-err');
  if (n.value.trim().length < 2) { err.textContent = 'Add your name.'; n.focus(); return; }
  if (p.value.replace(/\D/g, '').length < 10) { err.textContent = 'Add a 10 digit mobile number.'; p.focus(); return; }
  mem.set('name', n.value.trim()); mem.set('phone', p.value.trim());
  go(link({ ...readState(), done: '1' }));
});
if (isBook(location.pathname)) renderBook(); else initHome();
})();
