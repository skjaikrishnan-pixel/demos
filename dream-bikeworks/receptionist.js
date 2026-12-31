// The chat window. In the Claude preview it asks Claude directly; on a real site it asks data-endpoint.
// Shop facts live in receptionist.json. With neither Claude nor an endpoint there, no chat button is shown.
(async ({ endpoint = '', shop: id = '' }) => {
  const brain = globalThis.RECEPTIONIST;
  if (!endpoint && !globalThis.claude?.use) return;
  const shop = await fetch('receptionist.json').then(r => r.ok ? r.json() : null).catch(() => null);
  if (!shop) return;
  const KEY = 'receptionist-' + shop.name;
  const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const X = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M17 3 3 17" stroke="currentColor" stroke-width="2.5"/></svg>';
  let talk = [], busy = false;
  try { talk = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch {}

  const opener = make('button', { type: 'button', className: 'rc-open', textContent: 'Ask us anything' });
  const log = make('div', { className: 'rc-log' }), start = make('div', { className: 'rc-start' });
  log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite'); log.tabIndex = 0;
  const box = make('input', { id: 'rc-text', type: 'text', maxLength: 500, placeholder: 'Type a question', autocomplete: 'off', enterKeyHint: 'send' });
  box.setAttribute('aria-label', 'Your question');
  const send = make('button', { type: 'submit', textContent: 'Send' });
  const form = make('form', {}, box, send), close = make('button', { type: 'button', innerHTML: X });
  close.setAttribute('aria-label', 'Close chat');
  const panel = make('section', { className: 'rc', hidden: true },
    make('header', {}, make('div', {}, make('h2', { textContent: shop.name }), make('p', { textContent: 'AI assistant, answers day and night' })), close), log, start, form);
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', `Chat with ${shop.name}`);
  document.body.append(opener, panel);

  // On phones the floating button would sit on top of the hero buttons, so there it joins them instead.
  const hero = document.querySelector('.hero .actions');
  const inline = hero && make('button', { type: 'button', className: 'btn rc-inline', textContent: 'Ask us', onclick: () => toggle(true, inline) });
  if (hero) {
    hero.classList.add('rc-hero');
    hero.firstElementChild.after(inline);
    new IntersectionObserver(([e]) => opener.classList.toggle('rc-away', e.isIntersecting || e.boundingClientRect.top > 0)).observe(hero);
  }

  const down = () => { log.scrollTop = log.scrollHeight; };
  const bubble = (who, text) => { const p = make('p', { className: who, textContent: text }); log.append(p); down(); return p; };
  function card(c) {
    log.append(make('div', { className: 'rc-card' }, make('h3', { textContent: c.title }),
      make('ul', {}, ...c.rows.map(r => make('li', { textContent: r }))),
      make('p', { textContent: 'Demo only. On the live site this goes to the shop to confirm. Nothing was sent.' })));
    down();
  }
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(talk.slice(-40))); } catch {} };
  function starters() {
    start.replaceChildren(...(talk.length ? [] : shop.starters.map(t => make('button', { type: 'button', textContent: t, onclick: () => ask(t) }))));
  }

  async function reply(messages, onText) {
    if (endpoint) {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ shop: id, messages }), signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw Object.assign(new Error('server'), { code: r.status === 429 ? 'rate_limited' : 'server' });
      return (await r.json()).text;
    }
    const sample = await globalThis.claude?.use?.('sample');
    if (!sample) throw new Error('unavailable');
    const [first, ...rest] = messages;
    return (await sample([{ role: 'user', content: `${brain.prompt(shop)}\n\nReply only as the receptionist. The customer's first message:\n${first.content}` }, ...rest], { cache: false, onText: ({ text }) => onText(text) })).text;
  }

  async function ask(q) {
    q = q.trim();
    if (!q || busy) return;
    busy = send.disabled = true;
    talk.push({ role: 'user', content: q });
    starters(); bubble('me', q);
    const p = bubble('them wait', 'Typing...');
    try {
      let from = Math.max(0, talk.length - 19);
      while (talk[from].role !== 'user') from++;
      const raw = await reply(talk.slice(from).map(({ role, content }) => ({ role, content })), t => {
        const s = t.split(/(?:^|\n)\s*CARD/)[0].trim();
        if (s && s !== 'Thinking...') { p.className = 'them'; p.textContent = s; down(); }
      });
      const got = brain.read(shop, raw || ''), say = [got.say, got.problem].filter(Boolean).join('\n\n') || (got.card ? "Here's your request." : `Sorry, I missed that. You can call the shop at ${shop.phone}.`);
      p.className = 'them'; p.textContent = say;
      if (got.card) card(got.card);
      talk.push({ role: 'assistant', content: got.card ? `${say}\n(Request card shown: ${got.card.title}, ${got.card.rows.join(', ')})` : say, say, card: got.card });
      save();
    } catch (e) {
      talk.pop();
      p.className = 'them';
      p.textContent = e?.code === 'rate_limited' ? `I'm getting a lot of questions right now. Try again in a minute, or call ${shop.phone}.` : `I can't answer right now. Please call the shop at ${shop.phone}.`;
      if (!box.value) box.value = q;
    }
    busy = send.disabled = false;
    down();
  }

  bubble('them', `Hi, I'm the AI assistant for ${shop.name}. Ask about hours or services, or tell me what you need and I'll set up a ${shop.bookingWord} time.`);
  talk.forEach(m => { bubble(m.role === 'user' ? 'me' : 'them', m.say || m.content); if (m.card) card(m.card); });
  starters();
  let back = opener;
  const toggle = (open, from) => { if (open) back = from || opener; panel.hidden = !open; opener.hidden = open; if (open) { down(); if (matchMedia('(min-width:561px)').matches) box.focus(); else close.focus(); } else back.focus(); };
  opener.onclick = () => toggle(true);
  close.onclick = () => toggle(false);
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
  form.addEventListener('submit', e => { e.preventDefault(); if (busy) return; const q = box.value; box.value = ''; ask(q); });
})(document.currentScript.dataset);
