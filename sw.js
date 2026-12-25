/* Hors connexion : la page vient du réseau quand il répond (donc toujours à jour), sinon de la copie gardée sur l'appareil. */
const C="habiliquiz-1",F=["./","manifest.webmanifest","icons/icone.svg","icons/icone-192.png",...["barlow-latin-400","barlow-latin-500","barlow-latin-600","barlow-condensed-latin-600","barlow-condensed-latin-700","barlow-condensed-latin-800"].map(f=>`fonts/${f}-normal.woff2`)];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("habiliquiz-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
 if(r.mode==="navigate"){
  if(new URL(r.url).pathname!==new URL("./",self.location).pathname)return; // les autres pages ne remplacent pas la copie de l'application
  e.respondWith((async()=>{const c=await caches.open(C);try{const n=await fetch(r,{signal:AbortSignal.timeout(6000)});if(n.ok)c.put("./",n.clone());return n}catch(x){return (await c.match("./"))||Response.error()}})());return}
 e.respondWith(caches.match(r).then(m=>m||fetch(r)));
});
