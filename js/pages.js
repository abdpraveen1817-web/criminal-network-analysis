// Extra screens: Find a connection, Leads, Case report
const CINASPages = (() => {
  const load = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch (e) { return []; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const verdicts = new Map(load('cinas-verdicts'));
  const make = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const header = (box, title, desc) => { box.append(make('div', title, 'panel-title'), make('p', desc, 'panel-desc')); };
  function data() {
    const g = DEMO_CASE.graphData, name = new Map(g.nodes.map(n => [n.id, n.label]));
    const links = g.edges.map(e => ({ a: name.get(e.source), b: name.get(e.target) }));
    return { names: [...name.values()].sort(), links };
  }
  const key = l => [l.a, l.b].sort().join(' and ');

  function path(box) {
    header(box, 'Find a connection', 'Shortest chain between two entities. Rejected leads are ignored.');
    const { names, links } = data(), card = make('div', null, 'page-card');
    if (names.length < 2) { card.textContent = 'Upload documents first.'; return box.append(card); }
    const from = make('select'), to = make('select'), btn = make('button', 'Show connection', 'btn btn-primary'), out = make('p');
    names.forEach(n => { from.append(new Option(n)); to.append(new Option(n)); });
    to.selectedIndex = 1;
    btn.onclick = () => {
      const queue = [[from.value]], seen = new Set([from.value]);
      while (queue.length) {
        const p = queue.shift(), last = p[p.length - 1];
        if (last === to.value) { out.textContent = p.join('  →  '); return; }
        links.filter(l => verdicts.get(key(l)) !== 'Rejected').forEach(l => {
          const next = l.a === last ? l.b : l.b === last ? l.a : null;
          if (next && !seen.has(next)) { seen.add(next); queue.push([...p, next]); }
        });
      }
      out.textContent = 'No connection found in these documents.';
    };
    card.append(from, ' ', to, ' ', btn, out); box.append(card);
  }

  function leads(box) {
    header(box, 'Leads', 'A link means two entities appear in the same passage. It is not proof. Check the source, then decide.');
    const { links } = data();
    if (!links.length) box.append(make('div', 'No links yet. Upload documents first.', 'page-card'));
    links.forEach(l => {
      const k = key(l), card = make('div', null, 'page-card'), state = make('span', '  ' + (verdicts.get(k) || 'Unverified'));
      card.append(make('strong', k), state, make('br'));
      ['Confirmed', 'Rejected'].forEach(v => {
        const b = make('button', v === 'Confirmed' ? 'Confirm' : 'Reject', 'btn btn-secondary btn-sm');
        b.onclick = async () => { verdicts.set(k, v); store('cinas-verdicts', [...verdicts]); state.textContent = '  ' + v; await CINASAudit.record('LEAD_REVIEW', { link: k, verdict: v }); };
        card.append(b, ' ');
      });
      box.append(card);
    });
  }

  function report(box) {
    header(box, 'Case report', 'A summary to copy into your case file.');
    const { names, links } = data(), count = n => links.filter(l => l.a === n || l.b === n).length;
    const top = [...names].sort((a, b) => count(b) - count(a)).slice(0, 5);
    const text = make('textarea'), card = make('div', null, 'page-card'), btn = make('button', 'Copy report', 'btn btn-primary');
    text.value = [`Entities: ${names.length}`, `Links: ${links.length}`, '', 'Most connected (not proof of involvement):',
      ...top.map(n => `- ${n}: ${count(n)} links`), '', 'Confirmed leads:',
      ...links.map(key).filter(k => verdicts.get(k) === 'Confirmed').map(k => '- ' + k)].join('\n');
    btn.onclick = () => navigator.clipboard.writeText(text.value).then(() => btn.textContent = 'Copied');
    const print = make('button', 'Save as PDF', 'btn btn-secondary'), clear = make('button', 'Clear case', 'btn btn-secondary'), page = make('pre', text.value, 'print-only');
    print.onclick = () => { page.textContent = text.value; window.print(); };
    clear.onclick = () => { if (confirm('Delete the saved documents, chat and lead decisions from this device?')) CINASClear(); };
    card.append(text, btn, ' ', print, ' ', clear); box.append(card, page);
  }
  function search(box) {
    header(box, 'Search', 'Type a name, phone number or vehicle to see its links and where it is mentioned.');
    const { names, links } = data();
    const input = make('input'), list = make('datalist'), card = make('div', null, 'page-card'), out = make('div');
    input.placeholder = names.length ? 'Start typing…' : 'Upload documents first';
    input.setAttribute('list', 'entity-names'); list.id = 'entity-names';
    input.style.cssText = 'width:100%;padding:8px;font:inherit';
    names.forEach(n => list.append(new Option(n)));
    input.oninput = () => {
      out.textContent = '';
      const q = input.value.trim().toLowerCase();
      if (!q) return;
      const found = names.filter(n => n.toLowerCase().includes(q));
      if (!found.length) return out.append(make('div', 'No match in these documents.', 'page-card'));
      found.slice(0, 5).forEach(n => {
        const item = make('div', null, 'page-card');
        const near = links.filter(l => l.a === n || l.b === n).map(l => l.a === n ? l.b : l.a);
        item.append(make('strong', n), make('p', 'Linked to: ' + (near.join(', ') || 'nothing yet')));
        CINASMentions(n).slice(0, 5).forEach(t => item.append(make('p', t)));
        out.append(item);
      });
    };
    card.append(input, list); box.append(card, out);
  }
  const chat = load('cinas-chat');
  let passcode = '';

  function bubble({ q, a, hits }) {
    const turn = make('div', null, 'turn');
    const sources = make('details');
    sources.append(make('summary', `Show ${hits.length} source passages`));
    const items = hits.map((h, i) => make('p', `[${i + 1}] ${h.doc}, page ${h.page}: ${h.text}`));
    sources.append(...items);
    const answer = make('div', null, 'ask-a');
    a.split(/(\[\d+(?:,\s*\d+)*\])/).forEach(part => {
      if (!/^\[[\d,\s]+\]$/.test(part)) return answer.append(part);
      part.match(/\d+/g).forEach(n => {
        const target = items[n - 1];
        if (!target) return answer.append(`[${n}]`);
        const cite = make('button', n, 'cite'); cite.setAttribute('aria-label', 'Show source ' + n);
        cite.onclick = () => { sources.open = true; items.forEach(p => p.classList.toggle('hit', p === target)); target.scrollIntoView({ block: 'center' }); };
        answer.append(cite);
      });
    });
    turn.append(make('div', q, 'ask-q'), answer, sources);
    return turn;
  }

  function ask(box) {
    const wrap = make('div', null, 'ask'), log = make('div'), chips = make('div', null, 'chips');
    const hello = make('div', null, 'hello'), note = make('p', 'Passages are sent to an AI service. Use sample data only.', 'note');
    const fresh = make('button', '+ New chat', 'new-chat');
    hello.append(make('h2', 'What do you want to know about this case?'), chips);
    hello.hidden = chat.length > 0;
    fresh.onclick = () => { chat.length = 0; store('cinas-chat', chat); log.textContent = ''; hello.hidden = false; };
    const bar = make('div', null, 'ask-bar'), input = make('textarea'), pass = make('input'), btn = make('button', '↑', 'send');
    input.rows = 1; btn.setAttribute('aria-label', 'Send');
    input.placeholder = 'Message your documents…'; input.setAttribute('aria-label', 'Question');
    pass.type = 'password'; pass.placeholder = 'Passcode'; pass.value = passcode; pass.className = 'pass';
    const skip = new Set('a an the is was were are of to in on at and or who what when where which did does with for by'.split(' '));
    const words = s => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => !skip.has(w));
    chat.forEach(t => log.append(bubble(t)));
    ['Summarise this case', 'Who is mentioned, and in what role?', 'Which names may be the same person?'].forEach(q => {
      const c = make('button', q); c.onclick = () => { input.value = q; btn.click(); }; chips.append(c);
    });
    btn.onclick = async () => {
      const q = input.value.trim();
      if (!q || btn.disabled) return;
      const docs = CINASPassages().map(p => ({ ...p, w: words(p.text) })), terms = [...new Set(words(q + ' ' + (chat.at(-1)?.q || '')))];
      const weight = new Map(terms.map(t => [t, Math.log(1 + docs.length / (1 + docs.filter(d => d.w.includes(t)).length))]));
      const hits = docs.map(d => ({ doc: d.doc, page: d.page, text: d.text, score: terms.reduce((sum, t) => { const n = d.w.filter(w => w === t).length; return sum + weight.get(t) * n / (n + 1); }, 0) }))
        .sort((x, y) => y.score - x.score).slice(0, 6);
      if (!hits.length) { log.textContent = 'Upload a document in Documents first.'; return; }
      if (!chat.length) log.textContent = '';
      hello.hidden = true;
      const turn = { q, a: '⏳ Writing the answer…', hits };
      let view = bubble(turn); log.append(view); view.scrollIntoView(); btn.disabled = true; passcode = pass.value; input.value = '';
      try {
        const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(20000),
          body: JSON.stringify({ question: q, passcode, history: chat.slice(-3).map(t => ({ q: t.q, a: t.a })), passages: hits.map(({ doc, page, text }) => ({ doc, page, text })) }) });
        const data = await r.json();
        turn.a = data.answer || data.error || 'No answer was returned.';
        if (data.answer) { chat.push(turn); store('cinas-chat', chat.slice(-20)); CINASAudit.record('AI_QUESTION', { question: q }); }
      } catch (e) { turn.a = 'Could not get an answer (' + e.name + '). Check the Vercel logs.'; }
      const done = bubble(turn); view.replaceWith(done); done.scrollIntoView(); btn.disabled = false;
    };
    input.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); btn.click(); } };
    const thread = make('div', null, 'thread'), foot = make('div', null, 'foot');
    thread.append(hello, log); bar.append(input, pass, btn); foot.append(bar, note);
    wrap.append(fresh, thread, foot); box.append(wrap);
  }
  function timeline(box) {
    header(box, 'Timeline', 'Dated passages in order. Dates like 12/03/2026 are read as day/month/year. Check each source.');
    const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), events = [];
    const rx = /\b(\d{4})-(\d\d)-(\d\d)\b|\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})\b|\b(\d{1,2})[ -](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[ ,-]+(\d{4})\b/gi;
    CINASPassages().forEach(p => [...p.text.matchAll(rx)].forEach(m => {
      const [y, mo, d] = m[1] ? [m[1], m[2], m[3]] : m[4] ? [m[6], m[5], m[4]] : [m[9], months.indexOf(m[8].toLowerCase()) + 1, m[7]];
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return;
      events.push({ key: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, label: m[0], src: `${p.doc}, page ${p.page}`,
        text: p.text.slice(Math.max(0, m.index - 100), m.index + 200) });
    }));
    if (!events.length) return box.append(make('div', 'No dates found. Upload documents that contain dates.', 'page-card'));
    events.sort((a, b) => a.key.localeCompare(b.key)).forEach(e => {
      const c = make('div', null, 'page-card'); c.append(make('strong', e.label), make('p', e.text), make('small', e.src)); box.append(c);
    });
  }
  return { path, leads, report, search, ask, timeline };
})();

