/* Kings Room preview. Plain JS, no libraries. Nothing typed here leaves the browser. */
(() => {
'use strict';

/* ---------- facts from the shop's own site ---------- */
const WEEK = (mon) => [null, mon ? [9, 19] : null, [9, 19], [9, 19], [9, 19], [9, 19], [9, 14]]; // Sun..Sat
const SHOPS = {
  north:   { name: 'North',   area: 'Grand Rapids', street: '5300 Northland Dr NE', addr: '5300 Northland Dr NE, Grand Rapids, MI 49525', tel: '(616) 363-1316', hours: WEEK(true) },
  wyoming: { name: 'Wyoming', area: '36th St',      street: '821 36th St SW',       addr: '821 36th St SW, Wyoming, MI 49509',           tel: '(616) 532-0878', hours: WEEK(false) },
  south:   { name: 'South',   area: 'Caledonia',    street: '9028 N Rodgers Ct SE', addr: '9028 N Rodgers Ct SE, Caledonia, MI 49316',   tel: '(616) 891-7599', hours: WEEK(true) }
};
const SPECIAL = { '2026-12-31': [9, 16], '2027-01-01': null }; // holiday hours posted on their site
const STYLISTS = {
  sidney: ['Sidney', 'north'], chantel: ['Chantel', 'north'], teesah: ['Teesah', 'north'], traci: ['Traci', 'north'],
  deidre: ['Deidre', 'wyoming'], taylor: ['Taylor', 'wyoming'], holli: ['Holli', 'wyoming'], janice: ['Janice', 'wyoming'],
  mae: ['Mae', 'south'], trish: ['Trish', 'south'], jess: ['Jess', 'south'], karrie: ['Karrie', 'south'], elicia: ['Elicia', 'south'], ryleigh: ['Ryleigh', 'south'],
  andy: ['Andy', null], colleen: ['Colleen', null]
};
const SERVICES = [
  { id: 'regular', group: 'Hair',  name: "Regular Men's Haircut", price: 21, note: 'Includes shampoo, style, and neck super shaver.', addon: true },
  { id: 'service', group: 'Hair',  name: "Service Men's Haircut", price: 18, note: 'Military, police, and fire departments.', addon: true },
  { id: 'boys',    group: 'Hair',  name: "Boy's Cut",             price: 18, note: '10 years old and younger.', addon: true },
  { id: 'buzz',    group: 'Hair',  name: 'Buzz Cut',              price: 16, note: 'Same guard, whole head.', addon: true },
  { id: 'lineup',  group: 'Hair',  name: 'Line Up',               price: 10, note: 'Without a haircut.' },
  { id: 'camo',    group: 'Hair',  name: 'Camo Color',            price: 45 },
  { id: 'sculpt',  group: 'Beard', name: 'Beard, Free Hand Sculpted', price: 14 },
  { id: 'guard',   group: 'Beard', name: 'Beard, Same Guard',     price: 12 }
];
const ADDON = { name: 'Super Shaver', price: 4 };
const SLOT_MIN = 30; // demo slot length; the shop does not publish how long a cut takes

/* ---------- small helpers ---------- */
const main = document.getElementById('view');
const body = document.body;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const clock = (mins) => { const h = Math.floor(mins / 60), m = mins % 60; return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
const hourLabel = (h) => `${((h + 11) % 12) + 1}${h < 12 ? 'am' : 'pm'}`;
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const store = {
  get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* fine without it */ } }
};
const hoursFor = (loc, date) => { const k = ymd(date); return k in SPECIAL ? SPECIAL[k] : SHOPS[loc].hours[date.getDay()]; };

/* open slots: inside real hours, last one 30 min before close, some taken so it looks lived in */
function slotsFor(loc, barber, date) {
  const h = hoursFor(loc, date); if (!h) return [];
  const now = new Date(); const today = ymd(now) === ymd(date);
  const nowMin = now.getHours() * 60 + now.getMinutes() + 20;
  const out = [];
  for (let m = h[0] * 60; m <= h[1] * 60 - 30; m += SLOT_MIN) {
    if (today && m < nowMin) continue;
    const taken = hash(`${loc}|${barber}|${ymd(date)}|${m}`) % 100 < (barber === 'any' ? 22 : 40);
    out.push({ m, taken });
  }
  return out;
}
function daysFor(loc, barber) {
  const out = []; const d = new Date(); d.setHours(0, 0, 0, 0);
  for (let i = 0; i < 21 && out.length < 7; i++) {
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
    if (slotsFor(loc, barber, day).some((s) => !s.taken)) out.push(day);
  }
  return out;
}

/* ---------- home ---------- */
function initHome() {
  const now = new Date(); const mins = now.getHours() * 60 + now.getMinutes();
  document.querySelectorAll('[data-status]').forEach((el) => {
    const h = hoursFor(el.dataset.status, now);
    const open = h && mins >= h[0] * 60 && mins < h[1] * 60;
    el.textContent = open ? `Open till ${hourLabel(h[1])}` : 'Closed now';
    el.classList.toggle('open', !!open);
  });
  document.querySelectorAll('.visit tr[data-day]').forEach((tr) => tr.classList.toggle('today', Number(tr.dataset.day) === now.getDay()));
  pickTab(store.get('kr-shop') || 'north');
}
function pickTab(loc) {
  if (!SHOPS[loc]) loc = 'north';
  document.querySelectorAll('.tab[data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === loc)));
  document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== loc; });
}

