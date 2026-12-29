/* بيانات صفحة الإدارة: المسودات والنشر والسجل والتراجع. لا واجهة هنا.
   الشجرة في القاعدة (docs/CONTENT.md):
     content/head        {rev,n,at}               يقرؤه البرنامج أولاً
     content/live/<id>   {rev,d} أو {rev,del}     ما نُشر فوق نسخة البرنامج، يقرؤه الجميع
     content/priv/draft/<id> {at,d} أو {at,del}   المسودات، للمدير وحده
     content/priv/note/<id>  نص                    ملاحظة لا تُنشر (إذن المؤذّن)
     content/priv/hist/<id>/<rev> مثل live         كل ما نُشر من قبل
     content/priv/log/<rev>  {at,by,undo,ids:{id:"add|edit|del"}}
   كل نشر كتابة واحدة: إما أن تتم كلها أو لا يتغيّر شيء. */
const TS={".sv":"timestamp"};
/* قاعدة في الذاكرة بالصيغة نفسها، للمعاينة والتجربة */
function memDb(seed){let t=seed||{};const clone=x=>x===undefined?null:JSON.parse(JSON.stringify(x));
 const at=p=>p.split("/").filter(Boolean).reduce((o,k)=>o==null?undefined:o[k],t);
 const set=(p,v)=>{const K=p.split("/").filter(Boolean),l=K.pop();let o=t;for(const k of K)o=o[k]=o[k]&&typeof o[k]==="object"?o[k]:{};if(v===null)delete o[l];else o[l]=v};
 const now=v=>Array.isArray(v)?v.map(now):v&&typeof v==="object"?(v[".sv"]?api.now():Object.fromEntries(Object.entries(v).map(([k,x])=>[k,now(x)]))):v;
 const api={now:()=>Date.now(),get:async p=>clone(at(p)),patch:async o=>{for(const k in o)set(k,clone(now(o[k])));api.saved&&api.saved(t)},tree:()=>t};return api}

