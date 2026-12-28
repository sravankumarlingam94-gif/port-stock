/* Reads stock figures from a message or a file, on the phone itself. Nothing is sent to any other service */
const VN=/\bM\.?\s?V\.?\s+[A-Z][A-Z0-9 .'-]{2,30}/gi;
const PTS=[['Paradip',/parad[ie]+p|\bPPAP\b|\bPEQP\b|\bMCHP\b|\bJSW\b/i],['Kakinada',/kakinada|\bKSLK\b/i],['Krishnapatnam',/krishna\s*pa?t+[na]*m|\bAKP[KL]\b|\bAKPCL\b|\bKPCL\b/i],['Ennore',/ennore|\bAIPO\b|kamaraj/i]];
/* company names come from the signed-in page, they are not kept in this file */
let COS=[];export const setCos=a=>{COS=a.filter(c=>c.alias).map(c=>[c.id,new RegExp('(?<![a-z])(?:'+c.alias+')(?![a-z])','i')])};
const coOf=t=>{const s=String(t).replace(VN,' ');return COS.filter(c=>c[1].test(s)).map(c=>c[0])};
const portOf=t=>PTS.filter(p=>p[1].test(t)).map(p=>p[0]);
const p2=n=>String(n).padStart(2,'0'),ymd=(d,m,y)=>{d=+d;m=+m;y=+y;if(y<100)y+=2000;return d>0&&d<32&&m>0&&m<13&&y>2020&&y<2100?y+'-'+p2(m)+'-'+p2(d):null};
const DT=/\b(\d{1,2})\s?[.\/-]\s?(\d{1,2})\s?[.\/-]\s?(\d{4}|\d{2})\b/g,MON='jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec',DW=new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?[\\s.-]*('+MON+')[a-z]*[\\s.,-]*(\\d{4}|\\d{2})\\b','gi');
const datesIn=s=>{const o=[];for(const m of s.matchAll(DT)){const d=ymd(m[1],m[2],m[3]);if(d)o.push(d)}for(const m of s.matchAll(DW)){const d=ymd(m[1],MON.split('|').indexOf(m[2].toLowerCase())+1,m[3]);if(d)o.push(d)}return o};
const TM=/\b\d{1,2}\s*[:.]\s*\d{2}\s*(?:a\.?m\.?|p\.?m\.?|hours|hrs?\.?|h)(?![a-z])|\b\d{3,4}\s*(?:hours|hrs?\.?|a\.?m\.?|p\.?m\.?)(?![a-z])|\b(?:last\s+)?24\s*(?:hours|hrs?\.?)(?![a-z])|\b\d{1,2}\s*(?:a\.?m\.?|p\.?m\.?)(?![a-z])|\b\d{1,2}:\d{2}(?::\d{2})?(?!\d)|(?<![\d,.])0[1-9][0-5]\d(?![\d,]|\.\d|\s*\.?\s*(?:m\.?\s?t|ton|te\b))/gi;
/* the number in front of a line of a list: 2.Coal stock, 3) Rakes, 4- Balance */
const LN=/^\(?\d{1,2}\s?[.)]\s?(?=[A-Za-z("'])|^\(?\d{1,2}[.)]\s+(?=\S)|^\d{1,2}\s?[-:]\s?(?=(?!rakes?\b|rks?\b|nos?\b|mts?\b)[A-Za-z])/i;
const strip=s=>s.replace(DT,' ').replace(DW,' ').replace(TM,' ');
/* numbers with the unit written after them */
const nums=s=>{const o=[];for(const m of strip(s).matchAll(/(?<![A-Za-z0-9.])(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?|\d+(?:\.\d+)?)(?![A-Za-z]*\d)/g)){const a=strip(s).slice(m.index+m[0].length,m.index+m[0].length+12).toLowerCase(),v=+m[1].replace(/,/g,'');if(/^\s*%|^\s*\.?\s*(?:box|wagon|wgn)/.test(a))continue;o.push({v,u:/^\s*\.?\s*(?:m\.?\s?t|tonne|tons?\b|te\b)/.test(a)?'mt':/^\s*\.?\s*(?:nos?\b|rakes?\b|rks?\b)/.test(a)?'n':''})}return o};
/* what a line is about */
const kind=s=>{const t=' '+strip(s).toLowerCase()+' ',rk=/\brakes?\b|\brks?\b/.test(t),ve=/vessel|\bships?\b|\bvsls?\b|\bm\.?\s?v\.?\s/.test(t),rec=/rece?i|rcvd|recd|recvd|arriv/.test(t),un=/unload|discharg/.test(t),snt=/despatch|dispatch|\bsent\b|\bload\b|loaded|loading|lifted|issue/.test(t.replace(/unload\w*/g,'')),st=/\bstocks?\b|\bbalance\b|\bbal\b\.?/.test(t);
 const cum=/since|beginn|cumulat|\bcum\b|progressive|till\s|up\s?to\s|upto|so far|overall|as on date\s*[:-]|after depart|total\s+\d+\s+v/.test(t),prev=/prev|privi/.test(t)&&!/\bday\b/.test(t),tot=/\btotal\b/.test(t),now=/on\s*date|today|yesterday|previous day|\blast\b|for the day|during the day|\bdaily\b/.test(t);
 const k=(a,x={})=>({k:a,cum,prev,tot,now,...x});
 if(/loadable/.test(t)&&/avail/.test(t)&&!/after|from/.test(t))return k('avl');
 if(/loadable|wagon|\bb\/?l\b|bill of lading|capacity|moisture|\bgcv\b(?!.*stock)|\bash\b|\bdraft\b|invoice|consumption|plant stock|do expir/.test(t))return k('skip');
 if(/transit|pipe\s*-?\s*line|on the way|en\s?route/.test(t))return k('transit');
 if(/program|\bplan(?:s|ned|ning)?\b|indent|to be loaded|expected/.test(t))return k('skip');
 if(/\bet[abcds]\b|sailing|sailed|berth|nominat|laycan/.test(t))return k('ship');
 if(/opening/.test(t)||st&&/yesterday|previous\s*day/.test(t))return k(rk&&!st?'skip':'open');
 if(/on\s?board|in vessel|aboard|\brob\b/.test(t)&&!rk)return k('onb');
 if(rk)return k(rec||un?'rin':snt?'rout':'rake');
 if(st&&!(snt&&ve))return k('bal');
 if((snt||un||rec)&&ve)return k(snt&&!un&&!rec?'vl':'vu');
 if(/\bqty|quantity|tonnage/.test(t)&&(rec||un||snt))return k(snt?'qout':'qin');
 if(rec||un)return k('qin');if(snt)return k('qout');
 if(/closing/.test(t))return k('bal');if(/\bqty\b|quantity|tonnage/.test(t))return k('q');
 return null};
const parts=l=>{const o=[];l=l.replace(/\(([^()]*)\)/g,(m,a)=>{if(!/[a-z]{3}/i.test(a.replace(/rakes?|tonnes?|tons?|nos/gi,''))&&/\d{2}/.test(a))return ' '+a+' ';if(/[a-z]{3}/i.test(a)&&/\d/.test(a))o.push(a);return ' '});const a=l.split(/[;|]\s*|,\s+(?=[A-Za-z])|\.\s+(?=[A-Z][a-z]+\b.*\d)/).filter(x=>x.trim());return[a,o]};
const RR=/(?<!\d)(1[4-9]\d{7})(?!\d)/g;
/* one message, or many messages pasted together */
const full=l=>l.replace(/\bnill\b\.?/gi,'NIL').replace(/\bop(?:g|n)?\.?\s*(bal\w*|stock|stk|qty)/gi,'opening $1').replace(/\bcl(?:g|o)?\.?\s*(bal\w*|stock|stk|qty)/gi,'closing $1').replace(/\bstk\b\.?/gi,'stock').replace(/\bbal\b\.?/gi,'balance').replace(/\bqty\b\.?\s*/gi,'qty ').replace(/\b(\d{1,2})\s*R\s*[\/&,-]\s*(?=\d)/g,'$1 rakes / ').replace(/(\bNIL\b|\d(?:\s*(?:MTs?|nos?|rakes?)\b\.?)?)\s+(?=(?:(?:book|closing|available|total)\s+)?(?:balance|stock)\b)/gi,'$1, ').replace(/\bM\.\s?V\.?\s/g,'MV ').replace(/\bA\/c\.\s/gi,'A/c ').replace(/\b(Mts?|Nos?)\.(?=\s)/gi,'$1');
export const readText=(txt,o={})=>{
 const lines=String(txt).replace(/\r/g,'').replace(/[*_~`\u200e\u200f\u202a-\u202e]/g,'').replace(/[\u00a0\u2007\u202f\t]/g,' ').replace(/[–—−]/g,'-').split('\n').map(l=>l.trim()).reduce((a,l)=>{const p=a[a.length-1];if(p&&l&&(p.lastIndexOf('(')>p.lastIndexOf(')')&&p.length<160||/[:=]\s*$/.test(p)&&/^\(?\d/.test(l)))a[a.length-1]=p+' '+l;else a.push(l);return a},[]),B=[];let b=null,port=null,pend=null,hp=null,hd=null,lk=null;
 const open_=(co,same)=>{if(!same)hp=hd=null;b={co:co||null,date:null,secs:{},tx:[],vs:[],rr:[],ph:hp,hd};B.push(b);port=null;pend=null;lk=null},sec=()=>b.secs[port||'']||(b.secs[port||'']=[]);
 open_();
 for(const raw of lines){let l=raw,put=1;if(!l){pend=null;b.tx.push('');continue}
  const wa=l.match(/^\[?\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?\]?\s*(?:-\s*)?([^:]{1,60}):\s*(.*)$/i);if(wa){open_();b.tx.push(raw);put=0;l=wa[2];if(!l)continue}
  if(/^(?:good\s+(?:morning|afternoon|evening|day)|(?:dear|respected)\s+sir|sir\s*[,.]*$)/i.test(l)&&b.tx.some(t=>t.trim()&&!/^(?:good\s|sir\b)/i.test(t)))open_();
  let cs=coOf(l);const has=Object.keys(b.secs).some(k=>b.secs[k].length);
  /* 61,650 MT (another company): its share of a loaded or received total, not the start of its own report */
  if(cs.length&&b.co&&!cs.includes(b.co)){const o=l.replace(/(\d\s*(?:M\.?\s?T\.?s?|tonnes?|tons?)\s*\.?\s*)\([^()]*\)/gi,'$1'),k0=(kind(full(o))||lk||{}).k;if(!coOf(o).length&&!/^(bal|open|avl)$/.test(k0||''))cs=[]}
  if(cs.length===1){if(b.co&&b.co!==cs[0]&&has)open_(cs[0],1);else if(!b.co&&has&&/report|position|a\/c/i.test(l))open_(cs[0]);else if(!b.co)b.co=cs[0];else if(b.co!==cs[0])b.co=cs[0]}
  else if(has&&/daily\s+(?:coal\s+)?(?:stock\s+)?report|stock\s+position|position\s+as\s+on/i.test(l))open_();if(put)b.tx.push(raw);
  const ds=datesIn(l);if(!b.date&&ds.length&&!/\bet[abcds]\b|sail|berth|loading date|rr date|invoice|commenc|p\.?o\.?\s?no/i.test(l)){b.date=ds[0];b.ph=b.hd=null;hp=port;hd=ds[0]}
  for(const m of l.matchAll(VN)){const n=m[0].replace(/\s+/g,' ').replace(/\s*(?:\bat\b|\beta\b|\betb\b|\betc\b|\(|\bfor\b|\bto\b|\bfrom\b|\bis\b|\bhas\b|\bunload|\bload|\bdischarg|\bsail|\bberth|\bbalance|\bon\b|\bqty).*$/i,'').replace(/^M\.?\s?V\.?/i,'MV').replace(/[ .-]+$/,'').toUpperCase();if(!b.vs.some(v=>v.n===n))b.vs.push({n})}
  const eta=l.match(/\beta\b.*?(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/i);if(eta&&b.vs.length){const d=ymd(eta[1],eta[2],eta[3]);if(d)Object.assign(b.vs[b.vs.length-1],{eta:d,ep:portOf(l)[0]||port||hp})}
  l=full(l);const okP=c=>!/\bet[abcds]\b|sailing|(?<!report\s)from\s+parad/i.test(c),ps=okP(l)?portOf(l):[];if(ps.length){port=ps[0];if(!has)hp=port}l=l.replace(LN,'');
  const rr=[...l.matchAll(RR)].map(m=>m[1]);if(rr.length){const w=nums(l.replace(RR,' ')).filter(n=>n.v>=1500&&n.v<=6000);rr.forEach((r,i)=>b.rr.push({rr:r,mt:w[i]?.v??null}));l=l.replace(RR,' ')}
  const[a,par]=parts(l);let was=null;
  a.forEach(c=>{const cp=okP(c)?portOf(c):[];if(cp.length)port=cp[0];let kd=kind(c),n=nums(c);if(kd&&kd.k==='q'&&was&&/^(rin|rout|rake)$/.test(was.k))kd=was;if(!kd&&n.length&&was&&n.some(x=>x.u==='mt'))kd=was;if(kd)was=lk=kd;if(!n.length&&/\bnil\b|\bzero\b|:\s*-+\s*$/i.test(c))n=[{v:0,u:''}];
   if(kd){if(n.length){sec().push({...kd,n,c});pend=null}else pend=kd}
   else if(n.length&&pend){sec().push({...pend,n,c});pend=null}});
  par.forEach(c=>{const kd=kind(c),n=nums(c);if(kd&&n.length)sec().push({...kd,n,c,par:1})})}
 return B.map(b=>fold(b,o)).filter(b=>b.items.length||b.vs.length&&b.co)};
/* turns the lines of one message into figures */
const fold=(b,o)=>{const items=[];let any=b.secs['']||[];const ks=Object.keys(b.secs).filter(k=>k);if(ks.length===1&&any.length){b.secs[ks[0]]=[...any,...b.secs[ks[0]]];any=[]}
 const go=(port,R)=>{const L=port==='Paradip'||(!port&&o.kind==='L'),big=r=>r.n.filter(n=>n.u==='mt'||(n.u!=='n'&&n.v>=(/^r/.test(r.k)?2000:400))),sm=r=>r.n.filter(n=>n.u!=='mt'&&n.v<=15&&Number.isInteger(n.v)&&(n.u==='n'||!/^q/.test(r.k))),it={port:port||null,n:null,mt:null,ves:null,bal:null,open:null,cn:null,cmt:null,cves:null,transit:null,onb:null};
  const q=(ks,f=()=>true)=>R.filter(r=>ks.includes(r.k)&&f(r)),day=r=>!r.cum&&!r.prev;
  /* rakes of the day */
  const rk=L?['rin','rake','qin']:['rout','rake','qout'],a=q(rk,r=>day(r)&&sm(r).length),pickN=a.find(r=>r.now)||a.find(r=>!r.tot)||a.find(r=>r.tot);if(pickN)it.n=sm(pickN)[0].v;
  const all=q(rk).flatMap(r=>r.n.filter(n=>n.u!=='mt'&&n.v>40&&n.v<5000&&(n.u==='n'||r.cum||r.tot)).map(n=>n.v));if(all.length)it.cn=Math.max(...all);
  /* quantity of the day */
  const mq=L?['rin','rake','qin','q']:['rout','rake','qout','q'],w=q(mq,r=>day(r)&&big(r).length&&big(r)[0].v<=62250),fit=r=>!it.n||big(r)[0].v/it.n>=2000&&big(r)[0].v/it.n<=4800,W=w.find(r=>r.now&&fit(r))||w.find(r=>!r.tot&&fit(r))||w.find(fit)||w.find(r=>r.k!=='q');if(W&&it.n!==0)it.mt=big(W)[0].v;
  if(it.mt==null&&it.n===0)it.mt=0;
  const cw=q(mq,r=>r.cum&&big(r).length)[0];if(cw){it.cmt=big(cw)[0].v}
  /* vessel */
  const td=R.some(r=>r.now&&/^(r|q|v)/.test(r.k)),vq=L?['vl','qout']:['vu','qin'],v=q(vq,r=>day(r)&&r.n.length&&!(td&&r.tot&&!r.now)),V=v.find(r=>r.now)||v[0];if(V){const x=big(V)[0]||V.n[0];it.ves=x.v}
  const cv=q(vq,r=>r.cum&&big(r).length)[0];if(cv)it.cves=big(cv)[0].v;
  /* stock */
  const op=q(['open'],r=>r.n.length)[0];if(op)it.open=(big(op)[0]||op.n[0]).v;
  const b0=q(['bal'],r=>r.n.length),bl=(b0.length?b0:q(['avl'],r=>r.n.length)).map(r=>({r,v:(big(r).slice(-1)[0]||r.n.slice(-1)[0]).v}));
  if(bl.length){const s=bl.reduce((t,x)=>t+x.v,0),one=bl.find(x=>bl.length>2&&Math.abs(s-2*x.v)<=1.5)||bl.find(x=>/\bbook\b/i.test(x.r.c))||bl.find(x=>/closing/i.test(x.r.c))||bl.find(x=>x.r.tot)||bl[bl.length-1];it.bal=one.v}
  const tr=q(['transit'],r=>r.n.length)[0];if(tr)it.transit=tr.n[0].v;const ob=q(['onb'],r=>r.n.length)[0];if(ob)it.onb=(big(ob)[0]||ob.n[0]).v;
  if(it.bal!=null||it.n!=null||it.mt!=null||it.ves!=null)items.push(it)};
 Object.keys(b.secs).forEach(k=>go(k,b.secs[k]===b.secs['']?any:b.secs[k]));
 return{co:b.co,date:b.date||b.hd,ph:b.ph,items,vs:b.vs,rr:b.rr,tx:b.tx.join('\n').trim()}};

/* ---- files ---- */
const inflate=async u=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
const unzip=async buf=>{const u=new Uint8Array(buf),d=new DataView(u.buffer,u.byteOffset,u.byteLength);let e=u.length-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');let n=d.getUint16(e+10,true),p=d.getUint32(e+16,true);const T=new TextDecoder(),F={};while(n--){const m=d.getUint16(p+10,true),c=d.getUint32(p+20,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),kl=d.getUint16(p+32,true),off=d.getUint32(p+42,true),nm=T.decode(u.subarray(p+46,p+46+nl));F[nm]=async()=>{const s=off+30+d.getUint16(off+26,true)+d.getUint16(off+28,true),b=u.subarray(s,s+c);return T.decode(m===8?await inflate(b):b)};p+=46+nl+xl+kl}return F};
const un=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi,(m,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&amp;/g,'&');
const tx=s=>[...s.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m=>un(m[1])).join('');
const colN=a=>{let n=0;for(const c of a)n=n*26+c.charCodeAt(0)-64;return n-1};
/* every sheet as rows of plain values */
export const readXlsx=async buf=>{const F=await unzip(buf),W=await F['xl/workbook.xml'](),R=await F['xl/_rels/workbook.xml.rels'](),rel={};for(const m of R.matchAll(/<Relationship\s[^>]*>/g)){const i=/\bId="([^"]+)"/.exec(m[0]),t=/\bTarget="([^"]+)"/.exec(m[0]);if(i&&t)rel[i[1]]=t[1].replace(/^\/?(xl\/)?/,'xl/')}
 const ss=F['xl/sharedStrings.xml']?[...(await F['xl/sharedStrings.xml']()).matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map(m=>tx((m[1]||'').replace(/<rPh[\s\S]*?<\/rPh>/g,''))):[],out=[];
 for(const m of W.matchAll(/<sheet\s[^>]*>/g)){const f=rel[/r:id="([^"]+)"/.exec(m[0])?.[1]];if(!f||!F[f])continue;const x=await F[f](),rows=[];
  for(const r of x.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)){const i=+(/\br="(\d+)"/.exec(r[1])?.[1]||rows.length+1)-1,row=rows[i]=[];let j=-1;for(const c of r[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){const a=/\br="([A-Z]+)\d+"/.exec(c[1]);j=a?colN(a[1]):j+1;const t=/\bt="(\w+)"/.exec(c[1])?.[1],b=c[2]||'',v=/<v>([\s\S]*?)<\/v>/.exec(b)?.[1];if(t==='inlineStr')row[j]=tx(b);else if(v==null||t==='e')continue;else if(t==='s')row[j]=ss[+v]??'';else if(t==='str')row[j]=un(v);else row[j]=+v}}
  out.push({name:un(/\bname="([^"]*)"/.exec(m[0])?.[1]||''),rows:Array.from(rows,r=>r||[])})}
 return out};
const S=v=>v==null?'':String(v).replace(/\s+/g,' ').trim(),serial=v=>typeof v==='number'&&v>40000&&v<70000?new Date(Math.round((Math.floor(v)-25569)*864e5)).toISOString().slice(0,10):datesIn(S(v))[0]||null,N=v=>typeof v==='number'?v:/^\s*[\d,]+(\.\d+)?\s*$/.test(v||'')?+String(v).replace(/,/g,''):null;
/* a rake register: rake number, RR number, weight, vessel loaded quantity and balance */
const register=rows=>{const h=rows.findIndex(r=>r.some(c=>/rake\s*no/i.test(S(c)))&&r.some(c=>/balance|stock/i.test(S(c))));if(h<0)return null;const H=Array.from(rows[h],S),f=x=>H.findIndex(c=>x.test(c)),c={date:f(/loading\s*date|^date/i),rake:f(/rake\s*no/i),rr:f(/^rr\s*(no|num)/i),wt:f(/actual|net\s*w|weight/i),ves:f(/vessel.*(loaded|qty)/i),bal:f(/balance/i)},top=rows.slice(0,h).map(r=>r.map(S).join(' ')).join('\n');
 if(c.bal<0||c.wt<0)return null;const R=[];for(let i=h+1;i<rows.length;i++){const r=rows[i],rk=S(r[c.rake]),wt=N(r[c.wt]),ves=N(r[c.ves]),bal=N(r[c.bal]),rr=/(1[4-9]\d{7})/.exec(S(r[c.rr]))?.[1]||null;if(!rk&&wt==null&&ves==null)continue;R.push({n:/(?:MPQP|BPQP|MP|BP)\s*(?:\([A-Z]+\))?\s*-?\s*0*(\d+)/i.exec(rk)?.[1]||/(\d+)/.exec(rk)?.[1]||'',name:rk,date:serial(r[c.date]),wt,ves,bal,rr})}
 return{co:coOf(top)[0]||null,port:portOf(H.join(' ')+' '+top)[0]||'Paradip',R}};
/* the office's daily coal report: one row for each company's stock */
const coal=rows=>{const o=[];let date=null;rows.forEach(r=>{r=Array.from(r,x=>x);if(!date&&/daily coal report/i.test(r.map(S).join(' ')))date=datesIn(r.map(S).join(' '))[0]||null;r.forEach((c,j)=>{const t=S(c);if(!/^coal stock at/i.test(t))return;const p=portOf(t)[0],v=r.slice(j+1).map(N).find(x=>x!=null);if(!p||v==null)return;const co=coOf(t)[0]||null,z=o.find(q=>q.port===p&&(q.co===co||!co));if(z)z.bal+=v;else o.push({port:p,co,bal:v})})});return o.length>4?{date,items:o}:null};
const nextDay=d=>d?new Date(Date.parse(d+'T00:00:00Z')+864e5).toISOString().slice(0,10):null;
export const readRows=(sheets,o={})=>{const out=[];for(const s of sheets){const c=coal(s.rows);if(c){c.items.forEach(i=>out.push({co:i.co,date:nextDay(c.date),items:[{port:i.port,bal:Math.round(i.bal*1000)/1000}],vs:[],rr:[],office:1}));return out}const g=register(s.rows);if(g&&g.R.length){out.push({co:g.co,date:null,reg:g.R,items:[{port:g.port}],vs:[],rr:[]});return out}}
 for(const s of sheets){const t=readText(s.rows.map(r=>Array.from(r,S).filter(Boolean).join(' ')).join('\n'),o);if(t.length)return t}return out};
/* the rakes that came after the opening stock of the app */
export const sinceOpen=(R,open)=>{const b=R.map((r,i)=>[i,r.bal]).filter(x=>x[1]!=null);if(!b.length)return null;const last=b[b.length-1],near=b.slice(-25).filter(x=>Math.abs(x[1]-open)<=400).pop(),ok=!!near,x=ok?R.slice(near[0]+1,last[0]+1):[];
 return{bal:Math.round(last[1]*100)/100,n:ok?x.filter(r=>r.wt).length:null,mt:ok?Math.round(x.reduce((t,r)=>t+(r.wt||0),0)*100)/100:null,ves:ok?Math.round(x.reduce((t,r)=>t+(r.ves||0),0)*100)/100:null,rk:x.filter(r=>r.wt).map(r=>({n:r.n,rr:r.rr||'',mt:Math.round(r.wt*1000)/1000})),rr:R.slice(-40).filter(r=>r.rr&&r.n).map(r=>({n:r.n,rr:r.rr,mt:Math.round((r.wt||0)*1000)/1000||null})),wait:R.slice(last[0]+1).filter(r=>r.wt).length}};
