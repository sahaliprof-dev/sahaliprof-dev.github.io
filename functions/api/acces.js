/* Après le paiement : vérifie l'achat auprès de Stripe, puis donne le ou les codes. Le même achat redonne toujours les mêmes codes. */
import {json,lire,tirage} from "../_commun.js";
const OFFRES={plink_1UoAORLc9MKMg32ItT1zn724:{offre:"pack",nb:1},plink_1UoAZmLc9MKMg32I2bjxeEB2:{offre:"pro",nb:25}};

const deja=async(db,s)=>(await db.prepare("SELECT code,offre,revoque FROM codes WHERE session=? ORDER BY n").bind(s).all()).results;
const rendre=l=>l.some(c=>c.revoque)?json({etat:"annule"},410):json({etat:"ok",offre:l[0].offre,codes:l.map(c=>c.code)});

export async function onRequestPost({request,env}){
 const d=await lire(request),s=d&&d.session;
 if(typeof s!=="string"||!/^cs_(live|test)_[A-Za-z0-9]{20,250}$/.test(s))return json({etat:"inconnu"},400);
 if(!env.DB||!env.STRIPE_KEY)return json({etat:"indisponible"},503);
 try{
  const l=await deja(env.DB,s);if(l.length)return rendre(l);
  const r=await fetch((env.STRIPE_API||"https://api.stripe.com")+"/v1/checkout/sessions/"+s,{headers:{Authorization:"Bearer "+env.STRIPE_KEY},signal:AbortSignal.timeout(8000)});
  if(r.status===404)return json({etat:"inconnu"},404);
  if(!r.ok){console.error("Stripe",r.status);return json({etat:"indisponible"},503)}
  const c=await r.json(),o=OFFRES[c.payment_link];
  if(!o||c.id!==s)return json({etat:"inconnu"},404);
  if(!c.livemode&&!env.STRIPE_API)return json({etat:"inconnu"},404);
  if(c.status!=="complete"||c.payment_status!=="paid")return json({etat:"attente"},202);
  /* UNIQUE(session,n) : deux demandes simultanées ne créent pas de codes en double. */
  await env.DB.batch(Array.from({length:o.nb},(_,n)=>env.DB.prepare("INSERT OR IGNORE INTO codes(code,session,n,offre) VALUES(?,?,?,?)").bind(`HQ-${tirage(4)}-${tirage(4)}`,s,n,o.offre)));
  const f=await deja(env.DB,s);
  return f.length===o.nb?rendre(f):json({etat:"indisponible"},503);
 }catch(e){console.error("acces",e.message);return json({etat:"indisponible"},503)}
}
