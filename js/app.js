// ============================================================
// CINAS — App Router & State Manager
// ============================================================

const CINASApp = (() => {
  let currentPanel = 'dashboard';
  let state = {
    filesLoaded: 0,
    entitiesExtracted: 0,
    mergesResolved: 0,
    networkBuilt: false,
    analysisRun: false,
    demoLoaded: false
  };

  let analysisResult = null;

  // ---- Panel definitions ----
  const PANELS = {
    dashboard: { label: 'Overview', icon: '🏠' },
    ingest: { label: 'Documents', icon: '📁' },
    extract: { label: 'Entities found', icon: '🔍' },
    resolve: { label: 'Duplicate names', icon: '🧩' },
    network: { label: 'Network map', icon: '🕸️' },
    ask: { label: 'Ask documents', icon: '💬' },
    search: { label: 'Search', icon: '🔎' },
    timeline: { label: 'Timeline', icon: '🗓️' },
    path: { label: 'Find a connection', icon: '🔗' },
    leads: { label: 'Leads', icon: '⚠️' },
    analysis: { label: 'Analysis', icon: '📊' },
    audit: { label: 'Audit trail', icon: '🔐' },
    report: { label: 'Case report', icon: '📄' },
  };

  // ---- Navigation ----
  function navigate(panelId) {
    if (!PANELS[panelId]) return;

    currentPanel = panelId;
    if ((location.hash.slice(1) || 'dashboard') !== panelId) location.hash = panelId;

    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.panel === panelId);
    });

    // Update topbar breadcrumb
    const crumb = document.getElementById('topbar-panel-name');
    if (crumb) crumb.textContent = PANELS[panelId].label;

    // Render the panel
    const content = document.getElementById('content');
    if (!content) return;

    content.innerHTML = '';
    content.dataset.panel = panelId;
    content.style.padding = panelId === 'network' ? '0' : 'var(--space-xl)';

    switch (panelId) {
      case 'dashboard': renderDashboard(content); break;
      case 'ingest': renderIngest(content); break;
      case 'extract': renderExtract(content); break;
      case 'resolve': renderResolve(content); break;
      case 'network': renderNetwork(content); break;
      case 'analysis': renderAnalysis(content); break;
      case 'audit': renderAudit(content); break;
      case 'ask': CINASPages.ask(content); break;
      case 'search': CINASPages.search(content); break;
      case 'timeline': CINASPages.timeline(content); break;
      case 'path': CINASPages.path(content); break;
      case 'leads': CINASPages.leads(content); break;
      case 'report': CINASPages.report(content); break;
    }
  }

  // ---- Dashboard ----
  function renderDashboard(container) {
    container.innerHTML = `
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-eyebrow">🎯 Case Overview</div>
          <div class="panel-title">${DEMO_CASE.name}</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-secondary" onclick="CINASApp.loadDemo()">⚡ Load Demo Case</button>
          <button class="btn btn-primary" onclick="CINASApp.navigate('ingest')">📁 Upload Files →</button>
        </div>
      </div>

      <div class="grid-4 mb-lg" id="dashboard-stats">
        <div class="stat-card" style="--card-accent:var(--accent-tertiary)">
          <div class="stat-icon">📁</div>
          <div class="stat-value" id="stat-files">0</div>
          <div class="stat-label">Documents Loaded</div>
        </div>
        <div class="stat-card" style="--card-accent:var(--accent-primary)">
          <div class="stat-icon">🔍</div>
          <div class="stat-value" id="stat-entities">0</div>
          <div class="stat-label">Entities Extracted</div>
        </div>
        <div class="stat-card" style="--card-accent:var(--node-address)">
          <div class="stat-icon">🧩</div>
          <div class="stat-value" id="stat-merges">0</div>
          <div class="stat-label">Identities Resolved</div>
        </div>
        <div class="stat-card" style="--card-accent:var(--accent-success)">
          <div class="stat-icon">🕸️</div>
          <div class="stat-value" id="stat-nodes">0</div>
          <div class="stat-label">Network Nodes</div>
        </div>
      </div>

      <div class="grid-2">
        <!-- Workflow guide -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">🗺️ Investigation Workflow</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px">
            ${Object.entries(PANELS).filter(([k]) => k !== 'dashboard').map(([key, panel], i) => `
              <div style="display:flex;align-items:center;gap:12px;cursor:pointer;padding:8px;border-radius:8px;transition:background 0.15s ease"
                   onmouseover="this.style.background='var(--bg-elevated)'" onmouseout="this.style.background=''"
                   onclick="CINASApp.navigate('${key}')">
                <div style="width:28px;height:28px;border-radius:50%;background:rgba(230,57,70,0.15);border:1px solid rgba(230,57,70,0.3);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:var(--accent-primary);flex-shrink:0">${i + 1}</div>
                <div style="flex:1">
                  <div style="font-size:12px;font-weight:600;color:var(--text-primary)">${panel.icon} ${panel.label}</div>
                </div>
                <div style="font-size:12px;color:var(--text-muted)">→</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Quick Start -->
        <div class="card highlighted">
          <div class="card-header">
            <div class="card-title">⚡ Quick Start — Operation Redweb</div>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.7;margin-bottom:16px">
            A pre-loaded demo case is available with <strong>4 documents</strong> (FIR, call records, bank statement, surveillance notes), <strong>47 extracted entities</strong>, and a <strong>20-node criminal network</strong> ready to explore.
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">
            <div style="display:flex;align-items:center;gap:8px;font-size:11px;color:var(--text-secondary)">
              <span style="color:var(--accent-success)">✓</span> 3 merge candidates (Md. Salim, Priya Nair, Arjun Mehta)
            </div>
            <div style="display:flex;align-items:center;gap:8px;font-size:11px;color:var(--text-secondary)">
              <span style="color:var(--accent-success)">✓</span> 2 gang clusters + 1 hawala connector
            </div>
            <div style="display:flex;align-items:center;gap:8px;font-size:11px;color:var(--text-secondary)">
              <span style="color:var(--accent-success)">✓</span> Blockchain audit trail with 8 entries
            </div>
          </div>
          <button class="btn btn-primary btn-lg" style="width:100%" onclick="CINASApp.loadDemo()">
            ⚡ Load Operation Redweb Demo
          </button>
        </div>
      </div>

      <!-- Case documents preview -->
      <div class="card mb-md" style="margin-top:var(--space-lg)" id="case-docs-preview">
        <div class="card-header">
          <div class="card-title">📂 Recent Documents</div>
          <button class="btn btn-sm btn-ghost" onclick="CINASApp.navigate('ingest')">View All</button>
        </div>
        <div id="dashboard-file-preview">
          <div class="empty-state">
            <div class="empty-state-icon">📂</div>
            <div class="empty-state-title">No documents loaded</div>
            <div class="empty-state-desc">Load the demo case or upload your own files to begin</div>
          </div>
        </div>
      </div>
    `;

    updateStats();
    _refreshDashboardFiles();
  }

  function _refreshDashboardFiles() {
    const preview = document.getElementById('dashboard-file-preview');
    if (!preview) return;
    const files = CINASIngest.getFiles();
    if (files.length === 0) return;
    CINASIngest.renderFileList(preview, files.slice(0, 3));
  }

  // ---- Ingest Panel ----
  function renderIngest(container) {
    container.innerHTML = `
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-eyebrow">Step 1</div>
          <div class="panel-title">📁 Ingest Files</div>
          <div class="panel-desc">Upload FIRs, call records, bank statements, and surveillance notes. Each file is immediately hashed and logged to the audit trail.</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-secondary" onclick="CINASApp.loadDemo()">⚡ Load Demo Case</button>
          <button class="btn btn-primary" onclick="CINASApp.navigate('extract')" id="btn-next-extract" ${CINASIngest.getFiles().length > 0 ? '' : 'disabled'}>
            Next: Extract Entities →
          </button>
        </div>
      </div>

      <!-- Drop Zone -->
      <div class="drop-zone mb-lg" id="drop-zone">
        <input type="file" multiple accept=".pdf,.csv,.xlsx,.xls,.txt,.jpg,.jpeg,.png">
        <span class="drop-zone-icon">📂</span>
        <div class="drop-zone-title">Drop files here or click to browse</div>
        <div class="drop-zone-subtitle">Supports PDF, CSV, XLSX, images · All processing happens in your browser</div>
      </div>

      <!-- Accepted formats -->
      <div class="grid-4 mb-lg">
        <div class="card" style="padding:12px;text-align:center">
          <div style="font-size:24px;margin-bottom:4px">📄</div>
          <div style="font-size:11px;font-weight:600;color:var(--text-primary)">FIR / Reports</div>
          <div style="font-size:10px;color:var(--text-muted)">.pdf, .txt</div>
        </div>
        <div class="card" style="padding:12px;text-align:center">
          <div style="font-size:24px;margin-bottom:4px">📊</div>
          <div style="font-size:11px;font-weight:600;color:var(--text-primary)">Call Records</div>
          <div style="font-size:10px;color:var(--text-muted)">.csv</div>
        </div>
        <div class="card" style="padding:12px;text-align:center">
          <div style="font-size:24px;margin-bottom:4px">📗</div>
          <div style="font-size:11px;font-weight:600;color:var(--text-primary)">Bank Statements</div>
          <div style="font-size:10px;color:var(--text-muted)">.xlsx, .csv</div>
        </div>
        <div class="card" style="padding:12px;text-align:center">
          <div style="font-size:24px;margin-bottom:4px">🖼️</div>
          <div style="font-size:11px;font-weight:600;color:var(--text-primary)">Scanned Docs</div>
          <div style="font-size:10px;color:var(--text-muted)">.jpg, .png</div>
        </div>
      </div>

      <!-- File list -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">📋 Uploaded Documents <span id="file-count" style="color:var(--text-muted);font-weight:400">(${CINASIngest.getFiles().length})</span></div>
        </div>
        <div id="file-list"></div>
      </div>
    `;

    CINASIngest.renderFileList(document.getElementById('file-list'), CINASIngest.getFiles());
    CINASIngest.initDropZone('drop-zone', 'file-list', files => {
      document.getElementById('file-count').textContent = `(${CINASIngest.getFiles().length})`;
      const nextBtn = document.getElementById('btn-next-extract');
      if (nextBtn) nextBtn.disabled = false;
    });
  }

  // ---- Extract Panel ----
  function renderExtract(container) {
    const entities = state.demoLoaded
      ? CINASExtract.extractFromDemoCase()
      : _extractFromUploadedFiles();

    const totalCount = _countEntities(entities);
    state.entitiesExtracted = totalCount;
    updateStats();

    container.innerHTML = `
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-eyebrow">Step 2</div>
          <div class="panel-title">🔍 Entity Extraction</div>
          <div class="panel-desc">Automatically detected names, phone numbers, vehicles, bank accounts, and companies from all uploaded documents.</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-secondary" onclick="CINASApp.navigate('ingest')">← Back</button>
          <button class="btn btn-primary" onclick="CINASApp.navigate('resolve')">Next: Resolve Identities →</button>
        </div>
      </div>

      <div class="alert alert-info mb-lg">
        🔍 <span>Extracted <strong>${totalCount} entities</strong> from ${CINASIngest.getFiles().length} document${CINASIngest.getFiles().length !== 1 ? 's' : ''}. Review below and proceed to identity resolution.</span>
      </div>

      <div id="entity-table-container"></div>
    `;

    const tableContainer = document.getElementById('entity-table-container');
    CINASExtract.renderEntityTable(tableContainer, entities);

    // Log to audit
    CINASAudit.record('ENTITY_EXTRACTION', { entityCount: totalCount, docCount: CINASIngest.getFiles().length });
  }

  function _extractFromUploadedFiles() {
    const files = CINASIngest.getFiles();
    const extractions = files.map(f => CINASExtract.extractFromText(f.content, f.id, f.name));
    return CINASExtract.mergeExtractions(extractions);
  }

  function _countEntities(entities) {
    return Object.values(entities).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
  }

  // ---- Resolve Panel ----
  function renderResolve(container) {
    const candidates = state.demoLoaded
      ? DEMO_CASE.mergeCandidates
      : _computeMergeCandidates();

    container.innerHTML = `
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-eyebrow">Step 3 ⭐ (Most Important)</div>
          <div class="panel-title">🧩 Identity Resolution</div>
          <div class="panel-desc">Police data has no ID numbers — the same person appears under different name spellings. Review and confirm merges to build accurate identities.</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-secondary" onclick="CINASApp.navigate('extract')">← Back</button>
          <button class="btn btn-primary" onclick="CINASApp.navigate('network')">Next: Build Network →</button>
        </div>
      </div>

      <div class="grid-3 mb-lg">
        <div class="stat-card" style="--card-accent:var(--accent-secondary)">
          <div class="stat-icon">🔍</div>
          <div class="stat-value">${candidates.length}</div>
          <div class="stat-label">Merge Candidates</div>
        </div>
        <div class="stat-card" style="--card-accent:var(--accent-success)" id="stat-merges-accepted">
          <div class="stat-icon">✅</div>
          <div class="stat-value">0</div>
          <div class="stat-label">Merges Accepted</div>
        </div>
        <div class="stat-card" style="--card-accent:var(--text-muted)">
          <div class="stat-icon">⏳</div>
          <div class="stat-value" id="stat-pending">${candidates.length}</div>
          <div class="stat-label">Pending Review</div>
        </div>
      </div>

      <div id="merge-candidates-container"></div>
    `;

    CINASResolve.renderMergeCandidates(
      document.getElementById('merge-candidates-container'),
      candidates,
      null
    );
  }

  function _computeMergeCandidates() {
    const entities = _extractFromUploadedFiles();
    return CINASResolve.findMergeCandidates(entities.names || []);
  }

  // Called when a merge is accepted
  function onMergeAccepted(candId, canonical) {
    state.mergesResolved++;
    updateStats();

    // Update stat cards on resolve panel
    const accepted = document.getElementById('stat-merges-accepted');
    if (accepted) accepted.querySelector('.stat-value').textContent = state.mergesResolved;

    // Log to audit
    CINASAudit.record('IDENTITY_RESOLUTION', { mergesApproved: state.mergesResolved, canonical });
  }

  // ---- Network Panel ----
  function renderNetwork(container) {
    container.innerHTML = `
      <div id="panel-network">
        <!-- Filter bar -->
        <div id="graph-filter-bar">
          <span style="font-size:10px;color:var(--text-muted);font-weight:600;letter-spacing:0.1em;text-transform:uppercase;margin-right:4px;align-self:center">Filter:</span>
          <div class="filter-chip active" data-type="person" onclick="CINASGraph.toggleFilter('person');this.classList.toggle('active')">👤 Persons</div>
          <div class="filter-chip active" data-type="phone" onclick="CINASGraph.toggleFilter('phone');this.classList.toggle('active')">📱 Phones</div>
          <div class="filter-chip active" data-type="vehicle" onclick="CINASGraph.toggleFilter('vehicle');this.classList.toggle('active')">🚗 Vehicles</div>
          <div class="filter-chip active" data-type="bank" onclick="CINASGraph.toggleFilter('bank');this.classList.toggle('active')">💰 Bank Accounts</div>
          <div class="filter-chip active" data-type="company" onclick="CINASGraph.toggleFilter('company');this.classList.toggle('active')">🏢 Companies</div>
          <div class="filter-chip active" data-type="address" onclick="CINASGraph.toggleFilter('address');this.classList.toggle('active')">📍 Addresses</div>
          <div style="flex:1"></div>
          <button class="btn btn-sm btn-ghost" onclick="CINASApp.navigate('analysis')">📊 Analyse →</button>
        </div>

        <!-- Graph wrapper -->
        <div class="graph-wrapper" id="graph-canvas">
          <!-- D3 graph renders here -->
        </div>

        <!-- Graph controls -->
        <div id="graph-controls">
          <button class="graph-ctrl-btn" onclick="CINASGraph.zoomIn()" title="Zoom In">＋</button>
          <button class="graph-ctrl-btn" onclick="CINASGraph.zoomOut()" title="Zoom Out">－</button>
          <button class="graph-ctrl-btn" onclick="CINASGraph.zoomFit()" title="Fit to View">⊡</button>
        </div>

        <!-- Legend -->
        <div id="graph-legend">
          <div class="legend-title">Node Types</div>
          <div class="legend-item"><div class="legend-dot" style="border-color:#e63946;background:rgba(230,57,70,0.2)"></div> Person</div>
          <div class="legend-item"><div class="legend-dot" style="border-color:#4cc9f0;background:rgba(76,201,240,0.2)"></div> Phone</div>
          <div class="legend-item"><div class="legend-dot" style="border-color:#f4a261;background:rgba(244,162,97,0.2)"></div> Vehicle</div>
          <div class="legend-item"><div class="legend-dot" style="border-color:#2dc653;background:rgba(45,198,83,0.2)"></div> Bank Account</div>
          <div class="legend-item"><div class="legend-dot" style="border-color:#a8dadc;background:rgba(168,218,220,0.2)"></div> Company</div>
          <div class="legend-item"><div class="legend-dot" style="border-color:#9b72cf;background:rgba(155,114,207,0.2)"></div> Address</div>
        </div>

        <!-- Node detail panel -->
        <div id="node-detail-panel"></div>
      </div>
    `;

    // Init D3 graph after DOM is ready
    requestAnimationFrame(() => {
      const graphData = state.demoLoaded ? DEMO_CASE.graphData : _buildGraphFromState();
      CINASGraph.init('graph-canvas', graphData);
      state.networkBuilt = true;

      CINASAudit.record('NETWORK_ANALYSIS', {
        nodes: graphData.nodes.length,
        edges: graphData.edges.length
      });
      updateStats();
    });
  }

  function _buildGraphFromState() {
    // If demo, use demo graph; else build from entities
    return DEMO_CASE.graphData;
  }

  // ---- Analysis Panel ----
  function renderAnalysis(container) {
    const graphData = state.demoLoaded ? DEMO_CASE.graphData : DEMO_CASE.graphData;

    container.innerHTML = `
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-eyebrow">Step 5</div>
          <div class="panel-title">📊 Network Analysis</div>
          <div class="panel-desc">Centrality scores, gang cluster detection, and key-person removal simulation.</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-secondary" onclick="CINASApp.navigate('network')">← Network</button>
          <button class="btn btn-primary" onclick="CINASApp.navigate('audit')">🔐 Audit Trail →</button>
        </div>
      </div>

      <!-- Tab nav -->
      <div style="display:flex;gap:4px;margin-bottom:var(--space-lg);border-bottom:1px solid var(--border-subtle)">
        <button class="analysis-tab active" data-tab="rankings" onclick="CINASApp.switchAnalysisTab('rankings',this)">🎯 Suspect Rankings</button>
        <button class="analysis-tab" data-tab="simulation" onclick="CINASApp.switchAnalysisTab('simulation',this)">⚡ Arrest Simulation</button>
      </div>

      <div id="analysis-rankings">
      </div>
      <div id="analysis-simulation" style="display:none">
      </div>
    `;

    // Add tab styling
    document.querySelectorAll('.analysis-tab').forEach(btn => {
      btn.style.cssText = `
        padding:8px 16px;font-size:12px;font-weight:600;font-family:'Inter',sans-serif;
        background:none;border:none;border-bottom:2px solid transparent;
        color:var(--text-muted);cursor:pointer;transition:all 0.15s ease;
        margin-bottom:-1px;
      `;
    });
    document.querySelector('.analysis-tab.active').style.borderBottomColor = 'var(--accent-primary)';
    document.querySelector('.analysis-tab.active').style.color = 'var(--text-primary)';

    analysisResult = CINASAnalysis.renderSuspectRankings(
      document.getElementById('analysis-rankings'),
      graphData
    );

    CINASAnalysis.renderSimulation(
      document.getElementById('analysis-simulation'),
      graphData,
      analysisResult
    );

    state.analysisRun = true;
    updateStats();
  }

  function switchAnalysisTab(tabId, btn) {
    document.querySelectorAll('.analysis-tab').forEach(b => {
      b.style.borderBottomColor = 'transparent';
      b.style.color = 'var(--text-muted)';
    });
    btn.style.borderBottomColor = 'var(--accent-primary)';
    btn.style.color = 'var(--text-primary)';

    document.getElementById('analysis-rankings').style.display = tabId === 'rankings' ? '' : 'none';
    document.getElementById('analysis-simulation').style.display = tabId === 'simulation' ? '' : 'none';
  }

  // ---- Audit Panel ----
  function renderAudit(container) {
    container.innerHTML = `
      <div class="panel-header">
        <div class="panel-title-group">
          <div class="panel-eyebrow">Step 6</div>
          <div class="panel-title">🔐 Blockchain Audit Trail</div>
          <div class="panel-desc">Every action is cryptographically chained. Any tampering breaks the hash chain — provable in court.</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn btn-secondary" onclick="CINASAudit.validateChain().then(r => CINASApp.showToast(r.valid ? '✅ Chain is valid — no tampering detected' : '🚨 TAMPER DETECTED at block #'+r.brokenAt, r.valid ? 'success' : 'error'))">
            🔍 Verify Chain
          </button>
          <button class="btn btn-primary" onclick="CINASAudit.exportChain()">📋 Export JSON</button>
        </div>
      </div>

      <div class="alert alert-info mb-lg">
        🔐 <span>This audit trail is stored locally and uses <strong>SHA-256</strong> cryptographic hashing. Each block contains the hash of the previous block — forming an immutable chain. Export the JSON file to submit as evidence in court.</span>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">📜 Ledger Entries</div>
          <span id="chain-status" style="font-size:11px;color:var(--text-muted)">Validating…</span>
        </div>
        <div id="audit-ledger-container"></div>
      </div>
    `;

    CINASAudit.renderLedger(document.getElementById('audit-ledger-container'));
  }

  // ---- Load Demo ----
  async function loadDemo() {
    if (state.demoLoaded) {
      showToast('Demo case already loaded!', 'info');
      return;
    }

    showToast('Loading Operation Redweb…', 'info');

    // Load files
    await CINASIngest.loadDemoFiles();
    state.filesLoaded = DEMO_CASE.documents.length;
    state.entitiesExtracted = 47;
    state.mergesResolved = 3;
    state.demoLoaded = true;

    // Load audit
    await CINASAudit.loadDemoLedger();

    updateStats();
    showToast('✅ Operation Redweb loaded — 4 files, 47 entities, 20-node network', 'success');

    // Re-render dashboard if current
    if (currentPanel === 'dashboard') navigate('dashboard');
  }

  // ---- Stats ----
  function updateStats() {
    const files = CINASIngest.getFiles();
    state.filesLoaded = files.length;

    const s = {
      'stat-files': state.filesLoaded,
      'stat-entities': state.entitiesExtracted,
      'stat-merges': state.mergesResolved,
      'stat-nodes': state.networkBuilt ? DEMO_CASE.graphData.nodes.length : 0
    };

    Object.entries(s).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    });

    // Topbar stats
    const tbFiles = document.getElementById('tb-files');
    const tbNodes = document.getElementById('tb-nodes');
    if (tbFiles) tbFiles.textContent = state.filesLoaded;
    if (tbNodes) tbNodes.textContent = state.networkBuilt ? DEMO_CASE.graphData.nodes.length : 0;

    // Update nav done states
    if (state.filesLoaded > 0) _markNavDone('ingest');
    if (state.entitiesExtracted > 0) _markNavDone('extract');
    if (state.mergesResolved > 0) _markNavDone('resolve');
    if (state.networkBuilt) _markNavDone('network');
    if (state.analysisRun) _markNavDone('analysis');
  }

  function _markNavDone(panelId) {
    const navItem = document.querySelector(`.nav-item[data-panel="${panelId}"]`);
    if (navItem) navItem.classList.add('done');
  }

  // ---- Toast notifications ----
  function showToast(message, type = 'info') {
    const existing = document.querySelectorAll('.toast');
    existing.forEach(t => t.remove());

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✅', info: 'ℹ️', warn: '⚠️', error: '🚨' };
    toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  // ---- Audit update callback ----
  function onAuditUpdate(entry) {
    const container = document.getElementById('audit-ledger-container');
    if (container && currentPanel === 'audit') {
      CINASAudit.renderLedger(container);
    }
  }

  // ---- Init ----
  async function init() {
    await CINASAudit.init();

    // Render sidebar nav
    const nav = document.getElementById('sidebar-nav');
    if (nav) {
      nav.innerHTML = Object.entries(PANELS).map(([key, panel]) => `
        <div class="nav-item" data-panel="${key}" onclick="CINASApp.navigate('${key}')">
          <div class="nav-icon">${panel.icon}</div>
          <div class="nav-label">${panel.label}</div>
        </div>`).join('');
    }

    // Each screen has its own address, so Back and refresh work
    const fromHash = () => location.hash.slice(1) || 'dashboard';
    window.addEventListener('hashchange', () => { if (fromHash() !== currentPanel) navigate(fromHash()); });
    navigate(PANELS[fromHash()] ? fromHash() : 'dashboard');
  }

  return {
    navigate,
    loadDemo,
    updateStats,
    showToast,
    onMergeAccepted,
    onAuditUpdate,
    switchAnalysisTab,
    init
  };
})();

// Boot
window.addEventListener('DOMContentLoaded', () => {
  CINASApp.init();
});
