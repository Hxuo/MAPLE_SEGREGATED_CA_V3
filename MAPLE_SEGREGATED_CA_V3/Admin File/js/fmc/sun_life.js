/* Sun Life Assurance Company of Canada — SunWise and Clarica Fund Facts.
   Product-specific branches: SunWise Elite Segregated Funds (Class A/B/C),
   SunWise I Segregated Funds (Basic/Full),
   SunWise Essential Series (Investment/Estate/Income), and
   SunWise Essential Series 2 (Investment/Estate/Income SL Only), and
   SunWise II (Full/Combined/Basic, with and without 2001 qualifier).
   Clarica Portfolio and Clarica MVP have distinct validated sales-option / fund-version tables.
   Quick Facts shows FER, NEVER MER (or FER range in Essential 2).
   The MER source is the separate
   Ongoing fund expenses table supplies MER and TER. Preserve the insurer, not the underlying manager. */
/* Website-printed GIF Fund Facts: native text only. The HTML print text order
   is cell-major; validate geometry as well as ordered labels. No class/family
   whitelist, fixed class count, fixed page number or fund-name exceptions. */
function sunGifRoute(){
 const issuer='Sun Life Assurance Company of Canada', clean=i=>UTIL.clean(i?.str),
  list=p=>(p?.items||[]).filter(i=>clean(i)), one=a=>a.length===1?a[0]:null,
  join=a=>UTIL.clean(a.map(clean).join(' ')), right=i=>i.x+i.w,
  near=(a,b,t=2)=>Math.abs(a.y-b.y)<=t,
  missing=s=>/^(?:N\/A|NA|[-–—−]|Nil|not available)$/i.test(s),
  numeric=s=>/^\d+(?:,\d{3})*(?:\.\d+)?$/.test(s)?Number(s.replace(/,/g,'')):null,
  date=s=>{const m=s.match(/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2}),? (20\d{2})$/i);
   if(!m)return null;const month=['january','february','march','april','may','june','july','august','september','october','november','december'].indexOf(m[1].toLowerCase());
   const d=new Date(Date.UTC(+m[3],month,+m[2]));return d.getUTCMonth()===month?d.toISOString().slice(0,10):null;},
  box=a=>({left:Math.min(...a.map(i=>i.x)),right:Math.max(...a.map(right)),top:Math.max(...a.map(i=>i.y)),bottom:Math.min(...a.map(i=>i.y))}),
  evidence=(p,i,kind,scope,blank=false)=>({page:i.sourcePage??p.page,source:clean(i),sourceText:clean(i),box:UTIL.box(i.sourceItem||i),kind,scope,isMissing:blank});
 // Work in font-relative geometry (8.4pt is the reference unit, not a
 // required print scale). Keep the original PDF items for exact evidence.
 // A virtual vertical axis orders pages; never use it for source boxes.
 const pageCounter=(p,i)=>i.y<35*(p.width/612)&&i.x>p.width*.8&&/^\d+\/\d+$/.test(clean(i));
 function printChrome(p){
  const a=list(p),footer=a.filter(i=>pageCounter(p,i)),t=2*p.width/612;
  const skip=new Set(footer);
  for(const i of footer)for(const j of a)if(near(i,j,t)&&/^(?:file:\/\/\/|https?:\/\/)/i.test(clean(j)))skip.add(j);
  const stamps=a.filter(i=>/^\d{1,2}\/\d{1,2}\/\d{2,4},\s*\d{1,2}:\d{2}\s*(?:AM|PM)$/i.test(clean(i)));
  for(const i of stamps){const title=a.find(j=>j!==i&&near(i,j,t)&&clean(j)==='FUND FACTS'&&j.x>i.x&&i.y>=Math.max(...a.map(v=>v.y))-t);
   if(title){skip.add(i);skip.add(title);}}
  return skip;
 }
 function geometry(section){
  const counts=new Map(),contents=section.map(p=>{const skip=printChrome(p);return list(p).filter(i=>!skip.has(i));});
  for(const a of contents)for(const i of a){const k=Math.round(i.h*10)/10;if(k>0)counts.set(k,(counts.get(k)||0)+1);}
  const font=[...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]||8.4,scale=8.4/font;
  let ceiling=null;
  return section.map((p,j)=>{const a=contents[j];if(!a.length)throw Error('empty continuation page');const max=Math.max(...a.map(i=>i.y*scale)),min=Math.min(...a.map(i=>i.y*scale));
   const offset=ceiling===null?0:ceiling-max-30;ceiling=min+offset;
   return {...p,items:a.map(i=>({...i,x:i.x*scale,y:i.y*scale+offset,w:i.w*scale,h:i.h*scale,sourceItem:i,sourcePage:p.page})),width:p.width*scale};});
 }
 const samePage=a=>a.every(i=>i.sourcePage===a[0].sourcePage);
 function headingStart(a,re){
  for(let j=0;j<a.length;j++)for(let n=1;n<=Math.min(10,a.length-j);n++){
   const g=a.slice(j,j+n);if(!samePage(g))break;if(re.test(join(g)))return j;
  }return -1;
 }
 function candidate(p){
  return !!(coverAnchor(p)||tabledCover(p));
 }
 function coverAnchor(p){
  const a=list(p),skip=printChrome(p),b=a.filter(i=>!skip.has(i));
  // Full issuer, followed immediately by Fund Facts, even if the issuer
  // wraps. Website signature must occur before the financial table.
  for(let start=0;start<Math.min(3,b.length);start++)for(let n=1;n<=5;n++){
   const g=b.slice(start,start+n),label=b[start+n];
   if(!label||join(g)!==issuer||clean(label)!=='FUND FACTS'||g.at(-1).y<=label.y)continue;
   if(!g.every((i,j)=>!j||(i.y<g[j-1].y&&Math.abs(i.x-g[0].x)<=Math.max(2,i.h*.35))))continue;
   const sig=b.findIndex((i,j)=>j>start+n&&j<start+n+24&&/^sunlifegifs\.ca\/fundfacts\/?$/i.test(clean(i)));
   if(sig>start+n&&!b.slice(start+n+1,sig).some(i=>clean(i)==='Quick facts'))return {a:b,i:start,label:start+n,sig};
  }return null;
 }
 // Styled website print: issuer and document label occupy separate cover
 // columns; the family and fund title share a horizontal band. Validate
 // these structural anchors, not a filename, URL or a fund-name whitelist.
 function tabledCover(p){
  const skip=printChrome(p),a=list(p).filter(i=>!skip.has(i)),q=one(a.filter(i=>clean(i)==='Quick facts'));
  const front=q?a.filter(i=>i.y>q.y):a;
  const matches=[];
  for(let start=0;start<Math.min(3,front.length);start++)for(let n=1;n<=5;n++){
   const g=front.slice(start,start+n);if(join(g)!==issuer)continue;
   if(!g.every((i,j)=>!j||(i.y<g[j-1].y&&Math.abs(i.x-g[0].x)<=Math.max(2,i.h*.35))))continue;
   for(let m=1;m<=3;m++){
    const label=front.slice(start+n,start+n+m);if(join(label)!=='FUND FACTS')continue;
    if(!label.every(i=>i.x>=Math.max(...g.map(right))-2&&i.y>=g.at(-1).y-i.h&&i.y<=g[0].y+g[0].h))continue;
    const at=start+n+m,d=front.findIndex((v,j)=>j>at+1&&j<at+12&&date(clean(v)));
    if(d<0)continue;
    const familyItem=front[at],title=front.slice(at+1,d),family=clean(familyItem),name=join(title),pub=front[d];
    if(!family||!name.startsWith(family+' ')||familyItem.y>=g.at(-1).y||!title.length||
     !title.every((i,j)=>i.x>=right(familyItem)-2&&(!j?Math.abs(i.y-familyItem.y)<=Math.max(i.h,familyItem.h)*.5:i.y<title[j-1].y))||
     pub.y>=title.at(-1).y||pub.x<right(familyItem)-2)continue;
    matches.push({family,name,publicationDate:date(clean(pub)),quick:q,tabled:true});
   }
  }return one(matches);
 }
 function cover(section){
  // Geometry already removed print chrome; use the cover anchor on its
  // first page and allow Quick facts to start on a subsequent page.
  const p=section[0],anchor=coverAnchor(p);if(!anchor){const h=tabledCover(p),quick=one(section.flatMap(list).filter(v=>clean(v)==='Quick facts'));return h&&quick?{...h,quick}:null;}
  const {a,i,label,sig}=anchor,quick=one(section.flatMap(list).filter(v=>clean(v)==='Quick facts'));
  const d=a.findIndex((v,j)=>j>label+2&&j<sig&&date(clean(v)));
  if(d<0)return null;
  // A product heading can itself wrap. Choose the unique split for which
  // the complete published fund title starts with the complete family.
  const splits=[];for(let k=label+2;k<d;k++){
   const family=join(a.slice(label+1,k)),title=a.slice(k,d),name=join(title);
   if(family&&name.startsWith(family+' '))splits.push({family,title,name,k});
  }
  const c=one(splits);if(!c)return null;const {family,title,name,k}=c;
  if(!quick||!a.slice(label+1,d).every((v,j)=>v.y<a[label+j].y&&Math.abs(v.x-a[i].x)<5)||
   a[d].y>=title.at(-1).y||quick.y>=a[d].y)return null;
  return {family,name,publicationDate:date(clean(a[d])),quick};
 }
 // Read consecutive wrapped heading cells in source order. Match the complete
 // heading, never a loose MER/TER substring in explanatory text.
 function headers(a,patterns){
  let at=0;const groups=[];
  for(const re of patterns){let g=[];while(at<a.length&&g.length<10){g.push(a[at++]);if(re.test(join(g)))break;}
   if(!re.test(join(g))||!samePage(g))return null;groups.push(g);}
  if(!samePage(groups.flat()))return null;
  const bounds=groups.map(box);
  if(bounds.some((b,j)=>j&&(b.left<bounds[j-1].right-2||Math.abs((b.top+b.bottom-bounds[0].top-bounds[0].bottom)/2)>15)))return null;
  return {bounds,rest:a.slice(at)};
 }
 const summaryHeads=[/^Date fund created$/i,/^Date series available$/i,/^Total value of the fund$/i,/^Total value on$/i,/^Fund manager$/i,/^Fund sub-\s*advisor$/i,/^Portfolio turnover rate$/i];
 const quickHeads=[/^(?:Guarantee Series - )?Sales charge option$/i,/^Minimum investment$/i,/^Management expense ratio\s*\(MER\)\s*\(%\)$/i,/^Net asset value per unit$/i,/^Number of units outstanding$/i];
 function quickTable(section,h){
  const a=section.flatMap(list),start=a.indexOf(h.quick),end=a.findIndex((v,j)=>j>start&&clean(v)==='What does the fund invest in?');
  if(end<0)throw Error('Quick facts boundary missing');
  const b=a.slice(start+1,end),split=headingStart(b,quickHeads[0]);
  if(split<0)throw Error('Quick facts class heading missing');
  const summary=headers(b.slice(0,split),summaryHeads),classes=headers(b.slice(split),quickHeads);
  if(!summary||!classes)throw Error('unsupported Quick facts header/column arrangement');
  const sb=summary.bounds,cb=classes.bounds;
  const s=summary.rest;
  if(!s.length||s.some(v=>v.y>=Math.min(...sb.map(b=>b.bottom))||v.y<=Math.max(...cb.map(b=>b.top))))throw Error('summary row geometry');
  // Summary cells are left aligned, headings centered. Use the gap between
  // preceding header and following header to bound the cell start, then require
  // the date/turnover cell to have the expected content and be unique.
  const center=i=>i.x+i.w/2, edge=(j)=>(sb[j].right+sb[j+1].left)/2,
   inColumn=(v,j)=>center(v)>=(j?edge(j-1):-Infinity)&&center(v)<(j<sb.length-1?edge(j):Infinity);
  const ds=one(s.filter(v=>(h.tabled?inColumn(v,3):v.x>=sb[2].right-8&&v.x<sb[4].left-10)&&/^(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/i.test(clean(v))));
  const dc=ds?s.filter(v=>v.sourcePage===ds.sourcePage&&(h.tabled?inColumn(v,3):Math.abs(v.x-ds.x)<2)):[];
  const d=date(join(dc));if(!d||d>h.publicationDate)throw Error('financial reference date not verified');
  const pc=s.filter(v=>h.tabled?inColumn(v,6):v.x>=sb[5].right-8&&v.x<=sb[6].right+3);
  const ptr=one(pc);if(!ptr||ptr.sourcePage!==ds.sourcePage||!(missing(clean(ptr))||/^\d+(?:\.\d+)?\s*%$/.test(clean(ptr))))throw Error('PTR column/cell not verified');
  // Each row consists of a nonempty, arbitrary published label, then four
  // same-baseline financial cells. Wrapped label lines surround that baseline.
  const rows=new Map(),invalid=new Set();let rest=classes.rest.slice(),lastY=Infinity,lastPage=b[split].sourcePage;
  while(rest.length){
   if(rest[0].sourcePage!==lastPage&&headingStart(rest,quickHeads[0])===0){
    const repeated=headers(rest,quickHeads);
    if(!repeated||repeated.bounds.some((v,j)=>Math.abs(v.left-cb[j].left)>4||Math.abs(v.right-cb[j].right)>4))throw Error('Quick facts continuation header mismatch');
    lastPage=rest[0].sourcePage;rest=repeated.rest;if(!rest.length)break;
   }
   const k=rest.findIndex(v=>v.x>=cb[0].right-3); // minimum investment column
   if(k<1||rest.length<k+4)throw Error('Quick facts row/cell mapping incomplete');
   const label=rest.slice(0,k),cells=rest.slice(k,k+4),name=join(label),[min,mer,nav,uos]=cells;
   rest=rest.slice(k+4);
   if(rows.has(name)||invalid.has(name))throw Error('duplicate Quick facts class '+name);
   const geom=samePage([...label,...cells])&&label.every(v=>right(v)<=min.x+1&&Math.abs(v.y-min.y)<=Math.max(8,label.length*6))&&
    cells.every((v,j)=>near(v,min)&&v.x>=cb[j].right-8&&v.x<=cb[j+1].right+2&&(!j||v.x>right(cells[j-1])))&&
    min.y<lastY-3&&min.y<Math.min(...cb.map(b=>b.bottom));
   lastY=min.y;lastPage=min.sourcePage;
   if(!geom){invalid.add(name);continue;}
   const money=v=>/^\$\d+(?:,\d{3})*(?:\.\d+)?$/.test(clean(v));
   const mv=numeric(clean(mer)),uv=numeric(clean(uos)),unavailable=missing(clean(mer))&&missing(clean(nav))&&missing(clean(uos));
   if(!(unavailable||(mv!==null&&uv!==null&&money(nav)&&money(min)))){invalid.add(name);continue;}
   rows.set(name,{mer,uos,unavailable,value:mv});
  }
  if(!rows.size&&!invalid.size)throw Error('no Quick facts classes');
  return {date:d,ptr,rows,invalid};
 }
 // Styled tables may be beside, rather than above, the trailing-commission
 // section. Bound the left column geometrically and parse the actual headings.
 function tabledOngoing(section){
  const a=section.flatMap(list),v=one(a.filter(i=>clean(i)==='Ongoing fund expenses')),
   trailing=one(a.filter(i=>clean(i)==='Trailing commission'));
  if(!v||!trailing)throw Error('missing/ambiguous Ongoing fund expenses boundary');
  const side=v.sourcePage===trailing.sourcePage&&Math.abs(v.y-trailing.y)<=Math.max(v.h,trailing.h)&&trailing.x>right(v);
  let b;
  if(side){
   const end=one(a.filter(i=>clean(i)==='Other fees'&&i.y<v.y&&i.sourcePage>=v.sourcePage&&Math.abs(i.x-v.x)<v.h));
   if(!end)throw Error('side-by-side expense boundary not verified');
   b=a.filter(i=>i.y<v.y&&i.y>end.y&&i.x>=v.x-2&&right(i)<trailing.x-1);
  }else{
   const start=a.indexOf(v),end=a.indexOf(trailing);
   if(end<=start||trailing.y>=v.y)throw Error('ongoing expense boundary not verified');
   b=a.slice(start+1,end);
  }
  const head=headingStart(b,/^Guarantee series$/i);
  if(head<0||!(/Trading Expense Ratio\s*\(TER\)/i.test(join(b.slice(0,head)))))throw Error('ongoing expense heading/definition not verified');
  // MER is mandatory; TER and FER may each be present or absent. The complete
  // header and its column geometry must agree; reject unexpected extra cells.
  const base=[/^Guarantee series$/i,/^MER\s*\(%\)$/i],optional=[['TER',/^TER\s*\(%\)$/i],['FER',/^FER\s*\(%\)$/i]];
  let patterns=base.slice(),keys=['MER'],hd=headers(b.slice(head),patterns);
  if(!hd)throw Error('unsupported Ongoing fund expenses columns');
  for(const [key,re] of optional){const next=headers(b.slice(head),[...patterns,re]);if(next){patterns.push(re);keys.push(key);hd=next;}}
  const rows=new Map(),invalid=new Set(),center=i=>i.x+i.w/2,edges=hd.bounds.slice(0,-1).map((b,j)=>(b.right+hd.bounds[j+1].left)/2);
  const inside=(i,j)=>center(i)>=(j?edges[j-1]:v.x-2)&&center(i)<(j<edges.length?edges[j]:hd.bounds.at(-1).right+4);
  let rest=hd.rest.slice(),lastY=Infinity,lastPage=b[head].sourcePage;
  while(rest.length){
   if(rest[0].sourcePage!==lastPage&&headingStart(rest,patterns[0])===0){
    const repeat=headers(rest,patterns);
    if(!repeat||repeat.bounds.some((c,j)=>Math.abs(c.left-hd.bounds[j].left)>4||Math.abs(c.right-hd.bounds[j].right)>4))throw Error('ongoing continuation header mismatch');
    lastPage=rest[0].sourcePage;rest=repeat.rest;if(!rest.length)break;
   }
   const k=rest.findIndex(i=>!inside(i,0));
   if(k<1||rest.length<k+keys.length)throw Error('ongoing class/metric mapping incomplete');
   const label=rest.slice(0,k),cells=rest.slice(k,k+keys.length),name=join(label),mer=cells[0];rest=rest.slice(k+keys.length);
   if(rows.has(name)||invalid.has(name))throw Error('duplicate ongoing class '+name);
   const valid=samePage([...label,...cells])&&label.every(i=>right(i)<=mer.x+1&&Math.abs(i.y-mer.y)<=Math.max(8,label.length*6))&&
    cells.every((i,j)=>inside(i,j+1)&&near(i,mer)&&(!j||i.x>right(cells[j-1])))&&mer.y<lastY-3&&mer.y<hd.bounds[1].bottom;
   lastY=mer.y;lastPage=mer.sourcePage;const value=numeric(clean(mer));
   if(!valid||(value===null&&!missing(clean(mer)))){invalid.add(name);continue;}
   const metrics=Object.fromEntries(keys.map((key,j)=>[key,cells[j]]));
   rows.set(name,{mer,value,unavailable:value===null,ter:metrics.TER,fer:metrics.FER});
  }
  return {p:section.find(p=>p.page===v.sourcePage),rows,invalid};
 }
 function ongoing(section,h){
  // Existing plain MER-only route remains unchanged. A verified extended
  // expense header can also occur in the plain print presentation.
  const all=section.flatMap(list),startAt=all.findIndex(i=>clean(i)==='Ongoing fund expenses'),
   endAt=all.findIndex((i,j)=>j>startAt&&clean(i)==='Trailing commission'),
   headAt=startAt<0||endAt<0?-1:headingStart(all.slice(startAt+1,endAt),/^Guarantee series$/i),
   extra=headAt>=0&&all.slice(startAt+1+headAt,startAt+1+headAt+12).some(i=>/^(?:TER|FER)\s*\(%\)$/i.test(clean(i)));
  if(h.tabled||extra)return tabledOngoing(section);
  const candidates=section.flatMap(p=>list(p).filter(v=>clean(v)==='Ongoing fund expenses').map(v=>({p,v})));
  const c=one(candidates);if(!c)throw Error('missing/ambiguous Ongoing fund expenses');
  const {p,v}=c,a=section.flatMap(list),start=a.indexOf(v),end=a.findIndex((i,j)=>j>start&&clean(i)==='Trailing commission');
  if(end<0)throw Error('Ongoing fund expenses boundary missing');
  const b=a.slice(start+1,end),head=headingStart(b,/^Guarantee series$/i);
  if(head<0||!(/Trading Expense Ratio\s*\(TER\)/i.test(join(b.slice(0,head)))))throw Error('ongoing expense heading/definition not verified');
  const hd=headers(b.slice(head),[/^Guarantee series$/i,/^MER\s*\(%\)$/i]);
  if(!hd)throw Error('unsupported Ongoing fund expenses columns');
  const rows=new Map(),invalid=new Set();let rest=hd.rest.slice(),lastY=Infinity,lastPage=b[head].sourcePage;
  while(rest.length){
   // A repeated header is allowed only at a page transition and only if
   // it validates against the original table's column geometry.
   if(rest[0].sourcePage!==lastPage&&headingStart(rest,/^Guarantee series$/i)===0){
    const repeated=headers(rest,[/^Guarantee series$/i,/^MER\s*\(%\)$/i]);
    if(!repeated||repeated.bounds.some((b,j)=>Math.abs(b.left-hd.bounds[j].left)>4||Math.abs(b.right-hd.bounds[j].right)>4))throw Error('ongoing continuation header mismatch');
    lastPage=rest[0].sourcePage;rest=repeated.rest;if(!rest.length)break;
   }
   const k=rest.findIndex(i=>i.x>=hd.bounds[1].left-3);
   if(k<1)throw Error('ongoing class/metric mapping incomplete');
   const label=rest.slice(0,k),mer=rest[k],name=join(label);rest=rest.slice(k+1);
   if(rows.has(name)||invalid.has(name))throw Error('duplicate ongoing class '+name);
   const valid=samePage([...label,mer])&&label.every(i=>right(i)<=mer.x+1&&Math.abs(i.y-mer.y)<=Math.max(8,label.length*6))&&
    Math.abs(mer.x-hd.bounds[1].left)<=4&&mer.y<lastY-3&&mer.y<hd.bounds[1].bottom;
   lastY=mer.y;lastPage=mer.sourcePage;const value=numeric(clean(mer));
   if(!valid||(value===null&&!missing(clean(mer)))){invalid.add(name);continue;}
   rows.set(name,{mer,value,unavailable:value===null});
  }
  return {p,rows,invalid};
 }
 function verifyContinuation(section,h,normalized){
  // Browser page counters, when printed, must be complete and in order.
  const counters=section.map(p=>one(list(p).filter(i=>pageCounter(p,i))));
  if(counters.some(Boolean)&&!counters.every((i,j)=>i&&clean(i)===`${j+1}/${section.length}`))throw Error('continuation page numbering mismatch');
  // The website repeats the full fund name in the annual performance table.
  // Verify each title cell against the cover, not an arbitrary holdings name.
  let count=0;
  for(const p of normalized){const a=list(p);for(let j=0;j<a.length;j++){
   if(!/^20\d{2}$/.test(clean(a[j]))||!a.slice(0,j).some(i=>clean(i)==='Fund Name'))continue;
   const year=a[j],tail=a.slice(j+1,j+12),k=tail.findIndex(i=>/^[-+]?\d+(?:\.\d+)?$/.test(clean(i))&&near(year,i));
   if(k<1)continue;const title=tail.slice(0,k),value=tail[k];
   if(!title.every(i=>i.x>right(year)&&right(i)<=value.x+1&&Math.abs(i.y-year.y)<=Math.max(8,title.length*6)))continue;
   if(join(title)!==h.name)throw Error('continuation performance fund title mismatch');count++;
  }}
  // No history is possible for newly launched funds. Do not require a return
  // table, but require page-counter continuity in that case.
  if(!count&&!counters.every(Boolean))throw Error('continuation identity not verified');
 }
 function extract(index){
  const warnings=[],funds=[],results=[],seen=new Set(),covers=index.map((p,i)=>candidate(p)?i:-1).filter(i=>i>=0);
  for(let n=0;n<covers.length;n++){
   const section=index.slice(covers[n],covers[n+1]??index.length),p=section[0];let h;
   try{
    const normalized=geometry(section);h=cover(normalized);if(!h)throw Error('cover/title identity failure');verifyContinuation(section,h,normalized);
    const q=quickTable(normalized,h),o=ongoing(normalized,h),f={name:h.name,productFamily:h.family,startPage:p.page,endPage:section.at(-1).page,
     tablePages:[...new Set([...q.rows.values()].map(r=>r.mer.sourcePage))],documentType:'Fund Facts',report_date:q.date,publicationDate:h.publicationDate,
     secondaryCheck:{status:'matched',validated:0,mismatches:0,unavailableClasses:[]}};funds.push(f);
    const terms=section.map(v=>v.text||'').join(' '),estimateMention=/estimat/i.test(terms);
    // No qualifying estimate wording occurs in supplied GIF samples. Unknown
    // estimate disclosures are flagged for review; never infer from UOS/age.
    const all=new Set([...q.rows.keys(),...o.rows.keys(),...q.invalid,...o.invalid]);
    f.ferSingleClass=all.size===1&&q.rows.size===1&&o.rows.size===1&&[...q.invalid].length===0&&[...o.invalid].length===0;
    for(const cls of all){
     const before=q.rows.get(cls),after=o.rows.get(cls),id=UTIL.key(h.family+' / '+h.name,cls,q.date);
     if(before?.unavailable&&after?.unavailable){f.secondaryCheck.unavailableClasses.push(cls);continue;}
     if(!before||!after||before.unavailable||after.unavailable||before.value!==after.value||seen.has(id)){
      f.secondaryCheck.mismatches++;warnings.push(`${h.name} / ${cls}: class/row or cross-page MER validation failed`);continue;}
     seen.add(id);f.secondaryCheck.validated++;
     const originalPage=i=>section.find(p=>p.page===i?.sourcePage),
      terHit=after.ter?tradingExpenseHit(originalPage(after.ter),after.ter.sourceItem,'sun-life-gif-ongoing-ter','class'):null,
      ferHit=after.fer?fundExpenseHit(originalPage(after.fer),after.fer.sourceItem,'sun-life-gif-ongoing-fer','class'):null;
     if(after.ter&&!terHit)warnings.push(`${h.name} / ${cls}: TER source cell/definition not verified`);
     if(after.fer&&!ferHit)warnings.push(`${h.name} / ${cls}: FER source cell/definition not verified`);
     const ptr=missing(clean(q.ptr))?null:numeric(clean(q.ptr).replace(/\s*%$/,''));
     if(estimateMention)warnings.push(`${h.name} / ${cls}: estimate wording present; MER estimate scope unverified`);
     results.push({row_id:id,fund_name:h.name,class_name:cls,report_date:q.date,year:+q.date.slice(0,4),MER:before.value,TER:terHit?tradingExpenseValue(after.ter.sourceItem):null,PTR:ptr,
      ...(after.fer&&!ferHit?{ferBlocked:true,ferFieldPresent:true}:{}),
      metricStatus:{MER:estimateMention?'unverified':'not estimated'},evidence:{MER:{...evidence(p,before.mer,'sun-life-gif-quick-facts-mer','class'),
       crossCheck:evidence(o.p,after.mer,'sun-life-gif-ongoing-fund-expenses-mer','class')},TER:terHit,
       ...(ferHit?{FER:ferHit}:{}),
       PTR:evidence(p,q.ptr,'sun-life-gif-quick-facts-portfolio-turnover','fund-level',ptr===null)},
      source_page:before.mer.sourcePage,ptr_scope:'fund-level',document_type:'Fund Facts',confidence:'source-column-and-cross-page-mer-validated',verified:false});
    }
    if(f.secondaryCheck.mismatches)f.secondaryCheck.status='mismatch';
   }catch(e){warnings.push(`${h?.name||'Sun Life GIF page '+p.page}: ${e.message}`);}
  }
  if(!results.length)throw Error('Sun Life GIF: no validated MER class rows. '+warnings.join('; '));
  return {issuer,document_type:'Fund Facts',report_date:results[0].report_date,year:results[0].year,funds,results,warnings};
 }
 return {candidate,extract};
}
const SUN_GIF=sunGifRoute();

