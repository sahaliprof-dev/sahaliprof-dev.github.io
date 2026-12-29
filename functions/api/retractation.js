/* Reçoit une déclaration de rétractation (art. L221-21 et D221-5 du Code de la consommation) et rend un récépissé daté. */
import {json,lire,tirage} from "../_commun.js";
const net=(v,max)=>typeof v==="string"?v.replace(/[\u0000-\u001f\u007f]+/g," ").trim().slice(0,max):"";
export async function onRequestPost({request,env}){
 const d=await lire(request);if(!d)return json({etat:"refus"},400);
 const nom=net(d.nom,120),email=net(d.email,200),achat=net(d.achat,300);
 if(!nom||!achat||!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email))return json({etat:"incomplet"},400);
 if(!env.DB)return json({etat:"indisponible"},503);
 try{
  /* La même déclaration envoyée deux fois redonne le même récépissé. */
  const v=await env.DB.prepare("SELECT recepisse,recu FROM retractations WHERE nom=? AND email=? AND achat=? AND traite IS NULL").bind(nom,email,achat).first();
  if(v)return json({etat:"ok",...v,nom,email,achat});
  const j=await env.DB.prepare("SELECT count(*) n FROM retractations WHERE recu>?").bind(new Date(Date.now()-864e5).toISOString()).first();
  if(j.n>=200)return json({etat:"indisponible"},503);
  const recu=new Date().toISOString(),recepisse="R-"+tirage(8);
  await env.DB.prepare("INSERT INTO retractations(recepisse,nom,email,achat,recu) VALUES(?,?,?,?,?)").bind(recepisse,nom,email,achat,recu).run();
  return json({etat:"ok",recepisse,recu,nom,email,achat});
 }catch(e){console.error("retractation",e.message);return json({etat:"indisponible"},503)}
}