/* القاعدة تعيد ما مفاتيحه أرقام متتابعة قائمةً، أولها null */
const rows=o=>Array.isArray(o)?Object.fromEntries(o.map((v,i)=>[i,v]).filter(x=>x[1]!=null)):o||{};
class Store{
 constructor(db,base,by){Object.assign(this,{db,base,by,live:{},draft:{},note:{},log:{},head:{rev:0,n:0},subs:[]})}
 on(f){this.subs.push(f)}emit(){this.subs.forEach(f=>f())}
 async load(){const [h,l,pv]=await Promise.all([this.db.get("content/head"),this.db.get("content/live"),this.db.get("content/priv")]),p=pv||{};
  this.head=h||{rev:0,n:0};this.live=l||{};this.draft=p.draft||{};this.note=p.note||{};this.log=rows(p.log);this.hist=Object.fromEntries(Object.entries(p.hist||{}).map(([k,v])=>[k,rows(v)]));this._all=null;this.emit()}
 /* المنشور كما يراه الناس */
 get pub(){return this._pub&&this._pl===this.live?this._pub:(this._pl=this.live,this._pub=CT.merge(this.base,this.live))}
 /* المنشور وفوقه المسودات */
 get all(){return CT.merge(this.pub,Object.fromEntries(Object.entries(this.draft).map(([k,v])=>[k,v.del?{del:true}:{d:v.d}])))}
 cur(id){const v=this.draft[id];return v?(v.del?null:v.d):this.pub[id]||null}
 state(id){const v=this.draft[id];return !v?"":v.del?"del":this.pub[id]?"edit":"new"}
 newId(t,d){return t==="mode"?"m-"+d.kind+(d.k?"-"+d.k.replace(":","-"):""):({riw:"r",occ:"o",story:"s",fatwa:"f",adhan:"a"})[t]+"n"+Date.now().toString(36)+Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>(x%36).toString(36)).join("")}
 async saveDraft(id,d,note){const o={};
  /* مسودة تساوي المنشور ليست مسودة */
  if(d&&this.pub[id]&&same(d,this.pub[id]))o["content/priv/draft/"+id]=null;else o["content/priv/draft/"+id]=d?{at:TS,d}:{at:TS,del:true};
  if(note!==undefined)o["content/priv/note/"+id]=note||null;
  await this.db.patch(o);if(o["content/priv/draft/"+id])this.draft={...this.draft,[id]:d?{at:this.db.now(),d}:{at:this.db.now(),del:true}};else this.drop_(id);
  if(note!==undefined)this.note={...this.note,[id]:note};this.emit()}
 /* مسودات كثيرة دفعة واحدة، من ملف. المعرّف ثابت، فإعادة الاستيراد تعدّل ولا تكرّر */
 async saveMany(m,back){const o={},dr={...this.draft},at=this.db.now();let n=0;for(const id in m){const d=m[id];if(d?this.pub[id]&&same(d,this.pub[id]):!this.pub[id]){/* عادت كما هي منشورة: لا مسودة لها */if(back&&dr[id]){o["content/priv/draft/"+id]=null;delete dr[id];n++}continue}if(dr[id]&&(d?dr[id].d&&same(d,dr[id].d):dr[id].del))continue;o["content/priv/draft/"+id]=d?{at:TS,d}:{at:TS,del:true};dr[id]=d?{at,d}:{at,del:true};n++}
  if(n){await this.db.patch(o);this.draft=dr;this.emit()}return n}
 drop_(id){const {[id]:_,...r}=this.draft;this.draft=r}
 async dropDraft(id){await this.db.patch({["content/priv/draft/"+id]:null});this.drop_(id);this.emit()}
 async publish(ids,undo){const ch={};for(const id of ids){const v=this.draft[id];if(!v)continue;const d=v.del?null:CT.clean(v.d);if(!v.del&&!d)throw Object.assign(new Error("bad"),{code:"bad",id});ch[id]=d}return this.put_(ch,undo)}
 async put_(ch,undo){const ids=Object.keys(ch);if(!ids.length)return;
  /* قد يكون نشر من جهاز آخر: نقرأ الرقم الحالي، والقاعدة ترفض ما لا يتبعه */
  const h=await this.db.get("content/head")||{rev:0,n:0};if(h.rev!==this.head.rev){await this.load();throw Object.assign(new Error("stale"),{code:"stale"})}
  const rev=h.rev+1,o={},live={...this.live},kinds={};
  for(const id of ids){const d=ch[id],v=d?{rev,d}:{rev,del:true};kinds[id]=!d?"del":this.pub[id]?"edit":"add";
   live[id]=v;o["content/live/"+id]=v;o[`content/priv/hist/${id}/${rev}`]=v;o["content/priv/draft/"+id]=null}
  const n=Object.keys(live).length;o["content/head"]={rev,n,at:TS};o["content/priv/log/"+rev]={at:TS,by:this.by,ids:kinds,...(undo?{undo}:{})};
  await this.db.patch(o);const at=this.db.now();this.live=live;this.head={rev,n,at};this.log={...this.log,[rev]:{at,by:this.by,ids:kinds,...(undo?{undo}:{})}};
  this.hist={...this.hist};for(const id of ids){this.hist[id]={...(this.hist[id]||{}),[rev]:live[id]};this.drop_(id)}this.emit();return rev}
 /* الصيغ السابقة لمادة، الأحدث أولاً، وآخرها ما في نسخة البرنامج */
 versions(id){const v=Object.entries(this.hist[id]||{}).map(([r,x])=>({rev:+r,d:x.del?null:x.d,at:(this.log[r]||{}).at})).sort((a,b)=>b.rev-a.rev);if(this.base[id])v.push({rev:0,d:this.base[id]});return v}
 before(id,rev){const v=this.versions(id).find(x=>x.rev<rev);return v?v.d:null}
 /* التراجع عن نشر: تعود كل مادة فيه إلى ما كانت عليه قبله، في نشر جديد. فلا يضيع شيء ويمكن التراجع عن التراجع */
 canUndo(rev){const l=this.log[rev];return !!l&&Object.keys(l.ids).every(id=>{const x=this.live[id];return x&&x.rev===rev})}
 async undo(rev){const ch={};for(const id in this.log[rev].ids)ch[id]=this.before(id,rev);return this.put_(ch,rev)}
}
const canon=d=>JSON.stringify(Object.keys(d).filter(k=>d[k]!==""&&d[k]!==undefined).sort().map(k=>[k,d[k]]));
const same=(a,b)=>canon(a)===canon(b);
if(typeof module!=="undefined")module.exports={Store,memDb,same};
