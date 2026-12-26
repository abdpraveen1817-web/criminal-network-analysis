// Real-data layer. Load after ingest.js and before app.js.
(()=>{
const ents=new Map(), blocks=[], docs=[];
const say=t=>CINASApp.showToast(t,'info');
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};

function add(type,raw,label=raw){
  label=label.replace(/\s+/g,' ').trim(); raw=raw.trim();
  if(label.length<3)return;
  const person=type==='person'||type==='officer';
  const key=(person?'name':type)+':'+label.toLowerCase().replace(person?/[.]/g:/[\s-]/g,'');
  let e=ents.get(key);
  if(!e)ents.set(key,e={id:key,type,label,variants:new Set()});
  if(type==='officer')e.type='officer';
  e.variants.add(raw);
}

const W="(?:Md\\.|Mohd\\.|[A-Z]\\.|[A-Z][a-z]+|[A-Z]{2,}(?![\\/\\w]))";
const NAME=W+"(?:[ \\t]+"+W+"){0,3}";
const STOP=new Set(('the of and at in on to from by with date case police station report first information accused complainant suspect subject witness victim name address contact bank account branch vehicle number details offence mobile phone road street nagar colony district village state india court section officer inspector badge signature alleged role unknown cash transfer total balance company director mr mrs ms shri smt dr').split(' '));
function addName(raw,type='person',min=2){
  const words=raw.trim().split(/\s+/);
  while(words.length&&STOP.has(words[0].toLowerCase().replace(/\.$/,'')))words.shift();
  while(words.length&&STOP.has(words.at(-1).toLowerCase()))words.pop();
  if(words.length<min||words.some(w=>STOP.has(w.toLowerCase())))return;
  const n=words.join(' ');
  add(type,n,n.replace(/\b([A-Z])([A-Z]+)\b/g,(m,a,b)=>a+b.toLowerCase()));
}
const cased=s=>s.split(' ').map(w=>'['+w[0].toUpperCase()+w[0]+']'+w.slice(1)).join(' ');

function extract(text){
  const run=(re,fn)=>{for(const m of text.matchAll(re))fn(m)};
  // police ranks first, so officers are kept apart from other people
  run(new RegExp("(?:Sub[- ]Inspector|Inspector|Constable|Insp\\.|\\b(?:SI|ASI|PSI|DSP|ACP|DCP)\\b)[ \\t]+("+NAME+")",'g'),m=>addName(m[1],'officer'));
  run(new RegExp("("+NAME+"),?[ \\t]+[SDWCsdwc]\\/[Oo]\\.?[ \\t]+("+NAME+")",'g'),m=>{addName(m[1],'person',1);addName(m[2],'person',1)});
  const labels=['accused','complainant','suspect','subject','witness','victim','name','director','holder','owner','met','alias','identified as','from','by'].map(cased).join('|');
  run(new RegExp("\\b(?:"+labels+"|aka|Mr\\.?|Mrs\\.?|Ms\\.?|Shri|Smt\\.?|Dr\\.?)[ \\t]*[:\\-]?[ \\t]+("+NAME+")",'g'),m=>addName(m[1]));
  run(new RegExp("^[ \\t]*\\d{1,2}[.)][ \\t]+("+NAME+")[ \\t]*,",'gm'),m=>addName(m[1]));
  run(/(?<!\d)(?:\+91[ -]?|0)?([6-9]\d{4}[ -]?\d{5})(?!\d)/g,m=>add('phone',m[0],m[1].replace(/\D/g,'')));
  run(/\b[A-Z]{2}[ -]?\d{1,2}[ -]?[A-Z]{1,3}[ -]?\d{4}\b/g,m=>add('vehicle',m[0],m[0].replace(/ /g,'-')));
  run(/(?:A\/[Cc]|[Aa]ccount|ACCOUNT)(?:\s*[Nn]o\.?)?[\s:.#-]*(\d{9,18})/g,m=>add('account',m[1]));
  run(/\b[A-Z]{4}0[A-Z0-9]{6}\b/g,m=>add('ifsc',m[0]));
  run(/\b[A-Z]{5}\d{4}[A-Z]\b/g,m=>add('pan',m[0]));
  run(/\b\d{4}[ -]\d{4}[ -]\d{4}\b/g,m=>add('aadhaar',m[0],'XXXX XXXX '+m[0].slice(-4)));
  run(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)*/g,m=>add('email',m[0].replace(/\.$/,'')));
  run(/\b[A-Z][A-Za-z&.'-]*(?:[ \t]+[A-Z][A-Za-z&.'-]*){0,4}[ \t]+(?:Pvt\.?[ \t]*Ltd\.?|Private Limited|PRIVATE LIMITED|PVT\.? LTD\.?|Limited|LLP|Enterprises|Traders|Industries)/g,m=>add('company',m[0]));
  run(/(?:R\/[Oo]|[Aa]ddress[ \t]*:)[ \t]*([^\n]{8,120}?\b\d{6}\b|[^\n;]{8,90})/g,m=>add('address',m[1]));
}

let ner;
async function aiNames(text){
  if(!ner){
    say('Downloading the name model (large, first run only)…');
    const {pipeline}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2');
    ner=await pipeline('token-classification','Xenova/bert-base-NER');
  }
  for(const line of text.split('\n')){
    if(!/[A-Za-z]{3}/.test(line))continue;
    let name='',last=-9;
    const flush=()=>{if(name)addName(name);name=''};
    for(const t of await ner(line.slice(0,400))){
      if(!t.entity.endsWith('PER'))continue;
      const sub=t.word.startsWith('##');
      if(t.index!==last+1)flush();
      name+=sub?t.word.slice(2):(name?' ':'')+t.word; last=t.index;
    }
    flush();
  }
}

let ocrWorker;
async function ocr(image){
  ocrWorker??=await Tesseract.createWorker('eng');
  return (await ocrWorker.recognize(image)).data.text;
}

async function readPdf(buf,name){
  const lib=await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
  const pdf=await lib.getDocument({data:buf,isEvalSupported:false}).promise, pages=[];
  for(let i=1;i<=pdf.numPages;i++){
    say(`Reading ${name}: page ${i} of ${pdf.numPages}`);
    const page=await pdf.getPage(i);
    let t=(await page.getTextContent()).items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('').replace(/[ \t]+/g,' ');
    if(t.trim().length<20){ // scanned page
      say(`Scanning (OCR) ${name}: page ${i}`);
      const viewport=page.getViewport({scale:2}), c=document.createElement('canvas');
      c.width=viewport.width;c.height=viewport.height;
      await page.render({canvasContext:c.getContext('2d'),viewport}).promise;
      t=await ocr(c);
    }
    pages.push(t);
  }
  return pages;
}

// A "block" is one record or paragraph: things inside it are linked.
function addBlocks(text,doc,page,isCsv){
  const parts=isCsv?text.split('\n').slice(1):text.split(/\n\s*\n|\n(?=\s*(?:\d{1,2}[.)] |\d{1,2} [A-Z][a-z]{2}|[A-Z][A-Z ]{5,}:))/);
  for(const p of parts){
    const lines=p.split('\n');
    for(let i=0;i<lines.length;i+=6){
      const t=lines.slice(i,i+6).join(' ').trim();
      if(t)blocks.push({text:t,doc,page,call:isCsv&&/^\s*FROM\s*,\s*TO\b/i.test(text)});
    }
  }
}