/* ---------- booking ---------- */
const ORDER = ['loc', 'barber', 'svc', 'add', 'd', 't', 'done'];
const link = (p) => 'book.html' + (() => { const q = new URLSearchParams(); ORDER.forEach((k) => { if (p[k]) q.set(k, p[k]); }); const s = q.toString(); return s ? '?' + s : ''; })();
const who = (b) => (b === 'any' ? 'Any stylist' : STYLISTS[b][0]);
let icsUrl = null;

function readState() {
  const q = new URLSearchParams(location.search);
  const s = { loc: q.get('loc'), barber: q.get('barber'), svc: q.get('svc'), add: q.get('add'), d: q.get('d'), t: q.get('t'), done: q.get('done') };
  if (!SHOPS[s.loc]) s.loc = null;
  if (s.barber !== 'any' && !STYLISTS[s.barber]) s.barber = null;
  if (s.barber && s.barber !== 'any' && STYLISTS[s.barber][1]) s.loc = STYLISTS[s.barber][1];
  const svc = SERVICES.find((x) => x.id === s.svc); if (!svc) s.svc = null;
  if (!(svc && svc.addon && s.add === '1')) s.add = null;
  if (!s.loc || !s.barber || !s.svc) { s.d = s.t = s.done = null; if (!s.loc || !s.barber) s.svc = s.add = null; return s; }
  const days = daysFor(s.loc, s.barber).map(ymd);
  if (!days.includes(s.d)) s.d = s.t = s.done = null;
  if (s.d) {
    const ok = slotsFor(s.loc, s.barber, fromYmd(s.d)).find((x) => String(x.m) === s.t && !x.taken);
    if (!ok) s.t = s.done = null;
  }
  if (!s.t) s.done = null;
  return s;
}

