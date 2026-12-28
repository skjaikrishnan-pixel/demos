// Team page demo. All bookings are samples and reset when the page reloads.
const $ = id => document.getElementById(id);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// The next five open days, starting tomorrow.
const days = [];
for (let i = 1; days.length < 5; i++) {
  const d = new Date(+now.date + i * 864e5);
  if (HOURS[d.getUTCDay()]) days.push({ d, shut: false });
}
const name = d => `${DAYS[d.getUTCDay()]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`;
const times = i => { const [a, b] = HOURS[days[i].d.getUTCDay()], t = []; for (let m = a; m < b; m += 30) t.push(m); return t; };

const jobs = [
  [0, 0, '2016 Harley-Davidson Softail', 'PA state inspection', 1],
  [0, 2, '2011 Honda Shadow', 'Tire mount and balance', 1],
  [0, 4, '2019 Triumph Bonneville', 'Complete tune service', 0],
  [1, 1, '2008 Yamaha V Star', 'Oil and filter change, PA state inspection', 0],
  [1, 3, '2021 Indian Scout', 'Routine maintenance', 1],
  [2, 0, '2005 Harley-Davidson Sportster', 'Repair', 0],
  [2, 2, '2014 Kawasaki Vulcan', 'PA state inspection', 1],
  [3, 1, '2017 Suzuki Boulevard', 'Tire mount and balance', 0],
  [4, 0, '2012 BMW R1200', 'Oil and filter change', 1],
].map(([day, slot, bike, work, state], i) => ({ day, time: times(day)[slot], bike, work, state, off: false, who: 'Sample customer ' + 'ABCDEFGHI'[i], phone: '(610) 555-01' + String(10 + i) }));
const STATES = ['New', 'Confirmed', 'In the shop', 'Ready for pickup', 'Picked up'];
const NEXT = ['Confirm', 'Bike is here', 'Work is done', 'Picked up'];
let sel = 0, moving = null;

function draw() {
  const live = i => jobs.filter(j => j.day === i && !j.off).length;
  $('tabs').innerHTML = days.map((x, i) => `<button type="button" data-day="${i}" aria-pressed="${i === sel}"><b>${DAYS[x.d.getUTCDay()].slice(0, 3)} ${MON[x.d.getUTCMonth()]} ${x.d.getUTCDate()}</b>${x.shut ? 'Closed, ' : ''}${live(i)} ${live(i) === 1 ? 'bike' : 'bikes'}</button>`).join('');
  const list = jobs.map((j, i) => ({ j, i })).filter(x => x.j.day === sel).sort((a, b) => a.j.time - b.j.time), day = days[sel];
  const fresh = list.filter(x => !x.j.off && x.j.state === 0).length, h = HOURS[day.d.getUTCDay()];
  $('day').innerHTML = `<div class="day-head"><div><h2>${name(day.d)}</h2><p>Open ${clock(h[0])} to ${clock(h[1])}. ${fresh ? `${fresh} new to confirm.` : 'Nothing new to confirm.'}</p></div>
    <div class="on-light"><button type="button" class="btn line small" data-shut>${day.shut ? 'Open this day again' : 'Close this day'}</button></div></div>
    ${day.shut ? `<p class="shut">Customers can't book this day now.${live(sel) ? ` ${live(sel)} ${live(sel) === 1 ? 'bike is' : 'bikes are'} still on it, so move or cancel ${live(sel) === 1 ? 'it' : 'them'}.` : ''}</p>` : ''}
    ${list.length ? `<ul class="jobs-day">${list.map(row).join('')}</ul>` : '<p>No drop-offs on this day.</p>'}`;
}
function row({ j, i }) {
  const act = j.off
    ? `<span class="state">Cancelled</span><button type="button" class="textbtn" data-off="${i}">Undo</button>`
    : `<span class="state${j.state ? '' : ' new'}">${STATES[j.state]}</span>${j.state < 4 ? `<button type="button" class="btn small" data-next="${i}">${NEXT[j.state]}</button>` : ''}${j.state < 2 ? `<button type="button" class="textbtn" data-move="${i}">Move</button><button type="button" class="textbtn" data-off="${i}">Cancel</button>` : ''}`;
  return `<li class="${j.off ? 'off' : ''}"><time>${clock(j.time)}</time><div><h3>${j.bike}</h3><p>${j.work}</p></div><p>${j.who}<br>${j.phone}</p><div class="do">${act}</div>${moving === i ? mover(j, i) : ''}</li>`;
}
function mover(j, i) {
  const open = days.map((x, n) => n).filter(n => !days[n].shut), at = open.includes(j.day) ? j.day : open[0];
  if (at === undefined) return '<p class="move">Every day shown is closed. Open one first.</p>';
  return `<div class="move"><div class="field"><label for="to-day">Move to</label><select id="to-day">${open.map(n => `<option value="${n}"${n === at ? ' selected' : ''}>${name(days[n].d)}</option>`).join('')}</select></div>
    <div class="field"><label for="to-time">Time</label><select id="to-time">${opts(at, j.time)}</select></div>
    <div class="do"><button type="button" class="btn small" data-save="${i}">Save</button><button type="button" class="textbtn" data-stop>Keep as is</button></div></div>`;
}
const opts = (n, t) => times(n).map(m => `<option value="${m}"${m === t ? ' selected' : ''}>${clock(m)}</option>`).join('');

document.addEventListener('change', e => { if (e.target.id === 'to-day') $('to-time').innerHTML = opts(+e.target.value, +$('to-time').value); });
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.day) { sel = +d.day; moving = null; }
  if ('shut' in d) days[sel].shut = !days[sel].shut;
  if (d.next) jobs[d.next].state++;
  if (d.off) { jobs[d.off].off = !jobs[d.off].off; moving = null; }
  if (d.move) moving = moving === +d.move ? null : +d.move;
  if ('stop' in d) moving = null;
  if (d.save) { Object.assign(jobs[d.save], { day: +$('to-day').value, time: +$('to-time').value }); sel = +$('to-day').value; moving = null; }
  const key = Object.keys(d)[0], val = d[key];
  const left = $('tabs').scrollLeft;
  draw();
  const on = document.querySelector('.days [aria-pressed=true]').getBoundingClientRect();
  $('tabs').scrollLeft = left;
  if (on.right - left > innerWidth || on.left - left < 0) $('tabs').scrollLeft = on.left - 20;
  // Keep keyboard focus where the person was.
  const back = document.querySelector(`[data-${key}${val ? `="${val}"` : ''}]`) || document.querySelector('.days [aria-pressed=true]');
  if (d.move && moving !== null) $('to-day')?.focus(); else back.focus({ preventScroll: true });
});
draw();
