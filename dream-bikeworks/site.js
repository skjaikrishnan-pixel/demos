// Shop hours, in minutes after midnight, by weekday (0 is Sunday). Sunday and Monday are closed.
const HOURS = { 2: [510, 1050], 3: [510, 1050], 4: [510, 1050], 5: [510, 1050], 6: [540, 720] };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function clock(m) {
  if (m === 720) return 'noon';
  const h = Math.floor(m / 60);
  return (h % 12 || 12) + (m % 60 ? ':' + String(m % 60).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
}

// The time at the shop, whatever time zone the visitor is in.
function shopNow() {
  const p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
    .formatToParts(new Date()).forEach(x => { p[x.type] = +x.value; });
  const date = new Date(Date.UTC(p.year, p.month - 1, p.day));
  return { date, day: date.getUTCDay(), min: p.hour * 60 + p.minute };
}

function openStatus({ day, min }) {
  const today = HOURS[day];
  if (today && min >= today[0] && min < today[1]) return { open: true, text: `Open now until ${clock(today[1])}` };
  if (today && min < today[0]) return { open: false, text: `Opens today at ${clock(today[0])}` };
  let d = 1;
  while (!HOURS[(day + d) % 7]) d++;
  const next = (day + d) % 7;
  return { open: false, text: `Closed now. Opens ${d === 1 ? 'tomorrow' : DAYS[next]} at ${clock(HOURS[next][0])}` };
}

const now = shopNow(), state = openStatus(now);
document.querySelectorAll('[data-status]').forEach(el => {
  el.textContent = state.text;
  el.classList.toggle('open', state.open);
  el.hidden = false;
});
document.querySelectorAll('[data-hours] li').forEach(li => {
  if (li.dataset.days.split(',').includes(String(now.day))) {
    li.classList.add('today');
    if (!HOURS[now.day]) li.lastElementChild.textContent = 'Closed today';
  }
});

// On the home page the call and book bar waits until the hero buttons are out of view.
const bar = document.querySelector('.bar'), heroActions = document.querySelector('.hero .actions');
if (bar && heroActions && 'IntersectionObserver' in window) {
  bar.classList.add('away');
  new IntersectionObserver(([e]) => bar.classList.toggle('away', e.isIntersecting || e.boundingClientRect.top > 0)).observe(heroActions);
}
