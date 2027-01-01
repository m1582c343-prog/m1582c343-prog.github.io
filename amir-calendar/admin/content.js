/* محتوى المجلة: ما هو مشترك بين البرنامج وصفحة الإدارة (admin/). لا يعتمد على شيء من التطبيق.
   المادة الواحدة كائن صغير، نوعها في t. وربطها باليوم في cal وk:
     hijri "7-18" · hijri "2-last" آخر يوم من الشهر، 29 كان أو 30 · greg "12-28" · week "5" (0 الأحد) · hmon "9" · gmon "12" · وبلا cal: نص عام
     riw   رواية:   {t,cal,k,i:المقدمة,x:النص,s:المصدر,o:الترتيب}
     occ   مناسبة:  {t,cal,k,x:النص,c:النوع,y:"61" سنتها الهجرية,p:المكان,s:مصادر هذا التاريخ (يفصل بينها ؛),w:true إن كان هو المشهور,
                    r:رتبتها بين مناسبات يومها، عدد صحيح والأصغر أولاً، وما بلا رتبة كأنه 50،
                    v:[{k:يوم القول الآخر,y:سنته,x:نص بدل التاريخ,s:مصادره,w:true إن كان هو المشهور}]}
     story قصة:     {t,cal,k,n:العنوان,x,s,o}
     fatwa استفتاء، وهو نوعان في g:
           بلا g: سؤال وجواب   {t,cal,k,n:الموضوع,q:السؤال,a:الجواب,s,o}
           "mas": مسألة فقهية  {t,g,cal,k,n:الموضوع,x:نص المسألة كما هو,s:الكتاب,r:رقمها,o}
     adhan أذان:    {t,n:الاسم,m:المؤذّن,sec:المدة,cut:نهاية التكبير الأول,size,sha,parts,f:معرّف الملف,o}
     mode  طريقة العرض: {t,kind,k:"" للقسم كله أو "hijri:7-18" ليوم بعينه,m:"all|seq|some|rand",c:العدد في some}. معرّفها m-riw أو m-riw-hijri-7-18
   النصوص تُحفظ حرفاً حرفاً: لا يُحذف منها إلا الفراغ في أولها وآخرها. */
