// ============================================================
// CINAS — File Ingest Module
// ============================================================

const CINASIngest = (() => {
  let uploadedFiles = [];
  let onFilesUpdated = null;

  // File type icons
  const FILE_ICONS = {
    'pdf': { icon: '📄', class: 'pdf' },
    'csv': { icon: '📊', class: 'csv' },
    'xlsx': { icon: '📗', class: 'xlsx' },
    'xls': { icon: '📗', class: 'xlsx' },
    'jpg': { icon: '🖼️', class: 'img' },
    'jpeg': { icon: '🖼️', class: 'img' },
    'png': { icon: '🖼️', class: 'img' },
    'txt': { icon: '📝', class: 'pdf' }
  };

  function getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    return FILE_ICONS[ext] || { icon: '📁', class: 'pdf' };
  }

  // Read file text content
  async function readFileText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = e => resolve(e.target.result);
      reader.onerror = reject;

      const ext = file.name.split('.').pop().toLowerCase();
      if (['jpg', 'jpeg', 'png'].includes(ext)) {
        // For images: simulate OCR with placeholder
        resolve(`[SCANNED IMAGE: ${file.name}]\n[OCR simulation — upload text files or CSV for full extraction]\n`);
      } else {
        reader.readAsText(file);
      }
    });
  }

  // Compute SHA-256 of file content
  async function hashFile(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Format file size
  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  // Process a single file
  async function processFile(file) {
    const text = await readFileText(file);
    const hash = await hashFile(text);
    const iconInfo = getFileIcon(file.name);

    const fileObj = {
      id: `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      size: formatSize(file.size),
      type: iconInfo.class,
      icon: iconInfo.icon,
      iconClass: iconInfo.class,
      hash,
      uploadedAt: new Date().toISOString(),
      content: text,
      processed: false
    };

    uploadedFiles.push(fileObj);

    // Record in audit
    await CINASAudit.record('FILE_UPLOAD', {
      filename: file.name,
      size: fileObj.size,
      hash: hash.slice(0, 16) + '…'
    });

    return fileObj;
  }

  // Load demo case files
  async function loadDemoFiles() {
    if (!window.DEMO_CASE) return [];
    uploadedFiles = [];

    for (const doc of DEMO_CASE.documents) {
      uploadedFiles.push({
        id: doc.id,
        name: doc.name,
        size: doc.size,
        type: doc.type,
        icon: FILE_ICONS[doc.name.split('.').pop().toLowerCase()]?.icon || '📁',
        iconClass: FILE_ICONS[doc.name.split('.').pop().toLowerCase()]?.class || 'pdf',
        hash: doc.hash,
        uploadedAt: doc.uploadedAt,
        content: doc.content,
        processed: true
      });
    }

    if (onFilesUpdated) onFilesUpdated(uploadedFiles);
    return uploadedFiles;
  }

  // Set callback for file updates
  function onUpdate(cb) { onFilesUpdated = cb; }

  // Get all uploaded files
  function getFiles() { return uploadedFiles; }

  // Render file list into a container
  function renderFileList(container, files) {
    container.innerHTML = '';

    if (files.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding:var(--space-xl)">
          <div class="empty-state-icon">📂</div>
          <div class="empty-state-title">No files uploaded</div>
          <div class="empty-state-desc">Drag and drop files or click the upload zone to begin</div>
        </div>
      `;
      return;
    }

    files.forEach(f => {
      const el = document.createElement('div');
      el.className = 'file-item';
      el.id = `file-item-${f.id}`;
      el.innerHTML = `
        <div class="file-icon ${f.iconClass}">${f.icon}</div>
        <div class="file-meta">
          <div class="file-name">${f.name}</div>
          <div class="file-detail">${f.type} · ${f.size} · ${_formatTime(f.uploadedAt)}</div>
          <div class="file-hash">SHA-256: ${f.hash.slice(0, 24)}…</div>
        </div>
        <div class="file-status ${f.processed ? 'processed' : 'pending'}">
          ${f.processed ? '✓ Extracted' : '⏳ Pending'}
        </div>
      `;
      container.appendChild(el);
    });
  }

  function _formatTime(iso) {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  // Render upload zone
  function initDropZone(dropZoneId, fileListId, onFilesReady) {
    const dropZone = document.getElementById(dropZoneId);
    const fileListContainer = document.getElementById(fileListId);
    if (!dropZone) return;

    // Drag events
    dropZone.addEventListener('dragover', e => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
      dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', async e => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const files = Array.from(e.dataTransfer.files);
      await _handleFiles(files, fileListContainer, onFilesReady);
    });

    // File input change
    const input = dropZone.querySelector('input[type="file"]');
    if (input) {
      input.addEventListener('change', async e => {
        const files = Array.from(e.target.files);
        await _handleFiles(files, fileListContainer, onFilesReady);
        input.value = ''; // reset so same file can be re-uploaded
      });
    }
  }

  async function _handleFiles(files, container, callback) {
    const newFiles = [];
    for (const file of files) {
      const processed = await processFile(file);
      newFiles.push(processed);
    }

    if (container) renderFileList(container, uploadedFiles);
    if (onFilesUpdated) onFilesUpdated(uploadedFiles);
    if (callback) callback(newFiles);

    CINASApp.showToast(`${newFiles.length} file${newFiles.length !== 1 ? 's' : ''} uploaded & hashed`, 'success');
    CINASApp.updateStats();
  }

  return { loadDemoFiles, getFiles, renderFileList, initDropZone, onUpdate };
})();
