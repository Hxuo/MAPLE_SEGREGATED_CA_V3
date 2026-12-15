/* TER = Trading Expense Ratio. Adapters identify the actual row and column. */
function hasTradingExpenseDefinition(page){
 const text=UTIL.clean((page?.text||'')+' '+(page?.lines||[]).join(' '));
 const definitions=[...text.matchAll(/\b([a-z]+) expense ratio\s*\(TER\)/gi)].map(m=>m[1].toLowerCase());
 return definitions.includes('trading') && definitions.every(d=>d==='trading');
}
function tradingExpenseValue(item){
 const raw=UTIL.clean(item?.str).replace(/[†‡*]+$/,'').trim();
 const v=UTIL.readMetric(raw.replace(/\s+%$/,'%'));
 return Number.isFinite(v)&&v>=0?v:null;
}
function tradingExpenseHit(page,item,kind,scope='class-level',estimated=false){
 if(!item||!hasTradingExpenseDefinition(page))return null;
 const raw=UTIL.clean(item.str),value=tradingExpenseValue(item);
 if(value===null&&!/^(?:[-–—−]{1,2}|n\/?a|nil|not available)$/i.test(raw))return null;
 return {page:page.page,box:UTIL.box(item),sourceText:raw,source:raw,isMissing:value===null,
  kind,scope,headingText:'Trading Expense Ratio (TER)',...(estimated&&value!==null?{estimated:true}:{})};
}
function validTradingExpenseEvidence(hit,index,value){
 if(!hit||!Number.isInteger(hit.page)||hit.page<1||!hit.box||
  ![hit.box.x,hit.box.y,hit.box.w,hit.box.h].every(Number.isFinite)||hit.box.w<=0||hit.box.h<=0)return false;
 if(!/^trading expense ratio(?:\s*\(TER\))?$/i.test(UTIL.clean(hit.headingText)))return false;
 const page=index.find(p=>p.page===hit.page);
 if(!hasTradingExpenseDefinition(page))return false;
 const raw=UTIL.clean(hit.sourceText??hit.source);
 // Require the exact printed item, not merely a matching number elsewhere.
 const matched=(page.items||[]).filter(i=>UTIL.clean(i.str)===raw&&['x','y','w','h'].every(k=>Math.abs(UTIL.box(i)[k]-hit.box[k])<0.01));
 if(matched.length!==1)return false;
 const printed=tradingExpenseValue(matched[0]);
 if(value===null)return printed===null&&hit.isMissing===true&&/^(?:[-–—−]{1,2}|n\/?a|nil|not available)$/i.test(raw);
 return Number.isFinite(value)&&value>=0&&printed===value&&hit.isMissing!==true;
}
function enforceTradingExpenseRatio(out,index){
 out.warnings ||= [];
 for(const row of out.results){
  const hit=row.evidence?.TER;
  if((row.TER===null||row.TER===undefined)&&!hit){row.TER=null;continue;}
  if(!validTradingExpenseEvidence(hit,index,row.TER)){
   row.TER=null;
   if(row.evidence)row.evidence.TER=null;
   if(row.metricStatus)delete row.metricStatus.TER;
   out.warnings.push(`${row.fund_name} / ${row.class_name}: TER omitted — no validated Trading Expense Ratio source cell/heading.`);
  }
 }
}
/* FER is the only metric with an explicitly authorized arithmetic fallback.
   Adapters supply independently aligned source cells; never infer a class from a range. */
