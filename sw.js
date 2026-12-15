const V="yokdil-v7",VA="yokdil-audio-1";const FILES=["./","./index.html","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==VA).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// Ses dosyaları: bir kez indirilen telefonda kalır (çevrimdışı da çalar). iPhone sesi parça parça (Range) ister → 206 ile cevap.
async function audio(r){const u=new URL(r.url);u.search="";const key=u.href;const c=await caches.open(VA);
 let hit=await c.match(key);
 if(!hit){try{const res=await fetch(key);if(!res.ok)return res;await c.put(key,res.clone());hit=res}catch(_){return new Response("",{status:503})}}
 const rg=r.headers.get("range");if(!rg)return hit;
 const buf=await hit.clone().arrayBuffer(),n=buf.byteLength,m=/bytes=(\d*)-(\d*)/.exec(rg)||[];
 let s=m[1]===""||m[1]==null?NaN:+m[1],e=m[2]===""||m[2]==null?NaN:+m[2];
 if(isNaN(s)){s=isNaN(e)?0:Math.max(0,n-e);e=n-1}else if(isNaN(e)||e>=n)e=n-1;
 if(s>=n)return new Response("",{status:416,headers:{"Content-Range":"bytes */"+n}});
 return new Response(buf.slice(s,e+1),{status:206,headers:{"Content-Type":"audio/mpeg","Content-Range":`bytes ${s}-${e}/${n}`,"Content-Length":String(e-s+1),"Accept-Ranges":"bytes"}})}
// Sayfa: önce internet (en yeni sürüm), internet yoksa ya da 5 sn içinde gelmezse kayıtlı sürüm.
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;if(new URL(r.url).searchParams.has("chk")){e.respondWith(fetch(r,{cache:"no-store"}));return}
 if(/\/audio\/[^/]+\.mp3$/.test(new URL(r.url).pathname)){e.respondWith(audio(r));return}
 const isPage=r.mode==="navigate"||/\/(index\.html)?$/.test(new URL(r.url).pathname);
 if(isPage){e.respondWith(caches.open(V).then(async c=>{
   const old=await c.match("./index.html");const net=fetch(r,{cache:"no-store"}).then(res=>{if(res&&res.ok){const et=res.headers.get("etag")||res.headers.get("last-modified")||"",oe=old?(old.headers.get("etag")||old.headers.get("last-modified")||""):"";c.put("./index.html",res.clone()).then(()=>{if(old&&et&&et!==oe)self.clients.matchAll({type:"window"}).then(cs=>cs.forEach(x=>x.postMessage({t:"upd"})))})}return res});
   // Kayıtlı sürüm varsa ANINDA aç (mobil veride beklemek yok); yenisi arka planda iner, inince "Yenile" düğmesi çıkar.
   if(old){e.waitUntil(net.catch(()=>{}));return old}
   return net.catch(()=>new Response("Çevrimdışı",{status:503}))}));return}
 e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});
  const net=fetch(r).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res}).catch(()=>null);
  return hit||net.then(x=>x||new Response("",{status:503}))}))});
