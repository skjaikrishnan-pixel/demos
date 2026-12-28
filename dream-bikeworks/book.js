// Demo booking form. Nothing typed here is sent anywhere or saved.
const $ = id => document.getElementById(id);
const form = $('form'), steps = [...document.querySelectorAll('.step')];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = 864e5, SLOT = 30, WINDOW = 60;
const today = shopNow().date, last = new Date(+today + WINDOW * DAY);
const pick = { date: null, time: null };
let current = 0, month = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));

const long = d => `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
const works = () => [...form.querySelectorAll('input[type=checkbox]:checked')].map(x => x.value);
const bike = () => [$('year'), $('make'), $('model')].map(x => x.value.trim()).join(' ');

// Drop-off times for a day: every half hour while the shop is open, and never in the past.
function slots(d) {
  const h = HOURS[d.getUTCDay()], n = shopNow(), out = [];
  if (!h || d < n.date || d > last) return out;
  for (let m = h[0]; m < h[1]; m += SLOT) if (+d !== +n.date || m > n.min) out.push(m);
  return out;
}

function drawCalendar(focusDate) {
  const y = month.getUTCFullYear(), m = month.getUTCMonth();
  $('month').textContent = `${MONTHS[m]} ${y}`;
  $('prev').disabled = +month <= Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1);
  $('next').disabled = Date.UTC(y, m + 1, 1) > +last;
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  let html = '<tr>' + '<td></td>'.repeat(month.getUTCDay());
  for (let i = 1; i <= days; i++) {
    const d = new Date(Date.UTC(y, m, i)), w = d.getUTCDay(), ok = slots(d).length > 0;
    if (w === 0 && i > 1) html += '</tr><tr>';
    const why = ok ? '' : !HOURS[w] ? ', closed' : ', not available';
    html += `<td><button type="button" data-d="${+d}" aria-label="${long(d)}${why}" aria-pressed="${+d === pick.date}"${ok ? '' : ' disabled'}>${i}</button></td>`;
  }
  $('days').innerHTML = html + '</tr>';
  if (focusDate) $('days').querySelector(`[data-d="${focusDate}"]`)?.focus();
}

function drawTimes() {
  const box = $('times');
  if (!pick.date) { box.innerHTML = ''; $('times-title').textContent = 'Pick a day first'; return; }
  const d = new Date(pick.date);
  $('times-title').textContent = long(d);
  box.innerHTML = slots(d).map(m => `<label class="pick"><input type="radio" name="time" value="${m}"${m === pick.time ? ' checked' : ''}><span>${clock(m)}</span></label>`).join('');
}

function show(i, focus = true) {
  current = i;
  const sums = [
    () => works().join(', '),
    bike,
    () => pick.date && pick.time !== null ? `${long(new Date(pick.date))} at ${clock(pick.time)}` : '',
  ];
  steps.forEach((s, n) => {
    s.classList.toggle('now', n === i);
    s.classList.toggle('done', n < i);
    s.querySelector('.panel').hidden = n !== i;
    const sum = s.querySelector('.sum'), change = s.querySelector('.change');
    if (sum) { sum.hidden = n >= i; sum.textContent = n < i ? sums[n]() : ''; }
    if (change) change.hidden = n >= i;
  });
  if (focus) {
    const h = steps[i].querySelector('h2');
    h.focus({ preventScroll: true });
    steps[i].scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  }
}

function fail(errId, msg, input) {
  $(errId).textContent = msg;
  if (input) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', errId); }
  return input || true;
}
function clear(...ids) {
  ids.forEach(id => {
    $(id + '-err').textContent = '';
    const el = $(id);
    if (el) { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
  });
}

const checks = [
  () => { clear('work'); return works().length ? null : fail('work-err', 'Choose at least one kind of work.'); },
  () => {
    clear('make', 'model', 'year');
    const bad = [], y = $('year').value.trim(), max = today.getUTCFullYear() + 1;
    if (!$('make').value.trim()) bad.push(fail('make-err', 'Enter the make.', $('make')));
    if (!$('model').value.trim()) bad.push(fail('model-err', 'Enter the model.', $('model')));
    if (!/^\d{4}$/.test(y) || +y < 1900 || +y > max) bad.push(fail('year-err', `Enter a year from 1900 to ${max}.`, $('year')));
    return bad[0];
  },
  () => {
    clear('when');
    if (!pick.date) return fail('when-err', 'Pick a day. The shop is closed Sunday and Monday.');
    if (pick.time === null || !slots(new Date(pick.date)).includes(pick.time)) return fail('when-err', 'Pick a drop-off time.');
    return null;
  },
  () => {
    clear('name', 'phone');
    const bad = [], digits = $('phone').value.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    if (!$('name').value.trim()) bad.push(fail('name-err', 'Enter your name.', $('name')));
    if (digits.length !== 10) bad.push(fail('phone-err', 'Enter a 10-digit phone number.', $('phone')));
    return bad[0];
  },
];

form.addEventListener('submit', e => {
  e.preventDefault();
  const bad = checks[current]();
  if (bad) { if (bad.focus) bad.focus(); return; }
  if (current < 3) return show(current + 1);
  // Check every step again in case the page sat open and a time has passed.
  for (let i = 0; i < 4; i++) if (checks[i]()) { show(i); drawCalendar(); drawTimes(); checks[i](); return; }
  finish();
});
steps.forEach((s, i) => s.querySelector('.change')?.addEventListener('click', () => show(i)));
form.addEventListener('input', e => { if (e.target.id && $(e.target.id + '-err')) clear(e.target.id); });
$('work').addEventListener('change', () => clear('work'));
$('prev').addEventListener('click', () => { month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1)); drawCalendar(); });
$('next').addEventListener('click', () => { month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1)); drawCalendar(); });
$('days').addEventListener('click', e => {
  const b = e.target.closest('button[data-d]');
  if (!b || b.disabled) return;
  pick.date = +b.dataset.d; pick.time = null;
  clear('when'); drawCalendar(pick.date); drawTimes();
});
$('times').addEventListener('change', e => { pick.time = +e.target.value; clear('when'); });

function finish() {
  const d = new Date(pick.date), li = (...t) => t.map(x => { const el = document.createElement('li'), s = document.createElement('span'); s.textContent = x; el.append(s); return el; });
  $('done-title').textContent = `You're booked for ${long(d)} at ${clock(pick.time)}`;
  $('done-list').replaceChildren(...li(bike(), works().length > 1 ? `${works().length} jobs` : works()[0], $('name').value.trim()));
  $('done-work').textContent = works().length > 1 ? 'Work: ' + works().join(', ') + '.' : '';
  form.reset();
  $('booking').hidden = true;
  $('done').hidden = false;
  scrollTo(0, 0);
  $('done-title').focus();
}
$('again').addEventListener('click', () => {
  pick.date = pick.time = null;
  $('done').hidden = true;
  $('booking').hidden = false;
  drawCalendar(); drawTimes(); show(0, false);
  scrollTo(0, 0);
  $('page-title').focus();
});

// A "Book" link on the services page can arrive with the work already ticked.
const want = new URLSearchParams(location.search).get('work');
const box = want && [...form.querySelectorAll('input[type=checkbox]')].find(x => x.dataset.id === want);
if (box) box.checked = true;
drawCalendar(); drawTimes(); show(0, false);