function stepsBar(n) {
  const names = ['Who', 'What', 'When', 'You'];
  return `<ol class="steps" aria-label="Booking steps">${names.map((x, i) => `<li class="${i + 1 < n ? 'done' : i + 1 === n ? 'now' : ''}"${i + 1 === n ? ' aria-current="step"' : ''}>${x}</li>`).join('')}</ol>`;
}
function picked(s, upto) {
  const svc = SERVICES.find((x) => x.id === s.svc);
  const chips = [];
  chips.push(`<a href="${link({ loc: s.loc })}">${esc(who(s.barber))} at ${SHOPS[s.loc].name} <u>change</u></a>`);
  if (upto > 2 && svc) chips.push(`<a href="${link({ loc: s.loc, barber: s.barber })}">${esc(svc.name)}${s.add ? ' + ' + ADDON.name : ''} <u>change</u></a>`);
  if (upto > 3 && s.t) chips.push(`<a href="${link({ loc: s.loc, barber: s.barber, svc: s.svc, add: s.add, d: s.d })}">${whenShort(s)} <u>change</u></a>`);
  return `<div class="picked">${chips.join('')}</div>`;
}
const whenShort = (s) => { const d = fromYmd(s.d); return `${DOW[d.getDay()]} ${MON[d.getMonth()]} ${d.getDate()}, ${clock(Number(s.t))}`; };
const whenLong = (s) => { const d = fromYmd(s.d); return `${DOWL[d.getDay()]}, ${MONL[d.getMonth()]} ${d.getDate()}`; };
const shopCard = (loc, href, extra) => {
  const sh = SHOPS[loc]; const h = hoursFor(loc, new Date());
  return `<a class="choice" href="${href}"><b>${sh.name}</b><em>Pick ▸</em><small>${sh.addr}<br>${h ? `Today ${hourLabel(h[0])} to ${hourLabel(h[1])}` : 'Closed today'}${extra || ''}</small></a>`;
};