registerFMC({
 key:'sun_life',name:'Sun Life Assurance Company of Canada',
 detect(index){
  if(index.some(SUN_GIF.candidate))return true;
  const text=index.map(p=>p.text||'').join(' ');
  return /Sun Life Assurance Company of Canada/i.test(text)&&
   (/Sun\s*Wise\s+[A-Z][A-Za-z0-9 ]{0,50}\s+Segregated Funds/i.test(text)||
    /Clarica (?:Portfolio|MVP) Segregated Funds/i.test(text))&&
   /Ongoing fund expenses/i.test(text)&&/Portfolio turnover rate:/i.test(text);
 },
 extract(index){
  const warnings=[],funds=[],results=[],seen=new Set(),
   months={january:'01',february:'02',march:'03',april:'04',may:'05',june:'06',july:'07',august:'08',september:'09',october:'10',november:'11',december:'12'};
  const str=i=>UTIL.clean(i?.str),items=p=>(p?.items||[]).filter(i=>str(i)),pct=t=>/^\d+(?:\.\d{1,2})?%$/.test(str(t)),number=t=>UTIL.readMetric(str(t)),
   near=(a,b)=>Math.abs(a.y-b.y)<1.8,
   one=(list,tag)=>list.length===1?list[0]:null,
   hit=(page,cell,kind,scope)=>({page:page.page,sourceText:str(cell),source:str(cell),box:UTIL.box(cell),
    isMissing:number(cell)===null,kind,scope});
  const onLine=(p,anchor)=>items(p).filter(i=>near(i,anchor));
  const parseDate=(a,forSeries2)=>{
   // Essential 2 prints its date on the LEFT; Elite/I/Essential on the right.
   const hits=a.filter(i=>/^As of [A-Za-z]+ \d{1,2},? 20\d{2}$/.test(str(i))&&
    i.y>700&&i.y<730&&(forSeries2?i.x<160:i.x>400));
   const m=str(one(hits)).match(/^As of ([A-Za-z]+) (\d{1,2}),? (20\d{2})$/);
   return m&&months[m[1].toLowerCase()]?`${m[3]}-${months[m[1].toLowerCase()]}-${m[2].padStart(2,'0')}`:null;
  };
  const series2Header=p=>{
   const a=items(p);
   // On pages 2/3 the issuer and series are right-aligned, not at x<325.
   if(!one(a.filter(i=>str(i)==='Sun Life Assurance Company of Canada'&&i.y>750)))return null;
   const familyItems=a.filter(i=>i.y>745&&i.y<762&&
    /^(?:Sun|Wise|Essential Series 2 Segregated Funds)$/.test(str(i)));
   if(familyItems.length!==3||UTIL.clean(familyItems.sort((a,b)=>a.x-b.x).map(str).join(' '))
      !=='Sun Wise Essential Series 2 Segregated Funds')return null;
   const title=a.filter(i=>i.x<420&&i.y>730&&i.y<744&&i.h>=11).sort((a,b)=>a.x-b.x);
   const name=UTIL.clean(title.map(i=>i.str).join(' ')).replace(/^Sun\s+Wise\b/,'SunWise');
   if(!/^SunWise Essential 2 .+ (?:Fund|Bundle)$/.test(name))return null;
   const date=parseDate(a,true);
   return date?{issuer:'Sun Life Assurance Company of Canada',family:'essential2',name,date}:null;
  };
  const header=p=>{
   // Distinct page template: Essential Series 2 has smaller right-aligned headers.
   if(items(p).some(i=>str(i)==='Essential Series 2 Segregated Funds'&&i.y>740))return series2Header(p);
   // PDF.js splits the stylized 'SunWise' into 'Sun' and 'Wise'.
   // Use printed header baselines, never holdings text or file names.
   const top=items(p).filter(i=>i.x<325&&i.y>720&&i.y<780&&i.h>=12);
   const ys=[...new Set(top.map(i=>Math.round(i.y*2)/2))].sort((a,b)=>b-a);
   if(ys.length!==3)return null;
   const lines=ys.map(y=>UTIL.clean(top.filter(i=>Math.abs(i.y-y)<1.6).sort((a,b)=>a.x-b.x).map(i=>i.str).join(' '))
    .replace(/\bSun\s+Wise\b/g,'SunWise'));
   if(lines[0]!=='Sun Life Assurance Company of Canada')return null;
   const family=lines[1]==='Clarica Portfolio Segregated Funds'?'clarica-portfolio':
    lines[1]==='Clarica MVP Segregated Funds'?'clarica-mvp':
    lines[1]==='SunWise Elite Segregated Funds'?'elite':
    lines[1]==='SunWise I Segregated Funds'?'i':lines[1]==='SunWise II Segregated Funds'?'ii':
    lines[1]==='SunWise Essential Series Segregated Funds'?'essential':null;
   if(!family)return null;
   if(family==='clarica-portfolio'&&!/^Clarica SF .+ Fund$/.test(lines[2]))return null;
   if(family==='clarica-mvp'&&!/^Clarica MVP .+ Fund$/.test(lines[2]))return null;
   if(!family.startsWith('clarica-')&&!/^SunWise (?:Elite )?.+ Fund$/.test(lines[2]))return null;
   if(family==='essential'&&!lines[2].startsWith('SunWise Essential '))return null;
   if(family==='elite'&&!lines[2].startsWith('SunWise Elite '))return null;
   if((family==='i'||family==='ii')&&(lines[2].startsWith('SunWise Elite ')||
    lines[2].startsWith('SunWise Essential ')))return null;
   const date=one(items(p).filter(i=>i.x>400&&i.y>700&&i.y<730&&/^As of [A-Za-z]+ \d{1,2},? 20\d{2}$/.test(str(i))));
   const m=str(date).match(/^As of ([A-Za-z]+) (\d{1,2}),? (20\d{2})$/);
   if(!m||!months[m[1].toLowerCase()])return null;
   return {issuer:lines[0],family,name:lines[2],date:`${m[3]}-${months[m[1].toLowerCase()]}-${m[2].padStart(2,'0')}`};
  };
  // Separate verified GIF and legacy covers in a combined PDF without
  // changing any legacy table extraction. Normal single-family input follows
  // the original route unchanged.
  if(index.some(SUN_GIF.candidate)){
   const boundaries=index.map((p,i)=>({i,gif:SUN_GIF.candidate(p),legacy:!!header(p)&&items(p).some(v=>/^Quick facts:$/i.test(str(v)))})).filter(b=>b.gif||b.legacy);
   if(boundaries[0]?.i!==0)throw Error('Sun Life: unverified pages before first fund cover');
   if(boundaries.every(b=>b.gif))return SUN_GIF.extract(index);
   const groups=[];
   for(const b of boundaries)if(!groups.length||groups.at(-1).gif!==b.gif)groups.push(b);
   const merged={issuer:'Sun Life Assurance Company of Canada',document_type:'Fund Facts',funds:[],results:[],warnings:[]},keys=new Set();
   for(let j=0;j<groups.length;j++){
    const g=groups[j],part=index.slice(g.i,groups[j+1]?.i??index.length);
    try{const out=g.gif?SUN_GIF.extract(part):this.extract(part);
     merged.funds.push(...out.funds);merged.warnings.push(...out.warnings);
     for(const r of out.results){if(keys.has(r.row_id)){merged.warnings.push(`${r.fund_name} / ${r.class_name}: duplicate class identity`);continue;}keys.add(r.row_id);merged.results.push(r);}
    }catch(e){merged.warnings.push(`Sun Life pages ${part[0].page}–${part.at(-1).page}: ${e.message}`);}
   }
   if(!merged.results.length)throw Error('Sun Life: no validated MER class rows. '+merged.warnings.join('; '));
   merged.report_date=merged.results[0].report_date;merged.year=merged.results[0].year;return merged;
  }
  const labels=family=>family==='elite'?['Class A','Class B','Class C']:
   family==='i'?['Basic','Full']:family==='ii'?['Full 2001','Combined 2001','Basic 2001','Full','Combined','Basic']:
   family==='essential2'?['Investment','Estate','Income (SL Only)']:
   ['Investment','Estate','Income'];
  const claricaLabels=(p,family)=>{
   // Clarica Portfolio may print ONE shared No-load/DSC row, or TWO
   // individually priced No-load and DSC rows. Do not expand a shared row.
   // MVP prints two distinct contract versions; the 1987 suffix is material.
   const a=items(p),heading=family==='clarica-portfolio'?'Sales charge option':'Fund version',
    h=one(a.filter(i=>str(i)===heading&&i.x<120&&i.y>615&&i.y<675));
   if(!h)return null;
   const allowed=family==='clarica-portfolio'?['No-load/DSC','No-load','DSC']:['MVP','MVP (1987)'];
   const printed=a.filter(i=>allowed.includes(str(i))&&i.x<120&&i.y<h.y-10&&i.y>h.y-68)
    .sort((x,y)=>y.y-x.y).map(str);
   if(family==='clarica-portfolio'){
    if(printed.length===1&&printed[0]==='No-load/DSC')return printed;
    if(printed.length===2&&printed[0]==='No-load'&&printed[1]==='DSC')return printed;
    return null;
   }
   return printed.length===2&&printed[0]==='MVP'&&printed[1]==='MVP (1987)'?printed:null;
  };
  const claricaQuick=(p,family,names)=>{
   const a=items(p),heading=family==='clarica-portfolio'?'Sales charge option':'Fund version',
    labelHead=one(a.filter(i=>str(i)===heading&&i.x<120&&i.y>615&&i.y<675)),
    ferHead=one(a.filter(i=>str(i)==='Fund expense ratio (FER)'&&labelHead&&Math.abs(i.y-labelHead.y)<9)),
    navHead=one(a.filter(i=>str(i)==='Net asset value per unit'&&ferHead&&Math.abs(i.y-ferHead.y)<9)),
    uosHead=one(a.filter(i=>str(i)==='Units outstanding'&&ferHead&&Math.abs(i.y-ferHead.y)<9));
   if(!names||!labelHead||!ferHead||!navHead||!uosHead||
    !(labelHead.x<ferHead.x&&ferHead.x<navHead.x&&navHead.x<uosHead.x))return null;
   const rows=new Map();
   for(const name of names){
    const label=one(a.filter(i=>str(i)===name&&i.x<120&&i.y<labelHead.y-10&&i.y>labelHead.y-68)),
     line=label?onLine(p,label):[],
     fer=one(line.filter(i=>pct(i)&&i.x>ferHead.x-15&&i.x<navHead.x-25)),
     nav=one(line.filter(i=>/^\$[\d,]+\.\d\d$/.test(str(i))&&i.x>navHead.x-10&&i.x<uosHead.x-20)),
     qty=one(line.filter(i=>/^\d{1,3}(?:,\d{3})*$/.test(str(i))&&i.x>uosHead.x-10));
    if(!label||!fer||!nav||!qty)return null;
    rows.set(name,{fer,uos:Number(str(qty).replace(/,/g,''))});
   }
   return rows;
  };
  const claricaOngoing=(p,family,names)=>{
   if(!names)return null;
   const a=items(p),anchor=one(a.filter(i=>str(i)==='Ongoing fund expenses'&&i.x<100&&i.y>450)),
    heading=family==='clarica-portfolio'?'Sales charge option':'Fund version',
    classHead=one(a.filter(i=>str(i)===heading&&anchor&&i.x<120&&i.y<anchor.y-25&&i.y>anchor.y-145)),
    merHead=one(a.filter(i=>str(i)==='MER'&&classHead&&i.y>classHead.y+9&&i.y<classHead.y+26)),
    terHead=one(a.filter(i=>str(i)==='TER%'&&classHead&&near(i,classHead))),
    ferHead=one(a.filter(i=>str(i)==='FER%'&&classHead&&near(i,classHead))),
    insuranceHead=one(a.filter(i=>/^Annual insurance fee/i.test(str(i))&&classHead&&Math.abs(i.y-classHead.y)<26)),
    next=one(a.filter(i=>str(i)==='Servicing commission'&&classHead&&i.y<classHead.y));
   if(!anchor||!classHead||!merHead||!terHead||!ferHead||!insuranceHead||!next||
    !a.some(i=>/trading expense ratio \(TER\)/i.test(str(i))&&i.y<anchor.y&&i.y>anchor.y-90)||
    !(classHead.x<merHead.x&&merHead.x<terHead.x&&terHead.x<ferHead.x&&ferHead.x<insuranceHead.x))return null;
   const centers=[merHead,terHead,ferHead,insuranceHead].map(i=>i.x+i.w/2);
   if(centers.some((v,j)=>j&&v-centers[j-1]<35))return null;
   const rows=new Map();
   for(const name of names){
    const label=one(a.filter(i=>str(i)===name&&i.x<120&&i.y<classHead.y-10&&i.y>next.y+8)),
     line=label?onLine(p,label).filter(i=>pct(i)&&i.x>125):[],cells=[];
    for(let j=0;j<4;j++){
     const left=j===0?centers[0]-75:(centers[j-1]+centers[j])/2;
     const right=j===3?centers[3]+75:(centers[j]+centers[j+1])/2;
     const cell=one(line.filter(i=>{const x=i.x+i.w/2;return x>left&&x<right&&Math.abs(x-centers[j])<76;}));
     if(!cell)return null;
     cells.push(cell);
    }
    if(!label||new Set(cells).size!==4||line.length!==4)return null;
    rows.set(name,{mer:cells[0],tradingTer:cells[1],fer:cells[2],insurance:cells[3]});
   }
   return rows;
  };
  const quickTable=(p,family)=>{
   const a=items(p),ferHead=one(a.filter(i=>/^Fund expense ratio \(FER\)$/i.test(str(i))&&i.y>550));
   const clsHead=one(a.filter(i=>str(i)==='Class'&&i.x<95&&ferHead&&Math.abs(i.y-ferHead.y)<8));
   const navHead=one(a.filter(i=>/^Net asset value per unit$/i.test(str(i))&&ferHead&&Math.abs(i.y-ferHead.y)<8));
   const uosHead=one(a.filter(i=>/^Units outstanding$/i.test(str(i))&&ferHead&&Math.abs(i.y-ferHead.y)<8));
   if(!ferHead||!clsHead||!navHead||!uosHead||!(ferHead.x<navHead.x&&navHead.x<uosHead.x))return null;
   const rows=new Map();
   for(const name of labels(family)){
    const label=one(a.filter(i=>str(i)===name&&i.x<100&&i.y<clsHead.y-8&&i.y>clsHead.y-(family==='ii'?115:70)));
    if(!label)return null;
    const line=onLine(p,label),fer=one(line.filter(i=>i.x>ferHead.x-10&&i.x<navHead.x-30&&pct(i))),
     nav=one(line.filter(i=>i.x>navHead.x+3&&i.x<uosHead.x-15&&/^\$[\d,]+\.\d\d$/.test(str(i)))),
     uos=one(line.filter(i=>i.x>uosHead.x+10&&/^\d{1,3}(?:,\d{3})*$/.test(str(i))));
    if(!fer||!nav||!uos)return null;
    rows.set(name,{fer,uos:Number(str(uos).replace(/,/g,''))});
   }
   return rows;
  };
  const ongoingTable=(p,family)=>{
   const a=items(p);
   const anchor=one(a.filter(i=>str(i)==='Ongoing fund expenses'&&i.x<100&&i.y>400));
   if(!anchor||!a.some(i=>/trading expense ratio \(TER\)/i.test(str(i))&&i.y<anchor.y&&i.y>anchor.y-90))return null;
   const classHead=one(a.filter(i=>str(i)===(family==='ii'?'Guarantee Level':'Class')&&i.x<100&&i.y<anchor.y&&i.y>anchor.y-150)),
    merHead=one(a.filter(i=>str(i)==='MER'&&classHead&&i.y>=classHead.y-2&&i.y<classHead.y+25)),
    terHead=one(a.filter(i=>str(i)==='TER%'&&classHead&&near(i,classHead))),
    ferHead=one(a.filter(i=>str(i)==='FER%'&&classHead&&near(i,classHead))),
    feeHead=one(a.filter(i=>/^Annual insurance fee/i.test(str(i))&&classHead&&Math.abs(i.y-classHead.y)<25)),
    riderHead=family==='ii'?one(a.filter(i=>str(i)==='Optional Rider'&&classHead&&
     Math.abs(i.y-classHead.y)<25)):null;
   if(!classHead||!merHead||!terHead||!ferHead||!feeHead||
    !(merHead.x<terHead.x&&terHead.x<ferHead.x&&ferHead.x<feeHead.x)||
    (family==='ii'&&(!riderHead||riderHead.x<feeHead.x||
     !a.some(i=>str(i)==='Earnings Enhancement Benefit'&&Math.abs(i.y-riderHead.y)<25))))return null;
   const next=one(a.filter(i=>family==='elite'?str(i)==='Optional Riders':str(i)==='Servicing commission'));
   if(!next||next.y>=classHead.y)return null;
   // Different families have different column widths. Anchor each metric
   // to its OWN printed column heading, never assume fixed PDF x positions.
   const centers=[merHead,terHead,ferHead,feeHead,...(family==='ii'?[riderHead]:[])].map(i=>i.x+i.w/2);
   if(centers.some((x,j)=>j&&x-centers[j-1]<25))return null;
   const rows=new Map();
   for(const name of labels(family)){
    const label=one(a.filter(i=>str(i)===name&&i.x<100&&i.y<classHead.y-10&&i.y>next.y+8));
    if(!label)return null;
    const line=onLine(p,label).filter(i=>i.x>110&&i.x<580);
    const cells=[];
    for(let k=0;k<centers.length;k++){
     const candidates=line.filter(i=>i.x>=centers[k]-55&&i.x<=centers[k]+40&&
      (pct(i)||/^(?:--|—|–|-)$/.test(str(i)))&&
      centers.every((center,j)=>j===k||Math.abs((i.x+i.w/2)-center)>Math.abs((i.x+i.w/2)-centers[k])-1));
     const cell=one(candidates);
     if(!cell)return null;
     cells.push(cell);
    }
    if(new Set(cells).size!==centers.length)return null;
    rows.set(name,{mer:cells[0],tradingTer:cells[1],fer:cells[2],insurance:cells[3],
     ...(family==='ii'?{rider:cells[4]}:{})});
   }
   return rows;
  };
  const essentialQuick=(p)=>{
   // Page 1 only has TWO printed FER rows: Investment / Estate (combined), Income.
   // Do not incorrectly infer MER from these FER values.
   const a=items(p),head=one(a.filter(i=>str(i)==='Fund expense ratio (FER)'&&i.y>620)),
    cls=one(a.filter(i=>str(i)==='Class'&&head&&Math.abs(i.y-head.y)<9)),
    nav=one(a.filter(i=>str(i)==='Net asset value per unit'&&head&&Math.abs(i.y-head.y)<9)),
    uos=one(a.filter(i=>str(i)==='Units outstanding'&&head&&Math.abs(i.y-head.y)<9)),
    options=one(a.filter(i=>str(i)==='Class option'&&i.y>590));
   if(!head||!cls||!nav||!uos||!options||!(cls.x<head.x&&head.x<nav.x&&nav.x<uos.x))return null;
   for(const name of ['Investment','Estate','Income']){
    if(!one(onLine(p,options).filter(i=>str(i)===name&&i.x>200)))return null;
   }
   const map=new Map();
   for(const [label,expanded] of [['Investment / Estate',['Investment','Estate']],['Income',['Income']]]){
    const anchor=one(a.filter(i=>str(i)===label&&i.x<120&&i.y<cls.y-8&&i.y>cls.y-60));
    if(!anchor)return null;
    const line=onLine(p,anchor),fer=one(line.filter(i=>pct(i)&&i.x>head.x&&i.x<nav.x-20)),
     navcell=one(line.filter(i=>/^\$[\d,]+\.\d\d$/.test(str(i))&&i.x>nav.x&&i.x<uos.x-20)),
     qty=one(line.filter(i=>/^\d{1,3}(?:,\d{3})*$/.test(str(i))&&i.x>uos.x));
    if(!fer||!navcell||!qty)return null;
    const val=Number(str(qty).replace(/,/g,''));
    for(const name of expanded)map.set(name,{fer,uos:val});
   }
   return map;
  };
  const essential2Quick=p=>{
   const a=items(p),ferHead=one(a.filter(i=>str(i)==='Fund expense ratio (FER):'&&i.y>600)),
    ferToken=ferHead&&one(onLine(p,ferHead).filter(i=>i.x>ferHead.x+ferHead.w&&
     /^(?:\d+\.\d\d)%(?: to \d+\.\d\d%)?$/.test(str(i)))),
    m=str(ferToken).match(/^(\d+\.\d\d)%(?: to (\d+\.\d\d)%)?$/),
    unitsHead=one(a.filter(i=>str(i)==='Number of units outstanding'&&i.y>660)),
    navHead=one(a.filter(i=>str(i)==='Net asset value per unit'&&i.y>660)),
    options=one(a.filter(i=>str(i)==='Class option'&&i.y>600));
   if(!m||!unitsHead||!navHead||!options||!(navHead.x<unitsHead.x)||
    Number(m[1])>Number(m[2]||m[1])||!a.some(i=>str(i)==='FERs include taxes.'))return null;
   for(const re of [/^Investment$/,/^Estate$/,/^Income \(SL only\)$/]){
    if(!one(onLine(p,options).filter(i=>re.test(str(i))&&i.x>250)))return null;
   }
   // Some Essential 2 funds have only Investment outstanding; others combine
   // Investment/Estate with an Income (SL Only) class. Validate the *printed*
   // NAV and UOS pairs instead of requiring all three to exist.
   const patterns=[
    {re:/^Investment\/Estate Class ([\d,]+) units$/,nav:/^Investment\/Estate Class \$[\d,]+\.\d\d$/,names:['Investment','Estate']},
    {re:/^Investment Class ([\d,]+) units$/,nav:/^Investment Class \$[\d,]+\.\d\d$/,names:['Investment']},
    {re:/^Estate Class ([\d,]+) units$/,nav:/^Estate Class \$[\d,]+\.\d\d$/,names:['Estate']},
    {re:/^Income Class \(SL Only\) ([\d,]+) units$/,nav:/^Income Class \(SL Only\) \$[\d,]+\.\d\d$/,names:['Income (SL Only)']}
   ];
   const units=new Map(),seenGroups=[];
   for(const spec of patterns){
    const u=one(a.filter(i=>spec.re.test(str(i))&&i.y<unitsHead.y&&i.y>unitsHead.y-100&&i.x>=unitsHead.x-18)),
     nav=one(a.filter(i=>spec.nav.test(str(i))&&i.y<navHead.y&&i.y>navHead.y-100&&i.x>=navHead.x-18&&i.x<unitsHead.x));
    if(Boolean(u)!==Boolean(nav))return null;
    if(!u)continue;
    if(Math.abs(u.y-nav.y)>2)return null;
    const qty=Number(str(u).match(spec.re)[1].replace(/,/g,''));
    for(const name of spec.names){if(units.has(name))return null;units.set(name,qty);}
    seenGroups.push(spec);
   }
   // An unrecognized unit-count/NAV label is an unsupported layout, not a
   // reason to silently omit a class.
   const allUnits=a.filter(i=>/Class(?: \(SL Only\))? [\d,]+ units$/.test(str(i))&&i.y<unitsHead.y&&i.y>unitsHead.y-100);
   const allNav=a.filter(i=>/Class(?: \(SL Only\))? \$[\d,]+\.\d\d$/.test(str(i))&&i.y<navHead.y&&i.y>navHead.y-100);
   if(!units.size||allUnits.length!==seenGroups.length||allNav.length!==seenGroups.length)return null;
   return {ferMin:Number(m[1]),ferMax:Number(m[2]||m[1]),units};
  };
  const essentialOngoing=(p,family)=>{
   const a=items(p),anchor=one(a.filter(i=>str(i)==='Ongoing fund expenses'&&i.y>250));
   if(!anchor||!a.some(i=>/trading expense ratio \(TER\)/i.test(str(i))&&i.y<anchor.y&&i.y>anchor.y-110))return null;
   // Validate EXACT class MER, TER and FER headings. Later insurance fee
   // tables have another 'MER' but do not have this three-column header.
   const merHead=one(a.filter(i=>/^MER \(annual rate as a % of the$/.test(str(i))&&i.y<anchor.y)),
    terHead=one(a.filter(i=>str(i)==='TER%'&&merHead&&Math.abs(i.y-merHead.y)<8)),
    ferHead=one(a.filter(i=>str(i)==='FER%'&&merHead&&Math.abs(i.y-merHead.y)<8)),
    classHead=family==='essential'?one(a.filter(i=>str(i)==='Class'&&terHead&&Math.abs(i.y-terHead.y)<6)):null;
   if(!merHead||!terHead||!ferHead||!(merHead.x<terHead.x&&terHead.x<ferHead.x)||
    (family==='essential'&&!classHead)||
    (family==='essential2'&&!a.some(i=>str(i)==='MERs include taxes'&&i.y<merHead.y)))return null;
   if(family==='essential2'){
    // The repeated fund title above the cost matrix is an additional anchor.
    const fundTitle=a.filter(i=>i.y>merHead.y+10&&i.y<merHead.y+40&&i.x<420)
     .sort((x,y)=>x.x-y.x).map(i=>i.str).join(' ').replace(/^Sun\s+Wise\b/,'SunWise');
    if(!/^SunWise Essential 2 .+ (?:Fund|Bundle)$/.test(UTIL.clean(fundTitle)))return null;
   }
   const centers=[merHead,terHead,ferHead].map(i=>i.x+i.w/2);
   if(centers[1]-centers[0]<55||centers[2]-centers[1]<55)return null;
   const out=new Map();
   for(const cls of labels(family)){
    const simple=cls==='Income (SL Only)'?'Income':cls;
    const label=one(a.filter(i=>str(i)===simple&&i.y<terHead.y-10&&i.y>terHead.y-75&&
     i.x<(family==='essential'?100:115)));
    if(!label)return null;
    if(cls==='Income (SL Only)'&&!one(a.filter(i=>str(i)==='(SL Only)'&&
      Math.abs(i.x-label.x)<15&&i.y<label.y-4&&i.y>label.y-18)))return null;
    const candidates=onLine(p,label).filter(i=>(pct(i)||(family==='essential2'&&str(i)==='N/A'))&&i.x>120);
    const metric=[];
    for(let j=0;j<3;j++){
     const left=j===0?centers[0]-75:(centers[j-1]+centers[j])/2;
     const right=j===2?centers[2]+70:(centers[j]+centers[j+1])/2;
     const cell=one(candidates.filter(i=>{const x=i.x+i.w/2;return x>left&&x<right&&Math.abs(x-centers[j])<60;}));
     if(!cell)return null;
     metric.push(cell);
    }
    if(new Set(metric).size!==3)return null;
    const unavailable=family==='essential2'&&metric.every(i=>str(i)==='N/A');
    // Partial rows (one N/A and two numeric values) are ambiguous; fail closed.
    if(family==='essential2'&&!unavailable&&metric.some(i=>!pct(i)))return null;
    out.set(cls,{mer:metric[0],tradingTer:metric[1],fer:metric[2],unavailable});
   }
   return out;
  };
  const ptrCell=p=>{
   const a=items(p),anchor=one(a.filter(i=>/^Portfolio turnover rate:$/i.test(str(i))&&i.y>610));
   if(!anchor)return null;
   return one(onLine(p,anchor).filter(i=>i.x>anchor.x+anchor.w+0.5&&i.x<590&&pct(i)));
  };
  const covers=index.filter(p=>header(p)&&items(p).some(i=>/^Quick facts:$/i.test(str(i))));
  if(!covers.length){
   const named=index.map(p=>p.text||'').join(' ').match(/(?:Sun\s*Wise\s+[A-Z][A-Za-z0-9 ]{0,50}|Clarica (?:Portfolio|MVP))\s+Segregated Funds/i);
   throw Error(named?'Sun Life: unsupported product family or document header ('+UTIL.clean(named[0])+'); no values guessed.':
    'Sun Life: no verified fund cover headings.');
  }
  for(let n=0;n<covers.length;n++){
   const p=covers[n],h=header(p),end=n+1<covers.length?covers[n+1].page-1:index[index.length-1].page,
    candidate=index.filter(q=>q.page>p.page&&q.page<=end&&items(q).some(i=>str(i)==='How much does it cost?'));
   const same=candidate.filter(q=>{const v=header(q);return !!v&&v.family===h.family&&v.name===h.name&&v.date===h.date;});
   const f={name:h.name,productFamily:h.family==='clarica-portfolio'?'Clarica Portfolio Segregated Funds':
    h.family==='clarica-mvp'?'Clarica MVP Segregated Funds':
    h.family==='elite'?'SunWise Elite Segregated Funds':
    h.family==='i'?'SunWise I Segregated Funds':h.family==='ii'?'SunWise II Segregated Funds':
    h.family==='essential'?'SunWise Essential Series Segregated Funds':
    'SunWise Essential Series 2 Segregated Funds',
    startPage:p.page,endPage:end,tablePages:same.map(q=>q.page),documentType:'Fund Facts',report_date:h.date,
    secondaryCheck:{status:'unverified',validated:0,mismatches:0}};
   funds.push(f);
   if(same.length!==1){warnings.push(`${h.name}: missing/ambiguous matching Ongoing fund expenses page`);continue;}
   const q=same[0],clarica=h.family.startsWith('clarica-'),
    classNames=clarica?claricaLabels(p,h.family):labels(h.family),
    quick=clarica?claricaQuick(p,h.family,classNames):h.family==='essential'?essentialQuick(p):
     h.family==='essential2'?essential2Quick(p):quickTable(p,h.family),
    ongoing=clarica?claricaOngoing(q,h.family,classNames):
     h.family==='essential'||h.family==='essential2'?essentialOngoing(q,h.family):ongoingTable(q,h.family),
    ptr=ptrCell(p);
   if(!quick||!ongoing||!ptr){warnings.push(`${h.name}: missing/ambiguous FER, MER, or PTR table`);continue;}
   f.secondaryCheck.status='matched';
   if(h.family==='essential2'){
    // One printed FER or a range describes AVAILABLE classes only. Explicit
    // N/A rows must have no disclosed NAV/UOS; numeric rows must have units.
    const classList=labels(h.family),available=classList.filter(cls=>!ongoing.get(cls).unavailable),
     missing=classList.filter(cls=>ongoing.get(cls).unavailable),
     all=available.map(cls=>number(ongoing.get(cls).fer));
    f.secondaryCheck.unavailableClasses=missing;
    if(!all.length||available.some(cls=>!quick.units.has(cls))||
     missing.some(cls=>quick.units.has(cls))||all.some(v=>v===null)||
     Math.min(...all)!==quick.ferMin||Math.max(...all)!==quick.ferMax){
     f.secondaryCheck.status='mismatch';f.secondaryCheck.mismatches=1;
     warnings.push(`${h.name}: page-1 class availability / FER values do not match page-2 expense rows`);continue;
    }
   }
   for(const cls of (clarica?classNames:labels(h.family))){
    // A printed N/A/N/A/N/A row is unavailable, not an estimated MER record.
    if(h.family==='essential2'&&ongoing.get(cls).unavailable)continue;
    const before=h.family==='essential2'?{uos:quick.units.get(cls),fer:null}:quick.get(cls),
     after=ongoing.get(cls),id=UTIL.key(clarica?f.productFamily+' / '+h.name:h.name,cls,h.date);
    if(seen.has(id)){warnings.push(`${h.name} / ${cls}: duplicate class identity`);continue;}
    seen.add(id);
    const mer=number(after.mer),ter=number(after.tradingTer),fer=number(after.fer),
     preFer=before.fer?number(before.fer):null,
     insurance=after.insurance?number(after.insurance):null,ptrV=number(ptr);
    // Both independent FER tables must agree, and arithmetic independently
    // verifies that MER is the MER column, not FER, TER or rider fees.
    if(mer===null||fer===null||ter===null||
      (h.family!=='essential2'&&(preFer===null||fer!==preFer))||
      Math.abs((mer+ter)-fer)>0.016||
      ((h.family==='elite'||h.family==='i'||h.family==='ii'||clarica)&&insurance===null)||
      (h.family==='ii'&&number(after.rider)===null)||ptrV===null){
     f.secondaryCheck.mismatches++;warnings.push(`${h.name} / ${cls}: MER or cross-page FER verification failed`);continue;
    }
    let estimated=false;
    if(before.uos===0){
     const terms=(p.text||'')+' '+(q.text||'');
     if(!/zero units outstanding.{0,100}MER.{0,60}estimat/i.test(terms)){
      f.secondaryCheck.mismatches++;warnings.push(`${h.name} / ${cls}: zero UOS with no explicit estimated MER policy`);continue;
     }
     estimated=true;
    }
    if(/[†‡*]/.test(str(after.mer))){
     f.secondaryCheck.mismatches++;warnings.push(`${h.name} / ${cls}: unexplained MER cell qualifier`);continue;
    }
    f.secondaryCheck.validated++;
    results.push({row_id:id,fund_name:h.name,class_name:cls,report_date:h.date,year:Number(h.date.slice(0,4)),
     MER:mer,TER:ter,PTR:ptrV,metricStatus:{MER:estimated?'estimated':'not estimated'},
     evidence:{MER:hit(q,after.mer,clarica?'sun-life-clarica-ongoing-fund-expenses-mer':'sun-life-sunwise-ongoing-fund-expenses-mer','class'),TER:tradingExpenseHit(q,after.tradingTer,'sun-life-ongoing-expenses-ter','class'),FER:fundExpenseHit(q,after.fer,'sun-life-ongoing-expenses-fer','class'),
      PTR:hit(p,ptr,clarica?'sun-life-clarica-quick-facts-portfolio-turnover':'sun-life-sunwise-quick-facts-portfolio-turnover','fund-level')},
     source_page:q.page,ptr_scope:'fund-level',document_type:'Fund Facts',
     confidence:h.family==='essential2'?'source-columns-arithmetic-and-fer-range-validated':
      'source-column-and-cross-page-fer-validated',verified:false});
   }
   if(f.secondaryCheck.mismatches)f.secondaryCheck.status='mismatch';
  }
  if(!results.length)throw Error('Sun Life: no validated MER class rows.');
  return {issuer:'Sun Life Assurance Company of Canada',document_type:'Fund Facts',report_date:results[0].report_date,
   year:Number(results[0].report_date.slice(0,4)),funds,results,warnings};
 }
});
