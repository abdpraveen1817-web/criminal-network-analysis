// ============================================================
// CINAS — Blockchain Audit Trail
// ============================================================

const CINASAudit = (() => {
  const DB_KEY = 'cinas_audit_ledger';

  // Action type labels
  const ACTION_META = {
    GENESIS: { icon: '🔒', label: 'Chain Initialised', color: '#4cc9f0' },
    FILE_UPLOAD: { icon: '📁', label: 'File Uploaded', color: '#a8dadc' },
    ENTITY_EXTRACTION: { icon: '🔍', label: 'Entity Extraction Run', color: '#f4a261' },
    IDENTITY_RESOLUTION: { icon: '🧩', label: 'Identity Merge Applied', color: '#9b72cf' },
    NETWORK_ANALYSIS: { icon: '📊', label: 'Network Analysis Complete', color: '#4cc9f0' },
    SIMULATION: { icon: '⚡', label: 'Network Simulation Run', color: '#ffd60a' },
    REPORT_EXPORT: { icon: '📋', label: 'Report Exported', color: '#2dc653' },
    TAMPER_DETECTED: { icon: '🚨', label: 'Tamper Attempt Detected', color: '#e63946' }
  };

  // Compute SHA-256 hash of a string, returns hex
  async function sha256(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Load ledger from storage
  function loadLedger() {
    const raw = localStorage.getItem(DB_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  // Save ledger to storage
  function saveLedger(ledger) {
    localStorage.setItem(DB_KEY, JSON.stringify(ledger));
  }

  // Initialise with genesis block if empty
  async function init() {
    const ledger = loadLedger();
    if (ledger.length === 0) {
      const genesis = {
        index: 0,
        action: 'GENESIS',
        data: { message: 'CINAS Audit Chain Initialised' },
        timestamp: new Date().toISOString(),
        previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
        hash: ''
      };
      genesis.hash = await sha256(JSON.stringify({ ...genesis, hash: undefined }));
      saveLedger([genesis]);
    }
  }

  // Add a new entry to the chain
  async function record(action, data = {}) {
    const ledger = loadLedger();
    const prevBlock = ledger[ledger.length - 1];

    const entry = {
      index: ledger.length,
      action,
      data,
      timestamp: new Date().toISOString(),
      previousHash: prevBlock ? prevBlock.hash : '0'.repeat(64),
      hash: ''
    };

    entry.hash = await sha256(JSON.stringify({ ...entry, hash: undefined }));
    ledger.push(entry);
    saveLedger(ledger);

    // Trigger UI refresh
    if (typeof CINASApp !== 'undefined' && CINASApp.onAuditUpdate) {
      CINASApp.onAuditUpdate(entry);
    }

    return entry;
  }

  // Validate the entire chain — returns { valid, brokenAt }
  async function validateChain() {
    const ledger = loadLedger();
    for (let i = 1; i < ledger.length; i++) {
      const block = ledger[i];
      const prevBlock = ledger[i - 1];

      // Check previousHash linkage
      if (block.previousHash !== prevBlock.hash) {
        return { valid: false, brokenAt: i, reason: 'Previous hash mismatch' };
      }

      // Recompute hash
      const recomputed = await sha256(JSON.stringify({ ...block, hash: undefined }));
      if (recomputed !== block.hash) {
        return { valid: false, brokenAt: i, reason: 'Block hash invalid (tampered)' };
      }
    }
    return { valid: true, brokenAt: null };
  }

  // Load demo audit data from DEMO_CASE
  async function loadDemoLedger() {
    if (!window.DEMO_CASE) return;
    localStorage.removeItem(DB_KEY);
    await init();

    const demoEntries = DEMO_CASE.auditLedger.slice(1); // skip genesis
    for (const entry of demoEntries) {
      let data = {};
      if (entry.action === 'FILE_UPLOAD') {
        const doc = DEMO_CASE.documents.find(d => d.id === entry.fileId);
        data = { filename: entry.filename, fileId: entry.fileId, hash: doc ? doc.hash : 'n/a' };
      } else if (entry.action === 'ENTITY_EXTRACTION') {
        data = { entityCount: entry.entityCount, source: 'all documents' };
      } else if (entry.action === 'IDENTITY_RESOLUTION') {
        data = { mergesApproved: entry.mergesApproved };
      } else if (entry.action === 'NETWORK_ANALYSIS') {
        data = { nodes: entry.nodesAnalysed, edges: entry.edgesAnalysed };
      }
      await record(entry.action, data);
    }
  }

  // Export ledger as JSON blob
  function exportChain() {
    const ledger = loadLedger();
    const blob = new Blob([JSON.stringify(ledger, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cinas_audit_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Render the ledger into a container element
  async function renderLedger(container) {
    const ledger = loadLedger();
    const validation = await validateChain();

    container.innerHTML = '';

    // Chain validity banner
    const banner = document.createElement('div');
    banner.className = validation.valid ? 'chain-valid-indicator' : 'chain-invalid-indicator';
    banner.innerHTML = validation.valid
      ? `<span>✅</span> <strong>Chain Intact</strong> — ${ledger.length} blocks, no tampering detected`
      : `<span>🚨</span> <strong>CHAIN BROKEN</strong> at block #${validation.brokenAt}: ${validation.reason}`;
    container.appendChild(banner);

    const divider = document.createElement('div');
    divider.className = 'divider';
    container.appendChild(divider);

    // Entries (newest first)
    const reversed = [...ledger].reverse();
    reversed.forEach(entry => {
      const meta = ACTION_META[entry.action] || { icon: '📝', label: entry.action, color: '#8899aa' };
      const el = document.createElement('div');
      el.className = 'ledger-entry';
      el.innerHTML = `
        <div class="ledger-index">${entry.index}</div>
        <div class="ledger-content">
          <div class="ledger-action" style="color:${meta.color}">${meta.icon} ${meta.label}</div>
          <div class="ledger-meta">${_formatTimestamp(entry.timestamp)} · ${_dataDescription(entry)}</div>
          <div class="ledger-hash">${entry.hash}</div>
        </div>
      `;
      container.appendChild(el);
    });
  }

  function _formatTimestamp(iso) {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function _dataDescription(entry) {
    const d = entry.data;
    if (entry.action === 'FILE_UPLOAD') return `File: ${d.filename || 'unknown'}`;
    if (entry.action === 'ENTITY_EXTRACTION') return `${d.entityCount} entities extracted`;
    if (entry.action === 'IDENTITY_RESOLUTION') return `${d.mergesApproved} merges approved`;
    if (entry.action === 'NETWORK_ANALYSIS') return `${d.nodes} nodes, ${d.edges} edges`;
    if (entry.action === 'SIMULATION') return `Removed: ${d.removedNode}`;
    if (entry.action === 'REPORT_EXPORT') return `Format: ${d.format || 'JSON'}`;
    return JSON.stringify(d).slice(0, 60);
  }

  return { init, record, validateChain, loadDemoLedger, exportChain, renderLedger, ACTION_META };
})();
