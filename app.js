"use strict";
const $=(s,r=document)=>r.querySelector(s),app=$("#app"),CLE="calibre_mspc",MAIL="sahali.prof@gmail.com";
const TAILLE=15,DELAIS=[1,3,7,14,30],DEFAUT="2027-06-01";
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* Dates en jours locaux, sans heure : pas de décalage au changement d'heure. */
const jour=(d=new Date())=>Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
const lire=s=>/^\d{4}-\d\d-\d\d$/.test(s||"")?Math.round(Date.parse(s)/864e5):NaN;
const iso=j=>new Date(j*864e5).toISOString().slice(0,10);
const beau=j=>new Date(j*864e5).toLocaleDateString("fr-FR",{timeZone:"UTC",day:"numeric",month:"long",year:"numeric"}).replace(/^1 /,"1er ");
const pl=(n,s,p=s+"s")=>`${n} ${n>1?p:s}`;
let st={ccf:null,connu:false,prog:{},pannes:{},jours:[]},garde=true;
try{const r=JSON.parse(localStorage.getItem(CLE));if(r&&typeof r==="object")st={...st,...r}}catch(e){}
for(const k of["prog","pannes"])if(!st[k]||typeof st[k]!=="object"||Array.isArray(st[k]))st[k]={};
if(!Array.isArray(st.jours))st.jours=[];
const save=()=>{try{localStorage.setItem(CLE,JSON.stringify(st));garde=true}catch(e){garde=false}};
const ccf=()=>{const j=lire(st.ccf);return Number.isFinite(j)?j:lire(DEFAUT)};
const carte=id=>CARTES.find(c=>c.id===id);

