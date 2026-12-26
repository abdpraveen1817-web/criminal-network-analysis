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
  return { path, leads, report };
})();