function renderBook() {
  const s = readState();
  const step = (!s.loc || !s.barber) ? 1 : !s.svc ? 2 : (!s.d || !s.t) ? 3 : !s.done ? 4 : 5;
  const demo = '<p class="demo">Demo: nothing is actually booked</p>';
  let h = '';

  if (step === 1) {
    h += demo + stepsBar(1);
    if (!s.loc) {
      const fl = s.barber && s.barber !== 'any';
      h += `<h1>Which shop?</h1><p class="lead">${fl ? esc(who(s.barber)) + ' moves between all three.' : 'Three shops, same cut.'}</p><div class="choices">`;
      Object.keys(SHOPS).forEach((loc) => { h += shopCard(loc, link({ loc, barber: s.barber })); });
      h += '</div>';
    } else {
      h += `<h1>Who's cutting?</h1><div class="tabs">${Object.keys(SHOPS).map((loc) => `<a class="tab${loc === s.loc ? ' on' : ''}" data-replace href="${link({ loc })}">${SHOPS[loc].name}<small>${SHOPS[loc].area}</small></a>`).join('')}</div><div class="choices">`;
      h += `<a class="choice" href="${link({ loc: s.loc, barber: 'any' })}"><b>Any stylist</b><em>Pick ▸</em><small>First open chair at ${SHOPS[s.loc].name}. Most times to choose from.</small></a>`;
      Object.keys(STYLISTS).forEach((id) => {
        const [name, home] = STYLISTS[id];
        if (home === s.loc) h += `<a class="choice" href="${link({ loc: s.loc, barber: id })}"><b>${name}</b><em>Pick ▸</em></a>`;
      });
      Object.keys(STYLISTS).forEach((id) => {
        const [name, home] = STYLISTS[id];
        if (!home) h += `<a class="choice" href="${link({ loc: s.loc, barber: id })}"><b>${name}</b><em>Pick ▸</em><small>Moves between shops.</small></a>`;
      });
      h += '</div>';
    }
  }

  if (step === 2) {
    h += demo + stepsBar(2) + `<h1>What are we doing?</h1>` + picked(s, 2) + '<div class="choices">';
    let group = '';
    SERVICES.forEach((v) => {
      if (v.group !== group) { group = v.group; h += `<p class="group-h">${group}</p>`; }
      h += `<a class="choice" href="${link({ loc: s.loc, barber: s.barber, svc: v.id })}"><b>${esc(v.name)}</b><span>$${v.price}</span>${v.note ? `<small>${esc(v.note)}</small>` : ''}</a>`;
    });
    h += '</div>';
  }

  if (step === 3) {
    const svc = SERVICES.find((x) => x.id === s.svc);
    const days = daysFor(s.loc, s.barber);
    const day = s.d ? fromYmd(s.d) : days[0];
    const base = { loc: s.loc, barber: s.barber, svc: s.svc, add: s.add };
    h += demo + stepsBar(3) + `<h1>Pick a time</h1>` + picked(s, 3);
    if (svc.addon) h += `<a class="addon${s.add ? ' on' : ''}" data-replace role="checkbox" aria-checked="${s.add ? 'true' : 'false'}" href="${link({ ...base, add: s.add ? null : '1', d: s.d })}"><i>${s.add ? '✓' : ''}</i>Add ${ADDON.name}<span>+$${ADDON.price}</span></a>`;
    if (!day) h += '<p class="lead">No open times in the next three weeks.</p>';
    else {
      h += `<div class="days" role="list">${days.map((d) => `<a role="listitem" class="day${ymd(d) === ymd(day) ? ' on' : ''}" data-replace href="${link({ ...base, d: ymd(d) })}"><small>${ymd(d) === ymd(new Date()) ? 'Today' : DOW[d.getDay()]}</small><b>${d.getDate()}</b><small>${MON[d.getMonth()]}</small></a>`).join('')}</div>`;
      const slots = slotsFor(s.loc, s.barber, day);
      [['Morning', 0, 720], ['Afternoon', 720, 1020], ['Evening', 1020, 1440]].forEach(([label, a, b]) => {
        const part = slots.filter((x) => x.m >= a && x.m < b); if (!part.length) return;
        h += `<p class="part">${label}</p><div class="slots">${part.map((x) => x.taken ? `<span class="slot taken" aria-hidden="true">${clock(x.m)}</span>` : `<a class="slot" href="${link({ ...base, d: ymd(day), t: String(x.m) })}">${clock(x.m)}</a>`).join('')}</div>`;
      });
      const hrs = hoursFor(s.loc, day);
      const sp = ymd(day) in SPECIAL;
      h += `<p class="fine">${SHOPS[s.loc].name} is open ${hourLabel(hrs[0])} to ${hourLabel(hrs[1])} ${sp ? 'this ' + DOWL[day.getDay()] + ' (holiday hours)' : 'on ' + DOWL[day.getDay()] + 's'}. Last haircut 30 min to close.</p>`;
    }
  }

  if (step === 4) {
    const svc = SERVICES.find((x) => x.id === s.svc); const total = svc.price + (s.add ? ADDON.price : 0);
    h += demo + stepsBar(4) + `<h1>Almost done</h1>` + picked(s, 4);
    h += `<form class="form" id="details" novalidate>
      <div class="field"><label for="bk-name">Your name</label><input id="bk-name" name="name" autocomplete="name" required value="${esc(store.get('kr-name') || '')}"></div>
      <div class="field"><label for="bk-phone">Mobile number</label><input id="bk-phone" name="tel" type="tel" inputmode="tel" autocomplete="tel" required placeholder="(616) 555-0123" value="${esc(store.get('kr-phone') || '')}"></div>
      <div class="pay"><i></i><div>Pay at the shop<small>$${total} due after your cut. No card needed to book.</small></div></div>
      <p class="err" id="bk-err" role="alert"></p>
      <button class="btn big" type="submit">Confirm booking</button>
      <p class="fine">Demo: nothing is actually booked, and nothing you type leaves this page.</p>
    </form>`;
  }

  if (step === 5) {
    const svc = SERVICES.find((x) => x.id === s.svc); const total = svc.price + (s.add ? ADDON.price : 0);
    const sh = SHOPS[s.loc]; const name = store.get('kr-name') || '';
    const withWho = s.barber === 'any' ? 'First open stylist' : STYLISTS[s.barber][0];
    const no = 'KR-' + (hash(JSON.stringify(s) + name).toString(36).toUpperCase() + '00000').slice(0, 5);
    const cal = calendar(s, svc, sh, withWho, total);
    h += `<div class="cheer"><h1>You're on the list</h1><p>${name ? esc(name.split(' ')[0]) + ', see' : 'See'} you ${whenLong(s)} at ${clock(Number(s.t))}.</p></div>
    <div class="ticket">
      <div class="t-top"><span>Admit one</span><span>★ Kings Room ★</span></div>
      <div class="t-main">
        <img class="stamp" src="badge.webp" alt="" width="74" height="74">
        <h2>${esc(svc.name)}${s.add ? '<br>+ ' + ADDON.name : ''}</h2>
        <p class="t-when">${whenLong(s)}<br>${clock(Number(s.t))}</p>
        <dl>
          <dt>With</dt><dd>${esc(withWho)}</dd>
          <dt>Where</dt><dd>Kings Room ${sh.name}<br>${sh.addr}</dd>
          ${name ? `<dt>Name</dt><dd>${esc(name)}</dd>` : ''}
          <dt>Pay</dt><dd>$${total} at the shop</dd>
        </dl>
      </div>
      <hr class="tear">
      <div class="t-stub"><span>No. ${no}</span><span class="bars" aria-hidden="true"></span></div>
    </div>
    <div class="cal">
      <p class="cal-h">Put it on your calendar</p>
      <a class="btn red" id="ics" href="${cal.ics}" download="kings-room-${s.d}.ics" type="text/calendar">Add to Apple Calendar</a>
      <a class="btn light" href="${cal.google}" target="_blank" rel="noopener">Add to Google Calendar</a>
      <p class="saved" id="saved" aria-live="polite"></p>
    </div>
    <div class="after">
      <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sh.addr)}" target="_blank" rel="noopener">Directions</a>
      <a href="book.html">Book another</a>
      <a href="index.html">Back to home</a>
    </div>
    <p class="fine">Demo: nothing is actually booked. The calendar buttons are real, so you can see how it lands on a phone.</p>`;
  }

  main.innerHTML = `<div class="book">${h}</div>`;
  document.title = step === 5 ? 'Booked (demo) · Kings Room Barbershop' : 'Book · Kings Room Barbershop (preview)';
}

