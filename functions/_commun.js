/* Outils partagés par les fonctions de /api. Le dossier dont le nom commence par « _ » n'est pas une adresse publique. */
export const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
/* Lit un petit JSON envoyé par nos propres pages. Rend null si la demande vient d'ailleurs ou n'est pas valable. */
export async function lire(request){
 const o=request.headers.get("Origin");
 if(o&&o!==new URL(request.url).origin)return null;
 if(!(request.headers.get("Content-Type")||"").startsWith("application/json"))return null;
 const t=await request.text();if(t.length>4000)return null;
 try{const j=JSON.parse(t);return j&&typeof j==="object"&&!Array.isArray(j)?j:null}catch{return null}
}
/* Lettres et chiffres sans confusion possible (ni 0/O, ni 1/I/L). 31 signes ; les octets de 248 à 255 sont écartés pour un tirage sans biais. */
const A="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function tirage(n){
 let s="";while(s.length<n)for(const b of crypto.getRandomValues(new Uint8Array(n*2)))if(b<248&&s.length<n)s+=A[b%31];
 return s;
}
