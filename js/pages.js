// Extra screens: Find a connection, Leads, Case report
const CINASPages = (() => {
  const verdicts = new Map(); // kept until the page is reloaded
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
        b.onclick = async () => { verdicts.set(k, v); state.textContent = '  ' + v; await CINASAudit.record('LEAD_REVIEW', { link: k, verdict: v }); };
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
    card.append(text, btn); box.append(card);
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
  function ask(box) {
    header(box, 'Ask documents', 'Answers come from your documents. The matching passages are sent to an AI service, so use sample data only unless you are authorised.');
    const card = make('div', null, 'page-card'), input = make('input'), btn = make('button', 'Get answer', 'btn btn-primary'), out = make('div');
    const pass = make('input'); pass.type = 'password'; pass.placeholder = 'Passcode'; pass.style.cssText = 'padding:8px;font:inherit;margin-right:8px';
    input.placeholder = 'Who was seen with the vehicle?'; input.style.cssText = 'width:100%;padding:8px;font:inherit;margin-bottom:8px';
    const skip = new Set('a an the is was were are of to in on at and or who what when where which did does with for by'.split(' '));
    const words = s => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter(w => !skip.has(w));
    btn.onclick = async () => {
      if (!input.value.trim()) return;
      out.textContent = '';
      const docs = CINASPassages().map(p => ({ ...p, w: words(p.text) })), q = [...new Set(words(input.value))];
      const weight = new Map(q.map(t => [t, Math.log(1 + docs.length / (1 + docs.filter(d => d.w.includes(t)).length))]));
      const hits = docs.map(d => ({ ...d, score: q.reduce((sum, t) => { const n = d.w.filter(w => w === t).length; return sum + weight.get(t) * n / (n + 1); }, 0) }))
        .sort((a, b) => b.score - a.score).slice(0, 6);
      if (!hits.length) return out.append(make('div', 'Upload documents first.', 'page-card'));
      const answer = make('div', '⏳ Writing the answer…', 'page-card'); answer.style.whiteSpace = 'pre-wrap'; out.append(answer); btn.disabled = true;
      hits.forEach((h, i) => { const c = make('div', null, 'page-card'); c.append(make('strong', `[${i + 1}] ${h.doc}, page ${h.page}`), make('p', h.text.slice(0, 500))); out.append(c); });
      try {
        const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ question: input.value, passcode: pass.value, passages: hits.map(h => ({ doc: h.doc, page: h.page, text: h.text })) }) });
        const data = await r.json();
        answer.textContent = data.answer || data.error;
        if (data.answer) CINASAudit.record('AI_QUESTION', { question: input.value });
      } catch (e) { answer.textContent = 'Could not get an answer. Check that api/ask.js is deployed.'; }
      btn.disabled = false;
    };
    input.onkeydown = e => { if (e.key === 'Enter') btn.click(); };
    card.append(input, pass, btn); box.append(card, out);
  }
  return { path, leads, report, search, ask };
})();