/* Répétition : une carte nouvelle ou ratée revient demain, puis à 3, 7, 14 et 30 jours. Jamais plus tard que 2 jours avant le CCF. */
function noter(id,ok){
 const a=jour(),p=st.prog[id]||{b:0,n:0,e:0};p.n++;
 if(ok)p.b=Math.min(p.b+1,DELAIS.length);else{p.b=1;p.e++}
 let d=a+DELAIS[p.b-1];const lim=ccf()-2;if(d>lim&&lim>a)d=lim;
 p.d=d;p.ok=ok;st.prog[id]=p;if(!st.jours.includes(a))st.jours.push(a);save();
}
const melange=l=>{l=[...l];for(let i=l.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
function choisir(theme){
 const a=jour(),l=CARTES.filter(c=>!theme||c.t===theme);
 const dues=l.filter(c=>st.prog[c.id]&&(theme?!st.prog[c.id].ok||st.prog[c.id].d<=a:st.prog[c.id].d<=a)).sort((x,y)=>st.prog[x.id].d-st.prog[y.id].d);
 const neuves=melange(l.filter(c=>!st.prog[c.id]));
 /* on alterne les thèmes pour les cartes nouvelles */
 const files=THEMES.map(t=>neuves.filter(c=>c.t===t[0])),alt=[];while(files.some(f=>f.length))for(const f of files)if(f.length)alt.push(f.shift());
 return [...dues,...alt].slice(0,TAILLE).map(c=>c.id);
}
function etat(t){
 const l=CARTES.filter(c=>c.t===t),v=l.filter(c=>st.prog[c.id]);if(!v.length)return["neuf","À découvrir",0,l.length];
 const ko=v.filter(c=>!st.prog[c.id].ok).length,sur=v.filter(c=>st.prog[c.id].b>=3).length;
 if(ko>1&&ko/v.length>=.3)return["revoir","À revoir",sur,l.length];
 if(sur/l.length>=.8)return["acquis","Acquis",sur,l.length];
 return["cours","En cours",sur,l.length];
}
const voyant=e=>`<span class="voyant ${e[0]}"><i></i>${e[1]}</span>`;
const icO='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',icK='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',icS='<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><path d="M14 3 26 25H2Z" fill="#FFC400" stroke="#14212B" stroke-width="2" stroke-linejoin="round"/><path d="M14 11v7M14 21.2v.3" stroke="#14212B" stroke-width="2.6" stroke-linecap="round"/></svg>',fl='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
/* Espaces insécables du français : ponctuation double, guillemets, nombre et unité. */
const fr=h=>h.replace(/ (?=[:;?!»](?:[\s<"]|$))/g,"\u00a0").replace(/« /g,"«\u00a0").replace(/(\d) (?=(?:V|A|W|N|Hz|bar|mm|kW|tr|Ω|%|cm|m|dB|N·m|MPa|L|cartes?|jours?|minutes)(?![\wà-ÿ]))/g,"$1\u00a0");
(function voir(o){for(const k in o)if(typeof o[k]==="string"){if(k!=="id"&&k!=="t"&&k!=="k")o[k]=fr(o[k]).replace(/(\d\d)-(?=\d\d)/g,"$1\u2060-\u2060")}else if(o[k]&&typeof o[k]==="object")voir(o[k])})([CARTES,PANNES]);
const rendre=(h,foc="h1")=>{app.innerHTML=fr(h).replace(/[A-Za-zÀ-ÿœŒ]+(?:-t)?-(?:ils?|elles?|tu|on|je|vous)(?![\wÀ-ÿ-])/g,'<span class="uni">$&</span>');scrollTo(0,0);const f=$(foc,app);if(f&&pret){f.tabIndex=-1;f.focus({preventScroll:true})}};
let pret=false,se=null,pa=null;

/* ---------- Accueil ---------- */
function accueil(){
 const a=jour(),r=ccf()-a,ids=choisir(),vues=CARTES.filter(c=>st.prog[c.id]).length,dues=ids.filter(i=>st.prog[i]).length;
 if(!st.connu){
  rendre(`<div class="pile"><h1>Quand passes-tu ton CCF ?</h1><p>L'appli répartit les révisions jusqu'à cette date. Tu pourras la changer.</p>
  <form id="fd" class="pile" novalidate><label for="dt">Date de ton prochain CCF</label><input type="date" id="dt" min="${iso(a+3)}" value="${st.ccf||""}"><p id="ed" role="alert"></p><button class="btn">Commencer</button><button type="button" class="lien" id="nsp">Je ne connais pas encore la date</button></form>
  <p class="doux">Appli d'essai : 60 cartes et 2 pannes. Gratuit, sans compte. Rien n'est envoyé, tout reste sur ton téléphone.</p></div>`);
  $("#fd").onsubmit=e=>{e.preventDefault();const j=lire($("#dt").value);if(!Number.isFinite(j)||j<a+3){$("#ed").textContent="Choisis une date à partir du "+beau(a+3)+", ou touche « Je ne connais pas encore la date ».";return}st.ccf=iso(j);st.connu=true;save();aller("#/seance")};
  $("#nsp").onclick=()=>{st.ccf=null;st.connu=true;save();aller("#/seance")};return}
 const pr=Object.values(st.prog).map(p=>p.d).filter(d=>d>a).sort((x,y)=>x-y)[0];
 rendre(`<div class="pile"><h1>${ids.length?(dues?"Ta séance du jour est prête":vues?"De nouvelles cartes t'attendent":"Ta première séance"):"C'est fait pour aujourd'hui"}</h1>
 <p>${ids.length?`${pl(ids.length,"carte")}, environ ${Math.max(2,Math.round(ids.length*.65))} minutes${dues?`, dont ${dues} à revoir`:""}.`:`Les prochaines cartes reviennent ${pr===a+1?"demain":"le "+beau(pr)}. Tu peux t'entraîner sur une panne.`}</p>
 ${ids.length?`<a class="btn" href="#/seance">Commencer la séance</a>`:""}
 <p class="doux">${r>0?`CCF dans ${pl(r,"jour")}, le ${beau(ccf())}${st.ccf?"":" (date supposée)"}.`:"La date de ton CCF est passée."} <button class="lien" id="chd" style="padding:0;min-height:0">Changer la date</button></p></div>
 <section class="large pile"><h2>Pannes à diagnostiquer</h2><ul class="lignes">${PANNES.map(p=>{const x=st.pannes[p.id];return`<li><a class="ligne" href="#/panne/${p.id}"><span><b>${p.n}</b><small>${p.type}. ${x?(x.ok?"Cause trouvée du premier coup":"Cause trouvée après une erreur")+`, ${pl(x.m,"contrôle")}`:"Pas encore faite"}</small></span>${fl}</a></li>`}).join("")}</ul></section>
 <section class="large pile"><h2>Tes thèmes</h2><ul class="lignes">${THEMES.map(t=>`<li><a class="ligne" href="#/theme/${t[0]}"><span><b>${t[1]}</b></span>${voyant(etat(t[0]))}</a></li>`).join("")}</ul></section>
 ${garde?"":`<p class="large" role="alert">Ce navigateur bloque l'enregistrement : ta progression sera perdue à la fermeture. Quitte la navigation privée.</p>`}`);
 $("#chd").onclick=()=>{st.connu=false;accueil()};
}

/* ---------- Séance ---------- */
const net=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’`]/g,"'").replace(/[.!?]+$/,"").replace(/\s+/g," ").trim();
function nombre(s){let t=net(s).replace(/[\s\u00a0\u202f](?=\d{3}(\D|$))/g,"").replace(",",".");const m=t.match(/^[-+]?\d*\.?\d+/);return m?parseFloat(m[0]):NaN}
/* true, false, ou null si la saisie est illisible : elle n'est alors jamais comptée comme une erreur */
function juger(c,s){
 if(c.k==="num"){const n=nombre(s);if(!Number.isFinite(n))return null;return Math.abs(n-c.a)<=Math.max(Math.abs(c.a)*c.tol,1e-9)}
 const n=net(s).replace(/^(le |la |les |un |une )/,"");if(!n)return null;return c.a.some(x=>net(x)===n||net(x)===net(s));
}
const bornier=()=>`<ol class="bornier" aria-label="Carte ${Math.min(se.i+1,se.ids.length)} sur ${se.ids.length}">${se.ids.map((x,i)=>`<li class="${i<se.res.length?(se.res[i]?"juste":"faux"):i===se.i?"ici":""}"></li>`).join("")}</ol>`;
function seance(theme){const ids=choisir(theme);if(!ids.length){if(theme){se=null;rendre(`<div class="pile"><h1>Rien à revoir sur ce thème</h1><p>Toutes ses cartes sont justes et programmées pour plus tard.</p><a class="btn" href="#/">Retour à l'accueil</a></div>`)}else aller("#/");return}se={ids,i:0,res:[],theme};poser()}
function poser(){
 const c=carte(se.ids[se.i]);let z="";
 if(c.k==="num"||c.k==="mot")z=`<form id="fr" class="pile" novalidate><label for="rp">Ta réponse</label><div class="saisie"><input id="rp" autocomplete="off" autocapitalize="off" spellcheck="false" ${c.k==="num"?'inputmode="decimal"':""}>${c.u?`<b>${c.u}</b>`:""}</div><p id="er" role="alert"></p><div class="actions"><button class="btn">Vérifier</button><button type="button" class="lien" id="sp">Je ne sais pas</button></div></form>`;
 if(c.k==="libre")z=`<p class="doux">Réponds à voix haute ou sur une feuille, avec tes mots. Compare ensuite.</p><div class="actions"><button class="btn" id="vo">Voir la réponse</button></div>`;
 if(c.k==="ordre"){let m=melange(c.a);if(m.join()===c.a.join())m.reverse();z=`<p class="doux" style="margin-bottom:12px">Touche les étapes de la première à la dernière.</p><div class="ordre">${m.map(x=>`<button aria-pressed="false" data-x="${esc(x)}"><span class="rang"></span>${x}</button>`).join("")}</div><div class="actions"><button class="btn" id="vf" disabled>Vérifier</button><button type="button" class="lien" id="sp">Je ne sais pas</button></div>`}
 rendre(`${bornier()}<h1 class="question">${c.q}</h1><div id="zone">${z}</div>`);
 if($("#sp"))$("#sp").onclick=()=>corriger(c,false,"");
 if($("#fr"))$("#fr").onsubmit=e=>{e.preventDefault();const s=$("#rp").value,j=juger(c,s);if(j===null){$("#er").textContent=c.k==="num"?"Écris un nombre, par exemple 12,5.":"Écris une réponse, ou touche « Je ne sais pas ».";$("#rp").focus();return}corriger(c,j,s)};
 if($("#vo"))$("#vo").onclick=()=>comparer(c);
 if(c.k==="ordre"){const ch=[];app.querySelectorAll(".ordre button").forEach(b=>b.onclick=()=>{const x=b.dataset.x,i=ch.indexOf(x);if(i>=0)ch.splice(i,1);else ch.push(x);app.querySelectorAll(".ordre button").forEach(q=>{const k=ch.indexOf(q.dataset.x);q.setAttribute("aria-pressed",k>=0);$(".rang",q).textContent=k>=0?k+1:""});$("#vf").disabled=ch.length<c.a.length});$("#vf").onclick=()=>corriger(c,ch.join()===c.a.join(),ch.join(", "))}
}
const rep=c=>c.k==="num"?`${String(c.a).replace(".",",")} ${c.u||""}`:c.k==="ordre"?c.a.join(", puis ").toLowerCase().replace(/^./,x=>x.toUpperCase()):c.r;
const signaler=c=>`<a class="lien" style="display:inline-block" href="mailto:${MAIL}?subject=${encodeURIComponent("Calibre MSPC, carte "+c.id)}&body=${encodeURIComponent("Carte : "+c.q+"\n\nCe qui me semble faux : ")}">Signaler une erreur sur cette carte</a>`;
function corriger(c,ok,s){
 noter(c.id,ok);se.res.push(ok);
 const dit=s&&!ok?`<p>Tu as répondu : ${esc(s)}</p>`:"",proche=!ok&&s&&c.k==="mot";
 $("#zone").innerHTML=`<div class="retour ${ok?"ok":"ko"}"><h2>${ok?icO+"Juste":icK+(s?"Pas tout à fait":"À apprendre")}</h2>${dit}<p><b>${rep(c)}</b></p><p>${c.c}</p></div>${proche?`<button class="lien" id="av">J'avais la bonne réponse, écrite autrement</button>`:""}${signaler(c)}<div class="actions"><button class="btn" id="sv">${se.i+1<se.ids.length?"Carte suivante":"Voir le bilan"}</button></div>`;
 $(".bornier").outerHTML=bornier();
 if(proche)$("#av").onclick=()=>{se.res[se.res.length-1]=true;const p=st.prog[c.id];p.e=Math.max(0,p.e-1);p.ok=true;save();$(".bornier").outerHTML=bornier();const r=$(".retour");r.className="retour ok";$("h2",r).innerHTML=icO+"Compté juste";$("#av").remove();$("#sv").focus()};
 $("#sv").onclick=suite;$("#sv").focus({preventScroll:true});const b=$(".retour").getBoundingClientRect();if(b.top<0)scrollTo(0,0);
}
function comparer(c){
 $("#zone").innerHTML=`<div class="retour neutre"><h2 tabindex="-1">La réponse attendue</h2><p>${c.r}</p><ul class="points">${c.p.map(x=>`<li>${x}</li>`).join("")}</ul><p>${c.c}</p></div>${signaler(c)}<div class="actions"><p><b>Avais-tu ces points ?</b></p><div class="pile deux"><button class="btn vide" id="no">Pas encore</button><button class="btn" id="yes">Oui</button></div></div>`;
 $(".retour h2").focus({preventScroll:true});const f=ok=>{noter(c.id,ok);se.res.push(ok);suite()};$("#yes").onclick=()=>f(true);$("#no").onclick=()=>f(false);
}
function suite(){se.i++;if(se.i<se.ids.length)poser();else finSeance()}
function finSeance(){
 const n=se.res.filter(Boolean).length,rate=se.ids.filter((x,i)=>!se.res[i]).map(carte),lp=PANNES.find(p=>!st.pannes[p.id]);
 rendre(`${bornier()}<div class="pile"><h1>${n} ${n>1?"cartes justes":"carte juste"} sur ${se.ids.length}</h1><p>${rate.length?`${pl(rate.length,"carte")} ${rate.length>1?"reviennent":"revient"} demain. Les autres s'espacent.`:"Tout est juste. Ces cartes reviendront de plus en plus tard."}</p></div>
 ${rate.length?`<section class="large pile"><h2>À revoir demain</h2><ul class="lignes">${rate.map(c=>`<li style="padding:12px 2px"><p>${c.q}</p><p><b>${rep(c)}</b></p></li>`).join("")}</ul></section>`:""}
 <div class="actions">${lp?`<a class="btn" href="#/panne/${lp.id}">Diagnostiquer une panne</a>`:""}<a class="btn ${lp?"vide":""}" href="#/">Retour à l'accueil</a></div>`);se=null;
}

/* ---------- Schémas ---------- */
const pt=(x,y,k)=>`<g class="pt" role="button" tabindex="0" data-p="${k}" aria-label="Point ${k}" transform="translate(${x} ${y})"><circle class="zone" r="25"/><circle class="disque" r="15"/><text y="4.5">${k}</text></g>`;
const SCH={
elec(){const x=120,f=(y1,y2)=>`<path class="f" d="M${x} ${y1}V${y2}"/>`;
 /* contact fermé au repos : lame + butée ; contact ouvert au repos : lame écartée */
 const nf=(y,r,n,b)=>`${f(y,y+12)}${f(y+42,y+54)}<path class="f" d="M${x} ${y+42}L${x+11} ${y+9}M${x} ${y+12}H${x+13}"/>${b}<text class="rep" x="${x+44}" y="${y+24}">${r}</text><text x="${x+44}" y="${y+41}">${n}</text>`;
 const no=(y,r,n,b)=>`${f(y,y+12)}${f(y+42,y+54)}<path class="f" d="M${x} ${y+42}L${x-14} ${y+14}"/>${b}<text class="rep" x="${x+44}" y="${y+24}">${r}</text><text x="${x+44}" y="${y+41}">${n}</text>`;
 const pous=y=>`<path class="f" stroke-dasharray="3 4" d="M${x-30} ${y+27}H${x+3}"/><path class="f" d="M${x-30} ${y+19}V${y+35}M${x-36} ${y+19}H${x-30}M${x-36} ${y+35}H${x-30}"/>`,pousO=y=>`<path class="f" stroke-dasharray="3 4" d="M${x-34} ${y+28}H${x-9}"/><path class="f" d="M${x-34} ${y+20}V${y+36}M${x-40} ${y+20}H${x-34}M${x-40} ${y+36}H${x-34}"/>`;
 const coup=y=>`<path class="f" stroke-dasharray="3 4" d="M${x-26} ${y+27}H${x+3}"/><path class="f" d="M${x-26} ${y+15}A12 12 0 0 0 ${x-26} ${y+39}Z"/>`,ther=y=>`<path class="f" stroke-dasharray="3 4" d="M${x-20} ${y+27}H${x+3}"/><rect class="f" x="${x-44}" y="${y+16}" width="24" height="22"/><path class="f" d="M${x-39} ${y+31}V${y+23}H${x-27}V${y+31}"/>`;
 return`<svg viewBox="0 0 340 556" role="group" aria-label="Schéma de commande du convoyeur, du 24 V en haut au 0 V en bas"><path class="f" d="M40 20H300"/><text x="44" y="14">24 V</text>
 ${nf(20,"Q2","Disjoncteur de commande","")}${f(74,104)}
 ${nf(104,"S0","Arrêt d'urgence",coup(104))}${f(158,188)}
 ${nf(188,"F1","Relais thermique 95-96",ther(188))}${f(242,272)}
 ${nf(272,"S1","Arrêt",pous(272))}${f(326,342)}
 ${no(342,"S2","Marche (appuyé)",pousO(342))}${f(396,430)}
 ${f(430,446)}<rect class="f" x="${x-24}" y="446" width="48" height="28"/>${f(474,526)}<text class="rep" x="${x+44}" y="458">KM1</text><text x="${x+44}" y="475">Bobine A1-A2</text>
 <path class="f" d="M40 526H300"/><text x="44" y="546">0 V</text>
 ${pt(x,89,"P1")}${pt(x,173,"P2")}${pt(x,257,"P3")}${pt(x+60,334,"P4")}<path class="f" stroke-dasharray="2 4" d="M${x} 334H${x+44}"/>${pt(x,418,"P5")}</svg>`},
pneu(){return`<svg viewBox="0 0 340 520" role="group" aria-label="Schéma pneumatique : groupe FRL, distributeur 5/2 et vérin double effet">
 <text class="rep" x="24" y="22">Vérin double effet</text><rect class="f" x="24" y="34" width="180" height="56"/><path class="f" d="M62 34V90M72 34V90M72 62H262M262 52V72"/><path class="f" d="M40 90V132M188 90V132"/>
 <path class="f" d="M40 132V182H220V206M188 132V166H246V206"/><text x="50" y="126">orifice 4</text><text x="198" y="126">orifice 2</text>
 <rect class="f" x="116" y="206" width="78" height="66"/><rect class="f" x="194" y="206" width="78" height="66"/>
 <path class="f" d="M155 272L142 207M142 207l-3 9M142 207l7 6M168 206L180 271M180 271l3-9M180 271l-7-6M130 272v-10M124 262h12"/>
 <path class="f" d="M233 272L246 207M246 207l-7 6M246 207l3 9M220 206L208 271M208 271l-3-9M208 271l7-6M258 272v-10M252 262h12"/>
 <rect class="f" x="84" y="226" width="32" height="26"/><path class="f" d="M92 252L108 226"/><path class="f" d="M272 239l5-9 7 18 7-18 7 18 5-9"/>
 <path class="f" d="M116 262H104V266"/><text class="rep" x="22" y="236">YV1</text><text x="22" y="252">24 V</text><text x="252" y="198">5/2</text>
 <path class="f" d="M233 272V372M208 272v12M203 284h10l-5 9zM258 272v12M253 284h10l-5 9z"/><text x="242" y="318">orifice 1</text><text x="196" y="308">5</text><text x="266" y="296">3</text>
 <rect class="f" x="160" y="372" width="132" height="54"/><path class="f" d="M182 399l14-14 14 14-14 14zM196 385v28M224 387h20v24h-20zM234 411v-24M230 393l4-6 4 6M258 399l12-12 12 12-12 12zM270 387v6"/><text class="rep" x="238" y="446">Groupe FRL</text>
 <path class="f" d="M226 426V478"/><path class="f" d="M226 478l-10 18h20z"/><text x="244" y="496">Air du réseau</text>
 <path class="f" d="M160 399H122"/>${pt(104,399,"A")}${pt(44,290,"B")}<path class="f" stroke-dasharray="2 4" d="M52 276L84 246"/>${pt(40,168,"C")}${pt(100,322,"D")}<path class="f" stroke-dasharray="2 4" d="M104 306V268"/>${pt(28,346,"E")}<path class="f" stroke-dasharray="2 4" d="M36 332L90 254"/></svg>`}
};

/* ---------- Panne ---------- */
function panne(id){const p=PANNES.find(x=>x.id===id);if(!p){aller("#/");return}pa={p,m:[],err:0,act:null};etapeMesure()}
function etapeMesure(){
 const p=pa.p;rendre(`<div class="pile"><h1>${p.n}</h1><p>${p.sym}</p><p class="doux">${p.aide}</p></div><div class="schema">${SCH[p.sch]()}</div>
 <div class="appareil"><div class="ecran"><span id="lib">Touche un point du schéma</span><output id="val" aria-live="polite">– – –</output></div><p id="int">Fais le moins de contrôles possible, puis désigne la cause.</p><button class="btn" id="cau" ${pa.m.length?"":"disabled"}>Désigner la cause</button></div>`);
 const maj=k=>{app.querySelectorAll(".pt").forEach(g=>{const q=g.dataset.p;g.classList.toggle("fait",pa.m.includes(q));g.classList.toggle("actif",q===k)});if(k){const x=p.pts.find(y=>y[0]===k);$("#lib").textContent=x[1];$("#val").textContent=x[2];$("#int").textContent=x[3]}};
 app.querySelectorAll(".pt").forEach(g=>{const x=p.pts.find(y=>y[0]===g.dataset.p);g.setAttribute("aria-label",`${x[0]}, ${x[1]}`);const f=()=>{if(!pa.m.includes(x[0]))pa.m.push(x[0]);maj(x[0]);$("#cau").disabled=false};g.onclick=f;g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();f()}}});
 maj();$("#cau").onclick=etapeCause;
}
const releve=()=>`<ul class="mesures">${pa.p.pts.filter(x=>pa.m.includes(x[0])).map(x=>{return`<li><b>${x[0]}</b><span>${x[1]}</span><b>${x[2]}</b></li>`}).join("")}</ul>`;
function etapeCause(){
 const p=pa.p;rendre(`<div class="pile"><h1>Quel élément est en cause ?</h1></div><section class="pile" style="margin-top:16px"><h2>Tes relevés</h2>${releve()}</section><div class="choix large">${p.causes.map((c,i)=>`<button data-i="${i}">${c[1]}</button>`).join("")}</div><div id="fb" aria-live="polite"></div><div class="actions fixe" id="ac"><button class="btn vide" id="re">Revenir au schéma</button></div>`);
 $("#re").onclick=etapeMesure;
 app.querySelectorAll(".choix button").forEach(b=>b.onclick=()=>{const c=p.causes[b.dataset.i];b.classList.add(c[2]?"bon":"mauvais");b.disabled=true;
  $("#fb").innerHTML=`<div class="retour ${c[2]?"ok":"ko"}" style="margin-top:14px"><h2>${c[2]?icO+"Cause trouvée":icK+"Ce n'est pas lui"}</h2><p>${c[3]}</p></div>`;
  if(c[2]){app.querySelectorAll(".choix button").forEach(q=>q.disabled=true);$("#ac").innerHTML=`<button class="btn" id="nx">Et maintenant ?</button>`;$("#nx").onclick=etapeAction;$("#nx").focus({preventScroll:true})}else pa.err++;
  $(c[2]?"#ac":"#fb").scrollIntoView({block:"nearest",behavior:"smooth"})});
}
function etapeAction(){
 const p=pa.p;rendre(`<div class="pile"><h1>${p.q2}</h1></div><div class="choix" style="margin-top:16px">${p.act.map((a,i)=>`<button data-i="${i}">${a[0]}</button>`).join("")}</div><div id="fb" aria-live="polite"></div><div class="actions fixe" id="ac"></div>`);
 app.querySelectorAll(".choix button").forEach(b=>b.onclick=()=>{const a=p.act[b.dataset.i];b.classList.add(a[1]?"bon":"mauvais");b.disabled=true;
  $("#fb").innerHTML=`<div class="retour ${a[1]?"ok":"ko"}" style="margin-top:14px"><h2>${a[1]?icO+"Bonne décision":icK+"Dangereux"}</h2><p>${a[2]}</p></div>`;
  if(a[1]){app.querySelectorAll(".choix button").forEach(q=>q.disabled=true);$("#ac").innerHTML=`<button class="btn" id="nx">Voir le bilan de la panne</button>`;$("#nx").onclick=finPanne;$("#nx").focus({preventScroll:true})}else pa.err++;
  $(a[1]?"#ac":"#fb").scrollIntoView({block:"nearest",behavior:"smooth"})});
}
function finPanne(){
 const p=pa.p,a=jour();st.pannes[p.id]={ok:pa.err===0,m:pa.m.length,d:a};if(!st.jours.includes(a))st.jours.push(a);save();
 const au=PANNES.find(x=>!st.pannes[x.id]);
 rendre(`<div class="pile"><h1>${pa.err?"Panne résolue, avec "+pl(pa.err,"erreur"):"Panne résolue sans erreur"}</h1><p>${pa.m.length<=p.mini?`Tu as fait ${pl(pa.m.length,"contrôle")} : difficile de faire mieux.`:`Tu as fait ${pl(pa.m.length,"contrôle")}. ${p.mini} suffisaient.`}</p><p>${p.bilan}</p></div>
 <section class="large pile"><h2>Tes relevés</h2>${releve()}</section>
 <div class="secu large">${icS}<div class="pile" style="gap:6px"><h2>Sur une vraie machine</h2><p>${p.secu}</p></div></div>
 <div class="actions">${au?`<a class="btn" href="#/panne/${au.id}">Panne suivante</a>`:""}<a class="btn ${au?"vide":""}" href="#/">Retour à l'accueil</a><button class="lien" id="rf">Refaire cette panne</button></div>`);$("#rf").onclick=()=>panne(p.id);
}

/* ---------- Bilan et infos ---------- */
function bilan(){
 const vues=CARTES.filter(c=>st.prog[c.id]).length,l=THEMES.map(t=>[t,etat(t[0])]),f=l.filter(x=>x[1][0]==="revoir")[0]||l.filter(x=>x[1][0]==="cours").sort((a,b)=>a[1][2]/a[1][3]-b[1][2]/b[1][3])[0];
 rendre(`<div class="pile"><h1>${vues?`${vues} cartes vues sur ${CARTES.length}`:"Ton bilan se remplira ici"}</h1><p>${vues?`Tu as révisé ${pl(st.jours.length,"jour")}. Un thème est acquis quand 8 cartes sur 10 ont été justes plusieurs fois de suite.`:"Fais une première séance : chaque thème aura son voyant."}</p></div>
 <ul class="lignes large">${l.map(([t,e])=>`<li><a class="ligne" href="#/theme/${t[0]}"><span><b>${t[1]}</b><small>${e[2]} sur ${e[3]} bien ancrées</small></span>${voyant(e)}</a></li>`).join("")}</ul>
 <div class="actions">${f?`<a class="btn" href="#/theme/${f[0][0]}">Retravailler : ${f[0][1]}</a>`:`<a class="btn" href="#/seance">Commencer une séance</a>`}</div>`);
}
function infos(){
 const r=`Je suis (élève, apprenti, enseignant) :\nCe qui m'a aidé :\nCe qui m'a bloqué ou semble faux :\nJe l'utiliserais avant mon CCF (oui ou non) :\n\nMes chiffres : ${st.jours.length} jour(s) de révision, ${CARTES.filter(c=>st.prog[c.id]).length} cartes vues, ${Object.keys(st.pannes).length} panne(s) faite(s).`;
 rendre(`<div class="infos"><h1>Infos</h1>
 <section><h2>Donne ton avis</h2><p>C'est une appli d'essai. Tes remarques décident de la suite : trois phrases suffisent.</p><a class="btn auto" href="mailto:${MAIL}?subject=${encodeURIComponent("Mon avis sur Calibre MSPC")}&body=${encodeURIComponent(r)}">Écrire mon avis par e-mail</a></section>
 <section><h2>Ce que contient l'essai</h2><p>60 cartes sur la chaîne d'énergie, la sécurité et l'environnement, et 2 pannes sur schéma. Le contenu est écrit avec l'aide d'une IA et n'a pas encore été relu par un enseignant : en cas de doute, ton cours et ton professeur ont raison.</p></section>
 <section><h2>Comment reviennent les cartes</h2><p>Une carte nouvelle ou ratée revient le lendemain. Quand tu la réussis, elle s'espace : 3, 7, 14, puis 30 jours, sans dépasser ton CCF.</p></section>
 <section><h2>Sécurité</h2><p>Cette appli ne remplace ni la formation ni une habilitation. N'interviens jamais sur une machine sans l'accord de ton professeur ou de ton tuteur.</p></section>
 <section><h2>Installer l'appli</h2><p>Sur Android : menu du navigateur, puis « Ajouter à l'écran d'accueil ». Sur iPhone : Partager, puis « Sur l'écran d'accueil ». Elle marche ensuite sans connexion.</p></section>
 <section><h2>Tes données</h2><p>Aucun compte, aucune publicité, rien n'est envoyé. Ta progression reste sur ce téléphone.</p><div id="ef"><button class="btn vide auto" id="ra">Effacer ma progression</button></div></section>
 <section><h2>Mentions légales</h2><p>Éditeur : Abourare Sahali, entrepreneur individuel, Atelier Calibre. SIRET 132 761 131 00011. 2 rue Paul Painlevé, 01000 Bourg-en-Bresse. Contact : <a href="mailto:${MAIL}">${MAIL}</a>.</p><p>Hébergement : Cloudflare Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis.</p><p>Appli indépendante, sans lien avec le ministère de l'Éducation nationale.</p></section></div>`);
 $("#ra").onclick=()=>{$("#ef").innerHTML=`<div class="pile"><p role="alert"><b>Effacer toutes tes cartes, tes pannes et ta date ?</b> C'est définitif.</p><div class="pile deux"><button class="btn vide" id="n">Garder</button><button class="btn" id="o">Tout effacer</button></div></div>`;$("#n").onclick=infos;$("#o").onclick=()=>{st={ccf:null,connu:false,prog:{},pannes:{},jours:[]};save();aller("#/")};$("#n").focus()};
}
const aller=h=>{if(location.hash===h||(h==="#/"&&!location.hash))route();else location.hash=h};
function route(){const[,a,b]=(location.hash||"#/").split("/");se=pa=null;
 if(a==="seance")seance();else if(a==="theme"&&THEMES.some(t=>t[0]===b))seance(b);else if(a==="panne")panne(b);else if(a==="bilan")bilan();else if(a==="infos")infos();else accueil();pret=true}
addEventListener("hashchange",route);route();
if("serviceWorker"in navigator&&(location.protocol==="https:"||location.hostname==="localhost"))navigator.serviceWorker.register("sw.js").catch(()=>{});