function ferValue(item){
 const raw=UTIL.clean(item?.str).replace(/[†‡*]+$/,'').trim();
 const standalone=/^Fund expense ratio(?:\s*\(FER\))?\s*(?::|=|\bis\b)\s*(\d+(?:\.\d+)?\s*%?)$/i.exec(raw);
 const v=UTIL.readMetric((standalone?standalone[1]:raw).replace(/\s+%$/,'%'));
 return Number.isFinite(v)&&v>=0?v:null;
}
const ferMissing=raw=>/^(?:[-–—−]{1,2}|n\/?a|nil|not available)$/i.test(UTIL.clean(raw));
function fundExpenseHit(page,item,kind,scope='class-level',estimated=false){
 if(!item||!page||!/fund expense ratio/i.test(UTIL.clean(page.text)))return null;
 const raw=UTIL.clean(item.str),value=ferValue(item);
 if(value===null&&!ferMissing(raw))return null;
 return {page:page.page,box:UTIL.box(item),sourceText:raw,source:raw,isMissing:value===null,kind,scope,
  headingText:'Fund Expense Ratio (FER)',...(estimated&&value!==null?{estimated:true}:{})};
}
function validFundExpenseEvidence(hit,index){
 if(!hit||hit.headingText!=='Fund Expense Ratio (FER)'||!hit.box)return null;
 const page=index.find(p=>p.page===hit.page);
 if(!page||!/fund expense ratio/i.test(UTIL.clean(page.text)))return null;
 const items=(page.items||[]).filter(i=>UTIL.clean(i.str)===hit.sourceText&&['x','y','w','h'].every(k=>Math.abs(UTIL.box(i)[k]-hit.box[k])<.01));
 return items.length===1&&(ferValue(items[0])!==null||ferMissing(items[0].str))?items[0]:null;
}
// The fallback is authorized only for already analyzed rows. Old V2 rows remain pending re-scan.
function refreshFER(row){
 if(!row.ferBasis)return row;
 if(row.ferBasis==='Document')return row;
 const valid=Number.isFinite(row.MER)&&row.MER>=0&&Number.isFinite(row.TER)&&row.TER>=0;
 row.metricStatus ||= {};
 delete row.metricStatus.FER;
 if(valid&&!row.ferBlocked){
  row.FER=Number((row.MER+row.TER).toFixed(10));row.ferBasis='Calculated';
  const statuses=[row.metricStatus.MER,row.metricStatus.TER];
  row.metricStatus.FER=statuses.includes('estimated')?'estimated':statuses.includes('unverified')||statuses.includes('manual')?'unverified':'not estimated';
 }else{row.FER=null;row.ferBasis=row.evidence?.FER?.isMissing||row.ferFieldPresent||row.ferBlocked?'Missing':'Blank';}
 return row;
}
function standaloneFER(index,fund,row){
 // Only use the verified fund cover and adapter-validated table pages. A
 // separate explicitly scoped statement is not an invitation to scan holdings.
 const allowed=new Set([fund.startPage,...(fund.tablePages||[])]),candidates=[];
 let ambiguous=false;
 for(const page of index.filter(p=>allowed.has(p.page)&&p.page>=fund.startPage&&p.page<=fund.endPage)){
  if(!/fund expense ratio/i.test(UTIL.clean(page.text)))continue;
  const items=page.items||[];
  for(const label of items.filter(i=>/^Fund expense ratio(?:\s*\(FER\))?\s*(?::|=|\bis\b)/i.test(UTIL.clean(i.str)))){
   const raw=UTIL.clean(label.str);
   const same=items.filter(i=>i!==label&&Math.abs(i.y-label.y)<2);
   const classMatches=same.filter(i=>UTIL.clean(i.str).toLowerCase()===UTIL.clean(row.class_name).toLowerCase()&&i.x<label.x);
   if(classMatches.length!==1&&!fund.ferSingleClass)continue;
   // Inline numeric value or a single immediately adjacent numeric/missing token.
   if(ferValue(label)!==null){candidates.push(fundExpenseHit(page,label,'fer-standalone-disclosure','class'));continue;}
   if(!/^Fund expense ratio(?:\s*\(FER\))?\s*(?::|=|\bis\b)$/i.test(raw)){
    // A range or explanatory sentence is not an exact class-level value.
    if(/\d/.test(raw))ambiguous=true;
    continue;
   }
   const right=same.filter(i=>i.x>=label.x+label.w-1&&i.x<label.x+label.w+100).sort((a,b)=>a.x-b.x);
   if(right.length===1&&(ferValue(right[0])!==null||ferMissing(right[0].str)))candidates.push(fundExpenseHit(page,right[0],'fer-standalone-disclosure','class'));
   else if(right.length)ambiguous=true;
  }
 }
 const valid=candidates.filter(Boolean),numeric=valid.filter(h=>!h.isMissing);
 if(numeric.length&&new Set(numeric.map(h=>ferValue({str:h.sourceText}))).size===1&&!ambiguous)return {hit:numeric[0]};
 if(numeric.length||ambiguous)return {blocked:true};
 return {hit:valid[0]||null};
}
function enforceFundExpenseRatio(out,index){
 const fundNames=new Map();
 for(const f of out.funds||[]){const k=f.name;fundNames.set(k,[...(fundNames.get(k)||[]),f]);}
 for(const row of out.results){
  row.evidence ||= {};row.metricStatus ||= {};
  let hit=row.evidence.FER;
  if(!hit){
   const funds=(fundNames.get(row.fund_name)||[]).filter(f=>!f.report_date||f.report_date===row.report_date);
   const fund=funds.length===1?funds[0]:null;
   if(fund&&row.source_page>=fund.startPage&&row.source_page<=fund.endPage){
    const standalone=standaloneFER(index,fund,row);hit=standalone.hit;
    if(standalone.blocked){row.ferBlocked=true;row.ferWarning='FER disclosure is ambiguous; review the original PDF.';}
   }
  }
  const item=validFundExpenseEvidence(hit,index);
  row.FER=item?ferValue(item):null;
  row.evidence.FER=item?hit:null;
  if(hit&&!item){row.ferBlocked=true;row.ferWarning='FER source evidence could not be validated.';}
  if(row.ferBlocked&&!row.ferWarning)row.ferWarning='FER column/row mapping is ambiguous; review the original PDF.';
  if(row.FER!==null){
   row.ferBasis='Document';row.metricStatus.FER=hit.estimated?'estimated':'not estimated';
   if(Number.isFinite(row.MER)&&Number.isFinite(row.TER)&&Math.abs(row.FER-row.MER-row.TER)>.016)row.ferWarning='Published FER differs from MER + TER; document value retained.';
  }else{row.ferBasis=item?'Missing':'Blank';refreshFER(row);}
 }
}
function extractSegregated(pages){
 const index=indexDocument(pages),matched=REGISTRY.filter(a=>a.detect(index));
 if(matched.length!==1)throw Error(matched.length?'Ambiguous issuer: '+matched.map(a=>a.key).join(', '):'Unsupported issuer/layout. No values guessed.');
 const adapter=matched[0];const out=adapter.extract(index);
 if(!out?.results?.length)throw Error('No validated fund classes extracted.');
 // Validate meaning + source provenance before generating the evidence index.
 enforceTradingExpenseRatio(out,index);
 enforceFundExpenseRatio(out,index);
 for(const row of out.results){row.fmc_key=adapter.key;row.issuer=out.issuer||adapter.name;
  for(const k of UTIL.metricKeys)if(!Number.isFinite(row[k]))row[k]=null;}
 return {...out,fmc_key:adapter.key,evidenceMap:sourceEvidence(out.results)};
}
