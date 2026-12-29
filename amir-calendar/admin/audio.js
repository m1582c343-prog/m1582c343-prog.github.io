/* أصوات الأذان في صفحة الإدارة: قراءة أي ملف صوتي، ورسمه، وقصّه، وتحويله إلى الصيغة التي يستعملها البرنامج.
   الناتج MP3 أحادي 44.1 كيلوهرتز و80 كيلوبت في الثانية، مثل أذانات البرنامج: نحو 0.6 ميغابايت للدقيقة. */
const AU=(()=>{
const RATE=44100,KBPS=80,PART=700*1024;
async function decode(file){const x=new (window.AudioContext||window.webkitAudioContext)();try{return await x.decodeAudioData(await file.arrayBuffer())}finally{x.close&&x.close()}}
function mono(buf){const n=buf.length,o=new Float32Array(n),c=buf.numberOfChannels;for(let k=0;k<c;k++){const d=buf.getChannelData(k);for(let i=0;i<n;i++)o[i]+=d[i]/c}return o}
function peaks(d,n=600){const o=new Float32Array(n),w=d.length/n;let mx=1e-6;for(let i=0;i<n;i++){let m=0;for(let j=Math.floor(i*w),e=Math.floor((i+1)*w);j<e;j+=8){const v=Math.abs(d[j]);if(v>m)m=v}o[i]=m;if(m>mx)mx=m}return Array.from(o,v=>v/mx)}
/* يُقصّ، ويُعاد أخذ العيّنات، ويُرفع الصوت أو يُخفض إلى مستوى أذانات البرنامج من غير تشويه */
async function shape(buf,a,b){const len=Math.max(1,Math.round((b-a)*RATE)),off=new OfflineAudioContext(1,len,RATE),s=off.createBufferSource(),m=off.createBuffer(1,buf.length,buf.sampleRate);m.copyToChannel(mono(buf),0);s.buffer=m;s.connect(off.destination);s.start(0,a,b-a);
 const d=(await off.startRendering()).getChannelData(0);let pk=1e-6,sum=0,n=0;for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);if(v>pk)pk=v;if(v>.02){sum+=v*v;n++}}
 const rms=Math.sqrt(sum/Math.max(1,n)),g=Math.min(.94/pk,Math.max(.25,Math.min(8,.17/Math.max(rms,1e-4)))),f=Math.round(.04*RATE);
 for(let i=0;i<d.length;i++)d[i]*=g*Math.min(1,i/f,(d.length-1-i)/f);return d}
async function mp3(d,tick){const L=window.lamejs,e=new L.Mp3Encoder(1,RATE,KBPS),out=[],N=1152;const p=new Int16Array(N);
 for(let i=0,k=0;i<d.length;i+=N,k++){const m=Math.min(N,d.length-i),q=m===N?p:new Int16Array(m);for(let j=0;j<m;j++)q[j]=Math.max(-1,Math.min(1,d[i+j]))*32767;const r=e.encodeBuffer(q);if(r.length)out.push(new Uint8Array(r));
  if(k%200===0){tick&&tick(i/d.length);await new Promise(r=>setTimeout(r))}}
 const r=e.flush();if(r.length)out.push(new Uint8Array(r));const n=out.reduce((s,x)=>s+x.length,0),o=new Uint8Array(n);let w=0;for(const x of out){o.set(x,w);w+=x.length}return o}
const sha=async u=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",u)),x=>x.toString(16).padStart(2,"0")).join("");
const parts=u=>{const o=[];for(let i=0;i<u.length;i+=PART)o.push(u.subarray(i,i+PART));return o};
async function make(buf,a,b,tick){const d=await shape(buf,a,b),u=await mp3(d,tick);return {bytes:u,sec:Math.round(d.length/RATE),size:u.length,sha:await sha(u),parts:Math.ceil(u.length/PART),peaks:peaks(d,240)}}
return {decode,mono,peaks,make,parts,sha,PART,KBPS}})();
