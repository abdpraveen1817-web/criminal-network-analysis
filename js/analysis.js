// ============================================================
// CINAS — Network Analysis Engine
// ============================================================

const CINASAnalysis = (() => {

  // ---- Degree Centrality ----
  // Number of direct connections, normalised by max possible
  function degreeCentrality(graphData) {
    const { nodes, edges } = graphData;
    const n = nodes.length;
    const degree = {};
    nodes.forEach(node => degree[node.id] = 0);

    edges.forEach(e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      degree[src] = (degree[src] || 0) + (e.weight || 1);
      degree[tgt] = (degree[tgt] || 0) + (e.weight || 1);
    });

    const maxDeg = Math.max(...Object.values(degree)) || 1;
    const result = {};
    Object.keys(degree).forEach(id => {
      result[id] = degree[id] / maxDeg;
    });
    return result;
  }

  // ---- PageRank ----
  // Iterative authority score (who important nodes point to)
  function pageRank(graphData, dampingFactor = 0.85, iterations = 50) {
    const { nodes, edges } = graphData;
    const n = nodes.length;
    const ids = nodes.map(n => n.id);

    // Build adjacency: outEdges[id] = list of target IDs
    const outEdges = {};
    const inEdges = {};
    ids.forEach(id => { outEdges[id] = []; inEdges[id] = []; });

    edges.forEach(e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      outEdges[src].push(tgt);
      inEdges[tgt].push(src);
      outEdges[tgt].push(src);
      inEdges[src].push(tgt);
    });

    // Initialise
    let rank = {};
    ids.forEach(id => rank[id] = 1 / n);

    for (let iter = 0; iter < iterations; iter++) {
      const newRank = {};
      ids.forEach(id => {
        let sum = 0;
        inEdges[id].forEach(srcId => {
          const outCount = outEdges[srcId].length || 1;
          sum += rank[srcId] / outCount;
        });
        newRank[id] = (1 - dampingFactor) / n + dampingFactor * sum;
      });
      rank = newRank;
    }

    // Normalise to 0-1
    const max = Math.max(...Object.values(rank));
    const result = {};
    ids.forEach(id => result[id] = rank[id] / max);
    return result;
  }

  // ---- Betweenness Centrality (approximate — BFS-based) ----
  // Who sits on the most shortest paths between others?
  function betweennessCentrality(graphData) {
    const { nodes, edges } = graphData;
    const ids = nodes.map(n => n.id);

    // Build undirected adjacency list
    const adj = {};
    ids.forEach(id => adj[id] = []);
    edges.forEach(e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      adj[src].push(tgt);
      adj[tgt].push(src);
    });

    const betweenness = {};
    ids.forEach(id => betweenness[id] = 0);

    // For each source node, BFS to find shortest paths
    ids.forEach(source => {
      const stack = [];
      const pred = {};
      const sigma = {};
      const dist = {};

      ids.forEach(id => {
        pred[id] = [];
        sigma[id] = 0;
        dist[id] = -1;
      });

      sigma[source] = 1;
      dist[source] = 0;
      const queue = [source];

      while (queue.length > 0) {
        const v = queue.shift();
        stack.push(v);
        adj[v].forEach(w => {
          if (dist[w] < 0) {
            queue.push(w);
            dist[w] = dist[v] + 1;
          }
          if (dist[w] === dist[v] + 1) {
            sigma[w] += sigma[v];
            pred[w].push(v);
          }
        });
      }

      const delta = {};
      ids.forEach(id => delta[id] = 0);

      while (stack.length > 0) {
        const w = stack.pop();
        pred[w].forEach(v => {
          delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
        });
        if (w !== source) betweenness[w] += delta[w];
      }
    });

    // Normalise
    const max = Math.max(...Object.values(betweenness)) || 1;
    const result = {};
    ids.forEach(id => result[id] = betweenness[id] / max);
    return result;
  }

  // ---- Community Detection (simple label propagation) ----
  function detectCommunities(graphData, iterations = 30) {
    const { nodes, edges } = graphData;
    const ids = nodes.map(n => n.id);

    // Undirected adjacency
    const adj = {};
    ids.forEach(id => adj[id] = []);
    edges.forEach(e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      adj[src].push(tgt);
      adj[tgt].push(src);
    });

    // Initialise: each node in its own community
    const label = {};
    ids.forEach((id, i) => label[id] = i);

    // Propagate
    for (let iter = 0; iter < iterations; iter++) {
      // Shuffle order each iteration
      const order = ids.slice().sort(() => Math.random() - 0.5);
      let changed = false;

      order.forEach(id => {
        const neighbors = adj[id];
        if (!neighbors.length) return;

        // Count labels of neighbors
        const labelCount = {};
        neighbors.forEach(nid => {
          const l = label[nid];
          labelCount[l] = (labelCount[l] || 0) + 1;
        });

        // Pick most frequent label (ties: lowest wins)
        const maxCount = Math.max(...Object.values(labelCount));
        const candidates = Object.keys(labelCount).filter(l => labelCount[l] === maxCount).map(Number);
        const newLabel = Math.min(...candidates);

        if (newLabel !== label[id]) {
          label[id] = newLabel;
          changed = true;
        }
      });

      if (!changed) break;
    }

    // Remap label IDs to sequential community numbers
    const uniqueLabels = [...new Set(Object.values(label))];
    const labelMap = {};
    uniqueLabels.forEach((l, i) => labelMap[l] = i);

    const communities = {};
    ids.forEach(id => communities[id] = labelMap[label[id]]);

    // Group nodes by community
    const groups = [];
    uniqueLabels.forEach((l, i) => {
      groups.push({
        id: i,
        nodes: ids.filter(id => labelMap[label[id]] === i)
      });
    });

    return { communities, groups };
  }

  // ---- Simulate node removal ----
  function simulateRemoval(graphData, removeNodeId) {
    const filteredNodes = graphData.nodes.filter(n => n.id !== removeNodeId);
    const filteredEdges = graphData.edges.filter(e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      return src !== removeNodeId && tgt !== removeNodeId;
    });

    const reducedGraph = { nodes: filteredNodes, edges: filteredEdges };

    // Recompute communities on reduced graph
    const { groups: newGroups } = detectCommunities(reducedGraph);

    // Count edges removed
    const edgesRemoved = graphData.edges.length - filteredEdges.length;

    // Compute fragmentation: number of disconnected components
    const fragmentation = newGroups.filter(g => g.nodes.length > 1).length;

    // Impact score: how many nodes are now isolated?
    const isolatedCount = newGroups.filter(g => g.nodes.length === 1).length;

    const removedNode = graphData.nodes.find(n => n.id === removeNodeId);

    return {
      removedNode: removedNode ? removedNode.label : removeNodeId,
      edgesRemoved,
      componentsBefore: detectCommunities(graphData).groups.filter(g => g.nodes.length > 1).length,
      componentsAfter: fragmentation,
      isolated: isolatedCount,
      nodesAffected: edgesRemoved, // approximate
      collapseRisk: edgesRemoved >= 4 ? 'CRITICAL' : edgesRemoved >= 2 ? 'HIGH' : 'MODERATE',
      summary: _buildSimSummary(removedNode, edgesRemoved, fragmentation, isolatedCount)
    };
  }

  function _buildSimSummary(node, edgesRemoved, fragmentation, isolated) {
    const name = node ? node.label : 'this node';
    if (edgesRemoved >= 5) {
      return `Removing <strong>${name}</strong> would sever ${edgesRemoved} connections and split the network into ${fragmentation} disconnected groups. This is the highest-impact arrest possible.`;
    } else if (edgesRemoved >= 3) {
      return `Removing <strong>${name}</strong> would break ${edgesRemoved} links and isolate ${isolated} node(s). This significantly weakens the criminal network.`;
    }
    return `Removing <strong>${name}</strong> would break ${edgesRemoved} link(s). The network would remain largely connected — a moderate disruption.`;
  }

  // ---- Full analysis run ----
  function analyseGraph(graphData) {
    const degree = degreeCentrality(graphData);
    const pr = pageRank(graphData);
    const betweenness = betweennessCentrality(graphData);
    const { communities, groups } = detectCommunities(graphData);

    // Composite threat score (for persons only)
    const scores = {};
    graphData.nodes.forEach(node => {
      const w_pr = 0.40, w_bet = 0.35, w_deg = 0.25;
      const composite = (pr[node.id] || 0) * w_pr +
                        (betweenness[node.id] || 0) * w_bet +
                        (degree[node.id] || 0) * w_deg;
      scores[node.id] = {
        pageRank: pr[node.id] || 0,
        betweenness: betweenness[node.id] || 0,
        degree: degree[node.id] || 0,
        composite,
        community: communities[node.id]
      };
    });

    return { scores, communities, groups, personNodes: graphData.nodes.filter(n => n.type === 'person') };
  }

  // ---- Render suspect rankings ----
  function renderSuspectRankings(container, graphData) {
    const { scores, groups } = analyseGraph(graphData);
    const personNodes = graphData.nodes.filter(n => n.type === 'person');

    const ranked = personNodes
      .map(n => ({ ...n, ...scores[n.id] }))
      .sort((a, b) => b.composite - a.composite);

    container.innerHTML = '';

    // Stats row
    const statsRow = document.createElement('div');
    statsRow.className = 'grid-4 mb-lg';
    const gangCount = groups.filter(g => g.nodes.length > 1).length;
    statsRow.innerHTML = `
      <div class="stat-card" style="--card-accent:var(--accent-primary)">
        <div class="stat-icon">👥</div>
        <div class="stat-value">${personNodes.length}</div>
        <div class="stat-label">Persons of Interest</div>
      </div>
      <div class="stat-card" style="--card-accent:var(--accent-tertiary)">
        <div class="stat-icon">🕸️</div>
        <div class="stat-value">${graphData.nodes.length}</div>
        <div class="stat-label">Total Network Nodes</div>
      </div>
      <div class="stat-card" style="--card-accent:var(--accent-secondary)">
        <div class="stat-icon">🔗</div>
        <div class="stat-value">${graphData.edges.length}</div>
        <div class="stat-label">Connections Mapped</div>
      </div>
      <div class="stat-card" style="--card-accent:var(--node-address)">
        <div class="stat-icon">⚡</div>
        <div class="stat-value">${gangCount}</div>
        <div class="stat-label">Gang Clusters</div>
      </div>
    `;
    container.appendChild(statsRow);

    // Ranked suspects
    const rankTitle = document.createElement('div');
    rankTitle.className = 'section-label mb-md';
    rankTitle.innerHTML = '🎯 Priority Arrest Targets — Ranked by Network Impact';
    container.appendChild(rankTitle);

    const rankList = document.createElement('div');
    rankList.style.cssText = 'display:flex;flex-direction:column;gap:8px';

    ranked.forEach((suspect, idx) => {
      const rankClass = idx === 0 ? 'rank-1' : idx === 1 ? 'rank-2' : idx === 2 ? 'rank-3' : 'rank-n';
      const threatTag = `tag-threat-${suspect.threatLevel || 'medium'}`;

      const el = document.createElement('div');
      el.className = 'suspect-rank-item';
      el.style.animationDelay = `${idx * 0.05}s`;
      el.innerHTML = `
        <div class="rank-number ${rankClass}">${idx + 1}</div>
        <div class="suspect-info">
          <div class="suspect-name">${suspect.label}</div>
          <div class="suspect-role">${suspect.subtype ? _roleLabel(suspect.subtype) : 'Person of Interest'}</div>
          <div style="display:flex;gap:6px;margin-top:4px">
            <span class="tag ${threatTag}" style="font-size:9px">${(suspect.threatLevel || 'medium').toUpperCase()} THREAT</span>
            <span class="tag tag-person" style="font-size:9px">CLUSTER ${(suspect.community || 0) + 1}</span>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;flex:0 0 200px">
          <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted)">
            <span>Authority (PageRank)</span>
            <span class="font-mono" style="color:var(--accent-tertiary)">${(suspect.pageRank * 100).toFixed(0)}%</span>
          </div>
          <div class="progress-bar" style="height:3px"><div class="progress-bar-fill accent" style="width:${suspect.pageRank * 100}%"></div></div>
          <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted)">
            <span>Brokerage</span>
            <span class="font-mono" style="color:var(--accent-secondary)">${(suspect.betweenness * 100).toFixed(0)}%</span>
          </div>
          <div class="progress-bar" style="height:3px"><div class="progress-bar-fill medium" style="width:${suspect.betweenness * 100}%"></div></div>
        </div>
        <div class="suspect-score-group">
          <div class="score-value">${(suspect.composite * 100).toFixed(0)}</div>
          <div class="score-label">Impact Score</div>
        </div>
      `;

      rankList.appendChild(el);
    });

    container.appendChild(rankList);

    // Gang clusters
    const clusterTitle = document.createElement('div');
    clusterTitle.className = 'section-label mb-md';
    clusterTitle.style.marginTop = 'var(--space-xl)';
    clusterTitle.innerHTML = '⚡ Detected Gang Clusters';
    container.appendChild(clusterTitle);

    const clusterGrid = document.createElement('div');
    clusterGrid.className = 'grid-3';
    const clusterColors = ['var(--accent-primary)', 'var(--accent-tertiary)', 'var(--node-address)', 'var(--accent-secondary)'];

    groups.filter(g => g.nodes.length > 1).forEach((group, i) => {
      const memberLabels = group.nodes.map(nodeId => {
        const n = graphData.nodes.find(x => x.id === nodeId);
        return n ? n.label : nodeId;
      });

      const card = document.createElement('div');
      card.className = 'stat-card';
      card.style.cssText = `--card-accent:${clusterColors[i % clusterColors.length]}`;
      card.innerHTML = `
        <div style="font-size:12px;font-weight:700;color:var(--text-primary);margin-bottom:8px">Cluster ${i + 1}</div>
        <div style="display:flex;flex-direction:column;gap:4px">
          ${memberLabels.slice(0, 5).map(l => `<div style="font-size:11px;color:var(--text-secondary)">• ${l}</div>`).join('')}
          ${memberLabels.length > 5 ? `<div style="font-size:10px;color:var(--text-muted)">+ ${memberLabels.length - 5} more</div>` : ''}
        </div>
        <div style="margin-top:8px;font-size:10px;color:var(--text-muted)">${group.nodes.length} connected entities</div>
      `;
      clusterGrid.appendChild(card);
    });

    container.appendChild(clusterGrid);

    return { ranked, groups };
  }

  // ---- Render simulation panel ----
  function renderSimulation(container, graphData, analysisResult) {
    const { ranked } = analysisResult;
    container.innerHTML = '';

    const desc = document.createElement('div');
    desc.className = 'alert alert-info mb-md';
    desc.innerHTML = `⚡ <span>Select a suspect and simulate what happens to the network if they are arrested. The system recalculates connectivity and shows fragmentation impact.</span>`;
    container.appendChild(desc);

    const selectRow = document.createElement('div');
    selectRow.style.cssText = 'display:flex;gap:8px;margin-bottom:16px';

    const select = document.createElement('select');
    select.id = 'sim-node-select';
    select.style.cssText = `
      flex:1;
      background:var(--bg-input);
      border:1px solid var(--border-moderate);
      border-radius:var(--radius-md);
      color:var(--text-primary);
      font-size:13px;
      padding:8px 12px;
      font-family:'Inter',sans-serif;
      outline:none;
      cursor:pointer;
    `;

    graphData.nodes.filter(n => n.type === 'person').forEach(node => {
      const opt = document.createElement('option');
      opt.value = node.id;
      opt.textContent = node.label;
      select.appendChild(opt);
    });

    const simBtn = document.createElement('button');
    simBtn.className = 'btn btn-primary';
    simBtn.textContent = '⚡ Run Simulation';
    simBtn.onclick = () => {
      const nodeId = select.value;
      const result = simulateRemoval(graphData, nodeId);
      _renderSimResult(container, result);
      CINASAudit.record('SIMULATION', { removedNode: result.removedNode });
    };

    selectRow.appendChild(select);
    selectRow.appendChild(simBtn);
    container.appendChild(selectRow);
  }

  function _renderSimResult(container, result) {
    // Remove old result
    const old = container.querySelector('.simulation-result');
    if (old) old.remove();

    const riskColor = result.collapseRisk === 'CRITICAL' ? 'var(--threat-high)' : result.collapseRisk === 'HIGH' ? 'var(--threat-medium)' : 'var(--accent-success)';

    const el = document.createElement('div');
    el.className = 'simulation-result';
    el.innerHTML = `
      <div class="sim-title">
        Simulation Result: <span style="color:var(--accent-primary)">${result.removedNode}</span> Removed
      </div>
      <div style="display:inline-block;padding:4px 12px;background:${riskColor}22;border:1px solid ${riskColor}44;border-radius:999px;color:${riskColor};font-size:11px;font-weight:700;margin-bottom:12px">
        ${result.collapseRisk} IMPACT
      </div>
      <div class="sim-description mb-md">${result.summary}</div>
      <div>
        <div class="sim-metric">
          <span class="sim-metric-label">Connections severed</span>
          <span class="sim-metric-value ${result.edgesRemoved >= 4 ? 'critical' : result.edgesRemoved >= 2 ? 'warning' : 'ok'}">${result.edgesRemoved}</span>
        </div>
        <div class="sim-metric">
          <span class="sim-metric-label">Network clusters before</span>
          <span class="sim-metric-value">${result.componentsBefore}</span>
        </div>
        <div class="sim-metric">
          <span class="sim-metric-label">Network clusters after</span>
          <span class="sim-metric-value ${result.componentsAfter > result.componentsBefore ? 'warning' : 'ok'}">${result.componentsAfter}</span>
        </div>
        <div class="sim-metric">
          <span class="sim-metric-label">Nodes isolated</span>
          <span class="sim-metric-value ${result.isolated > 2 ? 'critical' : result.isolated > 0 ? 'warning' : 'ok'}">${result.isolated}</span>
        </div>
      </div>
    `;
    container.appendChild(el);
  }

  function _roleLabel(subtype) {
    const map = {
      mastermind: '🎯 Mastermind / Financier',
      coordinator: '⚙️ Operations Coordinator',
      financial: '💰 Financial Handler',
      enforcer: '💪 Street Enforcer',
      hawala: '🏦 Hawala Operator',
      associate: '🔗 Associate',
      unidentified: '❓ Unidentified'
    };
    return map[subtype] || subtype;
  }

  return { analyseGraph, renderSuspectRankings, renderSimulation, simulateRemoval, detectCommunities };
})();
