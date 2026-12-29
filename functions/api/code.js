/* Dit si un code vendu en ligne est valable. */
import {json,lire} from "../_commun.js";
export async function onRequestPost({request,env}){
 const d=await lire(request),c=d&&d.code;
 if(typeof c!=="string"||!/^HQ-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(c))return json({ok:false},400);
 if(!env.DB)return json({ok:null},503);
 try{return json({ok:!!await env.DB.prepare("SELECT 1 FROM codes WHERE code=? AND revoque IS NULL").bind(c).first()})}
 catch(e){console.error("code",e.message);return json({ok:null},503)}
}
