/* Réseau d'abord pour rester à jour, copie gardée pour travailler sans connexion. */
const C="mspc-1",F=["./","style.css","data.js","app.js","manifest.webmanifest","icons/icone.svg","icons/icone-192.png","fonts/atkinson-hyperlegible-latin-400-normal.woff2","fonts/atkinson-hyperlegible-latin-700-normal.woff2","fonts/b612-latin-400-normal.woff2","fonts/b612-latin-700-normal.woff2"];
self.addEventListener("install",e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(C);try{const n=await fetch(r,{signal:AbortSignal.timeout(5000)});if(n.ok)c.put(r,n.clone());return n}catch(x){return(await c.match(r,{ignoreSearch:true}))||(r.mode==="navigate"?await c.match("./"):null)||Response.error()}})())});