const files=[];
const clean=s=>String(s).replace(/[<>"'`&\\]/g,'');
const GRAPH={person:'person',phone:'phone',vehicle:'vehicle',account:'bank',company:'company',address:'address'};
const KEYS={person:['names','Persons'],officer:['officers','Police officers'],phone:['phones','Phones'],vehicle:['vehicles','Vehicles'],
account:['bankAccounts','Bank accounts'],ifsc:['ifscCodes','IFSC codes'],company:['companies','Companies'],address:['addresses','Addresses'],
email:['emails','Emails / UPI'],pan:['pans','PAN'],aadhaar:['aadhaar','Aadhaar (masked)']};
const rx=v=>new RegExp('(?<![A-Za-z0-9])'+v.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![A-Za-z0-9])','i');

function snapshot(){
  const out={};
  for(const [type,[key]] of Object.entries(KEYS))
    out[key]=[...ents.values()].filter(e=>e.type===type).map(e=>({id:e.id,value:clean(e.label),
      docName:[...new Set(blocks.filter(b=>[...e.variants].some(v=>rx(v).test(b.text))).map(b=>b.doc))].join(', ')}));
  return out;
}

function graph(){
  const list=[...ents.values()].filter(e=>GRAPH[e.type]).map((e,i)=>({e,id:'n'+i,res:[...e.variants].map(rx)}));
  const nodes=new Map(), edges=new Map();
  for(const b of blocks){
    const hit=list.filter(x=>x.res.some(r=>r.test(b.text)));
    hit.forEach(x=>nodes.set(x.id,{id:x.id,label:clean(x.e.label),type:GRAPH[x.e.type]}));
    hit.forEach((s,i)=>hit.slice(i+1).forEach(t=>{
      const k=s.id+'|'+t.id, edge=edges.get(k)||{source:s.id,target:t.id,type:b.call?'called':'linked',weight:0};
      edge.weight=Math.min(5,edge.weight+1);edges.set(k,edge);
    }));
  }
  return {nodes:[...nodes.values()],edges:[...edges.values()]};
}

// Takes the place of the demo data that app.js reads
window.DEMO_CASE={name:'Uploaded case',caseNumber:'Not set',district:'Not set',status:'Under review',
  documents:[],mergeCandidates:[],auditLedger:[],get graphData(){return graph()}};

window.CINASMentions=name=>{
  const e=[...ents.values()].find(e=>clean(e.label)===name);
  return e?blocks.filter(b=>[...e.variants].some(v=>rx(v).test(b.text))).map(b=>b.doc+': '+b.text.slice(0,240)):[];
};

// Keeps the case on this device across refreshes
let clearing=false;
function save(){
  if(clearing)return;
  try{localStorage.setItem('cinas-case',JSON.stringify({blocks,files,ents:[...ents].map(([k,e])=>[k,{...e,variants:[...e.variants]}])}))}
  catch(e){say('Case is too large to save on this device')}
}
try{
  const s=JSON.parse(localStorage.getItem('cinas-case'));
  if(s){blocks.push(...s.blocks);files.push(...s.files);s.ents.forEach(([k,e])=>ents.set(k,{...e,variants:new Set(e.variants)}))}
}catch(e){console.error(e)}
addEventListener('pagehide',save);
window.CINASClear=()=>{clearing=true;['cinas-case','cinas-verdicts','cinas-chat'].forEach(k=>localStorage.removeItem(k));location.reload()};
window.CINASPassages=()=>blocks.map(b=>({doc:b.doc,page:b.page,text:b.text}));

// Upload status box: stays on screen until closed
function status(name,msg){
  let box=document.getElementById('upload-status');
  if(!box){
    box=el('div');box.id='upload-status';box.setAttribute('role','status');
    box.style.cssText='position:fixed;right:16px;bottom:16px;z-index:9999;width:320px;max-width:calc(100% - 32px);max-height:40vh;overflow:auto;background:#14283b;color:#fff;border-radius:8px;padding:12px;font-size:13px';
    const x=el('button','Close');x.onclick=()=>box.remove();x.style.cssText='float:right;cursor:pointer';
    box.append(x,el('strong','Uploads'));document.body.append(box);
  }
  let row=[...box.querySelectorAll('div')].find(r=>r.dataset.name===name);
  if(!row){row=el('div');row.dataset.name=name;row.style.marginTop='8px';box.append(row)}
  row.textContent=name+': '+msg;
}

async function load(list,listEl,done){
  for(const f of list)status(f.name,'⏳ Waiting');
  for(const f of list){
    try{
      status(f.name,'⏳ Reading file…');
      const buf=await f.arrayBuffer();
      const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(x=>x.toString(16).padStart(2,'0')).join('');
      if(files.some(d=>d.hash===hash)){status(f.name,'✅ Already uploaded');continue}
      say('Reading '+clean(f.name));
      const isPdf=/\.pdf$/i.test(f.name), isCsv=/\.csv$/i.test(f.name), isImg=/\.(png|jpe?g)$/i.test(f.name);
      if(!isPdf&&!isCsv&&!isImg&&!/\.txt$/i.test(f.name))throw new Error('Use PDF, CSV, TXT or an image. Save Excel files as CSV.');
      const pages=isPdf?await readPdf(buf,clean(f.name)):isImg?[await ocr(f)]:[(await f.text()).replace(/\r/g,'')];
      for(const [i,t] of pages.entries()){
        status(f.name,`⏳ Finding names, page ${i+1} of ${pages.length}…`);
        extract(t);addBlocks(t,clean(f.name),i+1,isCsv);
        if(!isCsv){try{await aiNames(t)}catch(err){console.error(err);say('Name model unavailable, using rules only')}}
      }
      files.push({id:'f'+files.length+Date.now(),name:clean(f.name),type:f.name.split('.').pop().toUpperCase(),
        size:(f.size/1024).toFixed(1)+' KB',icon:'📄',iconClass:'pdf',hash,uploadedAt:new Date().toISOString(),processed:true});
      await CINASAudit.record('FILE_UPLOAD',{filename:clean(f.name),hash});
      status(f.name,`✅ Completed (${pages.length} page${pages.length>1?'s':''})`);
    }catch(err){console.error(err);status(f.name,'❌ Failed');alert(`Could not read ${f.name}: ${err.message}`)}
  }
  if(listEl.isConnected){CINASIngest.renderFileList(listEl,files);done?.()}
  save();CINASApp.updateStats();say('Finished. Check the extracted names.');
}

Object.assign(CINASIngest,{
  getFiles:()=>files,
  initDropZone(zoneId,listId,done){
    const zone=document.getElementById(zoneId), listEl=document.getElementById(listId), input=zone.querySelector('input');
    zone.ondragover=e=>{e.preventDefault()};
    zone.ondrop=e=>{e.preventDefault();load([...e.dataTransfer.files],listEl,done)};
    input.onchange=()=>{load([...input.files],listEl,done);input.value=''};
  }
});

function table(box){
  box.replaceChildren();
  const data=snapshot();
  for(const [key,title] of Object.values(KEYS)){
    if(!data[key].length)continue;
    box.append(el('div',`${title} (${data[key].length})`,'section-label'));
    const t=el('table',null,'data-table mb-lg');
    for(const item of data[key]){
      const tr=el('tr'), edit=el('button','Edit','btn btn-sm btn-ghost'), del=el('button','Remove','btn btn-sm btn-ghost'), td=el('td');
      edit.onclick=()=>{
        const e=ents.get(item.id), n=clean(prompt('Correct the value',e.label)||'').trim();
        if(!n)return;
        ents.delete(e.id);[...e.variants,n].forEach(v=>add(e.type,v,n));table(box);
      };
      del.onclick=()=>{ents.delete(item.id);table(box)};
      td.append(edit,del);tr.append(el('td',item.value),el('td',item.docName),td);t.append(tr);
    }
    box.append(t);
  }
}
Object.assign(CINASExtract,{extractFromText:()=>null,mergeExtractions:snapshot,renderEntityTable:table});

// Make an accepted merge actually combine the records
let candidates=[];
const showMerges=CINASResolve.renderMergeCandidates;
CINASResolve.renderMergeCandidates=(box,list,cb)=>{candidates=list;showMerges(box,list,cb)};

const rank=CINASAnalysis.renderSuspectRankings;
CINASAnalysis.renderSuspectRankings=(box,data)=>{
  const result=rank(box,data);
  box.querySelectorAll('.tag-threat-medium').forEach(x=>x.remove());
  box.querySelector('.section-label').textContent='Persons ranked by number and position of links (leads to verify, not evidence of guilt)';
  return result;
};
const ledger=CINASAudit.renderLedger;
CINASAudit.renderLedger=box=>{
  const note=document.querySelector('#content .alert');
  if(note)note.textContent='Local SHA-256 hash chain. It can be rewritten by anyone with access to this browser and is not a court certificate.';
  return ledger(box);
};

window.addEventListener('DOMContentLoaded',()=>{
  const accepted=CINASApp.onMergeAccepted;
  CINASApp.onMergeAccepted=(id,name)=>{
    const cand=candidates.find(c=>c.id===id), n=clean(name).trim();
    if(cand&&n){
      const variants=[];
      for(const c of cand.candidates){
        const e=[...ents.values()].find(x=>x.type==='person'&&clean(x.label)===c.value);
        if(e){variants.push(...e.variants);ents.delete(e.id)}
      }
      variants.forEach(v=>add('person',v,n));
    }
    accepted(id,n);
  };
});
document.head.append(el('style','[onclick*="loadDemo"],.card.highlighted{display:none!important}'));
})();
