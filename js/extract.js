// ============================================================
// CINAS — Entity Extraction Engine
// ============================================================

const CINASExtract = (() => {

  // ---- Regex patterns ----
  const PATTERNS = {
    // Indian mobile numbers: 10 digits starting with 6-9
    phone: /\b[6-9]\d{9}\b/g,

    // Indian vehicle number: XX-00-XX-0000
    vehicle: /\b[A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,2}[-\s]?\d{4}\b/gi,

    // Bank account numbers: 9–18 digit sequences near keywords
    bankAccount: /(?:A\/C|Account|Acc(?:ount)?\.?(?:\s*No\.?)?)[:\s#]*(\d{9,18})/gi,

    // IFSC codes: 4 letters + 0 + 6 alphanumeric
    ifsc: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,

    // Indian company indicators
    company: /\b(?:[A-Z][A-Za-z\s&.'-]{2,40}(?:Pvt\.?\s*Ltd\.?|Private\s*Limited|LLP|Limited|Exports?|Trading|Enterprises?|Industries?|Corporation))\b/g,

    // Addresses: sequences ending in PIN or containing location keywords
    address: /\b(?:(?:Flat|Room|Plot|House|Block|F-?No\.?|Gali|Lane|Road|Rd\.?|Street|St\.?|Nagar|Colony|Sector|Marg|Chowk|Bazar|Market)\s+[\w\s,./-]{5,80}(?:Mumbai|Delhi|Pune|Chennai|Bangalore|Bengaluru|Hyderabad|Kolkata|Ahmedabad|Maharashtra|Gujarat|Rajasthan|UP|MP|[\d]{6})(?:\s*-\s*\d{6})?)/gi,

    // PIN codes
    pin: /\b\d{6}\b/g,

    // Person names: Title + Name patterns from FIR-style text
    personFormal: /(?:S\/O|D\/O|W\/O|C\/O)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})/g,

    // Names preceded by "accused", "subject", "alias"
    personAlias: /(?:alias|aka|a\.k\.a\.?)\s+([A-Z][A-Z\s.]+?)(?=,|\.|\s{2}|$)/gim,

    // Proper-noun sequences (heuristic) — capitalized words in sequence
    properNoun: /\b([A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,}){1,3})\b/g
  };

  // Context keywords that help identify entities
  const PERSON_TRIGGERS = [
    'accused', 'suspect', 'subject', 'name', 'insp', 'inspector', 'officer',
    'identified as', 'known as', 'met with', 'contact', 'owner', 'director',
    'arrested', 'alleged', 's/o', 'd/o', 'alias'
  ];

  // Words that are NOT names (title, role, location keywords)
  const NAME_BLOCKLIST = new Set([
    'the', 'and', 'for', 'with', 'from', 'that', 'this', 'date', 'time',
    'bank', 'account', 'police', 'station', 'mumbai', 'delhi', 'pune',
    'branch', 'transfer', 'cash', 'withdrawal', 'atm', 'neft', 'rtgs',
    'india', 'maharashtra', 'gujarat', 'opening', 'balance', 'credit',
    'debit', 'unknown', 'offshore', 'cayman', 'islands', 'hotel',
    'operation', 'redweb', 'surveillance', 'cctv', 'tower', 'dump',
    'street', 'road', 'nagar', 'colony', 'market', 'report', 'first',
    'information', 'primary', 'details', 'offence', 'period', 'subject',
    'vehicle', 'black', 'white', 'sedan', 'company', 'pvt', 'ltd',
    'private', 'limited', 'exports', 'trading', 'enterprises', 'model',
    'january', 'february', 'march', 'april', 'may', 'june', 'july',
    'august', 'september', 'october', 'november', 'december'
  ]);

  // Extract all entities from raw text of one document
  function extractFromText(text, docId, docName) {
    const results = {
      phones: [],
      vehicles: [],
      bankAccounts: [],
      ifscCodes: [],
      companies: [],
      names: [],
      addresses: [],
      pins: []
    };

    const context = { docId, docName };

    // ---- Phones ----
    let m;
    const phoneRe = new RegExp(PATTERNS.phone.source, 'g');
    while ((m = phoneRe.exec(text)) !== null) {
      const num = m[0];
      if (!results.phones.find(p => p.value === num)) {
        results.phones.push({ value: num, ...context, offset: m.index });
      }
    }

    // ---- Vehicles ----
    const vehRe = new RegExp(PATTERNS.vehicle.source, 'gi');
    while ((m = vehRe.exec(text)) !== null) {
      const raw = m[0].toUpperCase().replace(/\s/g, '-');
      if (!results.vehicles.find(v => v.value === raw)) {
        results.vehicles.push({ value: raw, ...context, offset: m.index });
      }
    }

    // ---- Bank Accounts ----
    const bankRe = new RegExp(PATTERNS.bankAccount.source, 'gi');
    while ((m = bankRe.exec(text)) !== null) {
      const acc = m[1];
      if (acc && !results.bankAccounts.find(b => b.value === acc)) {
        results.bankAccounts.push({ value: acc, ...context, offset: m.index });
      }
    }

    // ---- IFSC ----
    const ifscRe = new RegExp(PATTERNS.ifsc.source, 'g');
    while ((m = ifscRe.exec(text)) !== null) {
      const code = m[0];
      if (!results.ifscCodes.find(i => i.value === code)) {
        results.ifscCodes.push({ value: code, ...context, offset: m.index });
      }
    }

    // ---- Companies ----
    const coRe = new RegExp(PATTERNS.company.source, 'g');
    while ((m = coRe.exec(text)) !== null) {
      const name = m[0].trim();
      if (name.length > 4 && !results.companies.find(c => c.value === name)) {
        results.companies.push({ value: name, ...context, offset: m.index });
      }
    }

    // ---- Names — from formal FIR patterns ----
    const formalRe = new RegExp(PATTERNS.personFormal.source, 'g');
    while ((m = formalRe.exec(text)) !== null) {
      const name = m[1].trim();
      if (!_isBlocklisted(name)) {
        results.names.push({ value: name, ...context, offset: m.index, confidence: 0.9, method: 'formal' });
      }
    }

    // ---- Names — alias patterns ----
    const aliasRe = new RegExp(PATTERNS.personAlias.source, 'gim');
    while ((m = aliasRe.exec(text)) !== null) {
      const name = m[1].trim();
      if (!_isBlocklisted(name) && name.length > 3) {
        results.names.push({ value: name, ...context, offset: m.index, confidence: 0.85, method: 'alias' });
      }
    }

    // ---- Names — context-guided proper nouns ----
    const lines = text.split('\n');
    lines.forEach((line, lineNo) => {
      const lineLower = line.toLowerCase();
      const hasTrigger = PERSON_TRIGGERS.some(t => lineLower.includes(t));
      if (hasTrigger) {
        const pnRe = new RegExp(PATTERNS.properNoun.source, 'g');
        let pm;
        while ((pm = pnRe.exec(line)) !== null) {
          const name = pm[1].trim();
          if (!_isBlocklisted(name) && name.split(' ').length >= 2 && name.length > 6) {
            const exists = results.names.find(n => n.value.toLowerCase() === name.toLowerCase());
            if (!exists) {
              results.names.push({
                value: _toTitleCase(name),
                ...context,
                line: lineNo + 1,
                confidence: 0.7,
                method: 'context-noun'
              });
            }
          }
        }
      }
    });

    // Dedup names
    results.names = _dedupByValue(results.names);

    return results;
  }

  // Merge extractions from multiple documents
  function mergeExtractions(extractionArray) {
    const merged = {
      phones: [], vehicles: [], bankAccounts: [],
      ifscCodes: [], companies: [], names: [], addresses: [], pins: []
    };

    extractionArray.forEach(ext => {
      Object.keys(merged).forEach(key => {
        if (ext[key]) {
          ext[key].forEach(item => {
            const existing = merged[key].find(e => e.value.toLowerCase() === item.value.toLowerCase());
            if (existing) {
              // Add source reference
              if (!existing.sources) existing.sources = [{ docId: existing.docId, docName: existing.docName }];
              if (!existing.sources.find(s => s.docId === item.docId)) {
                existing.sources.push({ docId: item.docId, docName: item.docName });
              }
            } else {
              merged[key].push({ ...item, sources: [{ docId: item.docId, docName: item.docName }] });
            }
          });
        }
      });
    });

    return merged;
  }

  // ---- Helpers ----

  function _isBlocklisted(name) {
    const tokens = name.toLowerCase().split(/\s+/);
    return tokens.some(t => NAME_BLOCKLIST.has(t)) || name.length < 4 || /\d/.test(name);
  }

  function _toTitleCase(str) {
    return str.replace(/\w\S*/g, txt => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
  }

  function _dedupByValue(arr) {
    const seen = new Set();
    return arr.filter(item => {
      const key = item.value.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // ---- Extract from demo case documents ----
  function extractFromDemoCase() {
    if (!window.DEMO_CASE) return null;

    const allExtractions = DEMO_CASE.documents.map(doc =>
      extractFromText(doc.content, doc.id, doc.name)
    );

    return mergeExtractions(allExtractions);
  }

  // ---- Render entity table into a container ----
  function renderEntityTable(container, entities) {
    container.innerHTML = '';

    const categories = [
      { key: 'names', label: 'Names', icon: '👤', tagClass: 'tag-person' },
      { key: 'phones', label: 'Phone Numbers', icon: '📱', tagClass: 'tag-phone' },
      { key: 'vehicles', label: 'Vehicles', icon: '🚗', tagClass: 'tag-vehicle' },
      { key: 'bankAccounts', label: 'Bank Accounts', icon: '💰', tagClass: 'tag-bank' },
      { key: 'companies', label: 'Companies', icon: '🏢', tagClass: 'tag-company' },
      { key: 'ifscCodes', label: 'IFSC Codes', icon: '🏦', tagClass: 'tag-bank' }
    ];

    let totalCount = 0;

    categories.forEach(cat => {
      const items = entities[cat.key] || [];
      if (items.length === 0) return;
      totalCount += items.length;

      const section = document.createElement('div');
      section.className = 'mb-lg';
      section.innerHTML = `
        <div class="section-label">${cat.icon} ${cat.label} <span style="color:var(--text-muted)">(${items.length})</span></div>
      `;

      const table = document.createElement('table');
      table.className = 'data-table';
      table.innerHTML = `
        <thead>
          <tr>
            <th>Value</th>
            <th>Source Document(s)</th>
            <th>Confidence</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td>
                <span class="tag ${cat.tagClass}">${cat.icon} ${item.value}</span>
              </td>
              <td class="text-muted" style="font-size:11px">
                ${(item.sources || [{ docName: item.docName }]).map(s => s.docName || s.docId).join(', ')}
              </td>
              <td>
                ${item.confidence
                  ? `<span style="color:${item.confidence > 0.85 ? 'var(--accent-success)' : item.confidence > 0.7 ? 'var(--accent-secondary)' : 'var(--text-muted)'}; font-family:monospace; font-size:11px">${Math.round(item.confidence * 100)}%</span>`
                  : '<span class="text-muted" style="font-size:11px">—</span>'
                }
              </td>
            </tr>
          `).join('')}
        </tbody>
      `;
      section.appendChild(table);
      container.appendChild(section);
    });

    return totalCount;
  }

  return { extractFromText, mergeExtractions, extractFromDemoCase, renderEntityTable };
})();
