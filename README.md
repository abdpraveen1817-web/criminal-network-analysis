# 🕸️ CINAS — Criminal Intelligence Network Analysis System

> **An advanced browser-based criminal intelligence tool** that reads case documents, automatically extracts entities, resolves duplicate identities, and maps criminal networks — with blockchain-verified audit trails for court admissibility.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-blue?style=for-the-badge)](https://YOUR-USERNAME.github.io/cinas)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)
![Zero Backend](https://img.shields.io/badge/Backend-None%20(Pure%20JS)-orange?style=for-the-badge)

---

## 🎯 The Problem

Police have tons of data — FIRs, call records, bank statements, surveillance notes. But it's all sitting in separate files. Nobody can see the **big picture** of who is connected to whom.

## 💡 What CINAS Does

A system that reads all that data and draws a map of the criminal network — then tells the officer **who matters most**.

---

## 🚀 6 Core Modules

### 1. 📁 Ingest
Upload FIRs, call records, bank statements. The system reads PDFs, scans, and spreadsheets. Every file is immediately SHA-256 hashed and logged to the audit trail.

### 2. 🔍 Entity Extraction
Automatically finds:
- 👤 **Names** (context-guided proper noun detection)
- 📱 **Phone numbers** (Indian 10-digit patterns)
- 🚗 **Vehicle numbers** (Indian RTO format: MH-01-AB-1234)
- 💰 **Bank accounts** & IFSC codes
- 🏢 **Companies** (Pvt Ltd, LLP, etc.)
- 📍 **Addresses**

### 3. 🧩 Identity Resolution ⭐ (The Hard Part)
_"Md. Salim", "Salim Khan", "SALIM S/O ABDUL"_ — these are probably one person.

Uses a composite matching engine:
- **Levenshtein distance** — character-level similarity
- **Token-Set Ratio** — handles reordered name tokens
- **Soundex phonetics** — catches spelling variations
- **Interactive merge UI** — officer confirms or rejects each candidate

### 4. 🕸️ Network Graph (D3.js)
- Force-directed interactive graph
- 6 node types, colour-coded: Person, Phone, Vehicle, Bank Account, Company, Address
- Click any node → dims non-connected nodes, shows connection panel
- Drag nodes, zoom, pan
- Filter by entity type

### 5. 📊 Network Analysis
| Question | Algorithm |
|----------|-----------|
| Who is the boss? | PageRank centrality |
| Who is the middleman? | Betweenness centrality |
| How many gangs? | Label propagation community detection |
| Who to arrest first? | Composite impact score |
| What happens if we arrest X? | Node-removal simulation |

### 6. 🔐 Blockchain Audit Trail
- Every action (upload, merge, analysis, export) creates a ledger entry
- Each entry is SHA-256 chained to the previous
- Tamper detection: any edit breaks the hash chain
- Export full JSON for court submission

---

## 🖥️ Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Pure HTML5 + Vanilla JS (no build step) |
| Graph | D3.js v7 (force-directed) |
| Crypto | Web Crypto API (SHA-256) |
| Storage | LocalStorage (session persistence) |
| Styling | Vanilla CSS with custom design tokens |
| Fonts | Google Fonts (Inter + JetBrains Mono) |

> **Zero backend. Zero dependencies to install. Everything runs in the browser.**

---

## ⚡ Quick Start (Local)

```bash
# Clone the repo
git clone https://github.com/YOUR-USERNAME/cinas.git
cd cinas

# Serve locally (any static server)
python3 -m http.server 8080
# or: npx serve .
# or: just open index.html in a browser
```

Open [http://localhost:8080](http://localhost:8080) and click **"⚡ Load Operation Redweb Demo"**.

---

## 🎮 Demo Case — Operation Redweb

A pre-loaded fictitious case with:
- 4 documents (FIR, call records, bank statement, surveillance notes)
- 47 extracted entities
- 3 identity merge candidates
- 20-node criminal network
- 2 gang clusters + 1 hawala connector
- 8-entry blockchain audit trail

> ⚠️ All names, numbers, and cases in the demo are **completely fictitious** and for demonstration purposes only.

---

## 📸 Screenshots

### Network Graph
_Interactive D3.js force-directed graph with 6 node types_

### Identity Resolution
_Fuzzy matching UI showing merge candidates with confidence scores_

### Arrest Simulation
_Remove a node and see how the network fragments_

---

## 🏗️ Project Structure

```
cinas/
├── index.html              # SPA shell
├── css/
│   ├── main.css            # Design system & components
│   └── graph.css           # D3 graph styles
├── js/
│   ├── app.js              # Router & state manager
│   ├── ingest.js           # File upload & parsing
│   ├── extract.js          # Entity extraction engine
│   ├── resolve.js          # Identity resolution (fuzzy matching)
│   ├── graph.js            # D3 force graph
│   ├── analysis.js         # Centrality & community detection
│   └── audit.js            # Blockchain ledger
└── data/
    └── demo_case.js        # Operation Redweb demo data
```

---

## 🔒 Privacy

**All processing happens entirely in your browser.** No data is ever sent to any server. Files you upload never leave your machine.

---

## 📄 License

MIT License — free to use, modify, and deploy.

---

*Built with ❤️ for law enforcement intelligence analysis*
