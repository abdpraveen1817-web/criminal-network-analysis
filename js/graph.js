// ============================================================
// CINAS — D3.js Force-Directed Graph
// ============================================================

const CINASGraph = (() => {
  let svg, simulation, g, zoom;
  let currentData = { nodes: [], edges: [] };
  let selectedNodeId = null;
  let activeFilters = new Set(['person', 'phone', 'vehicle', 'bank', 'company', 'address']);

  const NODE_CONFIG = {
    person:  { r: 22, icon: '👤', color: '#e63946', fill: '#1a0d0d', glow: 'rgba(230,57,70,0.5)' },
    phone:   { r: 14, icon: '📱', color: '#4cc9f0', fill: '#0d1520', glow: 'rgba(76,201,240,0.4)' },
    vehicle: { r: 14, icon: '🚗', color: '#f4a261', fill: '#1a1005', glow: 'rgba(244,162,97,0.4)' },
    bank:    { r: 14, icon: '💰', color: '#2dc653', fill: '#0a1a0d', glow: 'rgba(45,198,83,0.4)' },
    company: { r: 16, icon: '🏢', color: '#a8dadc', fill: '#0d1a1a', glow: 'rgba(168,218,220,0.4)' },
    address: { r: 13, icon: '📍', color: '#9b72cf', fill: '#130d1a', glow: 'rgba(155,114,207,0.4)' }
  };

  function init(containerId, graphData) {
    currentData = JSON.parse(JSON.stringify(graphData)); // deep copy
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = '';

    const W = container.clientWidth;
    const H = container.clientHeight;

    // Create SVG
    svg = d3.select(container)
      .append('svg')
      .attr('id', 'graph-svg')
      .attr('width', W)
      .attr('height', H);

    // Defs: gradients, filters, arrows
    _addDefs(svg, W, H);

    // Background radial gradient
    svg.append('rect')
      .attr('width', W)
      .attr('height', H)
      .attr('fill', 'url(#bgGradient)');

    // Main transform group
    g = svg.append('g').attr('class', 'graph-root');

    // Zoom behaviour
    zoom = d3.zoom()
      .scaleExtent([0.15, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Render
    _render(graphData, W, H);
  }

  function _addDefs(svg, W, H) {
    const defs = svg.append('defs');

    // Background gradient
    const bgGrad = defs.append('radialGradient')
      .attr('id', 'bgGradient')
      .attr('cx', '30%').attr('cy', '40%')
      .attr('r', '70%');
    bgGrad.append('stop').attr('offset', '0%').attr('stop-color', '#0d0b15').attr('stop-opacity', 1);
    bgGrad.append('stop').attr('offset', '100%').attr('stop-color', '#080b10').attr('stop-opacity', 1);

    // Glow filters for each node type
    Object.entries(NODE_CONFIG).forEach(([type, cfg]) => {
      const filter = defs.append('filter')
        .attr('id', `glow-${type}`)
        .attr('x', '-50%').attr('y', '-50%')
        .attr('width', '200%').attr('height', '200%');
      filter.append('feGaussianBlur')
        .attr('in', 'SourceGraphic')
        .attr('stdDeviation', '4')
        .attr('result', 'blur');
      const merge = filter.append('feMerge');
      merge.append('feMergeNode').attr('in', 'blur');
      merge.append('feMergeNode').attr('in', 'SourceGraphic');
    });

    // Arrow markers
    [
      { id: 'arrow-default', color: '#4a5568' },
      { id: 'arrow-called', color: '#4cc9f0' },
      { id: 'arrow-money', color: '#2dc653' },
    ].forEach(({ id, color }) => {
      defs.append('marker')
        .attr('id', id)
        .attr('viewBox', '0 -4 8 8')
        .attr('refX', 12)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-4L8,0L0,4')
        .attr('fill', color);
    });
  }

  function _render(graphData, W, H) {
    // Filter nodes/edges by active filter chips
    const visibleNodes = graphData.nodes.filter(n => activeFilters.has(n.type));
    const visibleNodeIds = new Set(visibleNodes.map(n => n.id));
    const visibleEdges = graphData.edges.filter(e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      return visibleNodeIds.has(src) && visibleNodeIds.has(tgt);
    });

    // Simulation
    simulation = d3.forceSimulation(visibleNodes)
      .force('link', d3.forceLink(visibleEdges)
        .id(d => d.id)
        .distance(d => {
          const srcType = d.source.type || 'person';
          const tgtType = d.target.type || 'person';
          if (srcType === 'person' && tgtType === 'person') return 140;
          if (srcType === 'person' || tgtType === 'person') return 100;
          return 70;
        })
        .strength(d => 0.3 + (d.weight || 1) * 0.05)
      )
      .force('charge', d3.forceManyBody().strength(d => {
        return (NODE_CONFIG[d.type] || NODE_CONFIG.person).r * -30;
      }))
      .force('center', d3.forceCenter(W / 2, H / 2).strength(0.05))
      .force('collision', d3.forceCollide().radius(d => (NODE_CONFIG[d.type]?.r || 16) + 20))
      .force('x', d3.forceX(W / 2).strength(0.02))
      .force('y', d3.forceY(H / 2).strength(0.02));

    // Edges
    const edgeG = g.append('g').attr('class', 'edges');
    const link = edgeG.selectAll('.link')
      .data(visibleEdges)
      .join('line')
      .attr('class', d => `link link-${d.type || 'default'}`)
      .attr('stroke-width', d => Math.max(1, (d.weight || 1) * 0.5))
      .attr('marker-end', d => {
        if (d.type === 'called') return 'url(#arrow-called)';
        if (d.type === 'transfers_to' || d.type === 'bank_account') return 'url(#arrow-money)';
        return '';
      });

    // Edge labels (only for labelled edges)
    const edgeLabelG = g.append('g').attr('class', 'edge-labels');
    const edgeLabel = edgeLabelG.selectAll('.edge-label')
      .data(visibleEdges.filter(e => e.label))
      .join('text')
      .attr('class', 'edge-label')
      .text(d => d.label);

    // Nodes
    const nodeG = g.append('g').attr('class', 'nodes');
    const node = nodeG.selectAll('.node')
      .data(visibleNodes)
      .join('g')
      .attr('class', d => `node node-${d.type || 'person'}`)
      .attr('id', d => `node-${d.id}`)
      .call(d3.drag()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended)
      )
      .on('click', (event, d) => {
        event.stopPropagation();
        _selectNode(d, node, link);
      })
      .on('mouseover', (event, d) => _showTooltip(event, d))
      .on('mouseout', _hideTooltip);

    // Glow circle (behind)
    node.append('circle')
      .attr('class', 'glow-ring')
      .attr('r', d => (NODE_CONFIG[d.type]?.r || 16) + 8)
      .attr('fill', 'none')
      .attr('stroke', d => NODE_CONFIG[d.type]?.color || '#e63946')
      .attr('stroke-width', 0.5)
      .attr('opacity', 0.2);

    // Main circle
    node.append('circle')
      .attr('r', d => NODE_CONFIG[d.type]?.r || 16)
      .attr('fill', d => NODE_CONFIG[d.type]?.fill || '#1a0d0d')
      .attr('stroke', d => NODE_CONFIG[d.type]?.color || '#e63946')
      .attr('stroke-width', 2)
      .attr('filter', d => `url(#glow-${d.type || 'person'})`);

    // Icon
    node.append('text')
      .attr('class', 'node-icon')
      .attr('y', 1)
      .text(d => NODE_CONFIG[d.type]?.icon || '●');

    // Label (below)
    node.append('text')
      .attr('class', 'node-label')
      .attr('y', d => (NODE_CONFIG[d.type]?.r || 16) + 8)
      .text(d => _truncate(d.label, 16));

    // Highlight high-centrality nodes
    visibleNodes.forEach(n => {
      if ((n.centrality || 0) > 0.8) {
        d3.select(`#node-${n.id}`).classed('highlighted', true);
      }
    });

    // Simulation tick
    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      edgeLabel
        .attr('x', d => (d.source.x + d.target.x) / 2)
        .attr('y', d => (d.source.y + d.target.y) / 2);

      node.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    // Click on background to deselect
    svg.on('click', () => {
      selectedNodeId = null;
      _dimNone(node, link);
      _closeDetailPanel();
    });
  }

  function _selectNode(d, node, link) {
    selectedNodeId = d.id;

    // Dim non-connected
    const connectedIds = new Set([d.id]);
    link.each(e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      if (src === d.id) connectedIds.add(tgt);
      if (tgt === d.id) connectedIds.add(src);
    });

    node.classed('dimmed', n => !connectedIds.has(n.id))
        .classed('selected', n => n.id === d.id);

    link.classed('dimmed', e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      return src !== d.id && tgt !== d.id;
    })
    .classed('highlighted', e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      return src === d.id || tgt === d.id;
    });

    _openDetailPanel(d, connectedIds);
  }

  function _dimNone(node, link) {
    node.classed('dimmed', false).classed('selected', false);
    link.classed('dimmed', false).classed('highlighted', false);
  }

  // ---- Tooltip ----
  function _showTooltip(event, d) {
    const tt = document.getElementById('graph-tooltip');
    if (!tt) return;
    const cfg = NODE_CONFIG[d.type] || NODE_CONFIG.person;

    tt.innerHTML = `
      <div class="tooltip-name" style="color:${cfg.color}">${cfg.icon} ${d.label}</div>
      <div class="tooltip-row"><span class="tooltip-key">Type</span><span>${d.type}</span></div>
      ${d.subtype ? `<div class="tooltip-row"><span class="tooltip-key">Role</span><span>${d.subtype}</span></div>` : ''}
      ${d.centrality ? `<div class="tooltip-row"><span class="tooltip-key">Centrality</span><span>${(d.centrality * 100).toFixed(0)}%</span></div>` : ''}
      ${d.threatLevel ? `<div class="tooltip-row"><span class="tooltip-key">Threat</span><span style="color:${d.threatLevel === 'high' ? 'var(--threat-high)' : d.threatLevel === 'medium' ? 'var(--threat-medium)' : 'var(--threat-low)'}">${d.threatLevel.toUpperCase()}</span></div>` : ''}
      <div style="margin-top:6px;font-size:9px;color:var(--text-muted)">Click to expand connections</div>
    `;

    tt.classList.add('visible');
    _positionTooltip(event, tt);
  }

  function _hideTooltip() {
    const tt = document.getElementById('graph-tooltip');
    if (tt) tt.classList.remove('visible');
  }

  function _positionTooltip(event, tt) {
    const x = event.clientX + 15;
    const y = event.clientY - 10;
    tt.style.left = `${Math.min(x, window.innerWidth - 240)}px`;
    tt.style.top = `${Math.min(y, window.innerHeight - 150)}px`;
  }

  // ---- Node detail side panel ----
  function _openDetailPanel(d, connectedIds) {
    const panel = document.getElementById('node-detail-panel');
    if (!panel) return;
    const cfg = NODE_CONFIG[d.type] || NODE_CONFIG.person;

    // Find connected nodes
    const connectedNodes = currentData.nodes.filter(n => connectedIds.has(n.id) && n.id !== d.id);
    const connEdges = currentData.edges.filter(e => {
      const src = e.source.id || e.source;
      const tgt = e.target.id || e.target;
      return src === d.id || tgt === d.id;
    });

    panel.innerHTML = `
      <button class="detail-close" onclick="CINASGraph.closeDetailPanel()">✕</button>
      <div class="detail-node-icon">${cfg.icon}</div>
      <div class="detail-node-name" style="color:${cfg.color}">${d.label}</div>
      <div class="detail-node-type">${d.type}${d.subtype ? ' · ' + d.subtype : ''}</div>
      ${d.threatLevel ? `<div class="tag tag-threat-${d.threatLevel}" style="margin-bottom:12px">${d.threatLevel.toUpperCase()} THREAT</div>` : ''}
      ${d.centrality ? `
        <div class="detail-attr">
          <div class="detail-attr-key">Network Centrality</div>
          <div class="detail-attr-val">${(d.centrality * 100).toFixed(0)}%</div>
        </div>
      ` : ''}
      <div class="detail-attr">
        <div class="detail-attr-key">Direct Connections</div>
        <div class="detail-attr-val">${connectedIds.size - 1}</div>
      </div>
      <div class="detail-connections">
        <div class="detail-conn-title">Connected To</div>
        ${connectedNodes.slice(0, 8).map(cn => {
          const cn_cfg = NODE_CONFIG[cn.type] || NODE_CONFIG.person;
          const edge = connEdges.find(e => {
            const src = e.source.id || e.source;
            const tgt = e.target.id || e.target;
            return (src === d.id && tgt === cn.id) || (src === cn.id && tgt === d.id);
          });
          return `
            <div class="detail-conn-item" onclick="CINASGraph.focusNode('${cn.id}')">
              <span>${cn_cfg.icon}</span>
              <span style="flex:1">${cn.label}</span>
              <span style="font-size:9px;color:var(--text-muted)">${edge ? edge.type : ''}</span>
            </div>
          `;
        }).join('')}
        ${connectedNodes.length > 8 ? `<div style="font-size:10px;color:var(--text-muted);padding:4px 6px">+${connectedNodes.length - 8} more connections</div>` : ''}
      </div>
    `;

    panel.classList.add('open');
  }

  function _closeDetailPanel() {
    const panel = document.getElementById('node-detail-panel');
    if (panel) panel.classList.remove('open');
  }

  // ---- Graph controls ----
  function zoomIn() { if (svg) svg.transition().call(zoom.scaleBy, 1.3); }
  function zoomOut() { if (svg) svg.transition().call(zoom.scaleBy, 0.77); }
  function zoomFit() {
    if (!svg) return;
    svg.transition().call(zoom.transform, d3.zoomIdentity.translate(0, 0).scale(1));
  }

  function toggleFilter(type) {
    if (activeFilters.has(type)) {
      activeFilters.delete(type);
    } else {
      activeFilters.add(type);
    }
    refresh();
  }

  function refresh() {
    if (!svg) return;
    const container = document.getElementById('graph-canvas');
    if (!container) return;
    if (simulation) simulation.stop();
    g.selectAll('*').remove();
    const W = container.clientWidth;
    const H = container.clientHeight;
    _render(currentData, W, H);
  }

  function focusNode(nodeId) {
    const node = currentData.nodes.find(n => n.id === nodeId);
    if (!node || !svg) return;
    // Pan to node
    svg.transition().duration(500)
      .call(zoom.translateTo, node.x || 0, node.y || 0);
  }

  function closeDetailPanel() { _closeDetailPanel(); }

  // ---- Drag handlers ----
  function dragstarted(event) {
    if (!event.active) simulation.alphaTarget(0.3).restart();
    event.subject.fx = event.subject.x;
    event.subject.fy = event.subject.y;
  }

  function dragged(event) {
    event.subject.fx = event.x;
    event.subject.fy = event.y;
  }

  function dragended(event) {
    if (!event.active) simulation.alphaTarget(0);
    // Keep node pinned after drag
  }

  // ---- Helpers ----
  function _truncate(str, max) {
    return str && str.length > max ? str.slice(0, max) + '…' : str;
  }

  return { init, zoomIn, zoomOut, zoomFit, toggleFilter, focusNode, closeDetailPanel, refresh };
})();