/* real .ics file and Google Calendar link for the demo slot */
function calendar(s, svc, sh, withWho, total) {
  const d = fromYmd(s.d); const start = Number(s.t); const end = start + SLOT_MIN;
  const stamp = (m) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(Math.floor(m / 60))}${pad(m % 60)}00`;
  const title = `${svc.name} at Kings Room ${sh.name}`;
  const desc = `With: ${withWho}\nService: ${svc.name}${s.add ? ' + ' + ADDON.name : ''}\nPay at the shop: $${total}\nShop phone: ${sh.tel}\n\nDemo booking from a Beacon Solutions preview. Nothing is actually booked.`;
  const loc = `Kings Room Barbershop, ${sh.addr}`;
  const x = (t) => t.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const n = new Date();
  const utc = `${n.getUTCFullYear()}${pad(n.getUTCMonth() + 1)}${pad(n.getUTCDate())}T${pad(n.getUTCHours())}${pad(n.getUTCMinutes())}${pad(n.getUTCSeconds())}Z`;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Beacon Solutions//Barber Preview//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE', 'TZID:America/Detroit',
    'BEGIN:DAYLIGHT', 'DTSTART:19700308T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0400', 'TZNAME:EDT', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'DTSTART:19701101T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'TZOFFSETFROM:-0400', 'TZOFFSETTO:-0500', 'TZNAME:EST', 'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT', `UID:${hash(JSON.stringify(s))}-${s.d}-${s.t}@barber-preview.beacon`, `DTSTAMP:${utc}`,
    `DTSTART;TZID=America/Detroit:${stamp(start)}`, `DTEND;TZID=America/Detroit:${stamp(end)}`,
    `SUMMARY:${x(title)}`, `LOCATION:${x(loc)}`, `DESCRIPTION:${x(desc)}`, 'STATUS:CONFIRMED',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Haircut in 1 hour', 'TRIGGER:-PT1H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'
  ];
  if (icsUrl) URL.revokeObjectURL(icsUrl);
  const fold = (l) => { const out = []; while (l.length > 73) { out.push(l.slice(0, 73)); l = ' ' + l.slice(73); } out.push(l); return out.join('\r\n'); };
  icsUrl = URL.createObjectURL(new Blob([lines.map(fold).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
  const g = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(start)}/${stamp(end)}`, ctz: 'America/Detroit', details: desc, location: loc });
  return { ics: icsUrl, google: 'https://calendar.google.com/calendar/render?' + g.toString() };
}

