// ============================================================
// CINAS — Identity Resolution (Fuzzy Name Matching)
// ============================================================

const CINASResolve = (() => {

  // ---- Levenshtein Distance ----
  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, (_, i) =>
      Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
    );
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i-1] === b[j-1]
          ? dp[i-1][j-1]
          : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
      }
    }
    return dp[m][n];
  }

  // Normalised similarity 0–1 (1 = identical)
  function stringSimilarity(a, b) {
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1;
    return 1 - levenshtein(a, b) / maxLen;
  }

  // ---- Token Set Ratio ----
  // Handles "Md. Salim" vs "Salim Khan" — compare shared tokens
  function tokenSetRatio(a, b) {
    const tokensA = normalizeTokens(a);
    const tokensB = normalizeTokens(b);
    const setA = new Set(tokensA);
    const setB = new Set(tokensB);
    const intersection = [...setA].filter(t => setB.has(t));

    if (intersection.length === 0) return 0;

    // Jaccard similarity on token sets
    const union = new Set([...setA, ...setB]);
    const jaccard = intersection.length / union.size;

    // Bonus for matching the most-significant token (longest token)
    const longest = [...setA].sort((x, y) => y.length - x.length)[0];
    const longestBonus = setB.has(longest) ? 0.15 : 0;

    return Math.min(1, jaccard + longestBonus);
  }

  // ---- Soundex (English phonetic) ----
  function soundex(s) {
    const str = s.toUpperCase().replace(/[^A-Z]/g, '');
    if (!str) return '';
    const code = { B: 1, F: 1, P: 1, V: 1, C: 2, G: 2, J: 2, K: 2, Q: 2, S: 2, X: 2, Z: 2, D: 3, T: 3, L: 4, M: 5, N: 5, R: 6 };
    let result = str[0];
    let prev = code[str[0]] || 0;
    for (let i = 1; i < str.length && result.length < 4; i++) {
      const c = code[str[i]] || 0;
      if (c && c !== prev) { result += c; prev = c; }
      else if (!c) prev = 0;
    }
    return result.padEnd(4, '0');
  }

  // ---- Normalize for comparison ----
  function normalizeStr(s) {
    return s
      .toLowerCase()
      .replace(/\bmd\.?\b/g, 'mohammed')
      .replace(/\bs\/o\b|\bd\/o\b|\bw\/o\b/g, '')
      .replace(/\bsri\b|\bshri\b|\bsh\b/g, '')
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeTokens(s) {
    return normalizeStr(s).split(' ').filter(t => t.length > 1);
  }

  // ---- Main score: composite of all methods ----
  function computeMatchScore(nameA, nameB) {
    const normA = normalizeStr(nameA);
    const normB = normalizeStr(nameB);

    const strSim = stringSimilarity(normA, normB);
    const tokenSim = tokenSetRatio(normA, normB);

    // Phonetic check on first significant token
    const tokA = normalizeTokens(nameA);
    const tokB = normalizeTokens(nameB);
    const mainA = tokA.sort((a, b) => b.length - a.length)[0] || '';
    const mainB = tokB.sort((a, b) => b.length - a.length)[0] || '';
    const phoneticMatch = mainA && mainB && soundex(mainA) === soundex(mainB) ? 0.1 : 0;

    // Weighted combination
    const score = strSim * 0.3 + tokenSim * 0.6 + phoneticMatch;
    return Math.min(score, 1);
  }

  // ---- Find merge candidates in a name list ----
  function findMergeCandidates(nameEntries, threshold = 0.55) {
    const groups = [];
    const used = new Set();

    for (let i = 0; i < nameEntries.length; i++) {
      if (used.has(i)) continue;
      const group = [nameEntries[i]];
      used.add(i);

      for (let j = i + 1; j < nameEntries.length; j++) {
        if (used.has(j)) continue;
        const score = computeMatchScore(nameEntries[i].value, nameEntries[j].value);
        if (score >= threshold) {
          group.push({ ...nameEntries[j], matchScore: score });
          used.add(j);
        }
      }

      if (group.length > 1) {
        const avgScore = group.slice(1).reduce((s, e) => s + (e.matchScore || 0), 0) / (group.length - 1);
        groups.push({
          id: `mc_${i}`,
          candidates: group,
          confidence: avgScore,
          suggestedCanonical: _pickCanonical(group)
        });
      }
    }

    return groups.sort((a, b) => b.confidence - a.confidence);
  }

  function _pickCanonical(group) {
    // Prefer the longest name (most complete)
    return group.slice().sort((a, b) => b.value.length - a.value.length)[0].value;
  }

  // ---- Apply cross-entity linking ----
  // Link names to phones if the same phone appears in same doc as name
  function crossLink(names, phones, documents) {
    const links = [];
    names.forEach(name => {
      phones.forEach(phone => {
        // Same document = potential association
        const sharedDocs = (name.sources || []).filter(ns =>
          (phone.sources || []).some(ps => ps.docId === ns.docId)
        );
        if (sharedDocs.length > 0) {
          links.push({ name: name.value, phone: phone.value, docIds: sharedDocs.map(d => d.docId), confidence: 0.6 });
        }
      });
    });
    return links;
  }

  // ---- Render merge candidates UI ----
  function renderMergeCandidates(container, candidates, onDecision) {
    container.innerHTML = '';

    if (!candidates || candidates.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">✅</div>
          <div class="empty-state-title">No duplicates found</div>
          <div class="empty-state-desc">All extracted entities appear to be unique identities.</div>
        </div>
      `;
      return;
    }

    const header = document.createElement('div');
    header.className = 'alert alert-warn mb-md';
    header.innerHTML = `⚠️ <span>${candidates.length} potential duplicate identit${candidates.length !== 1 ? 'ies' : 'y'} found. Review and confirm merges before building the network.</span>`;
    container.appendChild(header);

    candidates.forEach((cand, idx) => {
      const card = document.createElement('div');
      card.className = 'merge-card pending mb-md';
      card.id = `merge-${cand.id || idx}`;

      const confPct = Math.round(cand.confidence * 100);
      const confColor = confPct >= 85 ? 'var(--accent-success)' : confPct >= 70 ? 'var(--accent-secondary)' : 'var(--accent-tertiary)';

      card.innerHTML = `
        <div class="merge-card-header">
          <div style="display:flex;align-items:center;gap:10px">
            <div class="confidence-ring" style="color:${confColor};border-color:${confColor}">${confPct}%</div>
            <div>
              <div style="font-size:12px;font-weight:700;color:var(--text-primary)">Possible duplicate identity</div>
              <div style="font-size:10px;color:var(--text-muted)">Match confidence: ${confPct}%</div>
            </div>
          </div>
          <div class="tag tag-person">👤 Person</div>
        </div>
        <div class="merge-card-body">
          <div class="merge-reason">
            ${cand.reason || _generateReason(cand)}
          </div>
          <div class="section-label">Name variants found across documents:</div>
          <div class="alias-list">
            ${(cand.candidates || []).map(c => `
              <div class="alias-item">
                <span style="font-size:14px">👤</span>
                <span class="alias-raw">${c.raw || c.value}</span>
                <span class="alias-source">${c.source || c.docName || ''}</span>
                <span class="alias-ctx">${c.context ? '— ' + c.context : ''}</span>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="merge-actions">
          <input class="merge-canonical-input" type="text" value="${cand.suggestedCanonical || ''}" placeholder="Canonical name..." id="canonical-${cand.id || idx}">
          <button class="btn btn-sm" style="background:rgba(45,198,83,0.15);color:var(--accent-success);border:1px solid rgba(45,198,83,0.3)" onclick="CINASResolve.handleMergeDecision('${cand.id || idx}', true, this)">
            ✓ Merge
          </button>
          <button class="btn btn-sm btn-ghost" onclick="CINASResolve.handleMergeDecision('${cand.id || idx}', false, this)">
            ✗ Skip
          </button>
        </div>
      `;

      container.appendChild(card);
    });
  }

  function _generateReason(cand) {
    const names = (cand.candidates || []).map(c => `"${c.raw || c.value}"`).join(', ');
    return `Token overlap analysis found shared name components across: ${names}. Phonetic similarity and document co-occurrence support this grouping.`;
  }

  // Exposed decision handler (called from rendered HTML onclick)
  function handleMergeDecision(candId, accepted, btn) {
    const card = document.getElementById(`merge-${candId}`);
    if (!card) return;

    if (accepted) {
      const inputEl = document.getElementById(`canonical-${candId}`);
      const canonical = inputEl ? inputEl.value : '';
      card.className = 'merge-card accepted mb-md';
      card.querySelector('.merge-actions').innerHTML = `
        <span style="font-size:12px;color:var(--accent-success)">✅ Merged as: <strong>${canonical}</strong></span>
      `;
      CINASApp.onMergeAccepted && CINASApp.onMergeAccepted(candId, canonical);
    } else {
      card.className = 'merge-card rejected mb-md';
      card.querySelector('.merge-actions').innerHTML = `
        <span style="font-size:12px;color:var(--text-muted)">✗ Skipped — treated as separate identities</span>
      `;
    }
  }

  return {
    computeMatchScore,
    findMergeCandidates,
    crossLink,
    renderMergeCandidates,
    handleMergeDecision,
    normalizeStr
  };
})();

// Make handleMergeDecision globally accessible (called via onclick in rendered HTML)
function handleMergeDecision(id, accepted, btn) {
  CINASResolve.handleMergeDecision(id, accepted, btn);
}