const CT=(()=>{
const obj=v=>!!v&&typeof v==="object"&&!Array.isArray(v);
const LIM={i:600,x:20000,s:400,n:160,q:6000,a:12000,m:120,vs:1200,vx:400,y:40,p:120,r:40};
const OCC=["birth","martyr","death","eid","event","sorrow","act"];
const day=(k,h)=>{const m=/^(\d{1,2})-(\d{1,2})$/.exec(k||"");return !!m&&+m[1]>=1&&+m[1]<=12&&+m[2]>=1&&+m[2]<=(h?30:31)};
const mon=k=>/^([1-9]|1[0-2])$/.test(k||""),LAST=/^([1-9]|1[0-2])-last$/,KEY={hijri:k=>day(k,1)||typeof k==="string"&&LAST.test(k),greg:k=>day(k),week:k=>/^[0-6]$/.test(k||""),hmon:mon,gmon:mon};
const tied=d=>!d.cal?!d.k:!!KEY[d.cal]&&typeof d.k==="string"&&KEY[d.cal](d.k),tie=d=>d.cal?d.cal+":"+d.k:"any";
const SHOWN=["riw","occ","story","fatwa"],MODES=["seq","all","some","rand"],DEF={riw:"seq",occ:"all",story:"seq",fatwa:"seq"};
const txt=(d,k,need)=>{const v=d[k];if(v===undefined||v===""||v===null)return need?null:"";return typeof v==="string"&&v.length<=LIM[k]&&(!need||v.trim())?v:null};
/* أقوال أخرى في تاريخ المناسبة، بخاناتها المعروفة وترتيبها، أو null إن فسد شيء منها. من نسي القول كله أُهمل */
function says(v){if(!Array.isArray(v)||v.length>12)return null;const o=[];for(const e of v){if(!e)continue;if(!obj(e))return null;const r={};if(e.k){if(!KEY.hijri(e.k))return null;r.k=e.k}
 for(const [k,n] of [["y",LIM.y],["x",LIM.vx],["s",LIM.vs]])if(e[k]){if(typeof e[k]!=="string"||e[k].length>n)return null;r[k]=e[k]}if(!r.k&&!r.y&&!r.x){if(r.s)return null;continue}if(e.w)r.w=true;o.push(r)}return o}
const num=(v,a,b)=>typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b;
/* مادة سليمة بحقولها المعروفة وحدها، أو null. يمرّ بها كل ما يأتي من الشبكة، وكل ما يُنشر */
function clean(d){if(!obj(d))return null;const r={t:d.t},put=(k,need)=>{const v=txt(d,k,need);if(v===null)return false;if(v!=="")r[k]=v;return true};
 if(d.o!==undefined){if(!num(d.o,0,1e6))return null;r.o=d.o}
 if(d.t==="mode"){if(!SHOWN.includes(d.kind)||!MODES.includes(d.m)||!num(d.c===undefined?2:d.c,2,9))return null;const k=d.k||"",q=k.split(":");if(k&&!tied({cal:q[0],k:q[1]}))return null;Object.assign(r,{kind:d.kind,m:d.m});if(k)r.k=k;if(d.m==="some")r.c=d.c||2;return r}
 if(SHOWN.includes(d.t)){if(!tied({cal:d.cal||"",k:d.k||""}))return null;if(d.cal){r.cal=d.cal;r.k=d.k}
  if(d.t==="riw")return put("i")&&put("x",1)&&put("s")?r:null;
  if(d.t==="occ"){if(d.c){if(!OCC.includes(d.c))return null;r.c=d.c}if(!(put("x",1)&&put("y")&&put("p")))return null;if(d.s){if(typeof d.s!=="string"||d.s.length>LIM.vs)return null;r.s=d.s}if(d.w)r.w=true;if(d.r!==undefined){if(!num(d.r,0,999)||d.r%1)return null;r.r=d.r}
   if(d.v){const v=says(d.v);if(!v)return null;if(v.length)r.v=v}/* المشهور واحد */if([r,...r.v||[]].filter(e=>e.w).length>1)return null;return r}
  return d.t==="story"?(put("n",1)&&put("x",1)&&put("s")?r:null):d.g==="mas"?(r.g="mas",put("n")&&put("x",1)&&put("s")&&put("r")?r:null):!d.g&&put("n")&&put("q",1)&&put("a",1)&&put("s")?r:null}
 if(d.t==="adhan"){if(!num(d.sec,5,900)||!num(d.cut,0,900)||!num(d.size,1e3,2e7)||!num(d.parts,1,40)||!/^[0-9a-f]{64}$/.test(d.sha)||!/^[a-z0-9]{6,40}$/.test(d.f))return null;
  Object.assign(r,{sec:d.sec,cut:d.cut,size:d.size,parts:d.parts,sha:d.sha,f:d.f});return put("n",1)&&put("m")?r:null}
 return null}

/* ===== النسخة التي داخل البرنامج ===== */
const strip=l=>l.replace(/^[\s\p{Extended_Pictographic}\p{So}\uFE0F\u200D•]+|[\s\p{Extended_Pictographic}\p{So}\uFE0F\u200D•]+$/gu,"");
const isSrc=l=>/(^|\s)(ج|ص)\s*[0-9٠-٩۰-۹]/.test(l)&&l.length<90;
/* أسطر riwayat.json كما يقسمها العرض: مقدمة ونص ومصدر */
function split(lines){let L=lines.map(strip).filter(Boolean),i="",s="";if(L.length>1&&/[:：]\s*$/.test(L[0]))i=L.shift();if(L.length>1&&isSrc(L[L.length-1]))s=L.pop();return {i,x:L.join("\n"),s}}
/* معرّفات ثابتة لما داخل البرنامج، يُعدَّل بها من صفحة الإدارة: r7-18 وo7-18 وo7-18_2 */
function base(riw,occ){const o={};const add=(id,d)=>{let k=id,n=1;while(o[k])k=id+"_"+ ++n;o[k]=d};
 for(const r of riw||[])add("r"+(r.t==="greg"?"g":r.t==="weekday"?"w":"")+r.k,{t:"riw",cal:r.t==="weekday"?"week":r.t||"hijri",k:r.k,...split(r.lines)});
 for(const k in occ||{})occ[k].split("\n").map(x=>x.trim()).filter(Boolean).forEach(x=>add("o"+k,{t:"occ",cal:"hijri",k,x}));
 return o}
/* ما نُشر فوق النسخة: live = {المعرّف:{rev,d}} أو {rev,del:true} */
/* المناسبات المعتمدة التي أُضيفت بعد جدول الإكسل (occasions.json): {"v":1,"items":{id:مناسبة|null}}، وnull تحذف مادة من الجدول. مادة لا تصح تُترك وحدها */
function extra(b,f){const o={...b},m=obj(f)&&obj(f.items)?f.items:{};for(const id in m){if(!/^[\w-]{2,60}$/.test(id))continue;if(m[id]===null){if(o[id]&&o[id].t==="occ")delete o[id];continue}const d=obj(m[id])&&m[id].t==="occ"&&clean(m[id]);if(d)o[id]=d}return o}
function merge(b,live){const o={...b};for(const id in live||{}){const v=live[id];if(!v)continue;if(v.del)delete o[id];else if(v.d)o[id]=v.d}return o}
/* الأهم في يومه أولاً. وoq71 قبل oq313: الأرقام بقيمتها */
const NAT=new Intl.Collator("en",{numeric:true}),rank=d=>d.t!=="occ"?0:d.r===undefined?50:d.r,order=(a,b)=>rank(a[1])-rank(b[1])||(a[1].o||0)-(b[1].o||0)||NAT.compare(a[0],b[0]);
const of=(all,t,f)=>Object.entries(all).filter(([,d])=>d&&d.t===t&&(!f||f(d))).sort(order);
/* نصوص يوم: info={hijri,last,greg,week,hmon,gmon}، وlast إن كان اليوم آخر شهره ("2-last"). main أعلى ربط موجود (التاريخ، ثم الأسبوع، ثم الشهر، ثم العام)، وrest بقية ما يخص اليوم */
const RANK=[["hijri","greg"],["week"],["hmon","gmon"]];
/* فهرس بالنوع والربط، يُبنى مرة لكل نسخة من المحتوى */
const IX=new WeakMap(),index=all=>{let m=IX.get(all);if(!m){m={};for(const e of Object.entries(all).sort(order))if(e[1]&&e[1].t)(m[e[1].t+"|"+tie(e[1])]=m[e[1].t+"|"+tie(e[1])]||[]).push(e);IX.set(all,m)}return m};
function pool(all,t,info){const X=index(all),at=(c,k)=>k===undefined?[]:X[t+"|"+c+":"+k]||[],/* آخر الشهر مع مناسبات يومه، بترتيب واحد */join=ls=>{ls=ls.filter(l=>l.length);return ls.length>1?ls.flat().sort(order):ls[0]||[]},L=RANK.map(cs=>join(cs.flatMap(c=>c==="hijri"?[at(c,info.hijri),at(c,info.last)]:[at(c,info[c])]))),i=L.findIndex(l=>l.length);
 return i<0?{main:(X[t+"|any"]||[]).slice(),rest:[]}:{main:L[i],rest:L.slice(i+1).flat()}}
/* طريقة العرض: ليوم بعينه، وإلا للقسم، وإلا المعتاد */
function modeOf(all,t,main){for(const k of new Set(main.map(x=>tie(x[1])))){const m=all["m-"+t+"-"+k.replace(":","-")];if(m)return m}return all["m-"+t]||{m:DEF[t],c:2}}
/* ما يُعرض في هذه الفتحة. last ذاكرة التتابع: {"riw|hijri:7-18":آخر معرّف}، وتتقدّم خطوة في كل نداء */
function choose(t,P,mode,last,rnd=Math.random){const M=P.main,n=M.length;if(mode.m==="all")return [...M,...P.rest];if(n<2)return M.slice();
 const key=t+"|"+tie(M[0][1]),at=M.findIndex(x=>x[0]===last[key]);let r;
 if(mode.m==="rand"){let i=Math.floor(rnd()*(at<0?n:n-1));if(at>=0&&i>=at)i++;r=[M[i]]}
 else{const c=mode.m==="some"?Math.min(mode.c||2,n):1;r=Array.from({length:c},(_,i)=>M[(at+1+i)%n])}
 last[key]=r[r.length-1][0];return r}

/* ===== الرسم: بطاقات المجلة كما تظهر في البرنامج (content.css) ===== */
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const glue=s=>String(s??"").replace(/ +([.،؛:؟!»)]+)(?=\s|$)/g,"\u00a0$1");
const LONG=420;
const svg=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={mas:svg('<path d="M6 3.5h9l4 4v13H6z"/><path d="M14.5 3.5V8H19M9.5 12h6M9.5 16h6"/>'),
 story:svg('<path d="M12 6c-2-1.6-5-2-8-1.5V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6-.1-8 1.5zM12 6v13.5"/>'),
 fatwa:svg('<path d="M21 11.5a8 8 0 0 1-8 7.5c-1.3 0-2.6-.3-3.7-.8L4 20l1.5-4.5A7.6 7.6 0 0 1 5 12a8 8 0 0 1 16-.5z"/><path d="M10.7 9.8a2.4 2.4 0 1 1 3.5 2.1c-.8.4-1.2.9-1.2 1.6M13 16h.01"/>')};
const story=(d,l,open)=>{const long=d.x.length>LONG;return `<div class="ctc" style="--c:#8A3FB0"><h3>${IC.story}<span>${esc(l.story)}</span></h3><h4 dir="auto">${esc(glue(d.n))}</h4><div class="ctx${long&&!open?" cut":""}" dir="auto">${esc(glue(d.x))}</div>${long&&!open?`<button class="ctmore" data-ctmore>${esc(l.more)}</button>`:""}${d.s?`<div class="ctsrc" dir="auto">${esc(d.s)}</div>`:""}</div>`};
/* المصدر ومعه رقم المسألة: «المسألة 456»، أو كما كُتب إن لم يكن رقماً وحده */
const src=d=>[d.s,d.r&&(/^[\d٠-٩۰-۹]+$/.test(d.r)?"المسألة "+d.r:d.r)].filter(Boolean).join("، ");
const fatwa=(d,l)=>d.g==="mas"?`<div class="ctc" style="--c:#1F6F9E"><h3>${IC.mas}<span>${esc(l.mas)}</span></h3>${d.n?`<h4 dir="auto">${esc(glue(d.n))}</h4>`:""}<div class="ctx" dir="auto">${esc(glue(d.x))}</div>${src(d)?`<div class="ctsrc" dir="auto">${esc(src(d))}</div>`:""}</div>`:`<div class="ctc" style="--c:#1F6F9E"><h3>${IC.fatwa}<span>${esc(l.fatwa)}</span></h3>${d.n?`<h4 dir="auto">${esc(glue(d.n))}</h4>`:""}<div class="ctq"><b>${esc(l.q)}</b><span class="art" dir="auto">${esc(glue(d.q))}</span></div><div class="cta"><b>${esc(l.a)}</b><span class="art" dir="auto">${esc(glue(d.a))}</span></div>${d.s?`<div class="ctsrc" dir="auto">${esc(d.s)}</div>`:""}</div>`;
/* المناسبة كاملة: العبارة، والسنة والمكان، والأقوال وفيها المشهور، ثم المصادر طيةً. l: {known,said,src,ah,yr,day:k=>"10 ربيع الثاني",kind?} */
const yearOf=(y,l)=>/^[\d٠-٩۰-۹]+$/.test(y)?`${l.yr?l.yr+" ":""}${y} ${l.ah}`:l.yr&&/^[\d٠-٩۰-۹]/.test(y)?l.yr+" "+y:y,srcs=s=>String(s||"").split("؛").map(x=>x.trim()).filter(Boolean);
/* السنة في العبارة نفسها، فلا تُعاد بجانبها */
const hasYear=x=>/سنة\s*[\d٠-٩]|السنة الأولى|(من|قبل) الهجرة|للهجرة/.test(x);
/* قول بلا يوم: السنة بعد الشهر، «في ذي الحجة سنة 127 هـ، بلا تحديد يوم». و«وقيل» تغني عن «في قول» */
function sayWhen(e,l,own){const k=e.k&&(!e.cal||e.cal==="hijri")?l.day(e.k):"",y=e.y?yearOf(e.y,l):"",x=!own&&e.x?e.x.replace(/^في قول(،\s*|$)/,""):"",at=[k,y].filter(Boolean).join(" ");
  if(!x||!at)return x||at;if(k||!/^(في|أول|آخر)\s/.test(x))return at+"، "+x;const i=x.indexOf("،");return i<0?x+" "+y:x.slice(0,i)+" "+y+x.slice(i)}
function occ(d,l){if(d.y&&hasYear(d.x))d={...d,y:""};const V=d.v||[], when=e=>sayWhen(e,l,e===d),
 meta=[l.kind,d.y&&!(V.length&&d.cal==="hijri")?yearOf(d.y,l):"",d.p].filter(Boolean).join(" · ");
 /* المشهور أولاً. وتاريخ البطاقة نفسه لا يُعاد إلا إذا كان له ما يقابله */
 const main=V.length&&d.cal==="hijri"?[d]:[],all=[...main,...V],L=[...all.filter(e=>e.w),...all.filter(e=>!e.w)],row=e=>`<li${e.w?' class="w"':""}><b>${esc(e.w?l.known:l.said)}</b> ${esc(glue(when(e)))}</li>`;
 const S=[[V.length?when(d):"",srcs(d.s)],...V.map(e=>[when(e),srcs(e.s)])].filter(x=>x[1].length);
 return `<div class="occi"><p dir="auto">${esc(glue(d.x))}</p>${meta?`<small class="occm">${esc(meta)}</small>`:""}${V.length?`<ul class="occv">${L.map(row).join("")}</ul>`:""}${S.length?`<details class="occs"><summary>${esc(l.src)}</summary>${S.map(([h,a])=>`${h?`<b>${esc(h)}</b>`:""}<ul>${a.map(x=>`<li dir="auto">${esc(x)}</li>`).join("")}</ul>`).join("")}</details>`:""}</div>`}
return {occ,sayWhen,hasYear,says,src,clean,split,base,extra,merge,of,pool,modeOf,choose,order,rank,tie,story,fatwa,esc,glue,LIM,OCC,MODES,DEF,SHOWN}})();
if(typeof module!=="undefined")module.exports=CT;