/* ---------- moving between pages and steps without a reload ---------- */
const isBookPath = (p) => /book\.html$/.test(p);
const isHomePath = (p) => /(\/|index\.html)$/.test(p);
const dir = (p) => p.replace(/[^/]*$/, '');
const HOME_TITLE = 'Kings Room Barbershop (preview)';
let homeHTML = isBookPath(location.pathname) ? null : main.innerHTML;
const scrolls = {};
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

if (homeHTML === null) {
  fetch('index.html').then((r) => (r.ok ? r.text() : Promise.reject())).then((t) => {
    const v = new DOMParser().parseFromString(t, 'text/html').getElementById('view');
    if (v) homeHTML = v.innerHTML;
  }).catch(() => { /* links fall back to a normal page load */ });
}

function render(fresh) {
  const view = isBookPath(location.pathname) ? 'book' : 'home';
  if (view === 'home' && homeHTML === null) { location.reload(); return; }
  const changed = body.dataset.view !== view;
  const paint = () => {
    if (view === 'home') { if (changed) main.innerHTML = homeHTML; document.title = HOME_TITLE; initHome(); }
    else renderBook();
    body.dataset.view = view;
    document.getElementById('callsheet').hidden = true;
    if (fresh) {
      const target = location.hash && document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    } else window.scrollTo(0, scrolls[location.href] || 0);
  };
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (changed && document.startViewTransition && !calm) document.startViewTransition(paint); else paint();
}
function go(url, replace) {
  scrolls[location.href] = window.scrollY;
  const keep = replace ? window.scrollY : null;
  history[replace ? 'replaceState' : 'pushState']({}, '', url);
  render(true);
  if (keep !== null) window.scrollTo(0, keep);
}
window.addEventListener('popstate', () => render(false));

document.addEventListener('click', (e) => {
  const tab = e.target.closest('.tab[data-tab]');
  if (tab) { store.set('kr-shop', tab.dataset.tab); pickTab(tab.dataset.tab); return; }

  const callbtn = e.target.closest('#callbtn'); const sheet = document.getElementById('callsheet');
  if (callbtn) { sheet.hidden = !sheet.hidden; callbtn.setAttribute('aria-expanded', String(!sheet.hidden)); return; }
  if (!sheet.hidden && !e.target.closest('#callsheet')) sheet.hidden = true;

  const a = e.target.closest('a[href]');
  if (!a) return;
  if (a.id === 'ics') { const el = document.getElementById('saved'); if (el) el.textContent = 'Calendar file saved. Open it to add the appointment.'; return; }
  if (a.target || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  const u = new URL(a.href, location.href);
  if (!/^https?:$/.test(u.protocol) || u.origin !== location.origin || dir(u.pathname) !== dir(location.pathname)) return;
  const toBook = isBookPath(u.pathname), toHome = isHomePath(u.pathname);
  if (!toBook && !toHome) return;
  const onBook = isBookPath(location.pathname);
  if (toHome && !onBook) {            // already home: just move to the section
    e.preventDefault();
    const t = u.hash && document.getElementById(u.hash.slice(1));
    if (t) t.scrollIntoView(); else window.scrollTo(0, 0);
    return;
  }
  if (toHome && homeHTML === null) return; // not fetched yet: normal load
  e.preventDefault();
  go(u.pathname + u.search + u.hash, a.hasAttribute('data-replace'));
});

document.addEventListener('submit', (e) => {
  if (e.target.id !== 'details') return;
  e.preventDefault();
  const name = e.target.elements.name.value.trim(); const phone = e.target.elements.tel.value.trim();
  const err = document.getElementById('bk-err');
  if (name.length < 2) { err.textContent = 'Add your name so the stylist knows who to call.'; e.target.elements.name.focus(); return; }
  if (phone.replace(/\D/g, '').length < 10) { err.textContent = 'Add a 10 digit mobile number.'; e.target.elements.tel.focus(); return; }
  store.set('kr-name', name); store.set('kr-phone', phone);
  go(link({ ...readState(), done: '1' }));
});

/* first paint */
if (isBookPath(location.pathname)) { body.dataset.view = 'book'; renderBook(); } else initHome();
})();
