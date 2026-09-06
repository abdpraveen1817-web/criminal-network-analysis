// OPERATION REDWEB — Demo Case Data
// Fictitious data for demonstration purposes only

window.DEMO_CASE = {
  name: "Operation Redweb",
  caseNumber: "FIR/2024/MH/0047",
  filingDate: "2024-03-15",
  district: "Mumbai Metropolitan",
  status: "Under Investigation",

  documents: [
    {
      id: "doc_1",
      name: "FIR_0047_Primary.pdf",
      type: "FIR",
      size: "124 KB",
      hash: "a3f4b2c1d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2",
      uploadedAt: "2024-03-15T09:12:00Z",
      content: `FIRST INFORMATION REPORT
Case No: FIR/2024/MH/0047
Police Station: Andheri West PS, Mumbai
Date: 15 March 2024

COMPLAINANT: Inspector Rajan Verma, Badge No: MH-3421

DETAILS OF OFFENCE:
Based on intelligence inputs, a major hawala and extortion racket has been uncovered operating across Mumbai and Pune districts. 

KEY ACCUSED:
1. Arjun Mehta, S/O Ramesh Mehta, R/O Flat 7B, Seaview Apartments, Andheri West, Mumbai - 400058
   Contact: 9876543210
   Alleged role: Mastermind and financier

2. Md. Salim, S/O Abdul Karim, R/O 14/A, Kurla East, Mumbai - 400024
   Contact: 9823456789
   Alleged role: Operations coordinator

3. Priya Nair, D/O Krishnan Nair, R/O 202, Silver Heights, Bandra, Mumbai - 400050
   Contact: 9967812345
   Alleged role: Financial handler (shell companies)

4. Raju Sharma, S/O Mohan Sharma, R/O Village Digha, Dist. Raigad, Maharashtra
   Contact: 9512378456
   Alleged role: Street-level enforcer

VEHICLES OBSERVED:
- MH-01-AB-4521 (Black SUV, suspected to belong to Arjun Mehta)
- MH-04-CD-7832 (White Sedan, seen at multiple drop locations)

BANK ACCOUNTS FLAGGED:
- HDFC Bank A/C: 50100234567891 (IFSC: HDFC0001234) — Priya Nair
- Kotak Bank A/C: 9876543210001 (IFSC: KKBK0004321) — Sunrise Trading Pvt Ltd

COMPANIES OF INTEREST:
- Sunrise Trading Pvt Ltd (Director: Priya Nair)
- RedGold Exports LLP (Linked to Arjun Mehta)

Signature: Insp. Rajan Verma
`
    },
    {
      id: "doc_2",
      name: "CallRecords_March2024.csv",
      type: "Call Records",
      size: "48 KB",
      hash: "b4e5c3d2e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a3b4",
      uploadedAt: "2024-03-16T10:30:00Z",
      content: `FROM,TO,DATE,DURATION_SECS,TOWER_LOCATION
9876543210,9823456789,2024-03-01,342,Andheri West
9823456789,9512378456,2024-03-01,187,Kurla East
9876543210,9967812345,2024-03-02,521,Andheri West
9967812345,9811223344,2024-03-02,98,Bandra West
9811223344,9823456789,2024-03-03,276,Dadar
9512378456,9876543210,2024-03-04,134,Raigad
9876543210,9700112233,2024-03-05,445,Andheri West
9700112233,9823456789,2024-03-05,312,Pune City
9823456789,9512378456,2024-03-06,209,Kurla East
9967812345,9876543210,2024-03-07,678,Bandra West
9811223344,9700112233,2024-03-08,156,Dadar
9876543210,9823456789,2024-03-09,423,Andheri West
9512378456,9811223344,2024-03-10,287,Raigad
9700112233,9967812345,2024-03-11,198,Pune City
9823456789,9876543210,2024-03-12,534,Kurla East
9967812345,9512378456,2024-03-13,312,Bandra West
9876543210,9811223344,2024-03-14,445,Andheri West
9700112233,9876543210,2024-03-14,267,Pune City`
    },
    {
      id: "doc_3",
      name: "BankStatement_SunriseTrading.xlsx",
      type: "Bank Statement",
      size: "87 KB",
      hash: "c5f6d4e3f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a3b4c5",
      uploadedAt: "2024-03-17T14:00:00Z",
      content: `DATE,DESCRIPTION,DEBIT,CREDIT,BALANCE
2024-02-01,Opening Balance,,,850000
2024-02-03,NEFT from ARJUN MEHTA,,500000,1350000
2024-02-05,Cash Withdrawal — Raju Sharma,200000,,1150000
2024-02-08,Transfer to REDGOLD EXPORTS LLP,300000,,850000
2024-02-12,RTGS from SALIM ENTERPRISES,,750000,1600000
2024-02-15,ATM Withdrawal — 9823456789 linked card,150000,,1450000
2024-02-18,Online Transfer — MH-04-CD-7832 purchase,450000,,1000000
2024-02-22,NEFT from ARJUN MEHTA,,600000,1600000
2024-02-28,Transfer to PRIYA NAIR PERSONAL,200000,,1400000
2024-03-02,RTGS from UNKNOWN — ref REDWEB,,900000,2300000
2024-03-05,Cash Withdrawal — Kurla Branch,300000,,2000000
2024-03-10,Transfer to OFFSHORE — CAYMAN ISLANDS,800000,,1200000`
    },
    {
      id: "doc_4",
      name: "SurveillanceNotes_WeekOf_Mar10.pdf",
      type: "Surveillance Report",
      size: "32 KB",
      hash: "d6a7e5f4a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a3b4c5d6",
      uploadedAt: "2024-03-18T09:00:00Z",
      content: `SURVEILLANCE LOG — OPERATION REDWEB
Team: SIT-4, Officer: Sub-Inspector Preetam Das
Period: 10 March — 14 March 2024

10 Mar: Subject ARJUN MEHTA observed leaving Seaview Apartments at 0930 hrs in vehicle MH-01-AB-4521. 
Met SALIM KHAN (alias Md. Salim, alias SALIM S/O ABDUL) at Sai Sweets, Andheri. 
Duration of meeting: 45 minutes.

11 Mar: Vehicle MH-04-CD-7832 observed outside Silver Heights Bandra. 
Registered owner traced: PRIYA NAIR. 
Vehicle also seen at Kurla warehouse (Plot 14, MIDC Kurla).

12 Mar: RAJU SHARMA (alias Raju Bhai) met unknown male near Dadar station.
Unknown male identified via CCTV as VIKRAM DESAI, no prior record.
Contact number obtained from tower dump: 9933445566

13 Mar: Phone intercept — conversation between 9876543210 and 9700112233.
9700112233 identified as DEEPAK RANE, Pune-based hawala operator.
Deepak Rane address: 45, Model Colony, Pune - 411016

14 Mar: PRIYA NAIR visited HDFC Bank branch Bandra. 
Withdrew Rs 2,00,000 cash. CCTV footage secured.
ARJUN MEHTA and DEEPAK RANE seen at Hotel Leela, Andheri — meeting lasted 2 hours.

ADDITIONAL INTEL:
- Shell company SUNRISE TRADING linked to property at Plot 14, MIDC Kurla
- REDGOLD EXPORTS LLP registered address: 7th Floor, Maker Chamber, Nariman Point
- Cayman Islands account suspected money laundering destination
`
    }
  ],

  // Pre-resolved entities for demo (normally computed by extract.js)
  entities: {
    persons: [
      { id: "p1", canonicalName: "Arjun Mehta", aliases: ["ARJUN MEHTA", "Arjun Mehta"], phones: ["9876543210"], addresses: ["Flat 7B, Seaview Apartments, Andheri West, Mumbai"], role: "Mastermind", threatLevel: "high" },
      { id: "p2", canonicalName: "Md. Salim", aliases: ["Md. Salim", "SALIM KHAN", "SALIM S/O ABDUL", "Salim Enterprises"], phones: ["9823456789"], addresses: ["14/A, Kurla East, Mumbai"], role: "Operations Coordinator", threatLevel: "high" },
      { id: "p3", canonicalName: "Priya Nair", aliases: ["PRIYA NAIR", "Priya Nair"], phones: ["9967812345"], addresses: ["202, Silver Heights, Bandra, Mumbai"], role: "Financial Handler", threatLevel: "high" },
      { id: "p4", canonicalName: "Raju Sharma", aliases: ["Raju Sharma", "RAJU SHARMA", "Raju Bhai"], phones: ["9512378456"], addresses: ["Village Digha, Dist. Raigad"], role: "Enforcer", threatLevel: "medium" },
      { id: "p5", canonicalName: "Deepak Rane", aliases: ["DEEPAK RANE", "Deepak Rane"], phones: ["9700112233"], addresses: ["45, Model Colony, Pune"], role: "Hawala Operator", threatLevel: "medium" },
      { id: "p6", canonicalName: "Vikram Desai", aliases: ["VIKRAM DESAI"], phones: ["9933445566"], addresses: [], role: "Unknown Associate", threatLevel: "low" },
      { id: "p7", canonicalName: "Unknown Operative", aliases: [], phones: ["9811223344"], addresses: [], role: "Unidentified", threatLevel: "low" }
    ],
    vehicles: [
      { id: "v1", number: "MH-01-AB-4521", type: "Black SUV", owner: "p1" },
      { id: "v2", number: "MH-04-CD-7832", type: "White Sedan", owner: "p3" }
    ],
    bankAccounts: [
      { id: "b1", number: "50100234567891", bank: "HDFC", ifsc: "HDFC0001234", holder: "p3" },
      { id: "b2", number: "9876543210001", bank: "Kotak", ifsc: "KKBK0004321", holder: "co1" }
    ],
    companies: [
      { id: "co1", name: "Sunrise Trading Pvt Ltd", director: "p3", address: "Plot 14, MIDC Kurla" },
      { id: "co2", name: "RedGold Exports LLP", linked: "p1", address: "7th Floor, Maker Chamber, Nariman Point" }
    ],
    addresses: [
      { id: "a1", label: "Seaview Apartments, Andheri West", relatedTo: ["p1"] },
      { id: "a2", label: "14/A Kurla East", relatedTo: ["p2"] },
      { id: "a3", label: "Silver Heights, Bandra", relatedTo: ["p3"] },
      { id: "a4", label: "Plot 14, MIDC Kurla (Warehouse)", relatedTo: ["p2", "co1"] }
    ]
  },

  // Pre-computed graph for demo
  graphData: {
    nodes: [
      { id: "p1", label: "Arjun Mehta", type: "person", subtype: "mastermind", threatLevel: "high", centrality: 0.95 },
      { id: "p2", label: "Md. Salim", type: "person", subtype: "coordinator", threatLevel: "high", centrality: 0.82 },
      { id: "p3", label: "Priya Nair", type: "person", subtype: "financial", threatLevel: "high", centrality: 0.78 },
      { id: "p4", label: "Raju Sharma", type: "person", subtype: "enforcer", threatLevel: "medium", centrality: 0.45 },
      { id: "p5", label: "Deepak Rane", type: "person", subtype: "hawala", threatLevel: "medium", centrality: 0.62 },
      { id: "p6", label: "Vikram Desai", type: "person", subtype: "associate", threatLevel: "low", centrality: 0.22 },
      { id: "p7", label: "Unknown (9811223344)", type: "person", subtype: "unidentified", threatLevel: "low", centrality: 0.35 },
      { id: "ph1", label: "9876543210", type: "phone", centrality: 0.91 },
      { id: "ph2", label: "9823456789", type: "phone", centrality: 0.75 },
      { id: "ph3", label: "9967812345", type: "phone", centrality: 0.68 },
      { id: "ph4", label: "9512378456", type: "phone", centrality: 0.40 },
      { id: "ph5", label: "9700112233", type: "phone", centrality: 0.55 },
      { id: "v1", label: "MH-01-AB-4521", type: "vehicle", centrality: 0.30 },
      { id: "v2", label: "MH-04-CD-7832", type: "vehicle", centrality: 0.28 },
      { id: "b1", label: "HDFC A/C ...7891", type: "bank", centrality: 0.52 },
      { id: "b2", label: "Kotak A/C ...0001", type: "bank", centrality: 0.48 },
      { id: "co1", label: "Sunrise Trading", type: "company", centrality: 0.65 },
      { id: "co2", label: "RedGold Exports", type: "company", centrality: 0.44 },
      { id: "a1", label: "Andheri West Hub", type: "address", centrality: 0.38 },
      { id: "a4", label: "MIDC Kurla Warehouse", type: "address", centrality: 0.42 }
    ],
    edges: [
      { source: "p1", target: "ph1", type: "uses_phone", weight: 3 },
      { source: "p2", target: "ph2", type: "uses_phone", weight: 3 },
      { source: "p3", target: "ph3", type: "uses_phone", weight: 3 },
      { source: "p4", target: "ph4", type: "uses_phone", weight: 3 },
      { source: "p5", target: "ph5", type: "uses_phone", weight: 3 },
      { source: "ph1", target: "ph2", type: "called", weight: 5, label: "8 calls" },
      { source: "ph1", target: "ph3", type: "called", weight: 4, label: "4 calls" },
      { source: "ph1", target: "ph5", type: "called", weight: 3, label: "3 calls" },
      { source: "ph2", target: "ph4", type: "called", weight: 3, label: "3 calls" },
      { source: "ph3", target: "ph2", type: "called", weight: 2, label: "2 calls" },
      { source: "ph4", target: "ph1", type: "called", weight: 2, label: "2 calls" },
      { source: "ph5", target: "ph2", type: "called", weight: 2, label: "2 calls" },
      { source: "p7", target: "ph2", type: "called", weight: 2, label: "via unknown" },
      { source: "p4", target: "p6", type: "met", weight: 1, label: "met in person" },
      { source: "p1", target: "v1", type: "owns_vehicle", weight: 2 },
      { source: "p3", target: "v2", type: "owns_vehicle", weight: 2 },
      { source: "p3", target: "b1", type: "bank_account", weight: 2 },
      { source: "co1", target: "b2", type: "bank_account", weight: 2 },
      { source: "p3", target: "co1", type: "director", weight: 3 },
      { source: "p1", target: "co2", type: "linked", weight: 2 },
      { source: "co1", target: "b1", type: "transfers_to", weight: 4, label: "₹15L" },
      { source: "b1", target: "p3", type: "withdrawal", weight: 2, label: "₹2L cash" },
      { source: "p1", target: "b1", type: "transfers_to", weight: 3, label: "₹11L" },
      { source: "p2", target: "co1", type: "transfers_to", weight: 3, label: "via Salim Ent." },
      { source: "p1", target: "a1", type: "resides", weight: 2 },
      { source: "co1", target: "a4", type: "operates_from", weight: 2 },
      { source: "p2", target: "a4", type: "linked_location", weight: 2 },
      { source: "p1", target: "p5", type: "met", weight: 2, label: "Hotel Leela" },
      { source: "co2", target: "b1", type: "transfers_from", weight: 3, label: "₹3L" }
    ]
  },

  // Merge candidates for identity resolution demo
  mergeCandidates: [
    {
      id: "mc1",
      confidence: 0.94,
      reason: "Same phone number (9823456789). Name tokens overlap: 'Salim' present in all variants.",
      candidates: [
        { raw: "Md. Salim", source: "doc_1", context: "FIR — Accused #2" },
        { raw: "SALIM KHAN", source: "doc_4", context: "Surveillance — 10 Mar meeting" },
        { raw: "SALIM S/O ABDUL", source: "doc_4", context: "Surveillance — formal ID" },
        { raw: "Salim Enterprises", source: "doc_3", context: "Bank RTGS reference" }
      ],
      suggestedCanonical: "Md. Salim (aka Salim Khan)"
    },
    {
      id: "mc2",
      confidence: 0.81,
      reason: "Vehicle MH-04-CD-7832 registered to Priya Nair. Same vehicle in bank statement (purchase record).",
      candidates: [
        { raw: "PRIYA NAIR", source: "doc_1", context: "FIR — Accused #3" },
        { raw: "Priya Nair", source: "doc_4", context: "Surveillance — Bandra" },
        { raw: "PRIYA NAIR PERSONAL", source: "doc_3", context: "Bank transfer description" }
      ],
      suggestedCanonical: "Priya Nair"
    },
    {
      id: "mc3",
      confidence: 0.76,
      reason: "ARJUN MEHTA appears in both FIR and bank statement. RedGold Exports LLP linked in both docs.",
      candidates: [
        { raw: "Arjun Mehta", source: "doc_1", context: "FIR — Accused #1" },
        { raw: "ARJUN MEHTA", source: "doc_3", context: "Bank NEFT sender" }
      ],
      suggestedCanonical: "Arjun Mehta"
    }
  ],

  // Blockchain ledger entries
  auditLedger: [
    { index: 0, action: "GENESIS", fileId: null, timestamp: "2024-03-15T09:00:00Z", hash: "0000000000000000", previousHash: "0000000000000000" },
    { index: 1, action: "FILE_UPLOAD", fileId: "doc_1", filename: "FIR_0047_Primary.pdf", timestamp: "2024-03-15T09:12:00Z", previousHash: "0000000000000000" },
    { index: 2, action: "FILE_UPLOAD", fileId: "doc_2", filename: "CallRecords_March2024.csv", timestamp: "2024-03-16T10:30:00Z" },
    { index: 3, action: "FILE_UPLOAD", fileId: "doc_3", filename: "BankStatement_SunriseTrading.xlsx", timestamp: "2024-03-17T14:00:00Z" },
    { index: 4, action: "FILE_UPLOAD", fileId: "doc_4", filename: "SurveillanceNotes_WeekOf_Mar10.pdf", timestamp: "2024-03-18T09:00:00Z" },
    { index: 5, action: "ENTITY_EXTRACTION", fileId: "all", entityCount: 47, timestamp: "2024-03-18T09:05:00Z" },
    { index: 6, action: "IDENTITY_RESOLUTION", mergesApproved: 3, timestamp: "2024-03-18T09:15:00Z" },
    { index: 7, action: "NETWORK_ANALYSIS", nodesAnalysed: 20, edgesAnalysed: 28, timestamp: "2024-03-18T09:20:00Z" }
  ]
};