// Moving network background
(() => {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.id = 'net-bg'; c.setAttribute('aria-hidden', 'true');
  document.body.prepend(c);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dots = Array.from({ length: innerWidth < 700 ? 30 : 65 }, () => ({ x: Math.random(), y: Math.random(), dx: (Math.random() - .5) / 2500, dy: (Math.random() - .5) / 2500 }));
  const size = () => { c.width = innerWidth; c.height = innerHeight; };
  function frame() {
    x.clearRect(0, 0, c.width, c.height);
    dots.forEach((d, i) => {
      d.x += d.dx; d.y += d.dy;
      if (d.x < 0 || d.x > 1) d.dx *= -1;
      if (d.y < 0 || d.y > 1) d.dy *= -1;
      const px = d.x * c.width, py = d.y * c.height;
      x.fillStyle = 'rgba(94,234,212,.55)'; x.beginPath(); x.arc(px, py, 2, 0, 7); x.fill();
      dots.slice(i + 1).forEach(e => {
        const far = Math.hypot(px - e.x * c.width, py - e.y * c.height);
        if (far < 150) { x.strokeStyle = `rgba(138,180,255,${.25 * (1 - far / 150)})`; x.beginPath(); x.moveTo(px, py); x.lineTo(e.x * c.width, e.y * c.height); x.stroke(); }
      });
    });
    if (!still) requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { size(); if (still) frame(); }); size(); frame();
})();
