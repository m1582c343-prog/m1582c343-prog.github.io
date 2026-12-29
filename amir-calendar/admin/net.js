/* الصفحة الحقيقية: الدخول بحساب Google، والقراءة والكتابة في مشروع Firebase «amir-calendar» (docs/CONTENT.md).
   - لا مكتبة Firebase ولا إحصاء: طلبات HTTPS عادية. وحده زر Google يُحمَّل من accounts.google.com لأن الدخول لا يتم بغيره.
   - القيم من www/acc-net.js، يضعها tools/build_admin.mjs في config.js. وليست أسراراً: الحماية في قواعد القاعدة.
   - الجلسة في sessionStorage: تنتهي بإغلاق الصفحة، فلا يبقى الدخول على جهاز ليس له. */
async function ADMIN(){
 const C=ADMIN_CONFIG,TK="amirAdminSes",err=c=>Object.assign(new Error(c),{code:c});
 async function req(u,o={},ms=30e3){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);let r;
  try{r=await fetch(u,{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store",redirect:"error",signal:c.signal,...o})}catch(e){throw err("net")}finally{clearTimeout(t)}
  let b=null;try{b=await r.json()}catch(e){}return {ok:r.ok,s:r.status,b}}
 /* ===== الجلسة ===== */
 let ses=null,tok="",tokAt=0,busy=null;try{const s=JSON.parse(sessionStorage.getItem(TK)||"null");if(s&&s.uid&&s.rt)ses=s}catch(e){}
 const keep=()=>{try{ses?sessionStorage.setItem(TK,JSON.stringify(ses)):sessionStorage.removeItem(TK)}catch(e){}};
 const drop=()=>{ses=null;tok="";A.user=null;keep()};
 async function token(){if(!ses)throw err("auth");if(tok&&Date.now()<tokAt)return tok;
  return busy=busy||(async()=>{try{const r=await req(`${C.token}?key=${C.key}`,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:"grant_type=refresh_token&refresh_token="+encodeURIComponent(ses.rt)});
   if(!r.ok||!r.b||!r.b.id_token){if(r.s>=500||r.s===429)throw err("net");drop();A.redraw&&A.redraw();throw err("auth")}
   tok=r.b.id_token;tokAt=Date.now()+(+r.b.expires_in-120)*1e3;if(r.b.refresh_token){ses.rt=r.b.refresh_token;keep()}return tok}finally{busy=null}})()}
 /* ===== القاعدة: النصوص ===== */
 async function call(m,p,b){const t=await token(),r=await req(`${C.db}/${p}.json?auth=${t}`,{method:m,body:b===undefined?undefined:JSON.stringify(b)});
  if(r.ok)return r.b;if(r.s===401||r.s===403){if(r.b&&/expired|invalid.*token|parse auth/i.test(r.b.error||"")){tok="";throw err("auth")}throw err("denied")}throw err(r.s>=500||r.s===429?"net":"bad")}
 const db={now:()=>Date.now(),get:p=>call("GET",p),patch:o=>call("PATCH","",o)};
 /* ===== ملفات الأذان: أجزاء في Firestore ===== */
 const url=(f,i)=>`${C.fs}/${f}/parts/${i}`,b64=u=>{let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const PK="amirAdminPeaks",pk=(()=>{try{return JSON.parse(localStorage.getItem(PK))||{}}catch(e){return {}}})(),setPk=(f,p)=>{pk[f]=p.map(v=>Math.round(v*100)/100);try{localStorage.setItem(PK,JSON.stringify(pk))}catch(e){}},blobs={};
 async function part(f,i){const r=await req(url(f,i),{},120e3);if(r.s===404)return null;const b=r.ok&&r.b&&r.b.fields&&r.b.fields.b&&r.b.fields.b.bytesValue;if(!b)throw err(r.s>=500||r.s===429?"net":"bad");return b}
 /* الملف نفسه بعد انقطاع: ما وصل من أجزائه يبقى، ونكمل من حيث توقف */
 async function upload(r,tick){const f="f"+r.sha.slice(0,24),P=AU.parts(r.bytes);
  for(let i=0;i<P.length;i++){const b=b64(P[i]),t=await token(),q=await req(url(f,i),{method:"PATCH",headers:{authorization:"Bearer "+t,"content-type":"application/json"},body:JSON.stringify({fields:{b:{bytesValue:b}}})},180e3);
   if(!q.ok){if(q.s!==403)throw err(q.s>=500||q.s===429?"net":"bad");if(await part(f,i)!==b)throw err("denied")}tick((i+1)/P.length)}
  setPk(f,r.peaks);blobs[f]=URL.createObjectURL(new Blob([r.bytes],{type:"audio/mpeg"}));return f}
 async function sound(id,d){if(blobs[d.f])return blobs[d.f];const P=[];for(let i=0;i<d.parts;i++){const b=await part(d.f,i);if(!b)throw err("gone");P.push(un(b))}
  const B=new Blob(P,{type:"audio/mpeg"});if(!pk[d.f])try{setPk(d.f,AU.peaks(AU.mono(await AU.decode(B)),240));const w=document.querySelector(`[data-wave="${id}"]`);if(w&&!w.children.length)w.innerHTML=pk[d.f].map(v=>`<i style="height:${Math.round(6+v*94)}%"></i>`).join("")}catch(e){}
  return blobs[d.f]=URL.createObjectURL(B)}
 /* ===== الدخول ===== */
 async function admit(){const r=await call("GET","roles/"+ses.uid);if(!r||r.role!=="super"){const m=ses.email;drop();A.denied=`هذا الحساب ليس حساب المدير العام${m?`: ${m}`:""}`;return false}
  A.user={uid:ses.uid,name:ses.name||"المدير",email:ses.email};A.store.by=A.user.name.slice(0,80);A.denied="";return true}
 async function enter(idt){const r=await req(`${C.auth}signInWithIdp?key=${C.key}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({postBody:`id_token=${encodeURIComponent(idt)}&providerId=google.com`,requestUri:"http://localhost",returnSecureToken:true,returnIdpCredential:false})});
  if(!r.ok||!r.b||!r.b.refreshToken)throw err(r.s>=500?"net":"auth");
  ses={uid:r.b.localId,email:r.b.email||"",name:r.b.displayName||"",rt:r.b.refreshToken};tok=r.b.idToken;tokAt=Date.now()+(+(r.b.expiresIn||3600)-120)*1e3;keep();
  if(await admit())await A.store.load();A.redraw()}
 let gsi=null;const lib=()=>gsi=gsi||new Promise((y,n)=>{const s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.onload=y;s.onerror=()=>{gsi=null;s.remove();n(err("net"))};document.head.append(s)});
 /* زر Google في صفحة الدخول (#gsi) */
 async function button(el){try{await lib();const g=google.accounts.id;g.initialize({client_id:C.client,callback:x=>enter(x.credential).catch(e=>A.toast(e.code==="net"?"لا اتصال بالإنترنت. أعد المحاولة.":"تعذّر الدخول. أعد المحاولة.")),auto_select:false,cancel_on_tap_outside:true});el.textContent="";g.renderButton(el,{type:"standard",theme:"filled_blue",size:"large",shape:"pill",text:"signin_with",locale:"ar",width:300})}
  catch(e){el.innerHTML='<button class="g" data-gsi>تعذّر تحميل زر Google. أعد المحاولة</button>';el.firstChild.onclick=()=>{el.textContent="";button(el)}}}
 const A={store:null,user:null,builtin:BUILTIN,denied:"",gsi:button,signIn:async()=>{},signOut:async()=>{drop();A.denied="";try{google.accounts.id.disableAutoSelect()}catch(e){}},peaks:(id,d)=>pk[d.f]||[],sound,upload};
 A.store=new Store(db,CT.extra(CT.base(RIWAYAT_BASE,OCC_BASE),OCC_EXTRA),"");
 if(ses)try{await admit()}catch(e){if(e.code==="net"){A.denied="لا اتصال بالإنترنت. حدّث الصفحة لتعيد المحاولة."}else drop()}
 return A}
