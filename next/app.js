/* Idiomorph (BSD-2-Clause, github.com/bigskysoftware/idiomorph): atualiza o ecrã sem o redesenhar todo */
var Idiomorph=function(){"use strict";const e=()=>{};const n={morphStyle:"outerHTML",callbacks:{beforeNodeAdded:e,afterNodeAdded:e,beforeNodeMorphed:e,afterNodeMorphed:e,beforeNodeRemoved:e,afterNodeRemoved:e,beforeAttributeUpdated:e},head:{style:"merge",shouldPreserve:e=>e.getAttribute("im-preserve")==="true",shouldReAppend:e=>e.getAttribute("im-re-append")==="true",shouldRemove:e,afterHeadMorphed:e},restoreFocus:true};function t(e,t,n={}){const o=u(e);const r=f(t);const i=d(o,r,n);return c(i,o,r,e=>{const t=a(e,()=>{if(e.morphStyle==="innerHTML"){s(e,o,r);return Array.from(o.childNodes)}else{return l(e,o,r)}});e.pantry.remove();return t})}function l(e,t,n){const o=f(t);s(e,o,n,t,t.nextSibling);return Array.from(o.childNodes)}function a(e,t){if(!e.config.restoreFocus)return t();let n=e.doc.activeElement;if(!(g.inputElement(n)||g.textAreaElement(n))){return t()}const{id:o,selectionStart:r,selectionEnd:i}=n;const l=t();if(o&&o!==e.doc.activeElement?.getAttribute("id")){n=e.target.querySelector(`[id="${CSS.escape(o)}"]`);n?.focus()}if(n&&!n.selectionEnd&&i){try{n.setSelectionRange(r,i)}catch{}}return l}const s=function(){function e(e,t,n,o=null,r=null){if(g.templateElement(t)&&g.templateElement(n)){t=t.content;n=n.content}o||=t.firstChild;for(const i of n.childNodes){if(o&&o!=r){const a=f(e,i,o,r);if(a){if(a!==o){m(e,o,a)}b(a,i,e);o=a.nextSibling;continue}}if(g.element(i)){const s=i.getAttribute("id");if(e.persistentIds.has(s)){const c=p(t,s,o,e);b(c,i,e);o=c.nextSibling;continue}}const l=u(t,i,o,e);if(l){o=l.nextSibling}}while(o&&o!=r){const d=o;o=o.nextSibling;h(e,d)}}function u(e,t,n,o){if(o.callbacks.beforeNodeAdded(t)===false)return null;if(o.idMap.has(t)){const r=o.doc.createElementNS(t.namespaceURI,t.localName);e.insertBefore(r,n);b(r,t,o);o.callbacks.afterNodeAdded(r);return r}else{const i=o.doc.importNode(t,true);e.insertBefore(i,n);o.callbacks.afterNodeAdded(i);return i}}const f=function(){function e(e,t,n,o){let r=null;let i=t.nextSibling;let l=0;let a=n;while(a&&a!=o){if(c(a,t)){if(s(e,a,t)){return a}if(r===null){if(!e.idMap.has(a)){r=a}}}if(r===null&&i&&c(a,i)){l++;i=i.nextSibling;if(l>=2){r=undefined}}if(e.activeElementAndParents.includes(a))break;a=a.nextSibling}return r||null}function s(e,t,n){let o=e.idMap.get(t);let r=e.idMap.get(n);if(!r||!o)return false;for(const i of o){if(r.has(i)){return true}}return false}function c(e,t){const n=e;const o=t;return n.nodeType===o.nodeType&&n.tagName===o.tagName&&(!n.getAttribute?.("id")||n.getAttribute?.("id")===o.getAttribute?.("id"))}return e}();function h(e,t){if(t===e.pantry)return;if(e.idMap.has(t)){a(e.pantry,t,null)}else{if(e.callbacks.beforeNodeRemoved(t)===false)return;t.parentNode?.removeChild(t);e.callbacks.afterNodeRemoved(t)}}function m(t,e,n){let o=e;while(o&&o!==n){let e=o;o=o.nextSibling;h(t,e)}return o}function p(e,t,n,o){const r=`[id="${CSS.escape(t)}"]`;const i=o.target.getAttribute?.("id")===t&&o.target||o.target.querySelector(r)||o.pantry.querySelector(r);l(i,o);a(e,i,n);return i}function l(t,n){const o=t.getAttribute("id");while(t=t.parentNode){let e=n.idMap.get(t);if(e){e.delete(o);if(!e.size){n.idMap.delete(t)}}}}function a(t,n,o){if(t.moveBefore){try{t.moveBefore(n,o)}catch(e){t.insertBefore(n,o)}}else{t.insertBefore(n,o)}}return e}();const b=function(){function e(e,t,n){if(n.ignoreActive&&e===n.doc.activeElement){return null}if(n.callbacks.beforeNodeMorphed(e,t)===false){return e}if(g.headElement(e)&&n.head.style==="none"){}else if(g.headElement(e)&&n.head.style!=="morph"){h(e,t,n)}else{o(e,t,n);if(!f(e,n)){s(n,e,t)}}n.callbacks.afterNodeMorphed(e,t);return e}function o(e,t,n){let o=t.nodeType;if(o===1){const r=e;const i=t;const l=r.attributes;const a=i.attributes;for(const s of a){if(r.getAttribute(s.name)===s.value){continue}if(u(s.name,r,"update",n)){continue}r.setAttributeNode(s.cloneNode())}for(let e=l.length-1;0<=e;e--){const c=l[e];if(!c)continue;if(!i.hasAttribute(c.name)){if(u(c.name,r,"remove",n)){continue}r.removeAttribute(c.name)}}if(!f(r,n)){d(r,i,n)}}if(o===8||o===3){if(e.nodeValue!==t.nodeValue){e.nodeValue=t.nodeValue}}}function d(n,o,r){if(g.inputElement(n)&&g.inputElement(o)&&o.type!=="file"){let e=o.value;let t=n.value;i(n,o,"checked",r);i(n,o,"disabled",r);if(!o.hasAttribute("value")){if(!u("value",n,"remove",r)){n.value="";n.removeAttribute("value")}}else if(t!==e){if(!u("value",n,"update",r)){n.setAttribute("value",e);n.value=e}}}else if(g.optionElement(n)&&g.optionElement(o)){i(n,o,"selected",r)}else if(g.textAreaElement(n)&&g.textAreaElement(o)){let e=o.value;let t=n.value;if(u("value",n,"update",r)){return}if(e!==t){n.value=e}if(n.firstChild&&n.firstChild.nodeValue!==e){n.firstChild.nodeValue=e}}}function i(e,t,n,o){const r=t[n],i=e[n];if(r!==i){const l=u(n,e,"update",o);if(!l){e[n]=t[n]}if(r){if(!l){e.setAttribute(n,"")}}else{if(!u(n,e,"remove",o)){e.removeAttribute(n)}}}}function u(e,t,n,o){if(e==="value"&&o.ignoreActiveValue&&t===o.doc.activeElement){return true}return o.callbacks.beforeAttributeUpdated(e,t,n)===false}function f(e,t){return!!t.ignoreActiveValue&&e===t.doc.activeElement&&e!==t.doc.body}return e}();function c(t,e,n,o){if(t.head.block&&t.head.style!=="none"){const r=e.querySelector("head");const i=n.querySelector("head");if(r&&i){const l=h(r,i,t);return Promise.all(l).then(()=>{const e=Object.assign(t,{head:{block:false,style:"none"}});return o(e)})}}return o(t)}function h(e,t,o){let r=[];let i=[];let l=[];let a=[];let s=new Map;for(const n of t.children){s.set(n.outerHTML,n)}for(const d of e.children){let e=s.has(d.outerHTML);let t=o.head.shouldReAppend(d);let n=o.head.shouldPreserve(d);if(e||n){if(t){i.push(d)}else{s.delete(d.outerHTML);l.push(d)}}else{if(o.head.style==="append"){if(t){i.push(d);a.push(d)}}else{if(o.head.shouldRemove(d)!==false){i.push(d)}}}}a.push(...s.values());let c=[];for(const u of a){let n=o.doc.createRange().createContextualFragment(u.outerHTML).firstChild;if(o.callbacks.beforeNodeAdded(n)!==false){if("href"in n&&n.href||"src"in n&&n.src){let t;let e=new Promise(function(e){t=e});n.addEventListener("load",function(){t()});c.push(e)}e.appendChild(n);o.callbacks.afterNodeAdded(n);r.push(n)}}for(const f of i){if(o.callbacks.beforeNodeRemoved(f)!==false){e.removeChild(f);o.callbacks.afterNodeRemoved(f)}}o.head.afterHeadMorphed(e,{added:r,kept:l,removed:i});return c}const d=function(){function e(e,t,n){const{persistentIds:o,idMap:r}=f(e,t);const i=c(n);const l=i.morphStyle||"outerHTML";if(!["innerHTML","outerHTML"].includes(l)){throw`Do not understand how to morph style ${l}`}if(l==="innerHTML"&&!e.append){throw`Cannot morph the innerHTML of a ${e.nodeName} node, as it cannot have children`}const a=i.head.style||"merge";if(!["merge","append","morph","none"].includes(a)){throw`Do not understand how to morph head style ${a}`}const s=e.ownerDocument;return{target:e,newContent:t,doc:s,config:i,morphStyle:l,ignoreActive:i.ignoreActive,ignoreActiveValue:i.ignoreActiveValue,restoreFocus:i.restoreFocus,idMap:r,persistentIds:o,pantry:d(s),activeElementAndParents:u(e,s),callbacks:i.callbacks,head:i.head}}function c(e){let t=Object.assign({},n);Object.assign(t,e);t.callbacks=Object.assign({},n.callbacks,e.callbacks);t.head=Object.assign({},n.head,e.head);return t}function d(e){const t=e.createElement("div");t.hidden=true;e.documentElement.append(t);return t}function u(e,t){let n=[];let o=t.activeElement;if(o?.tagName!=="BODY"&&e.contains(o)){while(o){n.push(o);if(o===e)break;o=o.parentElement}}return n}function a(e){let t=[];const n=e;for(const r of n.querySelectorAll?.("[id]")??[]){const i=r.getAttribute("id");if(i)t.push({elt:r,id:i})}const o=n.getAttribute?.("id");if(o)t.push({elt:e,id:o});return t}function s(n,e,o,t){for(const{elt:r,id:i}of t){if(e.has(i)){let t=r;while(t){let e=n.get(t);if(e==null){e=new Set;n.set(t,e)}e.add(i);if(t===o)break;t=t.parentElement}}}}function f(e,t){const n=a(e);const o=a(t);const r=h(n,o);let i=new Map;s(i,r,e,n);const l=t.__idiomorphRoot||t;s(i,r,l,o);return{persistentIds:r,idMap:i}}function h(e,t){let n=new Set;let o=new Map;for(const{elt:i,id:l}of e){if(o.has(l)){n.add(l)}else{o.set(l,i.tagName)}}let r=new Set;for(const{elt:i,id:l}of t){if(r.has(l)){n.add(l)}else if(o.get(l)===i.tagName){r.add(l)}}for(const l of n){r.delete(l)}if(n.size){console.warn("[Warning] duplicate ids found during morph, state loss within these elements is possible:",Array.from(n))}return r}return e}();const{normalizeElement:u,normalizeParent:f}=function(){const r=new WeakSet;function e(e){if(g.document(e)){return e.documentElement}else{return e}}function o(e){if(e==null){return document.createElement("div")}else if(typeof e==="string"){return o(l(e))}else if(r.has(e)){return e}else if(g.node(e)){if(e.parentNode){return new i(e)}else{const t=document.createElement("div");t.append(e);return t}}else{const t=document.createElement("div");for(const n of[...e]){t.append(n)}return t}}class i{constructor(e){this.originalNode=e;this.realParentNode=e.parentNode;this.previousSibling=e.previousSibling;this.nextSibling=e.nextSibling}get childNodes(){const e=[];let t=this.previousSibling?this.previousSibling.nextSibling:this.realParentNode.firstChild;while(t&&t!=this.nextSibling){e.push(t);t=t.nextSibling}return e}querySelectorAll(o){return this.childNodes.reduce((t,e)=>{if(g.element(e)){if(e.matches(o))t.push(e);const n=e.querySelectorAll(o);for(let e=0;e<n.length;e++){t.push(n[e])}}return t},[])}insertBefore(e,t){return this.realParentNode.insertBefore(e,t)}moveBefore(e,t){return this.realParentNode.moveBefore(e,t)}get __idiomorphRoot(){return this.originalNode}}function l(n){let o=new DOMParser;let e=n.replace(/<svg(\s[^>]*>|>)([\s\S]*?)<\/svg>/gim,"");if(e.match(/<\/html>/)||e.match(/<\/head>/)||e.match(/<\/body>/)){let t=o.parseFromString(n,"text/html");t.doctype?.remove();if(e.match(/<\/html>/)){r.add(t);return t}else{let e=t.firstChild;if(e){r.add(e)}return e}}else{let e=o.parseFromString("<body><template>"+n+"</template></body>","text/html");let t=e.body.querySelector("template").content;r.add(t);return t}}return{normalizeElement:e,normalizeParent:o}}();const g=function(){const n=e=>e instanceof Element||e?.nodeType===Node.ELEMENT_NODE;const t=(e,t)=>n(e)&&e.localName===t&&e.namespaceURI==="http://www.w3.org/1999/xhtml";return{element:n,node:e=>e instanceof Node||typeof e?.nodeType==="number",document:e=>e instanceof Document||e?.nodeType===Node.DOCUMENT_NODE,templateElement:e=>t(e,"template"),headElement:e=>t(e,"head"),inputElement:e=>t(e,"input"),optionElement:e=>t(e,"option"),textAreaElement:e=>t(e,"textarea")}}();return{morph:t,defaults:n}}();
/* base dos ficheiros da app (funciona em / e em /next/) */
const NB=(()=>{try{return new URL('.',document.currentScript.src).href}catch{return 'next/'}})();
/* Lion's Den Next — app (núcleo) */
'use strict';
const D={};
const FILES=['fixtures','standings','standings-competitions','squad','team-stats','news','match-details','match-videos','match-context','h2h','manual','modalidades','mercado','player-analysis','match-extra','venues','betano-odds','youtube','match-media','player-photos','fan-leaderboard','player-action','player-lv','ea-ratings'];
const SPORTING_ID=9768;
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DISCLAIMER="A Lion's Den é uma app de adeptos, não oficial e sem afiliação ao Sporting Clube de Portugal nem às fontes externas utilizadas. Os dados podem ser atualizados em momentos diferentes e a disponibilidade de cada fonte pode variar.";
const LS={get(k,d){try{const v=localStorage.getItem('ldn.'+k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('ldn.'+k,JSON.stringify(v))}catch{}}};
const MONTHS=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const MONTHS_L=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const fmt1=(v,d=1)=>v==null||!isFinite(v)?'—':String(Math.round(v*10**d)/10**d).replace('.',',');
const money=v=>{const n=Number(v);if(!v||!isFinite(n))return '—';if(n>=1e6){let t=(n/1e6).toFixed(n>=1e7?1:2);if(t.includes('.'))t=t.replace(/0+$/,'').replace(/\.$/,'');return t.replace('.',',')+' M€'}if(n>=1e3)return Math.round(n/1e3)+' mil €';return n+' €'};
const dayISO=iso=>{const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?(+m[3])+' '+MONTHS[+m[2]-1]+' '+m[1]:'—'};
const tsDate=ts=>new Date(Number(ts)*1000);
const dShort=ts=>{const d=tsDate(ts);return WD[d.getDay()]+', '+d.getDate()+' '+MONTHS[d.getMonth()]};
const hhmm=ts=>{const d=tsDate(ts);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const ago=ts=>{const s=Date.now()/1000-ts;if(s<60)return 'agora';if(s<3600)return Math.floor(s/60)+' min';if(s<86400)return Math.floor(s/3600)+' h';return Math.floor(s/86400)+' d'};
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const shortName=n=>{const p=String(n||'').trim().split(/\s+/);return p.length<=2?p.join(' '):p[0]+' '+p[p.length-1]};
const initials=n=>String(n||'').split(/\s+/).map(w=>w[0]).join('').slice(0,3).toUpperCase();
/* limpa notícias que chegam só com o marcador do leitor ("URL Source: …") e o sufixo " - O Jogo" no título */
function cleanData(f,d){if(f==='match-extra'&&d?.matches&&D['match-extra']?.matches){for(const [id,cur] of Object.entries(D['match-extra'].matches)){const n=d.matches[id];if(cur?.updated&&(!n||!n.updated||n.updated<cur.updated))d.matches[id]={...(n||{}),live:cur.live,updated:cur.updated}}return d}
  if(f!=='news'||!d?.items)return d;const ph=/^\s*(URL Source:|Title:|Markdown Content:)/i;
  d.items.forEach(n=>{['description','article_text'].forEach(k=>{if(ph.test(n[k]||''))delete n[k]});if(n.title)n.title=n.title.replace(/\s+[-–—|]\s*(O Jogo|Record|A Bola|ABola|Sporting CP)\s*$/,'').trim()});return d}
const crestUrl=t=>{const o=t?.id&&D.manual?.crest_overrides?.[String(t.id)];return o?'../'+o:(t?.crest||(t?.id?`https://images.fotmob.com/image_resources/logo/teamlogo/${t.id}.png`:''))};
const crest=(t,cls='')=>{const u=crestUrl(t);return u?`<img class="crest ${cls}" src="${esc(u)}" alt="${esc(t?.name||'')}" loading="lazy" onerror="this.outerHTML='<span class=&quot;crest ${cls} crest-fb&quot;>${esc(initials(t?.name))}</span>'">`:`<span class="crest ${cls} crest-fb">${esc(initials(t?.name))}</span>`};
const vibrate=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch{}};

/* ---- competições ---- */
function compKey(name){const n=norm(name);if(!n||/friendl|amig/.test(n))return null;if(/supertaca|super cup/.test(n))return 'supertaca';if(/taca de portugal|portuguese cup/.test(n))return 'taca-portugal';if(/league cup|taca da liga/.test(n))return 'taca-liga';if(/champions/.test(n))return 'champions';if(/europa/.test(n))return 'europa';if(/liga portugal|primeira liga|liga betclic/.test(n))return 'primeira-liga';return null}
const COMP={'primeira-liga':'Liga Portugal','champions':'Champions League','taca-portugal':'Taça de Portugal','taca-liga':'Taça da Liga','supertaca':'Supertaça','europa':'Liga Europa'};
const compLabel=name=>COMP[compKey(name)]||(/friendl/i.test(name||'')?'Particular':name||'');
const compBadge=name=>{const k=compKey(name);const c={'champions':'b-blue','taca-portugal':'b-gold','taca-liga':'b-gold'}[k]||(k?'b-neon':'b-mut');return `<span class="badge ${c}">${esc(compLabel(name))}</span>`};

/* jornada / eliminatória legível a partir do código do jogo (ppCode) */
function roundName(f){if(typeof ppCode!=='function')return '';const c=ppCode(f),t=c.split('.')[1]||'';if(!t||/^PART/.test(c))return '';
  const j=t.match(/^J(\d+)$/);if(j)return 'Jornada '+j[1];const e=t.match(/^(\d+)E$/);if(e)return e[1]+'.ª eliminatória';
  return {OF:'Oitavos de final',QF:'Quartos de final',MF:'Meias-finais',F:'Final',PO:'Play-off'}[t]||''}
const roundBadge=f=>{const r=roundName(f);return r?`<span class="badge b-mut rnd">${esc(r)}</span>`:''};

/* ícones Flaticon UIcons (ver Fontes) */
const fi=(n,st)=>`<i class="fi fi-${n}${st===1?' s':''}"${st&&st!==1?` style="${st}"`:''} aria-hidden="true"></i>`;
const EXT=' '+`<i class="fi fi-arrow-up-right-from-square" style="font-size:.85em" aria-hidden="true"></i>`;
/* ---- dados ---- */
const DATA_CACHE='ld-data-v1';
const dataURL=f=>new URL('data/'+f+'.json',location.origin+'/').href;
/* Mostra logo a última cópia guardada (abre instantaneamente) */
const RAW={};
/* Mostra logo a última cópia guardada (abre instantaneamente) */
async function loadCached(list=FILES){
  if(!('caches' in window))return 0;let n=0;
  try{const c=await caches.open(DATA_CACHE);
    await Promise.all(list.map(async f=>{try{const r=await c.match(dataURL(f));if(r){const t=await r.text();D[f]=cleanData(f,JSON.parse(t));RAW[f]=t;n++}}catch(e){}}));
  }catch(e){}
  if(n)buildIndexes();return n;
}
/* Vai buscar à rede; devolve quantos ficheiros mudaram (só esses obrigam a atualizar o ecrã) */
async function loadAll(list=FILES){
  let c=null,changed=0;try{c=('caches' in window)?await caches.open(DATA_CACHE):null}catch(e){}
  await Promise.all(list.map(async f=>{
    try{const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),15000);
      // revalida com ETag (304 quando não mudou) em vez de descarregar sempre tudo
      const r=await fetch(dataURL(f),{cache:'no-cache',signal:ctl.signal});clearTimeout(t);
      if(r.ok){const txt=await r.text();if(txt!==RAW[f]){RAW[f]=txt;D[f]=cleanData(f,JSON.parse(txt));changed++;if(c)c.put(dataURL(f),new Response(txt,{headers:{'Content-Type':'application/json'}})).catch(()=>{})}}}catch(e){}
  }));
  if(changed&&(list.includes('news')||list.includes('modalidades'))){try{NEWS_ALL=[]}catch(e){}}
  if(changed)buildIndexes();
  return changed;
}
let IDX={};const LIVE_INC={},LIVE_DET={};
function buildIndexes(){
  IDX.det=Object.fromEntries((D['match-details']?.fixtures||[]).map(x=>[String(x.match_id),x]));
  for(const [id,dd] of Object.entries(LIVE_DET)){const cur=IDX.det[id];if(!cur||!(cur.lineups?.home?.players||[]).length||(cur.incidents?.incidents||[]).length<(dd.incidents?.incidents||[]).length)IDX.det[id]=dd}
  for(const [id,inc] of Object.entries(LIVE_INC)){const det=IDX.det[id]||(IDX.det[id]={match_id:id});if((det.incidents?.incidents||[]).length<inc.length)det.incidents={incidents:inc}}
  IDX.fx=(D.fixtures?.fixtures||[]).slice().sort((a,b)=>a.date-b.date);
  IDX.squad=(D.squad?.squad||D.squad?.players||[]).filter(p=>p.name&&p.fotmob_id);
  IDX.pByFid=Object.fromEntries(IDX.squad.map(p=>[String(p.fotmob_id),p]));
  IDX.market=Object.fromEntries((D.mercado?.players||[]).map(x=>[String(x.fotmob_id),x]));
  IDX.ana=D['player-analysis']?.players||{};
}
const isHome=f=>Number(f.home?.id)===SPORTING_ID||/sporting/i.test(f.home?.name||'');
const opp=f=>isHome(f)?f.away:f.home;
const finished=f=>f.status?.short==='finished'||(f.goals?.home!=null&&f.date*1000<Date.now()-3*3600e3);
/* minuto do jogo em tempo real: a partir do início de cada parte (FotMob) ou do último minuto conhecido */
function liveClock(x){const L=x?.live;if(!L)return '';const t=String(L.liveTime||'').trim(),now=Date.now()/1000,H=L.halfs||{};
  if(/^(HT|Int|Interv|PEN|Pen|AET|FT)/i.test(t))return /^HT|^Int/i.test(t)?'Intervalo':t;
  const mm=t.match(/(\d+)/),base=mm?+mm[1]:0,hk=Object.keys(H),cap=hk.length?(H.e2?120:H.e1?105:H.s2?90:45):(base<=45?45:base<=90?90:base<=105?105:120);
  const lg=String(L.liveLong||'').match(/^(\d+):(\d{2})/);
  if(lg&&x.updated){const el=(+lg[1])*60+(+lg[2])+Math.max(0,now-x.updated);const m=Math.floor(el/60)+1;return m>cap?`${cap}+${m-cap}'`:`${m}'`}
  if(mm&&x.updated){const m=base+Math.floor((now-x.updated)/60);return m>cap?`${cap}+${m-cap}'`:`${m}'`}
  return t}
function liveInfo(f){
  const x=D['match-extra']?.matches?.[String(f.id)];
  const now=Date.now()/1000;
  if(x?.live?.started&&!x.live.finished)return {live:true,min:liveClock(x)||x.live.liveTime||'',score:x.live.teams};
  if(!finished(f)&&f.date<=now&&now-f.date<2.4*3600)return {live:true,min:'',score:null};
  return {live:false};
}
function scoreOf(f){
  const li=liveInfo(f);
  if(li.live&&li.score&&li.score.length===2){const h=li.score.find(t=>t.id==f.home?.id)?.score??li.score[0].score,a=li.score.find(t=>t.id==f.away?.id)?.score??li.score[1].score;return [h,a]}
  return [f.goals?.home,f.goals?.away];
}
function resultOf(f){const [h,a]=scoreOf(f);if(h==null||a==null)return null;const gf=isHome(f)?h:a,ga=isHome(f)?a:h;return gf>ga?'W':gf<ga?'L':'D'}
const nextMatch=()=>IDX.fx.find(f=>!finished(f)&&(f.date*1000>Date.now()-2.4*3600e3));
const lastMatch=()=>[...IDX.fx].reverse().find(f=>finished(f));
const liveMatch=()=>IDX.fx.find(f=>liveInfo(f).live);

/* ---- posições ---- */
function posGroup(v){const x=norm(v);if(/^gk|goal|guarda/.test(x))return 'GR';if(/^df|^d$|back|defen|defesa/.test(x))return 'DEF';if(/^mf|^m$|mid|medio/.test(x))return 'MED';return 'AV'}
const POS_L={GR:'Guarda-redes',DEF:'Defesa',MED:'Médio',AV:'Avançado'};
const POS_PL={GR:'Guarda-redes',DEF:'Defesas',MED:'Médios',AV:'Avançados'};
const pAge=dob=>{if(!dob)return null;const d=new Date(dob),n=new Date();let a=n.getFullYear()-d.getFullYear();if(n<new Date(n.getFullYear(),d.getMonth(),d.getDate()))a--;return a};
const NAT={Portugal:'Portugal',Brazil:'Brasil',Spain:'Espanha',Uruguay:'Uruguai',Greece:'Grécia',Belgium:'Bélgica',Denmark:'Dinamarca',Sweden:'Suécia',Mozambique:'Moçambique','Ivory Coast':'Costa do Marfim',"Cote d'Ivoire":'Costa do Marfim',Senegal:'Senegal',Australia:'Austrália',Italy:'Itália',Colombia:'Colômbia',England:'Inglaterra',Morocco:'Marrocos',Argentina:'Argentina',Netherlands:'Países Baixos',Germany:'Alemanha',France:'França',Japan:'Japão',Georgia:'Geórgia','Guinea-Bissau':'Guiné-Bissau','Cape Verde':'Cabo Verde',Angola:'Angola',Mali:'Mali',Ghana:'Gana',Nigeria:'Nigéria',Algeria:'Argélia',Poland:'Polónia',Croatia:'Croácia',Serbia:'Sérvia',Norway:'Noruega',Switzerland:'Suíça',Austria:'Áustria',Mexico:'México',USA:'EUA',Canada:'Canadá',Venezuela:'Venezuela',Chile:'Chile',Paraguay:'Paraguai',Peru:'Peru',Ecuador:'Equador'};
const natPT=v=>NAT[v]||v||'—';
const playerHref=p=>'#/jogador/'+p.fotmob_id;
const photoAction=p=>{const x=D['player-action']?.players?.[String(p?.fotmob_id)];return x&&x.source==='manual'?x.image:''};
const photoHD=fid=>{const h=D['player-photos']?.players?.[String(fid)];return h?`../assets/players-hd/${fid}.webp?v=${h.v}`:`https://images.fotmob.com/image_resources/playerimages/${fid}.png`};
const photoSm=p=>p?.fotmob_id?`https://images.fotmob.com/image_resources/playerimages/${p.fotmob_id}.png`:(p?.photo||'');
const photoLo=p=>p?.fotmob_id?photoHD(p.fotmob_id):(p?.photo||'');
const photo=p=>(p&&IDX.market?.[String(p.fotmob_id)]?.portrait)||photoLo(p);

/* ---- router ---- */
const ROUTES={};
function route(name,fn){ROUTES[name]=fn}
function go(h){if(location.hash!==h)location.hash=h;else render()}
/* histórico interno: voltar regressa sempre ao ecrã de onde se veio */
const curHash=()=>'#/'+(location.hash.replace(/^#\/?/,'')||'inicio');
const NAV=[curHash()],NAV_SCROLL={};let NAV_BACK=false;
const TOP_TABS=['inicio','jogos','clube','classificacao','noticias','stats','fan','modalidades','tv','estadio','bilhetes','bilhete','definicoes','fontes','mercado'];
const NAV_LBL={inicio:'Início',jogos:'Jogos',clube:'Plantel',classificacao:'Tabelas',noticias:'Notícias',stats:'Estatísticas',fan:'Fan Zone',modalidades:'Modalidades',tv:'TV',estadio:'Estádio',bilhetes:'Bilheteira',bilhete:'O Meu Bilhete',mercado:'Mercado',treinador:'Treinador',jogo:'Jogo',jogador:'Jogador',definicoes:'Definições',fontes:'Fontes'};
window.addEventListener('hashchange',e=>{const h=curHash();
  const old='#/'+((e.oldURL||'').split('#')[1]||'/inicio').replace(/^\/?/,'');
  if(NAV.length>1&&NAV[NAV.length-2]===h){NAV.pop();NAV_BACK=true}else{NAV_SCROLL[old]=window.scrollY;NAV.push(h);NAV_BACK=false}},true);
function goBack(fb){if(NAV.length>1){history.back()}else{NAV.length=0;NAV.push(fb);location.hash=fb}return false}
function backLink(fb){const prev=NAV.length>1?NAV[NAV.length-2]:fb;const n=prev.replace(/^#\/?/,'').split('/')[0]||'inicio';
  return `<a href="${fb}" class="link" onclick="return goBack('${fb}')">${fi('arrow-small-left')} ${NAV_LBL[n]||'Voltar'}</a>`}
function originTab(){for(let i=NAV.length-1;i>=0;i--){const n=NAV[i].replace(/^#\/?/,'').split('/')[0]||'inicio';if(TOP_TABS.includes(n))return n}return null}
let CUR='';
/* imagens só carregam quando se aproximam do ecrã (as que já indicam loading mantêm-se) */
const lazyImgs=s=>s.replace(/<img(?![^>]*\bloading=)/g,'<img loading="lazy" decoding="async"')
  // fundos em CSS (cartões de notícias e vídeos): passam para data-bg e só carregam perto do ecrã
  .replace(/style="([^"]*?)background-image:url\('([^']+)'\);?([^"]*)"/g,(m,a,u,b)=>BG_SEEN.has(u)?m:`style="${a}${b}" data-bg="${u}"`);
const BG_SEEN=new Set();let BG_IO=null;
function lazyBgs(root){const els=root.querySelectorAll('[data-bg]');if(!els.length)return;
  const show=el=>{const u=el.dataset.bg;if(!u)return;el.style.backgroundImage=`url('${u}')`;BG_SEEN.add(u);el.removeAttribute('data-bg')};
  if(!('IntersectionObserver' in window)){els.forEach(show);return}
  BG_IO=BG_IO||new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){BG_IO.unobserve(en.target);show(en.target)}}),{rootMargin:'300px 400px'});
  els.forEach(el=>BG_IO.observe(el))}
function render(soft){
  const h=location.hash.replace(/^#\/?/,'')||'inicio';
  const [name,...args]=h.split('/');
  const fn=ROUTES[name]||ROUTES.inicio;
  const tab=TOP_TABS.includes(name)?name:(originTab()||{jogo:'jogos',jogador:'clube',mercado:'clube',treinador:'clube'}[name]||name);
  $('#dockMore')?.classList.toggle('on',!['inicio','jogos','clube','classificacao','noticias','stats'].includes(tab));
  $$('.dock a').forEach(a=>a.classList.toggle('on',a.dataset.tab===tab));
  const v=$('#view');
  const first=CUR==null,same=CUR===h;CUR=h;
  const back=NAV_BACK;NAV_BACK=false;const doIt=()=>{const html=lazyImgs(fn(...args.map(decodeURIComponent))||'');if(soft&&same&&window.Idiomorph){try{Idiomorph.morph(v,html,{morphStyle:'innerHTML'})}catch(e){v.innerHTML=html}}else v.innerHTML=html;afterRender(v);if(!same){const y=back?(NAV_SCROLL['#/'+h]||0):0;window.scrollTo({top:y,behavior:'instant'});if(back&&y)setTimeout(()=>window.scrollTo({top:y,behavior:'instant'}),80)}};
  const anim=!first&&!same&&!soft&&!document.body.classList.contains('calm');
  if(anim&&document.startViewTransition)document.startViewTransition(doIt);
  else{doIt();if(anim){v.classList.remove('enter');void v.offsetWidth;v.classList.add('enter')}}
}
const AFTER=[];
function afterRender(v){try{lazyBgs(v)}catch(e){}while(AFTER.length){try{AFTER.shift()(v)}catch(e){console.error(e)}}}
const after=fn=>AFTER.push(fn);
window.addEventListener('hashchange',()=>render());

/* ---- toasts e notificações ---- */
function toast(html,cls='',ms=4500){const t=document.createElement('div');t.className='toast '+cls;t.innerHTML=html;$('#toasts').appendChild(t);setTimeout(()=>{t.style.transition='.4s';t.style.opacity='0';t.style.transform='translateY(-10px)';setTimeout(()=>t.remove(),400)},ms)}
const PUSH_API='https://lions-den-zerozero-proxy.lionsdenscp.workers.dev/push/';
const b64uToBytes=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
const isIOSDev=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
function alertsOn(){return !!LS.get('push',false)||!!LS.get('alerts',false)}
async function pushSubscribe(){
  const reg=await navigator.serviceWorker.ready;
  const {publicKey}=await (await fetch(PUSH_API+'key',{cache:'no-store'})).json();
  let sub=await reg.pushManager.getSubscription();
  if(sub&&LS.get('pushKey','')!==publicKey){try{await sub.unsubscribe()}catch{}sub=null}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uToBytes(publicKey)});
  const r=await fetch(PUSH_API+'subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subscription:sub.toJSON(),prefs:{goals:true,match:true}})});
  if(!r.ok)throw new Error('subscribe '+r.status);
  LS.set('pushKey',publicKey);LS.set('push',true);
}
async function enableAlerts(){
  if(alertsOn()){ // desligar
    try{const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();
      if(sub){fetch(PUSH_API+'unsubscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})}).catch(()=>{});await sub.unsubscribe()}}catch{}
    LS.set('push',false);LS.set('alerts',false);toast('<b>Notificações desligadas</b>');render();return;
  }
  if(isIOSDev()&&!isStandalone()){toast('<b>No iPhone, instala primeiro a app</b><span class="mut">Partilhar → Adicionar ao ecrã principal. Depois ativa as notificações dentro da app.</span>','',9000);return}
  if(!('Notification' in window)){toast('<b>Este navegador não suporta notificações.</b>');return}
  const p=await Notification.requestPermission();
  if(p!=='granted'){LS.set('alerts',false);toast('<b>Notificações bloqueadas no navegador.</b><span class="mut">Autoriza-as nas definições do site.</span>');render();return}
  LS.set('alerts',true);
  if('serviceWorker' in navigator&&'PushManager' in window){
    try{await pushSubscribe();toast('<b>Notificações ativas</b><span class="mut">Golos, início e final dos jogos — mesmo com a app fechada</span>')}
    catch(e){toast('<b>Alertas ativos com a app aberta</b><span class="mut">Não foi possível ativar as notificações com a app fechada neste navegador.</span>')}
  }else toast('<b>Alertas de golo ativos</b><span class="mut">enquanto a app estiver aberta</span>');
  render();
}
// mantém a subscrição válida (o navegador pode renová-la) — uma vez por dia
setTimeout(async()=>{try{if(alertsOn()&&'PushManager' in window&&Notification.permission==='granted'&&(!LS.get('push',false)||Date.now()-LS.get('pushAt',0)>864e5)){await pushSubscribe();LS.set('pushAt',Date.now())}}catch{}},8000);
function notifyGoal(f,scorerSide,h,a){
  const t=`${f.home?.name} ${h}–${a} ${f.away?.name}`;const ours=(scorerSide==='home')===isHome(f);
  toast(`<span style="font-size:26px">${fi(ours?'lion':'football')}</span><div><b>${ours?'GOLO DO SPORTING!':'Golo'}</b><div class="sub">${esc(t)}</div></div>`,'goal',8000);
  if(ours)vibrate([120,60,120,60,300]);
  if(LS.get('alerts',false)&&!LS.get('push',false)&&Notification.permission==='granted'){try{new Notification(ours?'GOLO DO SPORTING!':'Golo',{body:t,icon:NB+'logo.svg',tag:'goal-'+f.id})}catch{}}
}

/* ---- polling ao vivo ---- */
let LAST_SCORES={};
function snapshotScores(){const m={};IDX.fx.forEach(f=>{if(liveInfo(f).live||Math.abs(f.date*1000-Date.now())<6*3600e3)m[f.id]=scoreOf(f).join('-')});return m}
let LAST_POLL=0,POLL_T=null;
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-LAST_POLL>60000)poll()});
/* atualização automática da app: ao voltar à app (e a cada 10 min) vê se há versão nova publicada e recarrega,
   para não ser preciso fechar e abrir a app depois de cada atualização */
const APP_V=(document.querySelector('script[src*="app.min.js"]')?.src.match(/[?&]v=([a-f0-9]+)/)||[])[1]||'';
let VCHECK=0;
async function checkAppVersion(){if(!APP_V||Date.now()-VCHECK<20000)return;VCHECK=Date.now();
  try{const h=await fetch(location.pathname.replace(/[^/]*$/,'')+'?_v='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'');
    const v=(h.match(/app\.min\.js\?v=([a-f0-9]+)/)||[])[1];
    if(v&&v!==APP_V){const busy=document.querySelector('.sheet-wrap.open')||/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||'');
      // nunca recarregar à frente do utilizador (piscava ao abrir): recarrega quando a app sai do ecrã,
      // ou já, se ainda estiver nos primeiros instantes do arranque
      if(!busy&&performance.now()<1500)location.reload();
      else if(!UPD_ARMED){UPD_ARMED=true;document.addEventListener('visibilitychange',()=>{if(document.hidden)location.reload()})}}}catch{}}
let UPD_ARMED=false;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkAppVersion()});
setInterval(()=>{if(!document.hidden)checkAppVersion()},600000);
async function poll(){
  clearTimeout(POLL_T);LAST_POLL=Date.now();
  const live=liveMatch();
  const changed=await loadAll(live?['fixtures','match-extra','match-details']:['fixtures','match-extra','news','mercado']);
  const now=snapshotScores();
  Object.entries(now).forEach(([id,sc])=>{const prev=LAST_SCORES[id];if(prev&&prev!==sc){const f=IDX.fx.find(x=>String(x.id)===id);const [ph,pa]=prev.split('-').map(Number),[h,a]=sc.split('-').map(Number);if(f&&(h>ph||a>pa))notifyGoal(f,h>ph?'home':'away',h,a)}});
  LAST_SCORES=now;updateLivePill();
  const name=(location.hash.replace(/^#\/?/,'')||'inicio').split('/')[0];
  if(changed&&['inicio','jogos','jogo','noticias'].includes(name))softRender();
  POLL_T=setTimeout(poll,liveMatch()?45000:300000);
}
/* direto a sério: durante o jogo vai buscar o resultado/minuto/eventos ao Worker (FotMob) a cada 20 s,
   sem esperar que os dados passem pelo deploy do site */
const LIVE_API='https://lions-den-zerozero-proxy.lionsdenscp.workers.dev/fm?id=';let LIVE_T=null,LIVE_SIG='';
async function livePoll(){clearTimeout(LIVE_T);const f=liveMatch();if(!f){LIVE_T=setTimeout(livePoll,60000);return}
  if(!document.hidden){try{const r=await fetch(LIVE_API+f.id,{cache:'no-store'});if(r.ok){const d=await r.json();if(d?.live){
    const M=(D['match-extra']=D['match-extra']||{matches:{}}).matches=(D['match-extra'].matches||{});const id=String(f.id);
    const before=snapshotScores()[id];M[id]={...(M[id]||{}),live:{...(M[id]?.live||{}),...d.live},updated:d.updated,...(d.momentum?.length?{momentum:d.momentum}:{}),...(d.shots?.length?{shots:d.shots}:{}),...(d.homeTeamId?{homeTeamId:d.homeTeamId,awayTeamId:d.awayTeamId}:{})};
    if(d.det){const old=IDX.det[id]||{};const nd={...old,...d.det};if(!(d.det.lineups?.home?.players||[]).length&&old.lineups)nd.lineups=old.lineups;if(!(d.det.statistics?.statistics?.[0]?.groups?.[0]?.statisticsItems||[]).length&&old.statistics)nd.statistics=old.statistics;if(!(d.incidents||[]).length&&old.incidents)nd.incidents=old.incidents;IDX.det[id]=nd;LIVE_DET[id]=nd}
    if(d.incidents?.length){const det=IDX.det[id]||(IDX.det[id]={match_id:id});const old=det.incidents?.incidents||[];if(d.incidents.length>=old.length)det.incidents={incidents:d.incidents};LIVE_INC[id]=d.incidents}
    const after=snapshotScores()[id];if(before&&after&&before!==after){const [ph,pa]=before.split('-').map(Number),[h,a]=after.split('-').map(Number);if(h>ph||a>pa)notifyGoal(f,h>ph?'home':'away',h,a);LAST_SCORES[id]=after}
    const sig=JSON.stringify([d.live.score,d.live.liveTime,d.live.finished,(d.incidents||[]).length,(d.det?.lineups?.home?.players||[]).length,(d.momentum||[]).length,(d.shots||[]).length]);updateLivePill();
    const name=(location.hash.replace(/^#\/?/,'')||'inicio').split('/')[0];if(sig!==LIVE_SIG&&['inicio','jogos','jogo'].includes(name))softRender();LIVE_SIG=sig}}}catch{}}
  LIVE_T=setTimeout(livePoll,20000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&liveMatch())livePoll()});
function updateLivePill(){const f=liveMatch(),p=$('#livePill');if(!f){p.classList.add('hidden');return}const [h,a]=scoreOf(f),li=liveInfo(f);p.classList.remove('hidden');p.href='#/jogo/'+f.id;$('#livePillTxt').textContent=`${li.min?li.min+' ':''}${clubInitial(f.home?.name)} ${h??0}-${a??0} ${clubInitial(f.away?.name)}`}
/* inicial do nome principal do clube (Roma → R, Sporting CP → S, FC Porto → P) */
const clubInitial=n=>{const w=String(n||'').split(/\s+/).filter(x=>x&&!/^(FC|AS|SC|CD|CF|SL|SS|AC|AFC|UD|GD|CS|RC|RCD|SD|US|SSC|OGC|VfB|VfL|1\.|Club|Clube)$/i.test(x));return ((w[0]||n||'?')[0]).toUpperCase()};
setInterval(()=>{try{if(!document.hidden){updateLivePill();document.querySelectorAll('[data-live-min]').forEach(e=>{const f=IDX.fx.find(z=>String(z.id)===e.dataset.liveMin);if(f){const li=liveInfo(f);if(li.live)e.textContent=(li.min||'AO VIVO')}})}}catch{}},15000);

/* número da camisola só com o contorno exterior (sem as linhas internas dos glifos sobrepostos) */
function bigNo(n){if(n==null||n==='')return '';const t=esc(String(n)),w=Math.round(String(n).length*118+24),id='bn'+Math.random().toString(36).slice(2,8);
  return `<svg class="big-no" viewBox="0 0 ${w} 200" width="${w}" height="200" aria-hidden="true"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="200"><rect width="${w}" height="200" fill="#fff"/><text x="${w-6}" y="172" text-anchor="end" fill="#000">${t}</text></mask></defs><text x="${w-6}" y="172" text-anchor="end" fill="none" stroke="rgba(29,242,160,.28)" stroke-width="3.2" stroke-linejoin="round" mask="url(#${id})">${t}</text></svg>`}
/* ---- folha (sheet) ---- */
function openSheet(html){const w=$('#sheetWrap');$('#sheet').innerHTML='<div class="grab"></div>'+html;$('#sheet').scrollTop=0;w.classList.add('open');w.setAttribute('aria-hidden','false')}
/* ---- Menus de seleção no estilo da app ----
   Qualquer <select> da app abre esta folha em vez do seletor nativo do sistema.
   O <select> continua a existir (valor, onchange, acessibilidade por teclado); só o toque é intercetado. */
let SEL_CUR=null;
function selClose(){const w=document.getElementById('pickWrap');if(w){w.classList.remove('open');w.setAttribute('aria-hidden','true')}SEL_CUR=null}
function selOpen(sel){
  if(!sel||sel.disabled)return;SEL_CUR=sel;
  let w=document.getElementById('pickWrap');
  if(!w){w=document.createElement('div');w.id='pickWrap';w.className='sheet-wrap pick-wrap';w.setAttribute('aria-hidden','true');
    w.innerHTML='<div class="sheet-bg"></div><section class="sheet pick" role="listbox"></section>';document.body.appendChild(w);
    w.querySelector('.sheet-bg').addEventListener('click',selClose);
    w.querySelector('.pick').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b||b.disabled||!SEL_CUR)return;const s=SEL_CUR,i=+b.dataset.i;selClose();
      if(s.selectedIndex!==i){s.selectedIndex=i;s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}vibrate&&vibrate(8)})}
  const lab=sel.getAttribute('aria-label')||'';let i=0,h=`<div class="grab"></div>${lab?`<div class="kick pick-t">${esc(lab)}</div>`:''}`;
  const opt=o=>{const k=i++,on=k===sel.selectedIndex;return `<button class="pick-opt${on?' on':''}" data-i="${k}" role="option" aria-selected="${on}" ${o.disabled?'disabled':''}><span>${esc(o.textContent.trim()||'—')}</span>${on?fi('check'):''}</button>`};
  for(const c of sel.children){if(c.tagName==='OPTGROUP'){h+=`<div class="pick-g">${esc(c.label)}</div>`;for(const o of c.children)h+=opt(o)}else h+=opt(c)}
  const p=w.querySelector('.pick');p.innerHTML=h;w.classList.add('open');w.setAttribute('aria-hidden','false');
  const on=p.querySelector('.pick-opt.on');p.scrollTop=0;if(on)on.scrollIntoView({block:'center'})}
// toque: o <select> tem pointer-events:none, por isso procura-se o que está debaixo do dedo
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#pickWrap'))return;
  for(const s of document.querySelectorAll('select')){const r=s.getBoundingClientRect();if(r.width&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom){e.preventDefault();e.stopPropagation();selOpen(s);return}}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SEL_CUR){selClose();return}
  if(e.target.tagName==='SELECT'&&(e.key==='Enter'||e.key===' '||(e.altKey&&e.key==='ArrowDown'))){e.preventDefault();selOpen(e.target)}},true);
function closeSheet(){const w=$('#sheetWrap');w.classList.remove('open');w.setAttribute('aria-hidden','true');const sh=$('#sheet');if(sh){sh.style.transform='';sh.style.transition='';sh.style.animation=''};const bg=w.querySelector('.sheet-bg');if(bg)bg.style.opacity=''}
/* arrastar para baixo para fechar a folha (telemóvel) */
(function(){const sh=$('#sheet');if(!sh)return;let y0=null,t0=0,dy=0,drag=false;
  const bg=()=>$('#sheetWrap .sheet-bg');
  sh.addEventListener('touchstart',e=>{if(innerWidth>=760)return;const onGrab=!!e.target.closest('.grab');if(sh.scrollTop>0&&!onGrab){y0=null;return}y0=e.touches[0].clientY;t0=Date.now();dy=0;drag=false},{passive:true});
  sh.addEventListener('touchmove',e=>{if(y0==null)return;const d=e.touches[0].clientY-y0;if(!drag){if(d<=4||sh.scrollTop>0){if(d<0)y0=null;return}drag=true;sh.style.transition='none';sh.style.animation='none'}
    dy=Math.max(0,d);e.preventDefault();sh.style.transform=`translateY(${dy}px)`;const b=bg();if(b)b.style.opacity=String(Math.max(.15,1-dy/450))},{passive:false});
  const end=()=>{if(y0==null)return;y0=null;if(!drag)return;drag=false;const v=dy/Math.max(1,Date.now()-t0);
    sh.style.transition='transform .28s cubic-bezier(.2,.8,.2,1)';
    if(dy>120||v>.55){sh.style.transform='translateY(110%)';const b=bg();if(b){b.style.transition='opacity .28s';b.style.opacity='0'}setTimeout(()=>{closeSheet();const b2=bg();if(b2)b2.style.transition=''},260)}
    else{sh.style.transform='';const b=bg();if(b)b.style.opacity=''}};
  sh.addEventListener('touchend',end);sh.addEventListener('touchcancel',end)})();
document.addEventListener('click',e=>{if(e.target.matches('[data-close]')){closeSheet();closePalette()}if(e.target.closest('#sheet a[href^="#"]'))setTimeout(closeSheet,10)});
const MENU_IC={
 mod:fi('basketball'),
 tab:fi('trophy'),
 mk:fi('arrows-repeat'),
 fan:fi('star'),
 news:fi('newspaper'),
 st:fi('court-sport'),
 cfg:fi('settings'),
 old:fi('rotate-left'),
 tv:fi('tv-retro'),
 tk:fi('ticket-alt'),
 tkm:fi('qrcode'),
 shop:fi('shopping-bag'),
 soc:fi('id-badge'),
 gb:fi('sofa'),
 src:fi('book-open-cover')
};
$('#menuBtn')?.addEventListener('click',()=>openSheet(`<div class="kick" style="margin-bottom:12px">Mais</div><div class="menu-grid">
 <a href="#/estadio">${MENU_IC.st}Estádio</a><a href="#/tv">${MENU_IC.tv}TV</a><a href="https://tickets.sporting.pt/pt" target="_blank" rel="noopener">${MENU_IC.tk}Bilheteira</a><a href="#/bilhete">${MENU_IC.tkm}O Meu Bilhete</a>
 <a href="#/noticias">${MENU_IC.news}Notícias</a><a href="#/mercado">${MENU_IC.mk}Mercado</a><a href="#/fan">${MENU_IC.fan}Fan Zone</a>
 <a href="https://lojaverde.sporting.pt" target="_blank" rel="noopener">${MENU_IC.shop}Loja Verde</a><a href="https://sportingnumminuto.pt/pt" target="_blank" rel="noopener">${MENU_IC.soc}Sócios</a><a href="https://gamebox.sporting.pt/estadio" target="_blank" rel="noopener">${MENU_IC.gb}Gamebox</a>
 <a href="#/fontes">${MENU_IC.src}Fontes</a><a href="#/definicoes">${MENU_IC.cfg}Definições</a></div>
 <div class="mut" style="font-size:11px;line-height:1.5;margin-top:16px;text-align:center">${DISCLAIMER}</div>`));

/* ---- paleta de comandos ---- */
let PAL_SEL=0,PAL_ITEMS=[];
function openPalette(){const p=$('#palette');p.classList.add('open');p.setAttribute('aria-hidden','false');const i=$('#palInput');i.value='';palSearch('');setTimeout(()=>i.focus(),30)}
function closePalette(){const p=$('#palette');p.classList.remove('open');p.setAttribute('aria-hidden','true')}
function palSearch(q){
  const n=norm(q.trim());const res=[];
  const screens=[['Início','#/inicio'],['Jogos','#/jogos'],['Plantel','#/clube'],['Mercado','#/mercado'],['Estatísticas','#/stats'],['Classificações','#/classificacao'],['Fan Zone','#/fan'],['Estádio','#/estadio'],['Modalidades','#/modalidades'],['Notícias','#/noticias'],['Definições','#/definicoes']];
  screens.filter(s=>!n||norm(s[0]).includes(n)).slice(0,n?4:6).forEach(s=>res.push({g:'Ecrãs',h:s[1],t:s[0]}));
  if(n){
    IDX.squad.filter(p=>norm(p.name).includes(n)).slice(0,6).forEach(p=>res.push({g:'Jogadores',h:playerHref(p),t:p.name,img:photo(p),s:POS_L[posGroup(p.position)]}));
    IDX.fx.filter(f=>norm(opp(f)?.name).includes(n)).slice(-6).reverse().forEach(f=>{const [h,a]=scoreOf(f);res.push({g:'Jogos',h:'#/jogo/'+f.id,t:`${f.home?.name} ${h!=null?h+'–'+a:'vs'} ${f.away?.name}`,s:dShort(f.date)+' · '+compLabel(f.competition?.name)})});
    (D.news?.items||[]).filter(x=>norm(x.title).includes(n)).slice(0,5).forEach(x=>res.push({g:'Notícias',h:x.url,ext:1,t:x.title,s:x.source}));
  }
  PAL_ITEMS=res;PAL_SEL=0;let g='';
  $('#palRes').innerHTML=res.length?res.map((r,i)=>(r.g!==g?`<div class="grp">${g=r.g}</div>`:'')+`<a href="${esc(r.h)}" ${r.ext?'target="_blank" rel="noopener"':''} class="${i===0?'sel':''}" data-i="${i}">${r.img?`<img src="${esc(r.img)}" alt="">`:''}<div><div>${esc(r.t)}</div>${r.s?`<small class="mut">${esc(r.s)}</small>`:''}</div></a>`).join(''):'<div class="empty">Sem resultados.</div>';
}
$('#searchBtn').addEventListener('click',openPalette);
$('#palInput').addEventListener('input',e=>palSearch(e.target.value));
$('#palRes').addEventListener('click',e=>{if(e.target.closest('a'))setTimeout(closePalette,10)});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPalette()}
  if(e.key==='Escape'){closePalette();closeSheet()}
  if($('#palette').classList.contains('open')&&['ArrowDown','ArrowUp','Enter'].includes(e.key)){
    e.preventDefault();const as=$$('#palRes a');if(!as.length)return;
    if(e.key==='Enter'){as[PAL_SEL]?.click();return}
    PAL_SEL=(PAL_SEL+(e.key==='ArrowDown'?1:-1)+as.length)%as.length;as.forEach((a,i)=>a.classList.toggle('sel',i===PAL_SEL));as[PAL_SEL].scrollIntoView({block:'nearest'});
  }
});
/* ---- Início ---- */
const IC={
 pin:fi('marker'),
 tv:fi('tv-retro'),
 cal:fi('calendar'),
 whistle:fi('whistle'),
 play:fi('play')
};
function heroMatch(f,label){
  if(!f)return '<section class="panel hero"><div class="empty">Sem jogos agendados.</div></section>';
  const li=liveInfo(f),[h,a]=scoreOf(f),done=finished(f)&&!li.live;
  let mid;
  if(li.live)mid=`<div class="score num">${h??0}<span class="sep">:</span>${a??0}</div><div class="minute"><span class="dot"></span><span data-live-min="${f.id}">${esc(li.min||'AO VIVO')}</span></div>`;
  else if(done)mid=`<div class="score num">${h}<span class="sep">:</span>${a}</div><div class="mut" style="font-size:11px;margin-top:6px">FINAL</div>`;
  else mid=`<div class="mono" style="font-size:26px;font-weight:700">${hhmm(f.date)}</div><div class="mut" style="font-size:11px;margin-top:4px">${dShort(f.date)}</div>`;
  const tv=f.transmission||null;
  return `<a href="#/jogo/${f.id}" class="panel hero hover nm-hero" style="display:block">
   <div class="hero-top"><span class="kick neon">${esc(label)}</span><span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${compBadge(f.competition?.name)}${roundBadge(f)}</span></div>
   <div class="vs"><div class="t">${crest(f.home,'xl')}<span>${esc(f.home?.name)}</span>${li.live||done?heroEvents(f,true):''}</div><div class="mid">${mid}</div><div class="t">${crest(f.away,'xl')}<span>${esc(f.away?.name)}</span>${li.live||done?heroEvents(f,false):''}</div></div>
   ${!done&&!li.live?`<div class="count" data-count="${f.date}"></div>`:''}
   ${li.live?heroStats(f):''}
   <div class="hero-meta" style="margin-top:14px">${f.venue?.name?`<span>${IC.pin}${esc(f.venue.name)}</span>`:''}${tv?`<span>${IC.tv}${esc(tv)}</span>`:''}</div>
  </a>`;
}
/* marcadores e expulsões por baixo de cada emblema (cartão da Início) */
function heroEvents(f,home){const inc=(IDX.det[String(f.id)]?.incidents?.incidents||[]).filter(i=>!!i.isHome===home).sort((a,b)=>(+a.time||0)-(+b.time||0));
  const og=g=>!!(g.ownGoal||g.isOwnGoal||/own|autogolo/i.test(g.description||''));
  const rows=inc.filter(i=>i.incidentType==='goal'||(i.incidentType==='card'&&/red|second/.test(i.cardType||''))).map(i=>{const n=esc(shortName(i.player?.name||i.description||''));
    return i.incidentType==='goal'?`<div class="he">${fi('football')}<span>${n}</span><em>${esc(i.time)}'${og(i)?' <b class="sc-ag">AG</b>':''}${i.penalty?' (g.p.)':''}</em></div>`:`<div class="he red"><i class="rc"></i><span>${n}</span><em>${esc(i.time)}'</em></div>`});
  return rows.length?`<div class="hero-ev">${rows.join('')}</div>`:''}
/* estatísticas principais no cartão do jogo em direto (início) */
function heroStats(f){const det=IDX.det[String(f.id)];if(!det)return '';const hs=isHome(f);let out='';
  for(const [name,pt] of [['Ball possession','Posse de bola'],['Expected goals (xG)','xG'],['Total shots','Remates'],['Shots on target','À baliza'],['Corners','Cantos']]){
    const it=statItem(det,name);if(!it)continue;const h=numOf(it.home),a=numOf(it.away);if(h==null&&a==null)continue;const tot=(h||0)+(a||0)||1;
    out+=`<div class="sbar hs"><div class="top"><b class="${h>a?'win':''}">${esc(it.home)}${name==='Ball possession'?'%':''}</b><span>${pt}</span><b class="${a>h?'win':''}">${esc(it.away)}${name==='Ball possession'?'%':''}</b></div><div class="bars"><i class="${hs?'us':''}" style="width:${(h||0)/tot*100}%"></i><i class="${!hs?'us':''}" style="width:${(a||0)/tot*100}%"></i></div></div>`}
  return out?`<div class="hero-stats">${out}</div>`:''}
function venuePhoto(f){const n=norm(f.venue?.name||'');const map=[['alvalade','../assets/estadio1.webp?v=4'],['municipal de braga','https://commons.wikimedia.org/wiki/Special:FilePath/Estadio%20Municipal%20de%20Braga.jpg'],['bollaert','https://commons.wikimedia.org/wiki/Special:FilePath/Stade%20Bollaert-Delelis.jpg'],['dragao','https://commons.wikimedia.org/wiki/Special:FilePath/Est%C3%A1dio%20do%20Drag%C3%A3o.jpg'],['da luz','https://commons.wikimedia.org/wiki/Special:FilePath/Est%C3%A1dio%20da%20Luz.jpg']];
  const hit=map.find(([k])=>n.includes(k));return hit?hit[1]:(isHome(f)?'../assets/estadio1.webp?v=4':'../assets/estadio3.webp')}
function tickCountdowns(){
  $$('[data-count]').forEach(el=>{const s=Math.max(0,Number(el.dataset.count)-Date.now()/1000);const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),x=Math.floor(s%60);
    el.innerHTML=[[d,'dias'],[h,'horas'],[m,'min'],[x,'seg']].map(([v,l])=>`<div><b>${String(v).padStart(2,'0')}</b><span>${l}</span></div>`).join('')});
}
setInterval(tickCountdowns,1000);
function officialDone(key='geral'){return IDX.fx.filter(f=>finished(f)&&compKey(f.competition?.name)&&(key==='geral'||compKey(f.competition?.name)===key))}
function formStrip(n=6){return '<div class="form">'+officialDone().slice(-n).map(f=>`<i class="${resultOf(f)}" title="${esc(opp(f)?.name)}">${{W:'V',D:'E',L:'D'}[resultOf(f)]}</i>`).join('')+'</div>'}
function ligaRow(){const t=D.standings?.table||[];return t.find(r=>r.team?.id==SPORTING_ID||/sporting/i.test(r.team?.name||''))}
function newsCard(n){
  const ts=n.published?Date.parse(n.published)/1000:null;
  return `<a class="panel hover news" href="${esc(n.url)}" target="_blank" rel="noopener"><div class="img${n.image?'':' noimg'}" style="background-image:url('${esc(n.image||'')}')"><span class="badge b-neon src">${esc(n.source||'')}</span></div><div class="tt">${esc(n.title)}<small>${ts?ago(ts):''}</small></div></a>`;
}
// Conferência de imprensa / antevisão do treinador (YouTube oficial), da publicação (ou direto) até ao apito inicial
const PRESS_STOP=new Set(['sporting','clube','club','futebol','football','calcio','sad','fc','cf','sc','cs','cd','ud','ac','as','afc','sk','fk','sv','vfb','ssc','rc','ogc']);
function pressVideo(f){
  if(!f||finished(f))return null;const now=Date.now()/1000;if(now>=f.date)return null;
  const o=opp(f);const toks=norm(o?.name).split(/[^a-z0-9]+/).filter(t=>t.length>=3&&!PRESS_STOP.has(t));if(!toks.length)return null;
  const vs=(D.youtube?.items||[]).filter(v=>{const t=norm(v.title);if(!/antevis|conferencia de imprensa|flash.*antes|lancamento/.test(t))return false;if(/pos-jogo|pos jogo|reacao/.test(t))return false;
    if(!toks.some(k=>t.includes(k)))return false;const ts=v.published_ts||v.first_seen||0;return v.live||(ts>=f.date-3*86400&&ts<=f.date)});
  return vs.sort((a,b)=>(b.live?1:0)-(a.live?1:0)||(b.published_ts||b.first_seen||0)-(a.published_ts||a.first_seen||0))[0]||null;
}
function pressCard(f){const v=pressVideo(f);if(!v)return '';const th=v.thumbnail&&!/hqdefault/.test(v.thumbnail)?v.thumbnail:`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  return `<div class="panel press-card"><div class="vwrap vthumb" onclick="playYT(this,'${esc(v.id)}')" style="background-image:url('${esc(th)}')">${v.live?'<span class="badge press-live">● AO VIVO</span>':''}<span class="btn" style="width:60px;height:60px;border-radius:50%;padding:0">${IC.play}</span></div><div class="pad" style="padding:11px 16px;display:flex;justify-content:space-between;gap:10px;align-items:center"><div><div class="kick ${v.live?'':'neon'}" style="${v.live?'color:#ff5d6c':''}">${v.live?'Conferência de imprensa · em direto':'Conferência de imprensa'}</div><div style="font-size:13px;font-weight:600;margin-top:3px">${esc(v.title)}</div></div><a class="link" href="${esc(v.url)}" target="_blank" rel="noopener" style="white-space:nowrap">YouTube</a></div></div>`}
route('inicio',()=>{
  const live=liveMatch(),nx=nextMatch(),ls=lastMatch();
  const top=live||nx;
  const lr=ligaRow(),done=officialDone();
  const w=done.filter(f=>resultOf(f)==='W').length,gf=done.reduce((s,f)=>s+(isHome(f)?f.goals.home:f.goals.away),0);
  const news=(D.news?.items||[]).filter(n=>!/modalidade|futsal|andebol|h[óo]quei|voleibol|basquetebol|feminino/i.test((n.category||'')+' '+n.title)).slice(0,10);
  const mod=modUpcoming(5);
  const vid=ls&&(D['match-videos']?.videos||[]).find(v=>String(v.match_id)===String(ls.id));
  const pred=nx?LS.get('pred.'+nx.id,null):null;
  after(tickCountdowns);
  return `
  <div><div class="kick">${greeting()}</div><div class="h1">Sporting <span style="color:var(--neon)">CP</span></div><div class="sub">Época ${esc(D.fixtures?.season||'2026/27')} · tudo sobre o leão, em tempo real.</div></div>
  <div class="cols">
   <div class="sec">${heroMatch(top,live?'Ao vivo':'Próximo jogo')}
    ${nx&&!pred&&!live?`<a href="#/fan" class="panel hover pad" style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px"><div><div class="kick neon">Fan Zone</div><div style="font-weight:600;margin-top:4px">Qual é o teu palpite para ${esc(opp(nx)?.name)}?</div></div><span class="btn sm">Prever</span></a>`:''}
    ${pred&&nx?`<div class="panel pad" style="margin-top:10px;display:flex;justify-content:space-between;align-items:center"><div><div class="kick">O teu palpite</div><div class="num" style="font-size:22px;font-weight:700;margin-top:2px">${esc(nx.home?.name)} ${pred.h}–${pred.a} ${esc(nx.away?.name)}</div></div><a class="link" href="#/fan">Editar</a></div>`:''}
   </div>
   <div class="sec">
    <div class="grid2">
     <div class="panel kpi neon"><span>Liga Portugal</span><b class="num">${lr?lr.position+'.º':'—'}</b><small>${lr?lr.points+' pts · '+lr.playedGames+' jogos':''}</small></div>
     <div class="panel kpi"><span>Vitórias</span><b class="num">${done.length?Math.round(w/done.length*100)+'%':'—'}</b><small>${w} em ${done.length} jogos oficiais</small></div>
     <div class="panel kpi"><span>Golos / jogo</span><b class="num">${done.length?fmt1(gf/done.length):'—'}</b><small>${gf} marcados</small></div>
     <div class="panel kpi"><span>Forma</span><div style="margin-top:8px">${formStrip(5)}</div></div>
    </div>
    ${ls&&ls!==top?`<div class="sec-h" style="margin-top:18px"><span class="kick">Último resultado</span><a class="link" href="#/jogo/${ls.id}">Match Center</a></div>${matchRowCard(ls)}`:''}
   </div>
  </div>
  ${vid?`<section class="sec"><div class="sec-h"><span class="kick">Resumo do último jogo</span></div><a class="panel hover" href="${esc(vid.url)}" target="_blank" rel="noopener" style="display:block;position:relative;aspect-ratio:16/8;background:#000;overflow:hidden;isolation:isolate"><img src="${esc(vid.thumbnail)}" alt="" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit"><div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(3,9,7,.9),transparent 60%)"></div><span class="btn" style="position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);width:62px;height:62px;border-radius:50%;padding:0">${IC.play}</span><div style="position:absolute;left:16px;right:16px;bottom:14px;font-weight:600">${esc(vid.title)}</div></a></section>`:''}
  <section class="sec"><div class="sec-h"><span class="kick">Notícias</span><a class="link" href="#/noticias">Ver todas</a></div><div class="rail">${news.map(newsCard).join('')||'<div class="empty">Sem notícias.</div>'}</div></section>
  ${mod.length?`<section class="sec"><div class="sec-h"><span class="kick">Modalidades · próximos jogos</span><a class="link" href="#/modalidades">Ver tudo</a></div><div class="panel">${mod.map(modRow).join('')}</div></section>`:''}
`;
});
function greeting(){const h=new Date().getHours();return h<6?'Boa noite, leão':h<13?'Bom dia, leão':h<20?'Boa tarde, leão':'Boa noite, leão'}

/* ---- Jogos ---- */
function matchRowCard(f){return `<div class="panel">${matchRow(f)}</div>`}
function matchRow(f){
  const [h,a]=scoreOf(f),r=resultOf(f),li=liveInfo(f),d=tsDate(f.date);
  const col={W:'var(--neon)',D:'var(--gold)',L:'var(--red)'}[r]||'transparent';
  const hs=isHome(f),sc=(v,us)=>`<span style="${us&&r==='W'?'color:var(--neon)':''}">${v??''}</span>`;
  return `<a class="mrow" href="#/jogo/${f.id}"><div class="d"><b>${d.getDate()}</b>${MONTHS[d.getMonth()]} · ${li.live?'<span style="color:#ff8d98">LIVE</span>':hhmm(f.date)}</div>
   <div class="tms"><div class="tm ${hs?'us':''}">${crest(f.home,'xs')}${esc(f.home?.name)}</div><div class="tm ${!hs?'us':''}">${crest(f.away,'xs')}${esc(f.away?.name)}</div><div style="margin-top:2px;display:flex;gap:6px;flex-wrap:wrap">${compBadge(f.competition?.name)}${roundBadge(f)}</div></div>
   <div style="display:flex;gap:10px;align-items:stretch">${h!=null?`<div class="sc">${sc(h,hs)}${sc(a,!hs)}</div>`:'<div class="sc mut" style="justify-content:center;font-size:12px">vs</div>'}<span class="res" style="background:${col}"></span></div></a>`;
}
route('jogos',()=>{
  const tab=LS.get('jogosTab','prox'),cf=LS.get('jogosComp','all'),view=LS.get('jogosView','lista');
  let list=IDX.fx.filter(f=>tab==='prox'?!finished(f)||liveInfo(f).live:finished(f));
  const comps=[...new Set(IDX.fx.map(f=>compKey(f.competition?.name)||'amigaveis'))];
  if(cf!=='all')list=list.filter(f=>(compKey(f.competition?.name)||'amigaveis')===cf);
  if(tab==='res')list=list.reverse();
  let m='',out='';
  list.forEach(f=>{const d=tsDate(f.date),k=MONTHS_L[d.getMonth()]+' '+d.getFullYear();if(k!==m){out+=(m?'</div>':'')+`<div class="month">${k}</div><div class="panel">`;m=k}out+=`<div class="row-line">${matchRow(f)}</div>`});
  if(m)out+='</div>';
  const done=officialDone(),W=done.filter(f=>resultOf(f)==='W').length,E=done.filter(f=>resultOf(f)==='D').length,L=done.length-W-E;
  return `<div class="sec-h"><div><div class="kick">Calendário</div><div class="h1">Jogos</div></div><button class="btn sm ghost" onclick="addAllCal()">${fi('calendar')} Adicionar todos</button></div>
  <div class="grid3 sec" style="margin-top:16px"><div class="panel kpi neon"><span>Vitórias</span><b class="num">${W}</b></div><div class="panel kpi"><span>Empates</span><b class="num" style="color:var(--gold)">${E}</b></div><div class="panel kpi"><span>Derrotas</span><b class="num" style="color:#ff8d98">${L}</b></div></div>
  <div class="vswitch sec" style="margin-top:16px"><div class="seg">${view==='cal'?`<button class="on">Calendário da época</button>`:`<button class="${tab==='prox'?'on':''}" onclick="LS.set('jogosTab','prox');render()">Próximos</button><button class="${tab==='res'?'on':''}" onclick="LS.set('jogosTab','res');render()">Resultados</button>`}</div>
   <div class="vtog"><button class="${view!=='cal'?'on':''}" title="Lista" aria-label="Lista" onclick="LS.set('jogosView','lista');render()">${fi('list')}</button><button class="${view==='cal'?'on':''}" title="Calendário" aria-label="Calendário" onclick="LS.set('jogosView','cal');render()">${fi('calendar')}</button></div></div>
  <div class="chips" style="margin-top:12px"><button class="chip ${cf==='all'?'on':''}" onclick="LS.set('jogosComp','all');render()">Todas</button>${comps.map(k=>`<button class="chip ${cf===k?'on':''}" onclick="LS.set('jogosComp','${k}');render()">${esc(COMP[k]||'Particulares')}</button>`).join('')}</div>
  ${view==='cal'?calView(cf):(out||'<div class="panel empty sec">Sem jogos nesta seleção.</div>')}`;
});

/* ---- Match Center ---- */
function statItem(det,name){
  const g=(det?.statistics?.statistics||[]).find(x=>x.period==='ALL')||(det?.statistics?.statistics||[])[0];if(!g)return null;
  for(const grp of g.groups||[])for(const it of grp.statisticsItems||[])if(norm(it.name)===norm(name)&&(it.home!=null||it.away!=null))return it;return null;
}
const numOf=v=>{const m=String(v??'').match(/-?\d+(?:\.\d+)?/);return m?parseFloat(m[0]):null};
const STAT_PT={'ball possession':'Posse de bola','expected goals (xg)':'Golos esperados (xG)','total shots':'Remates','shots on target':'Remates à baliza','big chances':'Grandes oportunidades','big chances missed':'Oportunidades falhadas','accurate passes':'Passes certos','corners':'Cantos','fouls committed':'Faltas','yellow cards':'Amarelos','red cards':'Vermelhos','offsides':'Foras de jogo','touches in opposition box':'Toques na área adversária','tackles':'Desarmes','interceptions':'Interceções','blocked shots':'Remates bloqueados','hit woodwork':'Bolas nos ferros','shots inside box':'Remates dentro da área','shots outside box':'Remates fora da área','xg on target (xgot)':'xG à baliza (xGOT)','duels won':'Duelos ganhos','saves':'Defesas','clearances':'Alívios'};
function statBars(det,f){
  const g=(det?.statistics?.statistics||[]).find(x=>x.period==='ALL')||(det?.statistics?.statistics||[])[0];
  if(!g)return '<div class="empty">Estatísticas ainda não disponíveis.</div>';
  const seen=new Set();let out='';const hs=isHome(f);
  for(const grp of g.groups||[])for(const it of grp.statisticsItems||[]){
    const k=norm(it.name);if(seen.has(k)||it.home==null||!STAT_PT[k])continue;seen.add(k);
    const h=numOf(it.home),a=numOf(it.away),tot=(h||0)+(a||0)||1;
    out+=`<div class="sbar"><div class="top"><b class="${hs&&h>a||!hs&&a>h?'':''}${(h>a)?' win':''}">${esc(it.home)}</b><span>${esc(STAT_PT[k])}</span><b class="${a>h?'win':''}">${esc(it.away)}</b></div><div class="bars"><i class="${hs?'us':''}" style="width:${h/tot*100}%"></i><i class="${!hs?'us':''}" style="width:${a/tot*100}%"></i></div></div>`;
  }
  return out||'<div class="empty">Estatísticas ainda não disponíveis.</div>';
}
function timeline(det,f){
  const inc=(det?.incidents?.incidents||[]).slice().sort((a,b)=>(+a.time||0)-(+b.time||0));
  if(!inc.length)return '<div class="empty">Sem eventos registados.</div>';
  return '<div class="tl">'+inc.map((i,n)=>{
    const t=i.incidentType,side=i.isHome?'l':'r';let who='',cls='';
    if(t==='goal'){cls='goal';who=`${fi('football')} <b>${esc(shortName(i.player?.name||i.description))}</b>${i.assist?`<small>assist. ${esc(shortName(i.assist.name||i.assist))}</small>`:''}`}
    else if(t==='card'){who=`<span class="card-${i.cardType==='red'?'r':'y'}"></span> ${esc(shortName(i.player?.name||i.description))}`}
    else if(t==='substitution'){const s=i.swap||[];who=`<span style="color:var(--neon)">▲</span> ${esc(shortName(s[0]?.name))}<small><span style="color:#ff8d98">▼</span> ${esc(shortName(s[1]?.name))}</small>`}
    else return '';
    const cell=`<div class="who ${side}">${who}</div>`;
    return `<div class="ev ${cls}" style="animation-delay:${Math.min(n*.03,.9)}s">${side==='l'?cell:'<div></div>'}<div class="min">${esc(i.time)}'</div>${side==='r'?cell:'<div></div>'}</div>`;
  }).join('')+'</div>';
}
function momentumChart(x,f,det){
  const data=x?.momentum||[];if(data.length<5)return '<div class="empty">Gráfico de momentum ainda não disponível para este jogo.</div>';
  const W=600,H=180,mid=H/2,maxM=Math.max(90,...data.map(d=>d.m));
  const X=m=>m/maxM*W,Y=v=>mid-v/100*(mid-8);
  let ptsH=`M0,${mid}`,ptsA=`M0,${mid}`;
  data.forEach(d=>{const y=Y(d.v);ptsH+=` L${X(d.m)},${Math.min(mid,y)}`;ptsA+=` L${X(d.m)},${Math.max(mid,y)}`});
  ptsH+=` L${W},${mid} Z`;ptsA+=` L${W},${mid} Z`;
  const hs=isHome(f),cH=hs?'url(#mg1)':'url(#mg2)',cA=hs?'url(#mg2)':'url(#mg1)';
  const goals=(det?.incidents?.incidents||[]).filter(i=>i.incidentType==='goal').map(i=>`<g transform="translate(${X(Math.min(+i.time||0,maxM))},${i.isHome?14:H-14})"><circle r="9" fill="#03140d" stroke="${(i.isHome===hs)?'#1df2a0':'#e8efeb'}" stroke-width="2"/><text y="4" text-anchor="middle" font-size="9" font-family="uicons-ld" fill="currentColor">&#xf6c0;</text></g>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="chart"><defs><linearGradient id="mg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1df2a0" stop-opacity=".9"/><stop offset="1" stop-color="#1df2a0" stop-opacity=".15"/></linearGradient><linearGradient id="mg2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c9d4cd" stop-opacity=".8"/><stop offset="1" stop-color="#c9d4cd" stop-opacity=".12"/></linearGradient></defs>
   ${[15,30,45,60,75,90].map(m=>`<line x1="${X(m)}" x2="${X(m)}" y1="0" y2="${H}" stroke="rgba(255,255,255,.06)"/><text x="${X(m)}" y="${mid-4}" fill="rgba(255,255,255,.25)" font-size="10" text-anchor="middle">${m}'</text>`).join('')}
   <line x1="0" x2="${W}" y1="${mid}" y2="${mid}" stroke="rgba(255,255,255,.18)"/>
   <path d="${ptsH}" fill="${cH}"/><path d="${ptsA}" fill="${cA}"/>${goals}</svg>
   <div class="legend"><span><i style="background:var(--neon)"></i>${esc(hs?f.home?.name:f.away?.name)}</span><span><i style="background:#c9d4cd"></i>${esc(opp(f)?.name)}</span><span class="mut">Pressão ofensiva minuto a minuto (FotMob)</span></div>`;
}
function shotMap(x,f,teamSel){
  const shots=x?.shots||[];if(!shots.length)return '<div class="empty">Mapa de remates ainda não disponível para este jogo.</div>';
  const usId=SPORTING_ID;const sel=teamSel||'us';
  const list=shots.filter(s=>sel==='all'||(sel==='us'?s.teamId==usId:s.teamId!=usId));
  const xg=list.reduce((t,s)=>t+(s.expectedGoals||0),0);
  // meio-campo ofensivo vertical: baliza em cima. FotMob: x 0..105 (baliza em 105), y 0..68
  const W=340,H=260,sx=y=>y/68*W,sy=xx=>(105-xx)/52.5*H;
  const dots=list.map(s=>{const g=s.eventType==='Goal',on=s.isOnTarget&&!g,r=5+Math.sqrt(s.expectedGoals||0.02)*22;const us=s.teamId==usId;
    const fill=g?'#1df2a0':on?'rgba(97,201,255,.75)':'rgba(255,255,255,.12)',stroke=g?'#bfffe6':us?'#1df2a0':'#e8efeb';
    return `<circle cx="${sx(s.y)}" cy="${Math.max(4,sy(s.x))}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"><title>${esc(s.playerName)} ${s.min}' · xG ${fmt1(s.expectedGoals,2)}${g?' · golo':''}</title></circle>`}).join('');
  return `<div class="chips" style="margin-bottom:12px">${[['us','Sporting'],['opp',esc(opp(f)?.name||'Adversário')],['all','Todos']].map(([k,l])=>`<button class="chip ${sel===k?'on':''}" onclick="MC_SHOT='${k}';render()">${l}</button>`).join('')}</div>
  <svg viewBox="0 0 ${W} ${H}" class="chart" style="border-radius:18px;overflow:hidden;border:1.5px solid rgba(255,255,255,.35);background:repeating-linear-gradient(0deg,#0d3a27 0 26px,#0b3322 26px 52px)">
   <g fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1.5"><path d="M${sx(13.84)} 0V${sy(105-16.5)}H${sx(54.16)}V0"/><path d="M${sx(24.84)} 0V${sy(105-5.5)}H${sx(43.16)}V0"/><path d="M${sx(26.6)} ${sy(105-16.5)} a${sx(9.15)} ${sx(9.15)} 0 0 0 ${sx(14.8)} 0"/><circle cx="${W/2}" cy="${sy(94)}" r="1.5" fill="rgba(255,255,255,.5)"/><path d="M${W/2-sx(9.15)} ${H} a${sx(9.15)} ${sx(9.15)} 0 0 1 ${sx(18.3)} 0"/></g>
   <rect x="${sx(30.34)}" y="0" width="${sx(7.32)}" height="4" fill="#fff"/>${dots}</svg>
  <div class="grid3" style="margin-top:12px"><div class="panel kpi"><span>Remates</span><b class="num">${list.length}</b></div><div class="panel kpi"><span>À baliza</span><b class="num">${list.filter(s=>s.isOnTarget).length}</b></div><div class="panel kpi neon"><span>xG</span><b class="num">${fmt1(xg,2)}</b></div></div>
  <div class="legend"><span><i style="background:var(--neon)"></i>Golo</span><span><i style="background:var(--blue)"></i>À baliza</span><span><i style="background:rgba(255,255,255,.25)"></i>Fora/bloqueado</span><span class="mut">Tamanho = xG</span></div>`;
}
let MC_SHOT='us';
function pitchLineup(det,f){
  const L=det?.lineups;if(!L?.home?.players?.length)return '<div class="empty">Onzes ainda não disponíveis.</div>';
  const side=(t,top)=>{const xi=(t.players||[]).filter(p=>!p.substitute);const ok=xi.every(p=>p.horizontalLayout&&p.horizontalLayout.x!=null);
    if(!ok)return '';
    return xi.map(p=>{const hl=p.horizontalLayout;const depth=Math.min(.98,hl.x);const yy=top?depth*48:100-depth*48;const xx=top?(1-hl.y)*100:hl.y*100;const us=(t.id==SPORTING_ID)||/sporting/i.test(t.name||'');
      const rt=p.statistics?.rating;return `<div class="pl ${us?'':'opp'}" style="left:${Math.max(7,Math.min(93,xx))}%;top:${Math.max(4,Math.min(96,yy))}%"><div class="n">${esc(p.shirtNumber||'')}</div>${rt?`<span class="rt">${fmt1(+rt)}</span>`:''}<div class="nm">${esc(shortName(p.player?.name).split(' ').slice(-1)[0])}</div></div>`}).join('')};
  const a=side(L.away,true),h=side(L.home,false);
  const subs=t=>(t.players||[]).filter(p=>p.substitute).map(p=>`<div class="li"><span>${esc(p.shirtNumber||'')} · ${esc(shortName(p.player?.name))}</span><span class="mut">${p.statistics?.rating?fmt1(+p.statistics.rating):''}</span></div>`).join('');
  return (a&&h?`<div class="pitch"><svg class="lines" viewBox="0 0 68 105" preserveAspectRatio="none" fill="none" stroke="rgba(255,255,255,.3)" stroke-width=".4"><path d="M0 52.5h68"/><circle cx="34" cy="52.5" r="9.15"/><path d="M13.84 0V16.5H54.16V0M13.84 105V88.5H54.16V105M24.84 0V5.5H43.16V0M24.84 105V99.5H43.16V105"/></svg>${a}${h}</div>
   <div class="legend">${[L.away,L.home].map(t=>`<span><i style="background:${(t.id==SPORTING_ID||/sporting/i.test(t.name||''))?'var(--neon)':'#e8efeb'}"></i>${esc(t.name)} ${esc(t.formation||'')}</span>`).join('')}</div>`:'<div class="empty">Disposição tática indisponível; ver listas abaixo.</div>')+
  `<div class="grid2 sec" style="margin-top:16px"><div class="panel pad"><div class="kick">${esc(L.home.name)} · suplentes</div>${subs(L.home)||'<div class="mut">—</div>'}</div><div class="panel pad"><div class="kick">${esc(L.away.name)} · suplentes</div>${subs(L.away)||'<div class="mut">—</div>'}</div></div>`;
}
function h2hOppKey(f){
  const ok=D.h2h?.fixture_opponent?.[String(f.id)];if(ok)return ok;
  const n=String(opp(f)?.name||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase();
  const map=[['benfica','benfica'],['porto','porto'],['braga','braga'],['guimar','vitoria-sc'],['vitoria sc','vitoria-sc'],['estoril','estoril'],['santa clara','santa-clara'],['estrela','estrela-amadora'],['casa pia','casa-pia'],['nacional','nacional'],['famalic','famalicao'],['moreirense','moreirense'],['gil vicente','gil-vicente'],['alverca','alverca'],['rio ave','rio-ave'],['arouca','arouca'],['maritimo','maritimo'],['academico','academico-viseu'],['viseu','academico-viseu']];
  for(const [p,k] of map)if(n.includes(p))return k;return n.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function h2hBlock(f){
  const o=D.h2h?.opponents?.[h2hOppKey(f)];
  const isSp=n=>/^sporting( cp|$| clube)/i.test(String(n||'').trim());
  let a=o?.alltime,last=o?.last||[];
  if(!a){ // fallback: dados antigos por jogo
    const ctx=D.h2h?.fixtures?.[String(f.id)]?.matches||[];
    if(!ctx.length)return '<div class="empty">Sem histórico de confrontos disponível.</div>';
    a={j:0,w:0,d:0,l:0,gf:null,ga:null,complete:false};ctx.forEach(m=>{const us=isSp(m.home)?m.home_score:m.away_score,th=isSp(m.home)?m.away_score:m.home_score;a.j++;if(us>th)a.w++;else if(us<th)a.l++;else a.d++});last=ctx;
  }
  const pct=v=>a.j?Math.round(v/a.j*100):0;
  const name=esc(opp(f)?.name||'');
  const src=a.complete?`Histórico oficial de todas as competições · ${esc(a.source||'')}${a.as_of?` até ${dayISO(a.as_of)}`:''}${a.added?` + ${a.added} jogo${a.added>1?'s':''} seguinte${a.added>1?'s':''}`:''}`:'Registo parcial · jogos oficiais disponíveis nas fontes (FotMob)';
  const rows=last.slice(0,7).map(m=>{const sh=isSp(m.home),us=sh?m.home_score:m.away_score,th=sh?m.away_score:m.home_score,r=us>th?'V':us<th?'D':'E';
    return `<div class="h2h-row"><span class="h2h-r ${r}">${r}</span><div class="h2h-m"><span>${esc(m.home)} <b class="num">${m.home_score}–${m.away_score}</b> ${esc(m.away)}</span><small>${dayISO(m.date)}${m.competition?' · '+esc(m.competition):''}</small></div></div>`}).join('');
  return `<div class="panel pad h2h-all">
    <div class="h2h-head"><span>Histórico de sempre</span><b class="num">${a.j}</b><small>jogos vs ${name}</small></div>
    <div class="grid3"><div class="kpi neon"><span>Vitórias</span><b>${a.w}</b><small>${pct(a.w)}%</small></div><div class="kpi"><span>Empates</span><b style="color:var(--gold)">${a.d}</b><small>${pct(a.d)}%</small></div><div class="kpi"><span>Derrotas</span><b style="color:#ff8d98">${a.l}</b><small>${pct(a.l)}%</small></div></div>
    <div class="h2h-bar"><i style="width:${pct(a.w)}%;background:var(--neon,#00d26a)"></i><i style="width:${pct(a.d)}%;background:var(--gold)"></i><i style="width:${pct(a.l)}%;background:#ff8d98"></i></div>
    ${a.gf!=null&&a.ga!=null?`<div class="h2h-goals"><span>Golos</span><b class="num">${a.gf} – ${a.ga}</b></div>`:''}
    <p class="h2h-src">${src}</p></div>
  ${rows?`<div class="sec-h" style="margin:18px 2px 10px"><span class="kick">Últimos ${Math.min(7,last.length)} confrontos</span></div><div class="panel pad">${rows}</div>`:''}`;
}
let MC_TAB={};
route('jogo',id=>{
  const f=IDX.fx.find(x=>String(x.id)===String(id));if(!f)return '<div class="panel empty">Jogo não encontrado.</div>';
  const det=IDX.det[String(id)],x=D['match-extra']?.matches?.[String(id)];
  const li=liveInfo(f),[h,a]=scoreOf(f),done=finished(f)&&!li.live,upcoming=!done&&!li.live;
  const tabs=upcoming?[['pre','Antevisão'],['h2h','Confrontos'],['info','Local e TV']]:[['resumo','Resumo'],['media','Media'],['passaporte','Passaporte'],['momentum','Momentum'],['remates','Remates'],['onzes','Onzes'],['stats','Estatísticas'],['h2h','Confrontos'],['info','Local']];
  const t=MC_TAB[id]&&tabs.some(x=>x[0]===MC_TAB[id])?MC_TAB[id]:tabs[0][0];
  const _rf=f.referee&&!String(f.referee).startsWith('{')?f.referee:'';const ref=det?.event?.referee?.name||_rf||'';const venue=det?.event?.venue?.name||f.venue?.name||'';
  const motm=(D.manual?.man_of_the_match||{})[String(id)];
  const vid=(D['match-videos']?.videos||[]).find(v=>String(v.match_id)===String(id));
  let body='';
  if(t==='resumo')body=`${motm?`<div class="panel pad" style="display:flex;gap:12px;align-items:center;margin-bottom:12px;background:linear-gradient(120deg,rgba(242,201,76,.16),transparent)"><div style="font-size:28px;color:var(--gold)">${fi('medal')}</div><div><div class="kick" style="color:var(--gold)">Homem do jogo</div><div style="font-weight:700;font-size:16px">${esc(motm.name)}</div></div></div>`:''}
    ${vid?`<a class="panel hover pad" href="${esc(vid.url)}" target="_blank" rel="noopener" style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><img src="${esc(vid.thumbnail)}" alt="" style="width:110px;border-radius:12px;aspect-ratio:16/9;object-fit:cover"><div><div class="kick neon">Resumo em vídeo</div><div style="font-size:13px;font-weight:600;margin-top:3px">${esc(vid.title)}</div></div></a>`:''}
    <div class="panel pad">${timeline(det,f)}</div>`;
  if(t==='momentum')body=`<div class="panel pad">${momentumChart(x,f,det)}</div>`;
  if(t==='remates')body=`<div class="panel pad">${shotMap(x,f,MC_SHOT)}</div>`;
  if(t==='onzes')body=pitchLineup(det,f);
  if(t==='stats')body=`<div class="panel pad">${statBars(det,f)}</div>`;
  if(t==='h2h')body=h2hBlock(f);
  if(t==='info')body=venueBlock(f,det);
  if(t==='media')body=mediaBlock(f);
  if(t==='passaporte')body=passportBlock(f);
  if(t==='pre'){const ctx=D['match-context']?.fixtures?.[String(id)];const pred=LS.get('pred.'+id,null);
    const fr=side=>(ctx?.[side]?.form||[]).slice(-5).map(r=>`<i class="${r.result}">${{W:'V',D:'E',L:'D'}[r.result]||r.result}</i>`).join('');
    body=`<div class="panel pad"><div class="count" data-count="${f.date}"></div></div>
    ${ctx?`<div class="grid2 sec" style="margin-top:12px"><div class="panel pad"><div class="kick">${esc(f.home?.name)}</div><div class="form" style="margin-top:10px">${fr('home')}</div></div><div class="panel pad"><div class="kick">${esc(f.away?.name)}</div><div class="form" style="margin-top:10px">${fr('away')}</div></div></div>`:''}
    <a href="#/fan" class="panel hover pad" style="display:flex;justify-content:space-between;align-items:center;margin-top:12px"><div><div class="kick neon">O teu palpite</div><div class="num" style="font-size:20px;font-weight:700;margin-top:3px">${pred?`${pred.h} – ${pred.a}`:'Ainda não fizeste'}</div></div><span class="btn sm">${pred?'Editar':'Prever'}</span></a>
    <div class="panel pad" style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:12px"><div><div class="kick">Notificações de jogo</div><div class="sub" style="margin-top:3px">Golos, início e final dos jogos do Sporting, mesmo com a app fechada.</div></div><button class="btn sm ${alertsOn()?'ghost':''}" onclick="${alertsOn()?'':'enableAlerts()'}">${alertsOn()?'Ativas':'Ativar'}</button></div>`;
    after(tickCountdowns);}
  return `${backLink('#/jogos')}
  <section class="panel mc-head" style="margin-top:10px">
    <div style="display:flex;justify-content:center;gap:8px;align-items:center">${compBadge(f.competition?.name)}${roundBadge(f)}</div>
    <div class="vs"><div class="t">${crest(f.home,'xl')}<span>${esc(f.home?.name)}</span></div><div class="mid">${upcoming?`<div class="mono" style="font-size:28px;font-weight:700">${hhmm(f.date)}</div>`:`<div class="score num">${h??0}<span class="sep">:</span>${a??0}</div>`}${li.live?`<div class="minute"><span class="dot"></span><span data-live-min="${f.id}">${esc(li.min||'AO VIVO')}</span></div>`:done?'<div class="mut" style="font-size:11px;margin-top:6px">FINAL</div>':''}</div><div class="t">${crest(f.away,'xl')}<span>${esc(f.away?.name)}</span></div></div>
    <div class="hero-meta"><span>${IC.cal}${dShort(f.date)} · ${hhmm(f.date)}</span>${f.transmission?`<span>${IC.tv}${esc(f.transmission)}</span>`:upcoming?`<span class="mut">${IC.tv}Canal por confirmar</span>`:''}${venue?`<span>${IC.pin}${esc(venue)}</span>`:''}${ref?`<span>${IC.whistle}${esc(shortName(ref))}</span>`:upcoming?`<span class="mut">${IC.whistle}Árbitro por nomear</span>`:''}</div>
  </section>
  <div class="tabs">${tabs.map(([k,l])=>`<button class="${k===t?'on':''}" onclick="MC_TAB['${id}']='${k}';render()">${l}</button>`).join('')}</div>
  ${body}${matchInfoExtras(f,upcoming)}`;
});
/* ---- Análise por posição (por 90 / %) ---- */
const MDEF={
 shots:['Remates','p90','total_shots'],sot:['Remates à baliza','p90','ShotsOnTarget'],goals:['Golos','p90','goals'],assists:['Assistências','p90','assists'],
 xg:['Golos esperados (xG)','p90','expected_goals'],xa:['Assistências esperadas (xA)','p90','expected_assists'],chances:['Passes-chave','p90','chances_created'],dribbles:['Dribles certos','p90','dribbles_succeeded'],
 duels:['Duelos ganhos','duelpct'],pass:['Passe certo','pct','accurate_passes'],final3:['Passes p/ último terço','p90','passes_into_final_third'],box:['Toques na área','p90','touches_opp_box'],
 recov:['Recuperações','p90','recoveries'],tackles:['Desarmes','p90','matchstats.headers.tackles'],inter:['Interceções','p90','interceptions'],
 clear:['Alívios','p90','clearances'],aerial:['Duelos aéreos','pct','aerials_won'],longb:['Bolas longas certas','pct','long_balls_accurate'],
 saves:['Defesas','p90','saves'],prevented:['Golos evitados','p90','goals_prevented'],sbox:['Defesas na área','p90','saves_inside_box'],
 conceded:['Golos sofridos','p90','goals_conceded',1],sweeper:['Saídas da baliza','p90','keeper_sweeper']};
const MSET={
 AV:{radar:['shots','goals','chances','dribbles','duels','pass'],rx:['goals','xg','shots','sot','box','assists','chances','dribbles','duels','pass']},
 MED:{radar:['chances','pass','final3','recov','tackles','duels'],rx:['goals','assists','xa','chances','final3','pass','dribbles','recov','tackles','duels']},
 DEF:{radar:['tackles','inter','clear','aerial','pass','recov'],rx:['tackles','inter','clear','recov','aerial','duels','pass','final3','longb']},
 GR:{radar:['saves','prevented','sbox','pass','longb','sweeper'],rx:['saves','sbox','prevented','conceded','pass','longb','sweeper']}};
const RLAB={shots:'Remates',goals:'Golos',chances:'Passes-chave',dribbles:'Dribles',duels:'Duelos',pass:'Passe certo',final3:'Último terço',recov:'Recuperações',tackles:'Desarmes',inter:'Interceções',clear:'Alívios',aerial:'Jogo aéreo',saves:'Defesas',prevented:'Golos evitados',sbox:'Na área',longb:'Bolas longas',sweeper:'Saídas'};
const ana=p=>IDX.ana[String(p?.fotmob_id)]||null;
function mval(a,id){const d=MDEF[id];if(!a||!d)return null;const t=a.totals||{},min=a.minutes||0;
  if(d[1]==='p90'){const v=t[d[2]];return min?((v?v[0]:0)/min*90):null}
  if(d[1]==='pct'){const v=t[d[2]];return v&&v[1]?v[0]/v[1]*100:null}
  const w=(t.duel_won||[0])[0],l=(t.duel_lost||[0])[0];return w+l?w/(w+l)*100:null}
const mfmt=(id,v)=>v==null?'—':MDEF[id][1]==='p90'?fmt1(v):Math.round(v)+'%';
function peers(g){const rows=IDX.squad.filter(p=>posGroup(p.position)===g).map(p=>({p,a:ana(p)})).filter(x=>x.a&&x.a.minutes>0);const mx=Math.max(0,...rows.map(x=>x.a.minutes));return {all:rows,reg:rows.filter(x=>x.a.minutes>=mx*.25)}}
function mstats(g,a,ids,extra){const P=peers(g);return ids.map(id=>{const v=mval(a,id),vals=P.reg.map(x=>mval(x.a,id)).filter(x=>x!=null),all=P.all.filter(x=>x.a.minutes>=90).map(x=>mval(x.a,id)).concat(vals,[v,extra?mval(extra,id):null]).filter(x=>x!=null);
  return {id,v,avg:vals.length?vals.reduce((s,x)=>s+x,0)/vals.length:null,hi:Math.max(.0001,...all),lo:Math.min(0,...all),inv:!!MDEF[id][3]}})}
function radarSVG(st,b){
  const N=st.length,cx=170,cy=150,R=100,pt=(i,f)=>{const g=-Math.PI/2+i*2*Math.PI/N;return [cx+Math.cos(g)*R*f,cy+Math.sin(g)*R*f]};
  const nv=(s,x)=>x==null?0:Math.max(.03,Math.min(1,(x-s.lo)/((s.hi-s.lo)||1)));
  const poly=(vals,cls)=>`<polygon class="${cls}" points="${st.map((s,i)=>pt(i,nv(s,vals[i])).join(',')).join(' ')}"/>`;
  return `<svg class="radar" viewBox="-10 0 360 300">${[1/3,2/3,1].map(f=>`<polygon class="ring" points="${st.map((_,i)=>pt(i,f).join(',')).join(' ')}"/>`).join('')}${st.map((_,i)=>`<line class="ax" x1="${cx}" y1="${cy}" x2="${pt(i,1)[0]}" y2="${pt(i,1)[1]}"/>`).join('')}
   ${b?poly(b,'pB'):poly(st.map(s=>s.avg),'avg')}${poly(st.map(s=>s.v),'pA')}
   ${st.map((s,i)=>{const [x,y]=pt(i,1.2);return `<text x="${x}" y="${y+4}" text-anchor="${Math.abs(x-cx)<8?'middle':x>cx?'start':'end'}">${RLAB[s.id]||MDEF[s.id][0]}</text>`}).join('')}</svg>`;
}
function rxBars(st){return st.map(s=>{const sp=(s.hi-s.lo)||1,w=s.v==null?0:(s.v-s.lo)/sp*100,t=s.avg==null?null:(s.avg-s.lo)/sp*100,hi=s.v!=null&&s.avg!=null&&(s.inv?s.v<s.avg:s.v>s.avg);
  return `<div class="rx-row"><div class="rx-top"><span>${MDEF[s.id][0]}</span><span><span class="mut" style="font-size:11px;margin-right:8px">média ${mfmt(s.id,s.avg)}</span><b class="${hi?'hi':''}">${mfmt(s.id,s.v)}</b></span></div><div class="rx-bar"><i style="width:${Math.max(0,Math.min(100,w))}%"></i>${t!=null?`<em style="left:${t}%"></em>`:''}</div></div>`}).join('')}

/* ---- Plantel ---- */
function holoCard(p){
  const a=ana(p),mk=IDX.market[String(p.fotmob_id)];
  return `<a class="holo" href="${playerHref(p)}" data-holo><div class="in"><span class="no">${esc(p.shirtNumber??'')}</span><span class="pos badge b-neon">${posGroup(p.position)}</span>
   <img src="${esc(photo(p))}" alt="${esc(p.name)}" loading="lazy" onerror="if(this.dataset.f){this.style.display='none'}else{this.dataset.f=1;this.src='${esc(photoLo(p))}'}"><div class="shine"></div>
   <div class="bot"><b>${esc(shortName(p.name))}</b><div class="meta"><span>${mk?.marketValue?money(mk.marketValue):natPT(p.nationality)}</span>${a?.rating?`<span class="rt">${fi('star',1)} ${fmt1(a.rating,1)}</span>`:''}</div></div></div></a>`;
}
function bindHolo(root=document){
  $$('[data-holo]',root).forEach(el=>{
    const move=(cx,cy)=>{const r=el.getBoundingClientRect(),x=(cx-r.left)/r.width,y=(cy-r.top)/r.height;el.style.transform=`perspective(900px) rotateY(${(x-.5)*10}deg) rotateX(${(.5-y)*10}deg)`;el.style.setProperty('--fx',x*100+'%');el.style.setProperty('--fy',y*100+'%');el.classList.add('tilt')};
    el.addEventListener('pointermove',e=>move(e.clientX,e.clientY));
    el.addEventListener('pointerleave',()=>{el.style.transform='';el.classList.remove('tilt')});
  });
}
window.addEventListener('deviceorientation',e=>{if(e.gamma==null)return;const x=Math.max(-20,Math.min(20,e.gamma)),y=Math.max(-20,Math.min(20,(e.beta||45)-45));$$('[data-holo]').forEach(el=>{if(el.matches(':hover'))return;el.style.setProperty('--fx',50+x*2+'%');el.style.setProperty('--fy',50+y*2+'%');el.classList.toggle('tilt',Math.abs(x)+Math.abs(y)>4)})});
route('clube',()=>{
  const sort=LS.get('squadSort','pos');
  let body='';
  if(sort==='pos')['GR','DEF','MED','AV'].forEach(g=>{const ps=IDX.squad.filter(p=>posGroup(p.position)===g).sort((a,b)=>(a.shirtNumber||99)-(b.shirtNumber||99));if(ps.length)body+=`<div class="month">${POS_PL[g]} · ${ps.length}</div><div class="cards">${ps.map(holoCard).join('')}</div>`});
  else{const key={nota:p=>-(ana(p)?.rating||0),valor:p=>-(IDX.market[String(p.fotmob_id)]?.marketValue||0),minutos:p=>-(ana(p)?.minutes||0)}[sort];body=`<div class="cards" style="margin-top:14px">${[...IDX.squad].sort((a,b)=>key(a)-key(b)).map(holoCard).join('')}</div>`}
  const total=IDX.squad.reduce((s,p)=>s+(IDX.market[String(p.fotmob_id)]?.marketValue||0),0);
  const ages=IDX.squad.map(p=>pAge(p.dateOfBirth)).filter(Boolean);
  after(v=>bindHolo(v));
  return `<div><div class="kick">Equipa principal</div><div class="h1">Plantel</div></div>
  <div class="seg sec" style="margin-top:14px"><button class="on">Plantel</button><button onclick="go('#/mercado')">Mercado</button></div>
  <div class="panel team-hero"><img src="../assets/plantel-equipa.jpg" data-alt="https://www.wikisporting.com/images/b/b0/Sporting_7.26.jpg" alt="Plantel do Sporting CP 2026/27" loading="lazy" onerror="if(this.dataset.alt){this.src=this.dataset.alt;this.dataset.alt=''}else this.closest('.team-hero').remove()"><span>Sporting Clube de Portugal</span></div>
  <div class="grid3" style="margin-top:12px"><div class="panel kpi"><span>Jogadores</span><b class="num">${IDX.squad.length}</b></div><div class="panel kpi neon"><span>Valor total</span><b class="num" style="font-size:21px">${money(total)}</b></div><div class="panel kpi"><span>Idade média</span><b class="num">${ages.length?fmt1(ages.reduce((a,b)=>a+b,0)/ages.length):'—'}</b></div></div>
  <div class="chips" style="margin-top:12px">${[['pos','Por posição'],['nota','Nota'],['valor','Valor'],['minutos','Minutos']].map(([k,l])=>`<button class="chip ${sort===k?'on':''}" onclick="LS.set('squadSort','${k}');render()">${l}</button>`).join('')}</div>
  ${body}
  ${D.squad?.coach?`<div class="month">Treinador</div><div class="panel pad" style="display:flex;gap:14px;align-items:center"><img src="${photoHD(361759)}" alt="" style="width:60px;height:60px;border-radius:18px;object-fit:cover;background:#0b1712" onerror="this.remove()"><div><div style="font-weight:700;font-size:17px">${esc(D.squad.coach)}</div><div class="sub">Treinador principal</div></div></div>`:''}`;
});

/* ---- Jogador ---- */
const INJ=[[/patellar tendon/i,'Rotura do tendão rotuliano'],[/achilles/i,'Tendão de Aquiles'],[/cruciate/i,'Ligamento cruzado'],[/muscle fib/i,'Rotura de fibras'],[/hamstring/i,'Isquiotibiais'],[/adductor/i,'Adutores'],[/groin/i,'Virilha'],[/calf/i,'Gémeos'],[/thigh/i,'Coxa'],[/muscle/i,'Lesão muscular'],[/knee/i,'Joelho'],[/ankle/i,'Tornozelo'],[/foot|toe/i,'Pé'],[/shoulder/i,'Ombro'],[/hip/i,'Anca'],[/back/i,'Costas'],[/fracture|broken/i,'Fratura'],[/bruise|knock/i,'Pancada'],[/ill|flu|virus|covid|corona/i,'Doença'],[/fitness/i,'Condição física'],[/suspen/i,'Castigo']];
const injPT=s=>{for(const [r,t] of INJ)if(r.test(s||''))return t;return 'Lesão'};
const TROPH={'Super Cup':'Supertaça','League Cup':'Taça da Liga','Liga Portugal':'Liga Portugal','Taça de Portugal':'Taça de Portugal'};
let PL_TAB={},CMP_WITH={};
route('jogador',fid=>{
  const p=IDX.pByFid[String(fid)];if(!p)return '<div class="panel empty">Jogador não encontrado.</div>';
  const a=ana(p),mk=IDX.market[String(fid)],g=posGroup(p.position),st=p.stats||{};
  const t=PL_TAB[fid]||'perfil';
  const age=pAge(p.dateOfBirth);
  let body='';
  if(t==='perfil'){
    const k=(l,v,c='')=>`<div class="panel kpi ${c}"><span>${l}</span><b class="num">${v??'—'}</b></div>`;
    const tro=p.sportingTrophies||[],inj=mk?.injuries||[];
    body=`<div class="grid3">${k('Jogos',st.matches)}${k('Minutos',st.minutes)}${g==='GR'?k('Sem sofrer',st.cleanSheets):k('Golos',st.goals,'neon')}${k('Assistências',st.assists)}${k('Amarelos',st.yellow)}${k('Vermelhos',st.red)}</div>
    <div class="grid2" style="margin-top:10px"><div class="panel kpi neon"><span>Valor de mercado</span><b class="num">${money(mk?.marketValue)}</b>${mk?.marketValuePrevious&&mk.marketValue!==mk.marketValuePrevious?`<small style="color:${mk.marketValue>mk.marketValuePrevious?'var(--neon)':'#ff8d98'}">${mk.marketValue>mk.marketValuePrevious?'▲':'▼'} ${money(Math.abs(mk.marketValue-mk.marketValuePrevious))}</small>`:''}</div><div class="panel kpi"><span>Nota média</span><b class="num" style="color:${a?.rating>=7.5?'var(--neon)':a?.rating>=7?'#8fe0b9':a?.rating>=6.5?'var(--gold)':'#ff8d98'}">${a?.rating?fmt1(a.rating,2):'—'}</b><small>${a?.ratedMatches||0} jogos com nota</small></div></div>
    ${mk?`<div class="panel pad" style="margin-top:10px">${[['Valor mais alto',money(mk.marketValueHighest)],['Contrato até',dayISO(mk.contractUntil)],['No Sporting desde',dayISO(mk.joined)]].map(([l,v])=>`<div class="li"><span class="mut">${l}</span><b>${v}</b></div>`).join('')}</div>`:''}
    ${honoursBlock(tro)}
    ${inj.length?`<div class="sec"><div class="kick" style="margin-bottom:10px">Histórico de lesões</div><div class="panel pad">${inj.slice(0,8).map(i=>`<div class="li"><span>${esc(injPT(i.injury))}</span><small style="text-align:right">${dayISO(i.from)} → ${i.until?dayISO(i.until):'—'}${i.gamesMissed?'<br>'+i.gamesMissed+' jogos falhados':''}</small></div>`).join('')}</div></div>`:''}`;
  }
  if(t==='analise'){
    if(!a)body='<div class="panel empty">Sem minutos suficientes em jogos oficiais.</div>';
    else{const cfg=MSET[g],rs=mstats(g,a,cfg.radar),rx=mstats(g,a,cfg.rx);
      const rel=rx.filter(s=>s.v!=null&&s.avg).map(s=>({s,r:(s.inv?s.avg-s.v:s.v-s.avg)/Math.abs(s.avg)}));
      const good=rel.filter(x=>x.r>.1).sort((x,y)=>y.r-x.r).slice(0,3),bad=rel.filter(x=>x.r<-.1).sort((x,y)=>x.r-y.r).slice(0,3);
      const ranked=IDX.squad.map(q=>({q,a:ana(q)})).filter(x=>x.a?.rating&&x.a.minutes>=270).sort((x,y)=>y.a.rating-x.a.rating),rk=ranked.findIndex(x=>x.q===p)+1;
      body=`<div class="panel pad" style="background:linear-gradient(140deg,rgba(29,242,160,.1),transparent)"><div class="kick neon">Análise individual</div><p style="margin:10px 0 0;line-height:1.6">${esc(shortName(p.name))} soma <b>${a.matches}</b> jogos oficiais e <b>${a.minutes}</b> minutos${a.minutes<270?', ainda pouco para conclusões firmes':''}.${a.rating?` Nota média de <b>${fmt1(a.rating,2)}</b>${rk?` — <b>${rk}.º</b> do plantel (mín. 270 min)`:''}.`:''}</p>
       ${good.length?`<p style="margin:8px 0 0"><span class="badge b-neon">Pontos fortes</span> ${good.map(x=>MDEF[x.s.id][0].toLowerCase()+` <b>${mfmt(x.s.id,x.s.v)}</b>`).join(' · ')}</p>`:''}
       ${bad.length?`<p style="margin:8px 0 0"><span class="badge b-red">A melhorar</span> ${bad.map(x=>MDEF[x.s.id][0].toLowerCase()+` <b>${mfmt(x.s.id,x.s.v)}</b>`).join(' · ')}</p>`:''}</div>
      <div class="sec"><div class="kick" style="margin-bottom:10px">Perfil · contra a média dos ${POS_PL[g].toLowerCase()}</div><div class="panel pad">${radarSVG(rs)}<div class="legend"><span><i style="background:var(--neon)"></i>${esc(shortName(p.name))}</span><span><i style="background:#fff"></i>Média da posição</span><span class="mut">Ponta do eixo = melhor da posição</span></div></div></div>
      <div class="sec"><div class="kick" style="margin-bottom:10px">Análise · por 90 minutos</div><div class="panel pad">${rxBars(rx)}<div class="legend"><span class="mut">Traço branco: média dos ${POS_PL[g].toLowerCase()} com ≥25% dos minutos · jogos oficiais (FotMob)</span></div></div></div>`;}
  }
  if(t==='comparar'){
    const others=IDX.squad.filter(q=>q!==p&&ana(q));const sel=CMP_WITH[fid];const B=sel&&IDX.pByFid[sel];
    body=`<div class="panel pad"><div class="kick" style="margin-bottom:8px">Comparar com</div><select class="inp" aria-label="Comparar com" onchange="CMP_WITH['${fid}']=this.value;render()"><option value="">Escolher jogador…</option>${['GR','DEF','MED','AV'].map(gg=>`<optgroup label="${POS_PL[gg]}">${others.filter(q=>posGroup(q.position)===gg).map(q=>`<option value="${q.fotmob_id}" ${String(q.fotmob_id)===String(sel)?'selected':''}>${esc(q.name)}</option>`).join('')}</optgroup>`).join('')}</select></div>`;
    if(B&&a){const b=ana(B),cfg=MSET[g],rs=mstats(g,a,cfg.radar,b),bv=cfg.radar.map(id=>mval(b,id));const mB=IDX.market[String(B.fotmob_id)];
      const row=(l,x,y,f=v=>v??'—',inv)=>{const wa=x!=null&&y!=null&&(inv?x<y:x>y),wb=x!=null&&y!=null&&(inv?y<x:y>x);return `<div class="cmp"><b class="${wa?'wa':''}">${f(x)}</b><span>${l}</span><b class="${wb?'wb':''}">${f(y)}</b></div>`};
      body+=`<div class="panel pad sec" style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><a href="${playerHref(p)}" style="display:flex;gap:8px;align-items:center;color:var(--neon);font-weight:700"><img src="${esc(photo(p))}" alt="" style="width:38px;height:38px;border-radius:12px;object-fit:cover;object-position:top;background:#0b1712">${esc(shortName(p.name))}</a><span class="mut mono">VS</span><a href="${playerHref(B)}" style="display:flex;gap:8px;align-items:center;color:var(--gold);font-weight:700;flex-direction:row-reverse"><img src="${esc(photo(B))}" alt="" style="width:38px;height:38px;border-radius:12px;object-fit:cover;object-position:top;background:#0b1712">${esc(shortName(B.name))}</a></div>
       ${radarSVG(rs,bv)}
       ${row('Jogos',a.matches,b.matches)}${row('Minutos',a.minutes,b.minutes)}${row('Nota média',a.rating,b.rating,v=>v?fmt1(v,2):'—')}${row('Golos',p.stats?.goals,B.stats?.goals)}${row('Assistências',p.stats?.assists,B.stats?.assists)}${row('Valor de mercado',mk?.marketValue,mB?.marketValue,money)}
       <div class="kick" style="margin:16px 0 4px">Por 90 minutos · métricas de ${POS_L[g].toLowerCase()}</div>
       ${[...new Set(cfg.rx.concat(cfg.radar))].map(id=>row(MDEF[id][0],mval(a,id),mval(b,id),v=>mfmt(id,v),MDEF[id][3])).join('')}</div>`;}
  }
  if(t==='percurso'){
    const rows=p.careerStats||[];
    body=`<div class="panel">${rows.length?`<table class="tbl"><tr><th style="text-align:left;padding-left:16px">Época</th><th style="text-align:left">Clube</th><th>J</th><th>G</th><th>A</th></tr>${rows.map(r=>`<tr><td style="text-align:left;padding-left:16px" class="mono">${esc(r.season)}</td><td style="text-align:left">${esc(r.club)}</td><td>${r.matches??'—'}</td><td>${r.goals??0}</td><td>${r.assists??0}</td></tr>`).join('')}</table>`:'<div class="empty">Percurso indisponível.</div>'}</div>`;
  }
  if(t==='card')body=tcBlock(p);
  return `${backLink('#/clube')}
  <section class="panel ph" style="margin-top:10px"><div class="art"></div>${bigNo(p.shirtNumber)}<img class="photo cut" src="${esc(photoLo(p))}" alt="" onerror="this.remove()">
   <div class="info"><span class="badge b-neon">${POS_L[g]}</span><div class="h1" style="margin-top:10px">${esc(p.name)}</div>
    <div class="facts"><div><span>Nacionalidade</span>${esc(natPT(p.nationality))}</div><div><span>Idade</span>${age?age+' anos':'—'}</div>${p.height||p.weight?`<div><span>${p.height&&p.weight?'Altura · Peso':p.height?'Altura':'Peso'}</span>${[p.height?(p.height/100).toFixed(2).replace('.',',')+' m':'',p.weight?p.weight+' kg':''].filter(Boolean).join(' · ')}</div>`:''}${p.foot?`<div><span>Pé dominante</span>${({right:'Direito',left:'Esquerdo',both:'Ambos'})[p.foot]||'—'}</div>`:''}${mk?.marketValue?`<div><span>Valor</span><b style="color:var(--neon)">${money(mk.marketValue)}</b></div>`:''}</div></div></section>
  <div class="tabs">${[['perfil','Perfil'],['analise','Análise'],['comparar','Comparar'],['percurso','Percurso'],['card','Trading Card']].map(([k,l])=>`<button class="${k===t?'on':''}" onclick="PL_TAB['${fid}']='${k}';render()">${l}</button>`).join('')}</div>${body}`;
});

/* ---- Mercado ---- */
let MK_TAB='entradas';
const isLoan=x=>/empr[ée]stimo/i.test(x.type||'');
function tcard(x,dir){
  const c=x.club||{},fee=x.fee?money(x.fee):/fim de empr/i.test(x.type)?'Regresso':/custo zero/i.test(x.type)?'Custo zero':'Não divulgado';
  return `<div class="panel pad" style="margin-top:10px"><div style="display:flex;gap:12px;align-items:center">
   <div style="width:50px;height:50px;border-radius:15px;overflow:hidden;background:#0b1712;display:grid;place-items:center;font-weight:700;flex-shrink:0">${x.photo?`<img src="${esc(x.photo)}" alt="" style="width:100%;height:100%;object-fit:cover" onerror="this.replaceWith(document.createTextNode('${esc(initials(x.name))}'))">`:esc(initials(x.name))}</div>
   <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:15px">${esc(x.name)}</div><div style="display:flex;gap:6px;align-items:center;font-size:12px;color:var(--sub);margin-top:3px">${c.crest?`<img src="${esc(c.crest)}" alt="" style="width:16px;height:16px;object-fit:contain" onerror="this.remove()">`:''}${dir==='in'?'de':'para'} ${esc(c.name||'—')}</div></div>
   <div style="text-align:right"><div class="num" style="font-size:18px;font-weight:700;color:${dir==='in'?'var(--neon)':'#ff8d98'}">${fee}</div><span class="badge ${dir==='in'?'b-neon':'b-red'}">${esc(x.type||'')}</span></div></div>
   <div class="grid3" style="margin-top:12px;font-size:12px"><div><div class="mut" style="font-size:10px;letter-spacing:.1em;text-transform:uppercase">Valor mercado</div><b>${money(x.marketValueAtTransfer)}</b></div><div><div class="mut" style="font-size:10px;letter-spacing:.1em;text-transform:uppercase">Passe</div><b>${isLoan(x)?'—':x.percent!=null?x.percent+'%':'n.d.'}</b></div><div><div class="mut" style="font-size:10px;letter-spacing:.1em;text-transform:uppercase">Data</div><b>${dayISO(x.date)}</b></div></div>
   ${x.feeNote||x.percentNote?`<div class="mut" style="font-size:11px;margin-top:8px">${esc([x.feeNote,x.percentNote].filter(Boolean).join(' · '))}</div>`:''}</div>`;
}
route('mercado',()=>{
  const m=D.mercado||{},s=m.summary||{},ins=(m.ins||[]).filter(x=>!/promovido/i.test(x.type||'')),outs=m.outs||[],rec=m.records||{};
  const li=ins.filter(isLoan),lo=outs.filter(isLoan);
  let body='';
  if(MK_TAB==='entradas')body=ins.filter(x=>!isLoan(x)).map(x=>tcard(x,'in')).join('');
  if(MK_TAB==='saidas')body=outs.filter(x=>!isLoan(x)).map(x=>tcard(x,'out')).join('');
  if(MK_TAB==='emprestimos')body=(lo.length?'<div class="month">Cedidos</div>'+lo.map(x=>tcard(x,'out')).join(''):'')+(li.length?'<div class="month">Recebidos</div>'+li.map(x=>tcard(x,'in')).join(''):'');
  const bal=s.balance||0;
  return `<div><div class="kick">Época ${esc(m.season||'2026/27')}</div><div class="h1">Mercado</div></div>
  <div class="seg sec" style="margin-top:14px"><button onclick="go('#/clube')">Plantel</button><button class="on">Mercado</button></div>
  <div class="grid3" style="margin-top:12px"><div class="panel kpi"><span>Entraram</span><b class="num" style="color:var(--neon)">${ins.length}</b><small>${li.length} empréstimo(s)</small></div><div class="panel kpi"><span>Saíram</span><b class="num" style="color:#ff8d98">${outs.length}</b><small>${lo.length} empréstimo(s)</small></div><div class="panel kpi"><span>Saldo</span><b class="num" style="font-size:20px;color:${bal>=0?'var(--neon)':'#ff8d98'}">${bal>=0?'+':'−'}${money(Math.abs(bal))}</b><small>${money(s.spent)} / ${money(s.received)}</small></div></div>
  ${rec.in||rec.out?`<div class="grid2" style="margin-top:10px">${[['Compra recorde',rec.in],['Venda recorde',rec.out]].map(([l,r])=>r?`<div class="panel kpi" style="background:linear-gradient(140deg,rgba(242,201,76,.12),transparent)"><span style="color:var(--gold)">${l}</span><b class="num">${money(r.fee)}</b><small><b style="color:var(--txt)">${esc(r.name)}</b> · ${esc(r.club||'')} ${r.year||''}</small></div>`:'').join('')}</div>`:''}
  <div class="tabs">${[['entradas','Entradas'],['saidas','Saídas'],['emprestimos','Empréstimos']].map(([k,l])=>`<button class="${MK_TAB===k?'on':''}" onclick="MK_TAB='${k}';render()">${l}</button>`).join('')}</div>${body||'<div class="panel empty">Sem movimentos.</div>'}`;
});


/* ---- Trading Card (cromo do jogador) ----
   OVR: nota média FotMob nos jogos oficiais desta época → escala 45–97 (60 + (nota−6)×16).
   Atributos: percentil entre os colegas de plantel (≥270 min) de métricas reais por 90 min → 40–95.
   Holográfica: distinções individuais na época anterior (manual.json → season_honours, com fontes).
   Legend: 5 ou mais troféus conquistados pelo Sporting. */
const TC_ATTR_OUT=[['VEL','Velocidade',[a=>tcv(a,'physical_metrics_number_of_sprints'),a=>tcpct(a,'physical_metrics_sprinting')]],
 ['REM','Remate',[a=>mval(a,'goals'),a=>mval(a,'xg'),a=>mval(a,'sot')]],
 ['PAS','Passe',[a=>mval(a,'pass'),a=>mval(a,'chances'),a=>mval(a,'xa')]],
 ['DRI','Drible',[a=>mval(a,'dribbles'),a=>mval(a,'box')]],
 ['DEF','Defesa',[a=>mval(a,'tackles'),a=>mval(a,'inter'),a=>mval(a,'recov')]],
 ['FÍS','Físico',[a=>mval(a,'duels'),a=>tcv(a,'aerials_won'),a=>tcv(a,'physical_metrics_distance_covered')]]];
const TC_ATTR_GK=[['MER','Golos evitados',[a=>mval(a,'prevented')]],['DEF','Defesas',[a=>mval(a,'saves')]],['REF','Defesas na área',[a=>mval(a,'sbox'),a=>tcv(a,'keeper_diving_save')]],
 ['SAÍ','Saídas',[a=>mval(a,'sweeper'),a=>tcv(a,'keeper_high_claim')]],['PAS','Passe',[a=>mval(a,'pass'),a=>mval(a,'longb')]],['SOF','Golos sofridos',[a=>{const v=mval(a,'conceded');return v==null?null:-v}]]];
const TC_TRAIT={MÃO:'Mãos seguras',PON:'Pontapé longo',POS:'Bem colocado',VEL:'Velocista',REM:'Finalizador',PAS:'Criativo',DRI:'Driblador',DEF:'Muralha',FÍS:'Duelista',MER:'Salvador',REF:'Reflexos',SAÍ:'Dono da área'};
function tcv(a,k){const t=a?.totals?.[k];return t&&a.minutes?t[0]/a.minutes*90:null}
function tcpct(a,k){const t=a?.totals?.[k];return t&&t[1]?t[0]/t[1]*100:null}
function tcLev(a,b){if(Math.abs(a.length-b.length)>1)return 9;const m=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=m[0];m[0]=i;for(let j=1;j<=b.length;j++){const t=m[j];m[j]=Math.min(m[j]+1,m[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return m[b.length]}
function tcEA(p){const L=D['ea-ratings']?.players||[];const n=norm(p.name),pt=n.split(' '),first=pt[0],last=pt[pt.length-1];
  const fOk=xf=>xf===first||xf.startsWith(first)||first.startsWith(xf);
  return L.find(x=>norm(x.name)===n)
    ||L.find(x=>{const xn=norm(x.name).split(' ');return tcLev(xn[xn.length-1],last)<=1&&(xn.length===1||fOk(xn[0]))})
    ||L.find(x=>{const xn=norm(x.name).split(' ');return xn.length===1&&pt.includes(xn[0])})||null}
function tcHonours(p){const H=D.manual?.season_honours;if(!H)return null;const n=norm(p.name);const x=(H.players||[]).find(z=>String(z.fotmob_id||'')===String(p.fotmob_id)||norm(z.name)===n);return x?{season:H.season,list:x.honours||[]}:null}
function tcTrophies(p){return (p.sportingTrophies||[]).reduce((t,x)=>t+(x.seasons||[]).length,0)}
function tcData(p){
  if(p.fan)return p.fan;
  const a=ana(p),g=posGroup(p.position),gk=g==='GR',defs=gk?TC_ATTR_GK:TC_ATTR_OUT;
  const pool=IDX.squad.filter(q=>(posGroup(q.position)==='GR')===gk).map(q=>ana(q)).filter(x=>x&&x.minutes>=270);
  const attrs=defs.map(([k,l,fs])=>{
    if(!a||a.minutes<90)return {k,l,v:null};
    const sc=fs.map(f=>{const mine=f(a);if(mine==null)return null;const vals=pool.map(f).filter(v=>v!=null);if(!vals.length)return null;
      return vals.filter(v=>v<mine).length/Math.max(1,vals.length-1)}).filter(x=>x!=null);
    return {k,l,v:sc.length?Math.round(40+Math.min(1,sc.reduce((s,x)=>s+x,0)/sc.length)*55):null}});
  const prior=6.8,K=12,g90=a?.minutes?a.minutes/90:0;
  const radj=a?.rating?(a.rating*g90+prior*K)/(g90+K):null;
  const ea=tcEA(p);
  // base EA FC; o momento (nota ponderada pelos minutos) faz flutuar até ±4
  const form=(radj!=null&&a.minutes>=180?Math.max(-4,Math.min(4,Math.round((radj-7.0)*5))):0)||0;
  const ovr=ea?Math.max(40,Math.min(99,ea.ovr+form)):(radj?Math.max(45,Math.min(90,Math.round(60+(radj-6)*15))):null);
  if(ea){const lab=gk?['MER','MÃO','PON','REF','VEL','POS']:['VEL','REM','PAS','DRI','DEF','FÍS'],nm=gk?['Mergulho','Mãos','Pontapé','Reflexos','Velocidade','Posicionamento']:['Velocidade','Remate','Passe','Drible','Defesa','Físico'];
    attrs.splice(0,attrs.length,...ea.stats.map((v,i)=>({k:lab[i],l:nm[i],v})))}
  const hon=tcHonours(p),tro=tcTrophies(p),legend=tro>=5;
  const traits=attrs.filter(x=>x.v!=null&&x.v>=80).sort((x,y)=>y.v-x.v).slice(0,3).map(x=>TC_TRAIT[x.k]).filter(Boolean);
  if(!gk&&(p.stats?.goals||0)>=10)traits.unshift('Goleador');
  return {a,g,ovr,radj,prior,ea,form,attrs,hon,tro,legend,holo:!!hon,traits:[...new Set(traits)].slice(0,3),prov:a&&a.ratedMatches<3,
    cut:tcCut(p),img:D['player-photos']?.portraits?.[String(p.fotmob_id)]?`../assets/portraits-hd/${p.fotmob_id}.webp`:`../assets/portraits/${p.fotmob_id}.jpg`,img2:photoAction(p)||photo(p),hd:photoHD(p.fotmob_id)};
}
/* foto recortada: festejo da Loja Verde → base da Loja Verde → recorte FotMob HD */
function tcCut(p){const L=D['player-lv']?.players?.[String(p.fotmob_id)];const v=L?.v?'?v='+L.v:'';
  if(L?.festejo)return {src:`../assets/players-lv/${p.fotmob_id}-festejo.webp${v}`,full:1};
  if(L?.base)return {src:`../assets/players-lv/${p.fotmob_id}-base.webp${v}`,full:1};
  return {src:photoHD(p.fotmob_id),full:0}}
/* badges de conquistas (Legend) e prémios (Holo), por baixo do overall */
const TC_TRO_AB={'Liga Portugal':'Liga','Taça de Portugal':'Taça','League Cup':'Taça da Liga','Taça da Liga':'Taça da Liga','Super Cup':'Supertaça','Supertaça':'Supertaça'};
function tcHonAb(h){return /marcador/i.test(h)?'Melhor marcador':/onze do ano|equipa do ano/i.test(h)?'Onze do Ano':/jovem|revela/i.test(h)?'Melhor jovem':/guarda-redes/i.test(h)?'Melhor GR':/jogador|mvp/i.test(h)?'Melhor jogador':String(h).replace(/\s*\(.*\)/,'').slice(0,18)}
/* ícones Flaticon UIcons (solid rounded): taça = troféu coletivo, chuteira = prémio individual */
const TC_IC={trophy:'../assets/icons/fi-sr-trophy.png',boot:'../assets/icons/fi-sr-soccer-boots.png'};
const TC_GLYPH={lion:0xf8bc,paw:0xfa0f,'paw-claws':0xfa0d,crown:0xf4f9,bullseye:0xf309,'id-badge':0xf7f7};
function tcBadges(p,d){if(d.badges)return d.badges;const out=[];
  if(d.hon)d.hon.list.forEach(h=>out.push({t:tcHonAb(h),ti:h,k:'h',ic:'boot'}));
  if(d.legend)(p.sportingTrophies||[]).map(t=>{const n=(t.seasons||[]).length;return {t:TC_TRO_AB[t.name]||t.name,n,ti:`${TC_TRO_AB[t.name]||t.name} ×${n} (${(t.seasons||[]).join(', ')})`,k:'g',ic:'trophy'}}).sort((a,b)=>b.n-a.n).forEach(b=>out.push(b));
  return out.slice(0,5)}
function tcBadgeHTML(b){const ic=TC_IC[b.ic]?`<i class="tc-ic" style="--ic:url(${TC_IC[b.ic]})"></i>`:fi(b.ic);return `<span class="tc-badge ${b.k==='g'?'g':'h'}" title="${esc(b.ti)}">${ic}<span>${esc(b.t)}</span>${b.n>1?`<sup>×${b.n}</sup>`:''}</span>`}
const TC_TIER=d=>d.legend?'LEGEND':d.holo?'HOLO':'BASE';
const TC_POS={GR:'GR',DEF:'DEF',MED:'MED',AV:'AV'};
function tcCardHTML(p){const d=tcData(p),pos=TC_POS[d.g]||d.g;
  const kind=d.legend?'tc-legend':d.holo?'tc-holo':'tc-base',nm=String(shortName(p.name)||'').trim().split(/\s+/),last=nm.length>1?nm.slice(1).join(' '):nm[0],first=nm.length>1?nm[0]:'';
  const top3=d.attrs.filter(x=>x.v!=null).sort((x,y)=>y.v-x.v).slice(0,3);
  return `<div class="tc-wrap"><div class="tc ${kind} in" id="tcCard" onanimationend="this.classList.remove('in');tcNudge()" onclick="tcFlip(this)" onpointermove="tcTilt(event,this)" onpointerleave="tcReset(this)">
   <div class="tc-face tc-front">
    <div class="tc-stock"></div>
    <div class="tc-win"><div class="tc-hoops"></div><div class="tc-burst"></div><div class="tc-dots"></div><div class="tc-hud"><i></i><i></i><i></i><i></i></div>
     <div class="tc-code">SCP·26/27·${esc(String(p.shirtNumber??'00').padStart(2,'0'))}</div></div>
    <img class="tc-player ${d.cut.fan?'fanph':d.cut.logo?'fanlogo':d.cut.full?'full':'bust'}" src="${esc(d.cut.src)}" alt="" onerror="this.onerror=null;this.className='tc-player bust';this.src='${esc(d.hd)}'">
    <div class="tc-chip-ovr"><b>${d.ovr??'—'}</b><span>${pos}</span><small>OVR</small></div>
    ${(d.legend||d.holo)&&tcBadges(p,d).length?`<div class="tc-badges">${tcBadges(p,d).map(tcBadgeHTML).join('')}</div>`:''}
    <img class="tc-crest" src="../assets/crests/${SPORTING_ID}-w.png" onerror="this.onerror=null;this.src='../assets/crests/${SPORTING_ID}.png'" alt="">
    <div class="tc-plate"><div class="tc-plate-in">${first?`<small>${esc(first)}</small>`:''}<b>${esc(last)}</b></div><em>${esc(p.shirtNumber??'')}</em></div>
    <div class="tc-mini">${top3.map(x=>`<span><b>${x.v}</b>${x.k}</span>`).join('')}</div>
    <div class="tc-rar"><i></i>${TC_TIER(d)}</div>
    <div class="tc-foilfx"></div><div class="tc-grain"></div><div class="tc-glare"></div>
   </div>
   <div class="tc-face tc-back">
    <div class="tc-cream">
     <div class="tc-bh"><div><small>Nº ${esc(p.shirtNumber||'—')} · ${pos} · ${esc(p.fan?'Adepto':natPT(p.nationality)||'')}</small><b>${esc(p.name)}</b></div><div class="tc-bovr"><b>${d.ovr??'—'}</b><span>OVR</span></div></div>
     ${d.rows?`<table class="tc-tbl"><tr><th>Adepto</th><th style="text-align:right">26/27</th></tr>${d.rows.map(r=>`<tr><td>${esc(r[0])}</td><td style="text-align:right">${esc(String(r[1]))}</td></tr>`).join('')}</table>`:`<table class="tc-tbl"><tr><th>Época</th><th>Clube</th><th>J</th><th>G</th><th>A</th></tr><tr><td>26/27</td><td>Sporting</td><td>${p.stats?.matches??'—'}</td><td>${p.stats?.goals??'—'}</td><td>${p.stats?.assists??'—'}</td></tr>
      ${(p.careerStats||[]).filter(r=>r.season!=='2026/27').slice(0,3).map(r=>`<tr><td>${esc(String(r.season).replace(/^20/,'').replace('/20','/'))}</td><td>${esc(String(r.club).replace(/\s*\(.*\)|\s*\[.*\]/g,''))}</td><td>${r.matches??'—'}</td><td>${r.goals??'—'}</td><td>${r.assists??'—'}</td></tr>`).join('')}</table>`}
     <div class="tc-bars">${d.attrs.map(x=>`<div><span>${x.k}</span><i>${Array.from({length:10},(_,j)=>`<u class="${(x.v??0)>=40+j*5.5?'on':''}"></u>`).join('')}</i><b>${x.v??'—'}</b></div>`).join('')}</div>
     <div class="tc-traits">${d.legend?`<span class="g">${fi('crown')} ${d.tro} troféus pelo Sporting</span>`:''}${d.hon?d.hon.list.map(h=>`<span class="h">${fi('trophy')} ${esc(h)}</span>`).join(''):''}${d.traits.map(t=>`<span>${esc(t)}</span>`).join('')}</div>
     <div class="tc-foot"><span>LION'S DEN · TRADING CARD 26/27</span><span>${TC_TIER(d)}</span></div>
    </div><div class="tc-grain"></div>
   </div>
  </div></div><div class="mut" style="text-align:center;font-size:11.5px;margin-top:10px">Inclina o telemóvel ou arrasta · toca para virar</div>`;
}
function tcNudge(){const a=document.querySelector('.tc-actions');if(!a)return;a.style.opacity='.999';requestAnimationFrame(()=>{a.style.opacity=''})}
function tcFlip(el){if(el._fl)return;el._fl=1;el.classList.remove('in');el.classList.add('flipping');vibrate(12);setTimeout(()=>el.classList.toggle('flip'),250);setTimeout(()=>{el.classList.remove('flipping');el._fl=0;tcNudge()},520)}
function tcSet(el,x,y){el.style.setProperty('--rx',((.5-y)*16).toFixed(2)+'deg');el.style.setProperty('--ry',((x-.5)*20).toFixed(2)+'deg');el.style.setProperty('--mx',(x*100).toFixed(1)+'%');el.style.setProperty('--my',(y*100).toFixed(1)+'%');el.style.setProperty('--px',((x-.5)*2).toFixed(3));el.style.setProperty('--py',((y-.5)*2).toFixed(3))}
function tcTilt(e,el){const r=el.getBoundingClientRect();tcSet(el,Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height)))}
function tcReset(el){['--rx','--ry','--mx','--my','--px','--py'].forEach(k=>el.style.removeProperty(k))}
/* giroscópio: a carta mexe-se ao inclinar o telemóvel */
let TC_RAF=0,TC_G=null;
window.addEventListener('deviceorientation',e=>{if(e.gamma==null)return;TC_G=e;if(TC_RAF)return;TC_RAF=requestAnimationFrame(()=>{TC_RAF=0;const el=document.getElementById('tcCard');if(!el||el.classList.contains('flip'))return;
  const x=Math.round(Math.min(1,Math.max(0,.5+TC_G.gamma/50))*40)/40,y=Math.round(Math.min(1,Math.max(0,.5+((TC_G.beta||45)-45)/50))*40)/40;
  if(el._gx===x&&el._gy===y)return;el._gx=x;el._gy=y;tcSet(el,x,y)})},{passive:true});
function tcBlock(p){const d=tcData(p);
  return `${tcCardHTML(p)}
  <div class="tc-actions"><div class="seg tc-side">${[['front','Frente'],['back','Verso'],['both','Ambas']].map(([k,l])=>`<button class="${TC_SIDE===k?'on':''}" onclick="TC_SIDE='${k}';this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">${l}</button>`).join('')}</div>
  <div style="margin-top:10px">${shareBar(`tcExport.bind(null,'${p.fotmob_id}')`)}<button class="btn ghost" style="width:100%;margin-top:8px" onclick="tcWallpaper('${p.fotmob_id}')">${fi('mobile-notch')} Guardar como wallpaper</button></div></div>
  <div class="panel pad sec tc-info" style="margin-top:14px"><div class="kick" style="margin-bottom:8px">Como é calculado</div>
   <div class="mut" style="font-size:12.5px;line-height:1.6"><b>Overall ${d.ovr??'—'}</b>: ${d.ea?`base ${esc(D['ea-ratings'].game||'EA SPORTS FC')} (${d.ea.ovr})${d.form?` ${d.form>0?'+':''}${d.form} pelo momento`:' — momento neutro'}`:'sem rating EA — calculado só pelo rendimento'}. O momento vem da nota média FotMob desta época${d.a?.rating?` (${fmt1(d.a.rating,2)} em ${d.a.ratedMatches} jogos)`:''}, ponderada pelos minutos, e faz o Overall subir ou descer até 4 pontos<br>
   <b>Atributos</b>: ${d.ea?`os do cartão ${esc(D['ea-ratings'].game||'EA SPORTS FC')} (${d.attrs.map(x=>x.l.toLowerCase()).join(', ')})`:`posição relativa no plantel em métricas reais por 90 minutos (${d.attrs.map(x=>x.l.toLowerCase()).join(', ')}), entre jogadores com pelo menos 270 minutos`}.<br>
   <b>Holográfica</b>: distinção individual na época anterior${d.hon?` — ${esc(d.hon.list.join(' · '))} (${esc(d.hon.season)})`:''}. <b>Legend</b>: 5 ou mais troféus pelo Sporting${d.tro?` — tem ${d.tro}`:''}.</div></div>`;
}
/* exportação em imagem (1080×1350), como o onze e o passaporte */
async function tcLoadImg(srcs){for(const s of srcs){try{const im=await new Promise((ok,ko)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=ko;i.src=new URL(s,location.href).href});return im}catch(e){}}return null}
function tcGrainPattern(x){const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d'),id=g.createImageData(160,160);
  for(let i=0;i<id.data.length;i+=4){const v=200+Math.random()*55;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=255}g.putImageData(id,0,0);return x.createPattern(c,'repeat')}
async function tcDrawFront(x,p,cx,cy,cw){const d=tcData(p),gold=d.legend,holo=d.holo&&!gold,pos=TC_POS[d.g]||d.g;
  x.save();x.translate(cx,cy);x.scale(cw/800,cw/800);cx=0;cy=0;cw=800;const ch=Math.round(cw*88/63),R=34;
  const rr=(X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()};
  x.save();x.shadowColor='rgba(0,0,0,.65)';x.shadowBlur=70;x.shadowOffsetY=30;rr(cx,cy,cw,ch,R);x.fillStyle='#eee';x.fill();x.restore();
  // cartão (borda impressa / foil)
  let st=x.createLinearGradient(cx,cy,cx+cw,cy+ch);
  const stops=gold?['#fff3c4','#c9a24a','#fbe7a1','#9c7a2c','#fff3c4']:holo?['#e9fbff','#9ff3ff','#d8b4ff','#ffd1ea','#fff2a8','#bff8d9','#e9fbff']:['#f4efe2','#e8e1cf','#f4efe2'];
  stops.forEach((c,i)=>st.addColorStop(i/(stops.length-1),c));rr(cx,cy,cw,ch,R);x.fillStyle=st;x.fill();
  // janela
  const b=cw*.05,wx=cx+b,wy=cy+b,ww=cw-2*b,wh=ch-2*b;
  x.save();rr(wx,wy,ww,wh,14);x.clip();
  let wg=x.createLinearGradient(0,wy,0,wy+wh);wg.addColorStop(0,gold?'#2b2208':'#0c6a45');wg.addColorStop(1,gold?'#0f0b03':'#03261a');x.fillStyle=wg;x.fillRect(wx,wy,ww,wh);
  x.globalAlpha=.09;x.fillStyle='#fff';for(let y=wy+30;y<wy+wh;y+=70)x.fillRect(wx,y,ww,30);x.globalAlpha=1;
  const ox=wx+ww/2,oy=wy+wh*.45;x.globalAlpha=.08;x.fillStyle=gold?'#ffe7a6':'#bfffe6';
  for(let i=0;i<36;i+=2){const a0=i*Math.PI/18,a1=(i+1)*Math.PI/18;x.beginPath();x.moveTo(ox,oy);x.arc(ox,oy,ww*1.2,a0,a1);x.closePath();x.fill()}x.globalAlpha=1;
  x.fillStyle='rgba(0,0,0,.18)';for(let y=wy;y<wy+wh;y+=14)for(let xx=wx+((y/14)%2?7:0);xx<wx+ww;xx+=14){const r=2.6*(y-wy)/wh;if(r>.3){x.beginPath();x.arc(xx,y,r,0,7);x.fill()}}
  x.strokeStyle=gold?'rgba(255,231,166,.5)':'rgba(29,242,160,.6)';x.lineWidth=3;
  [[wx+16,wy+16,1,1],[wx+ww-16,wy+16,-1,1],[wx+16,wy+wh-16,1,-1],[wx+ww-16,wy+wh-16,-1,-1]].forEach(([X,Y,sx,sy])=>{x.beginPath();x.moveTo(X,Y+sy*40);x.lineTo(X,Y);x.lineTo(X+sx*40,Y);x.stroke()});
  x.restore();
  // jogador
  const im=await tcLoadImg([d.cut.src,d.hd]);
  const plateY=cy+ch-b-ch*.2;
  if(im&&d.cut.fan){// foto do adepto: preenche a janela e desvanece para o fundo
    const fh=plateY+ch*.04-wy,sc=Math.max(ww/im.width,fh/im.height),dw=im.width*sc,dh=im.height*sc;x.save();rr(wx,wy,ww,fh,14);x.clip();x.drawImage(im,wx+(ww-dw)/2,wy+(fh-dh)*.2,dw,dh);
    const fg=x.createLinearGradient(0,wy+fh*.62,0,wy+fh);fg.addColorStop(0,'rgba(3,38,26,0)');fg.addColorStop(1,gold?'#0f0b03':'#03261a');x.fillStyle=fg;x.fillRect(wx,wy,ww,fh);x.restore()}
  else if(im&&d.cut.logo){const s2=ww*.46;x.save();x.shadowColor='rgba(29,242,160,.45)';x.shadowBlur=50;x.drawImage(im,cx+(cw-s2)/2,plateY-s2-ch*.08,s2,s2);x.restore()}
  else if(im){const full=d.cut.full&&im.width<im.height;const ph=full?wh*.8:ww*.95*im.height/im.width,pw=ph*im.width/im.height,px=cx+(cw-pw)/2,py=plateY+ch*.06-ph;
    x.save();rr(cx,cy-60,cw,ch+60-b*.6,R);x.clip();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=40;x.shadowOffsetY=16;x.drawImage(im,px,py,pw,ph);x.restore()}
  // placa do nome
  const ny=cy+ch-b-ch*.2;x.save();x.beginPath();x.moveTo(cx+b-6,ny+30);x.lineTo(cx+cw-b+6,ny);x.lineTo(cx+cw-b+6,ny+ch*.13);x.lineTo(cx+b-6,ny+ch*.13+16);x.closePath();
  let pg=x.createLinearGradient(cx,0,cx+cw,0);pg.addColorStop(0,'rgba(3,12,8,.94)');pg.addColorStop(1,'rgba(7,30,20,.94)');x.fillStyle=pg;x.fill();
  x.fillStyle=gold?'#e9c46a':'#1df2a0';x.fillRect(cx+b-6,ny+ch*.13+12,cw-2*b+12,6);x.restore();
  const nm=String(shortName(p.name)||'').trim().split(/\s+/),last=nm.length>1?nm.slice(1).join(' '):nm[0],first=nm.length>1?nm[0]:'';
  x.font='900 120px Inter';const numW=x.measureText(String(p.shirtNumber??'')).width;x.save();x.translate(cx+b+30,ny+ch*.105);x.transform(1,0,-.18,1,0,0);x.fillStyle='#fff';x.font='900 84px Inter';x.textAlign='left';x.fillText(last.toUpperCase(),0,0,cw-2*b-70-numW-30);
  if(first){x.font='800 30px Inter';x.fillStyle=gold?'#e9c46a':'#1df2a0';x.fillText(first.toUpperCase(),4,-78)}x.restore();
  x.font='900 120px Inter';x.textAlign='right';x.fillStyle=gold?'rgba(233,196,106,.9)':'rgba(29,242,160,.9)';x.fillText(String(p.shirtNumber??''),cx+cw-b-26,ny+ch*.115);
  // OVR
  rr(wx+24,wy+24,150,180,22);x.fillStyle='rgba(3,12,8,.78)';x.fill();x.lineWidth=3;x.strokeStyle=gold?'#e9c46a':'#1df2a0';x.stroke();
  x.fillStyle='#fff';x.textAlign='center';x.font='900 96px Inter';x.fillText(String(d.ovr??'—'),wx+99,wy+124);x.font='900 34px Inter';x.fillStyle=gold?'#e9c46a':'#1df2a0';x.fillText(pos,wx+99,wy+166);x.font='700 18px Inter';x.fillStyle='rgba(255,255,255,.6)';x.fillText('OVR',wx+99,wy+192);
  if(gold||holo){let by=wy+226;const acc=gold?'#e9c46a':'#7df3ff';
    for(const bd of tcBadges(p,d)){const H=46,ic=34,label=String(bd.t).toUpperCase(),cnt=bd.n>1?'×'+bd.n:'';
      x.font='900 21px Inter';const lw=x.measureText(label).width;x.font='900 19px Inter';const cw2=cnt?x.measureText(cnt).width+14:0;const W=12+ic+10+lw+cw2+16,bx=wx+24;
      rr(bx,by,W,H,H/2);x.fillStyle='rgba(3,12,8,.86)';x.fill();x.lineWidth=2.5;x.strokeStyle=acc;x.stroke();
      // ícone (PNG do Flaticon pintado na cor do tier, ou glifo UIcons)
      const ix=bx+12,iy=by+(H-ic)/2;
      if(TC_IC[bd.ic]){const im2=await tcLoadImg([TC_IC[bd.ic]]);if(im2){const oc=document.createElement('canvas');oc.width=oc.height=ic*2;const o=oc.getContext('2d');o.drawImage(im2,0,0,ic*2,ic*2);o.globalCompositeOperation='source-in';o.fillStyle=acc;o.fillRect(0,0,ic*2,ic*2);x.drawImage(oc,ix,iy,ic,ic)}}
      else if(TC_GLYPH[bd.ic]){try{await document.fonts.load('30px "uicons-ld"')}catch{}x.font='30px "uicons-ld"';x.fillStyle=acc;x.textAlign='center';x.fillText(String.fromCharCode(TC_GLYPH[bd.ic]),ix+ic/2,iy+ic-4)}
      x.textAlign='left';x.fillStyle='#fff';x.font='900 21px Inter';x.fillText(label,ix+ic+10,by+H/2+7.5);
      if(cnt){x.fillStyle=acc;x.font='900 19px Inter';x.fillText(cnt,ix+ic+10+lw+10,by+H/2+7)}
      by+=H+10}}
  const crest=await tcLoadImg([`../assets/crests/${SPORTING_ID}-w.png`,`../assets/crests/${SPORTING_ID}.png`]);if(crest)x.drawImage(crest,wx+ww-130,wy+28,100,100);
  // raridade + atributos
  const tier=TC_TIER(d);x.font='900 24px Inter';const tw=x.measureText(tier).width+64;rr(wx+24,wy+wh-60,tw,42,21);x.fillStyle=gold?'#e9c46a':holo?'#c792ff':'#dfe6e2';x.fill();x.fillStyle='#07130d';x.textAlign='left';x.fillText(tier,wx+54,wy+wh-31);
  const top3=d.attrs.filter(a=>a.v!=null).sort((a,b2)=>b2.v-a.v).slice(0,3);x.textAlign='right';let ax=wx+ww-24;
  top3.reverse().forEach(a=>{x.font='700 22px Inter';x.fillStyle=gold?'#e9c46a':'#1df2a0';x.fillText(a.k,ax,wy+wh-30);const kw=x.measureText(a.k).width;x.font='900 34px Inter';x.fillStyle='#fff';x.fillText(String(a.v),ax-kw-8,wy+wh-30);ax-=kw+x.measureText(String(a.v)).width+34});
  // foil + grão
  if(holo||gold){x.save();rr(cx,cy,cw,ch,R);x.clip();x.globalCompositeOperation='overlay';let hl=x.createLinearGradient(cx,cy,cx+cw,cy+ch);
    (gold?['rgba(255,240,180,0)','rgba(255,240,180,.5)','rgba(255,240,180,0)','rgba(255,220,120,.35)','rgba(255,240,180,0)']:['rgba(160,255,255,0)','rgba(97,201,255,.45)','rgba(199,146,255,.4)','rgba(255,154,213,.4)','rgba(255,226,122,.4)','rgba(160,255,255,0)']).forEach((c,i,a)=>hl.addColorStop(i/(a.length-1),c));
    x.fillStyle=hl;x.fillRect(cx,cy,cw,ch);x.restore()}
  x.save();rr(cx,cy,cw,ch,R);x.clip();x.fillStyle=tcGrainPattern(x);x.globalCompositeOperation='multiply';x.globalAlpha=.5;x.fillRect(cx,cy,cw,ch);x.restore();
  x.restore();
}
async function tcDrawBack(x,p,cx,cy,cw){const d=tcData(p),pos=TC_POS[d.g]||d.g;
  x.save();x.translate(cx,cy);x.scale(cw/800,cw/800);const W2=800,H2=Math.round(800*88/63),R=34,ink='#0b4a31',cream='#efe6cf';
  const rr=(X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()};
  x.save();x.shadowColor='rgba(0,0,0,.65)';x.shadowBlur=70;x.shadowOffsetY=30;rr(0,0,W2,H2,R);x.fillStyle=cream;x.fill();x.restore();
  rr(22,22,W2-44,H2-44,14);x.lineWidth=5;x.strokeStyle=ink;x.stroke();
  rr(46,46,W2-92,140,10);x.fillStyle=ink;x.fill();
  x.fillStyle=cream;x.textAlign='left';x.font='800 24px Inter';x.globalAlpha=.85;x.fillText(`Nº ${p.shirtNumber||'—'} · ${pos} · ${p.fan?'Adepto':natPT(p.nationality)||''}`.toUpperCase(),76,96);x.globalAlpha=1;
  x.font='900 46px Inter';x.fillText(String(p.name).toUpperCase(),76,152,W2-300);
  rr(W2-190,66,118,100,12);x.fillStyle=cream;x.fill();x.fillStyle=ink;x.textAlign='center';x.font='900 58px Inter';x.fillText(String(d.ovr??'—'),W2-131,128);x.font='800 18px Inter';x.fillText('OVR',W2-131,154);
  // tabela
  let y=240;const cols=[76,210,520,600,680];
  if(d.rows){x.font='800 20px Inter';x.textAlign='left';x.fillStyle=ink;x.fillText('ADEPTO',76,y);x.textAlign='right';x.fillText('26/27',W2-76,y);x.fillRect(66,y+12,W2-132,3);y+=50;x.font='600 24px ui-monospace,Menlo,monospace';
    d.rows.forEach(r=>{x.textAlign='left';x.fillText(String(r[0]).toUpperCase(),76,y);x.textAlign='right';x.fillText(String(r[1]),W2-76,y);x.setLineDash([6,6]);x.strokeStyle='rgba(11,74,49,.35)';x.lineWidth=1.5;x.beginPath();x.moveTo(66,y+14);x.lineTo(W2-66,y+14);x.stroke();x.setLineDash([]);y+=46});
  }else{x.font='800 20px Inter';x.textAlign='left';['ÉPOCA','CLUBE'].forEach((t,i)=>x.fillText(t,cols[i],y));x.textAlign='right';['J','G','A'].forEach((t,i)=>x.fillText(t,cols[i+2]+40,y));
  x.fillRect(66,y+12,W2-132,3);y+=50;
  const rows=[['26/27','Sporting',p.stats?.matches,p.stats?.goals,p.stats?.assists],...(p.careerStats||[]).filter(r=>r.season!=='2026/27').slice(0,4).map(r=>[String(r.season).replace(/^20/,'').replace('/20','/'),String(r.club).replace(/\s*\(.*\)|\s*\[.*\]/g,''),r.matches,r.goals,r.assists])];
  x.font='600 24px ui-monospace,Menlo,monospace';
  rows.forEach(r=>{x.textAlign='left';x.fillText(r[0],cols[0],y);x.fillText(String(r[1]).slice(0,18),cols[1],y);x.textAlign='right';[2,3,4].forEach(i=>x.fillText(String(r[i]??'—'),cols[i]+40,y));
    x.setLineDash([6,6]);x.strokeStyle='rgba(11,74,49,.35)';x.lineWidth=1.5;x.beginPath();x.moveTo(66,y+14);x.lineTo(W2-66,y+14);x.stroke();x.setLineDash([]);y+=46});}
  // atributos em blocos
  y+=20;d.attrs.forEach(a=>{x.textAlign='left';x.font='800 24px Inter';x.fillStyle=ink;x.fillText(a.k,76,y+18);
    for(let j=0;j<10;j++){x.fillStyle=(a.v??0)>=40+j*5.5?ink:'rgba(11,74,49,.14)';x.fillRect(170+j*48,y,42,20)}
    x.textAlign='right';x.font='700 24px ui-monospace,Menlo,monospace';x.fillStyle=ink;x.fillText(String(a.v??'—'),W2-70,y+18);y+=44});
  // traits
  y+=18;const chips=[...(d.legend?[d.tro+' TROFÉUS PELO SPORTING']:[]),...(d.hon?d.hon.list.map(h=>h.toUpperCase()):[]),...d.traits.map(t=>t.toUpperCase())];
  x.font='800 20px Inter';let cx2=76;chips.forEach((c,i)=>{const w=x.measureText(c).width+30;if(cx2+w>W2-70){cx2=76;y+=50}rr(cx2,y,w,38,5);
    const filled=d.hon&&i>=(d.legend?1:0)&&i<(d.legend?1:0)+d.hon.list.length;if(d.legend&&i===0){x.fillStyle='#b08a33';x.fill();x.fillStyle='#fff8e2'}else if(filled){x.fillStyle=ink;x.fill();x.fillStyle=cream}else{x.lineWidth=2.5;x.strokeStyle=ink;x.stroke();x.fillStyle=ink}
    x.textAlign='center';x.fillText(c,cx2+w/2,y+26);cx2+=w+12});
  x.fillStyle=ink;x.fillRect(66,H2-92,W2-132,3);x.font='700 18px ui-monospace,Menlo,monospace';x.textAlign='left';x.fillText("LION'S DEN · TRADING CARD 26/27",76,H2-58);x.textAlign='right';x.fillText(TC_TIER(d),W2-76,H2-58);
  x.save();rr(0,0,W2,H2,R);x.clip();x.fillStyle=tcGrainPattern(x);x.globalCompositeOperation='multiply';x.globalAlpha=.45;x.fillRect(0,0,W2,H2);x.restore();
  x.restore();
}
/* fundo hi-tech partilhado pelas exportações (Trading Card, onze…) */
async function hudBackground(x,W,H,o){const acc=o.acc||'#1df2a0',accA=o.accA||(a=>`rgba(29,242,160,${a})`),d={ovr:o.watermark};
  // fundo hi-tech: base escura, grelha em perspetiva, feixes, brilhos e linhas de varrimento
  x.fillStyle='#020806';x.fillRect(0,0,W,H);
  let g1=x.createRadialGradient(W*.5,H*.46,40,W*.5,H*.46,W*.95);g1.addColorStop(0,accA(.22));g1.addColorStop(.5,'rgba(12,90,60,.18)');g1.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g1;x.fillRect(0,0,W,H);
  let g2=x.createRadialGradient(W*.1,H*.08,10,W*.1,H*.08,W*.7);g2.addColorStop(0,'rgba(18,82,55,.55)');g2.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g2;x.fillRect(0,0,W,H);
  // grelha (chão em perspetiva)
  x.save();x.strokeStyle=accA(.13);x.lineWidth=1.5;const hy=H*.62,vx=W/2;
  for(let i=-14;i<=14;i++){x.beginPath();x.moveTo(vx+i*28,hy);x.lineTo(vx+i*260,H);x.stroke()}
  for(let k=0;k<14;k++){const y=hy+Math.pow(k/13,2.1)*(H-hy);x.globalAlpha=.35+.65*k/13;x.beginPath();x.moveTo(0,y);x.lineTo(W,y);x.stroke()}x.restore();
  let fade=x.createLinearGradient(0,hy-40,0,hy+160);fade.addColorStop(0,'#020806');fade.addColorStop(1,'rgba(2,8,6,0)');x.fillStyle=fade;x.fillRect(0,hy-40,W,200);
  // grelha fina no topo
  x.strokeStyle='rgba(255,255,255,.035)';x.lineWidth=1;for(let X=0;X<W;X+=54){x.beginPath();x.moveTo(X,0);x.lineTo(X,hy);x.stroke()}for(let Y=0;Y<hy;Y+=54){x.beginPath();x.moveTo(0,Y);x.lineTo(W,Y);x.stroke()}
  // feixes diagonais
  x.save();x.globalCompositeOperation='lighter';[[.2,.10],[.62,.07],[.85,.05]].forEach(([fx,al])=>{let lg=x.createLinearGradient(0,0,W,0);lg.addColorStop(0,'rgba(0,0,0,0)');lg.addColorStop(.5,accA(al));lg.addColorStop(1,'rgba(0,0,0,0)');x.save();x.translate(W*fx,0);x.rotate(.32);x.fillStyle=lg;x.fillRect(-90,-200,180,H*1.4);x.restore()});x.restore();
  if(o.tc){// estilo trading card: mais escuro, raios de "pack opening", padrão hexagonal, brilhos e vinheta
    x.fillStyle='rgba(0,3,2,.55)';x.fillRect(0,0,W,H);
    const cx=W/2,cy=H*.5;
    x.save();x.globalCompositeOperation='lighter';for(let i=0;i<36;i++){const a=i/36*Math.PI*2;x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,H,a,a+Math.PI/72);x.closePath();
      const rg=x.createRadialGradient(cx,cy,0,cx,cy,H*.7);rg.addColorStop(0,accA(i%2?.10:.05));rg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=rg;x.fill()}x.restore();
    x.save();x.strokeStyle=accA(.06);x.lineWidth=1.5;const r=34,hh=r*Math.sqrt(3);for(let yy=-hh;yy<H+hh;yy+=hh)for(let xx=-r*3,k=0;xx<W+r*3;xx+=r*1.5,k++){const oy=yy+(k%2?hh/2:0);x.beginPath();for(let j=0;j<6;j++){const a=j*Math.PI/3;const px=xx+r*.92*Math.cos(a),py=oy+r*.92*Math.sin(a);j?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();x.stroke()}x.restore();
    const halo=x.createRadialGradient(cx,cy,40,cx,cy,W*.75);halo.addColorStop(0,accA(.28));halo.addColorStop(.45,accA(.07));halo.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=halo;x.fillRect(0,0,W,H);
    x.save();x.globalCompositeOperation='lighter';let sd=7;const rnd=()=>(sd=(sd*9301+49297)%233280)/233280;for(let i=0;i<90;i++){const px=rnd()*W,py=rnd()*H,sz=rnd()*2.6+.6,al=rnd()*.5+.15;x.fillStyle=`rgba(255,255,255,${al})`;x.beginPath();x.arc(px,py,sz,0,7);x.fill();
      if(sz>2.6){x.strokeStyle=`rgba(255,255,255,${al*.6})`;x.lineWidth=1;x.beginPath();x.moveTo(px-sz*5,py);x.lineTo(px+sz*5,py);x.moveTo(px,py-sz*5);x.lineTo(px,py+sz*5);x.stroke()}}x.restore();
    const vg=x.createRadialGradient(cx,cy,W*.45,cx,cy,H*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.78)');x.fillStyle=vg;x.fillRect(0,0,W,H);
  }
  // OVR gigante em marca de água
  x.save();x.font='900 620px Inter';x.textAlign='center';x.fillStyle=accA(.06);x.fillText(String(d.ovr??''),W/2,H*.5+210);x.restore();
  // linhas de varrimento
  x.fillStyle='rgba(255,255,255,.018)';for(let Y=0;Y<H;Y+=4)x.fillRect(0,Y,W,1);
  // cantos HUD
  x.strokeStyle=accA(.75);x.lineWidth=4;const ci=26,cl=60;[[ci,ci,1,1],[W-ci,ci,-1,1],[ci,H-ci,1,-1],[W-ci,H-ci,-1,-1]].forEach(([X,Y,a,b])=>{x.beginPath();x.moveTo(X,Y+b*cl);x.lineTo(X,Y);x.lineTo(X+a*cl,Y);x.stroke()});
  x.font='600 20px ui-monospace,Menlo,monospace';x.fillStyle=accA(.6);x.textAlign='left';
  x.save();x.translate(46,H*.5);x.rotate(-Math.PI/2);x.textAlign='center';x.fillText(o.left||'',0,0);x.restore();
  x.save();x.translate(W-46,H*.5);x.rotate(Math.PI/2);x.textAlign='center';x.fillText(o.right||'LIONSDEN.SYS',0,0);x.restore();
  if(o.bgOnly)return;
  // branding compacto, como o cabeçalho da app
  const logo=await tcLoadImg([NB+'logo.svg']);
  if(o.compact){// cabeçalho numa linha só (formato 1:1): marca e título à mesma escala
    // marca como no cabeçalho da app (ícone 34px + LION'S DEN espaçado + 1906), à escala 1.6
    if(logo){x.save();x.shadowColor=accA(.45);x.shadowBlur=18;x.drawImage(logo,80,50,54,54);x.restore()}
    x.textAlign='left';const ls=x.letterSpacing!==undefined;
    x.fillStyle='#fff';x.font='800 26px Inter';if(ls)x.letterSpacing='3.6px';x.fillText("LION'S DEN",150,78);
    x.fillStyle='rgba(233,255,246,.55)';x.font='600 17px Inter';if(ls)x.letterSpacing='5.4px';x.fillText('1906',151,101);if(ls)x.letterSpacing='0px';
    // título: última palavra a verde (O MEU ONZE)
    const t=String(o.tag1||''),sp=t.lastIndexOf(' '),t1=sp>0?t.slice(0,sp+1):'',t2=sp>0?t.slice(sp+1):t;
    x.textAlign='left';x.font='900 38px Inter';const w1=x.measureText(t1).width,w2=x.measureText(t2).width,tx=W-80-w1-w2;
    x.fillStyle='#fff';x.fillText(t1,tx,89);x.fillStyle=acc;x.shadowColor=accA(.6);x.shadowBlur=24;x.fillText(t2,tx+w1,89);x.shadowBlur=0;
    if(o.tag2){x.textAlign='right';x.font='700 15px ui-monospace,Menlo,monospace';x.fillStyle='rgba(233,255,246,.55)';x.fillText(o.tag2,tx-20,87)}
    x.fillStyle=accA(.3);x.fillRect(80,110,W-160,2);return}
  // marca como no cabeçalho da app (ícone + LION'S DEN espaçado + 1906), à escala 1.9
  if(logo){x.save();x.shadowColor=accA(.45);x.shadowBlur=22;x.drawImage(logo,80,92,64,64);x.restore()}
  {const ls=x.letterSpacing!==undefined;x.textAlign='left';
   x.fillStyle='#fff';x.font='800 31px Inter';if(ls)x.letterSpacing='4.3px';x.fillText("LION'S DEN",162,120);
   x.fillStyle='rgba(233,255,246,.55)';x.font='600 20px Inter';if(ls)x.letterSpacing='6.4px';x.fillText('1906',163,148);if(ls)x.letterSpacing='0px'}
  x.textAlign='right';x.font='700 20px ui-monospace,Menlo,monospace';x.fillStyle=acc;x.fillText(o.tag1||'',W-80,118);x.fillStyle='rgba(233,255,246,.55)';x.fillText(o.tag2||'',W-80,146);
  x.fillStyle=accA(.35);x.fillRect(80,186,W-160,2);
}
async function hudLink(x,W,H,accA,ly=H-128,sm=false){const link='lionsdenscp.web.app',fs=sm?15:30,bh=sm?32:72,pad=sm?40:96;x.font=`800 ${fs}px Inter`;const lw=x.measureText(link).width+pad,by=ly-fs*.36-bh/2;
  x.beginPath();x.roundRect?x.roundRect(W/2-lw/2,by,lw,bh,bh/2):x.rect(W/2-lw/2,by,lw,bh);x.fillStyle='rgba(3,12,8,.85)';x.fill();x.lineWidth=2.5;x.strokeStyle=accA(.8);x.stroke();
  x.fillStyle='#e9fff6';x.textAlign='center';x.fillText(link,W/2,ly)}
async function tcCanvas(p,side='front',H0=1920){
  try{await Promise.all([document.fonts.load('900 120px Inter'),document.fonts.load('800 40px Inter')])}catch{}
  const d=tcData(p),W=1080,H=H0,K=H/1920,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const acc=d.legend?'#e9c46a':d.holo?'#7df3ff':'#1df2a0',accA=a=>d.legend?`rgba(233,196,106,${a})`:d.holo?`rgba(125,243,255,${a})`:`rgba(29,242,160,${a})`;
  await hudBackground(x,W,H,{tc:true,acc,accA,watermark:d.ovr,left:`SCP // ${TC_TIER(d)} // Nº ${String(p.shirtNumber??'').padStart(2,'0')} // OVR ${d.ovr??'—'}`,right:'LIONSDEN.SYS // TRADING CARD 26/27',tag1:'TRADING CARD',tag2:'ÉPOCA 26/27'});
  // carta(s) com rotação dinâmica — o grupo é sempre ajustado à zona livre entre o cabeçalho e o link
  const specs=side==='both'?[[tcDrawBack,W*.36,290,640,.12],[tcDrawFront,W*.02,610,690,-.08]]:[[side==='back'?tcDrawBack:tcDrawFront,(W-820)/2,0,820,side==='back'?.025:-.025]];
  const bb=specs.map(([,cx,cy,cw,rot])=>{const ch=cw*88/63,hw=(Math.abs(Math.cos(rot))*cw+Math.abs(Math.sin(rot))*ch)/2,hh=(Math.abs(Math.sin(rot))*cw+Math.abs(Math.cos(rot))*ch)/2,mx=cx+cw/2,my=cy+ch/2;return [mx-hw,my-hh,mx+hw,my+hh]});
  const gx0=Math.min(...bb.map(b=>b[0])),gy0=Math.min(...bb.map(b=>b[1])),gx1=Math.max(...bb.map(b=>b[2])),gy1=Math.max(...bb.map(b=>b[3]));
  const top=225,bot=H-128-36-10-48,availH=bot-top,availW=W-140;const sc=Math.min(1,availH/(gy1-gy0),availW/(gx1-gx0));
  const ox=W/2-(gx0+gx1)/2*sc,oy=top+(availH-(gy1-gy0)*sc)/2-gy0*sc;
  for(const [fn,cx,cy,cw,rot] of specs){const w=cw*sc,ch=w*88/63;x.save();x.translate(ox+(cx+cw/2)*sc,oy+(cy+cw*88/63/2)*sc);x.rotate(rot);x.shadowColor=accA(.35);x.shadowBlur=90;await fn(x,p,-w/2,-ch/2,w);x.restore()}
  await hudLink(x,W,H,accA);
  return cv;
}
/* wallpaper: só a frente da carta, maximizada, mesmo fundo, sem textos */
async function tcWallpaper(fid){const p=fid==='fan'?fanCardP():IDX.pByFid[String(fid)];if(!p)return;toast('<b>A preparar o wallpaper…</b>','',1200);
  try{await Promise.all([document.fonts.load('900 120px Inter'),document.fonts.load('800 40px Inter')])}catch{}
  const d=tcData(p),sw=Math.min(screen.width,screen.height)||390,sh=Math.max(screen.width,screen.height)||844,W=1290,H=Math.round(Math.min(2.3,Math.max(1.6,sh/sw))*W);
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const acc=d.legend?'#e9c46a':d.holo?'#7df3ff':'#1df2a0',accA=a=>d.legend?`rgba(233,196,106,${a})`:d.holo?`rgba(125,243,255,${a})`:`rgba(29,242,160,${a})`;
  await hudBackground(x,W,H,{tc:true,acc,accA,watermark:'',left:'',right:' ',bgOnly:true});
  const top=H*.27,bot=H*.93,cw=Math.min(W*.84,(bot-top)*63/88),ch=cw*88/63,cy=top+(bot-top-ch)/2;
  x.save();x.translate(W/2,cy+ch/2);x.rotate(-.02);x.shadowColor=accA(.4);x.shadowBlur=110;await tcDrawFront(x,p,-cw/2,-ch/2,cw);x.restore();
  cv.toBlob(b=>deliverShare('save',b,{name:`wallpaper-${shortName(p.name)}.png`.toLowerCase().replace(/[^a-z0-9.\-]+/g,'-'),tweet:'',title:'Wallpaper · '+p.name}),'image/png');vibrate(20)}
let TC_SIDE='front';
async function tcExport(fid,mode){const p=fid==='fan'?fanCardP():IDX.pByFid[String(fid)];if(!p)return;toast('<b>A preparar a imagem…</b>','',1200);
  if(mode==='share')mode='ig';
  const cv=await tcCanvas(p,TC_SIDE,mode==='ig'?1920:1440);
  const fn=`trading-card-${shortName(p.name)}-${TC_SIDE}.png`.toLowerCase().replace(/[^a-z0-9.\-]+/g,'-');
  const tweet=fid==='fan'?`Esta é a minha Trading Card de adepto do Sporting! 🦁🟢\n\n📲 Faz a tua em ${APP_URL}`:`A Trading Card de ${p.name} 🦁🟢\n\n📲 Vê todas em ${APP_URL}`;
  if(mode==='x')copyText(tweet);else if(mode==='ig')copyText(APP_URL);
  cv.toBlob(b=>deliverShare(mode,b,{name:fn,tweet,title:'Trading Card · '+p.name}),'image/png');vibrate(20);
}
/* ---- Estatísticas ---- */
let ST_COMP='geral',ST_PERIOD=null,ST_LEAD=null;
function stCompute(key){
  const fx=officialDone(key);
  const side={home:{m:0,pts:0,gf:0,ga:0,cs:0,w:0,d:0,l:0},away:{m:0,pts:0,gf:0,ga:0,cs:0,w:0,d:0,l:0}};
  const per=[0,0,0,0,0,0].map(()=>({f:0,a:0,goals:[]}));
  const T={n:0,gf:0,ga:0,xg:0,xga:0,xgN:0,sh:0,sha:0,sot:0,sota:0,cor:0,cora:0,pos:0,posN:0,pass:0,passN:0,cs:0,W:0,D:0,L:0};
  fx.forEach(f=>{
    const h=isHome(f),gf=+(h?f.goals.home:f.goals.away),ga=+(h?f.goals.away:f.goals.home),s=side[h?'home':'away'];
    s.m++;s[gf>ga?'w':gf<ga?'l':'d']++;s.gf+=gf;s.ga+=ga;s.pts+=gf>ga?3:gf===ga?1:0;if(!ga)s.cs++;T.gf+=gf;T.ga+=ga;if(!ga)T.cs++;T[gf>ga?'W':gf<ga?'L':'D']++;
    const det=IDX.det[String(f.id)];
    (det?.incidents?.incidents||[]).filter(i=>i.incidentType==='goal').forEach(i=>{const t=+i.time||0,b=Math.min(5,Math.max(0,Math.floor((Math.min(t,90)-1)/15))),ours=!!i.isHome===h;per[b][ours?'f':'a']++;per[b].goals.push({ours,t:i.time,who:i.player?.name||i.description,opp:opp(f)?.name,date:f.date})});
    const st=n=>{const it=statItem(det,n);return it?{us:numOf(h?it.home:it.away),th:numOf(h?it.away:it.home),raw:h?it.home:it.away}:null};
    const sh=st('Total shots');if(!sh)return;T.n++;
    const xg=st('Expected goals (xG)');if(xg&&xg.us!=null){T.xg+=xg.us;T.xga+=xg.th||0;T.xgN++}
    T.sh+=sh.us||0;T.sha+=sh.th||0;const so=st('Shots on target');if(so){T.sot+=so.us||0;T.sota+=so.th||0}
    const co=st('Corners');if(co){T.cor+=co.us||0;T.cora+=co.them||0}const po=st('Ball possession');if(po?.us!=null){T.pos+=po.us;T.posN++}
    const ap=st('Accurate passes');const pp=ap&&String(ap.raw).match(/\((\d+)%\)/);if(pp){T.pass+=+pp[1];T.passN++}
  });
  return {fx,side,per,T};
}
function stLeaders(key){
  const agg={};
  Object.values(D['player-analysis']?.matches||{}).forEach(m=>{if(key!=='geral'&&m.comp!==key)return;
    Object.entries(m.players||{}).forEach(([pid,r])=>{const p=IDX.pByFid[pid],s=r.s||{},min=+((s.minutes_played||[0])[0]||0);if(!p||!min)return;
      const a=agg[pid]=agg[pid]||{p,min:0,rs:0,rn:0,kp:0,dr:0,dw:0,dl:0,g:0,as:0,xg:0};const v=k=>+((s[k]||[0])[0]||0);
      a.min+=min;const rt=v('rating_title');if(rt){a.rs+=rt;a.rn++}a.kp+=v('chances_created');a.dr+=v('dribbles_succeeded');a.dw+=v('duel_won');a.dl+=v('duel_lost');a.g+=v('goals');a.as+=v('assists');a.xg+=v('expected_goals')})});
  let rows=Object.values(agg);const mx=Math.max(0,...rows.map(r=>r.min)),reg=rows.filter(r=>r.min>=mx*.25);
  const by=(arr,f)=>arr.map(r=>({p:r.p,v:f(r)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  // golos e assistências: usa o maior valor entre as estatísticas por jogo e as do perfil (que contam todos os jogos oficiais)
  const CL={'primeira-liga':'Liga Portugal','champions':'Champions League','taca-portugal':'Taça de Portugal','taca-liga':'Taça da Liga'};
  const prof=(p,k)=>key==='geral'?+(p.stats?.[k]||0):+((p.stats?.byCompetition||{})[CL[key]]?.[k]||0);
  IDX.squad.forEach(p=>{const pid=String(p.fotmob_id);if(!agg[pid]&&(prof(p,'goals')||prof(p,'assists')))agg[pid]={p,min:0,rs:0,rn:0,kp:0,dr:0,dw:0,dl:0,g:0,as:0,xg:0};if(agg[pid]){agg[pid].g=Math.max(agg[pid].g,prof(p,'goals'));agg[pid].as=Math.max(agg[pid].as,prof(p,'assists'))}});
  rows.splice(0,rows.length,...Object.values(agg));
  return {rating:by(reg.filter(r=>r.rn),r=>r.rs/r.rn),goals:by(rows,r=>r.g),assists:by(rows,r=>r.as),kp:by(rows,r=>r.kp),dr:by(rows,r=>r.dr),duel:by(reg.filter(r=>r.dw+r.dl>=20),r=>r.dw/(r.dw+r.dl)*100),xg:by(rows,r=>r.xg)};
}
function leadCard(id,title,list,f,max){
  if(!list.length)return '';const open=ST_LEAD===id,top=list.slice(0,open?10:3),hi=max||list[0].v;
  return `<div class="panel pad" style="cursor:pointer" onclick="ST_LEAD=ST_LEAD==='${id}'?null:'${id}';render()"><div class="kick" style="font-size:10px;margin-bottom:6px">${title}</div>
   ${top.map((x,i)=>`<a href="${playerHref(x.p)}" onclick="event.stopPropagation()" style="display:block;padding:7px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px"><span style="display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${open?`<span class="mut">${i+1}.</span>`:''}<img class="face lf" src="${esc(photoLo(x.p))}" alt="" onerror="this.style.visibility='hidden'">${esc(shortName(x.p.name))}</span><b class="num" style="font-size:17px">${f(x.v)}</b></div><div class="rx-bar" style="height:5px;margin-top:6px"><i style="width:${Math.max(4,x.v/hi*100)}%"></i></div></a>`).join('')}
   ${list.length>3?`<div class="link" style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;margin-top:6px">${open?'Mostrar menos':'Top '+Math.min(10,list.length)}</div>`:''}</div>`;
}
function donut(v,l){const p=v==null?0:Math.max(0,Math.min(100,v)),r=42,c=2*Math.PI*r;return `<div class="donut"><svg viewBox="0 0 100 100"><defs><linearGradient id="dg"><stop offset="0" stop-color="#00c27a"/><stop offset="1" stop-color="#7dffd0"/></linearGradient></defs><circle class="bg" cx="50" cy="50" r="${r}"/><circle class="fg" cx="50" cy="50" r="${r}" stroke-dasharray="${c*p/100} ${c}" transform="rotate(-90 50 50)"/><text x="50" y="57" text-anchor="middle">${v==null?'—':Math.round(v)+'%'}</text></svg><div>${l}</div></div>`}
const AXI={goal:fi('football'),xg:fi('bullseye'),shot:fi('arrow-up-right'),def:fi('shield'),flag:fi('flag-alt'),glove:fi('hand-paper')};
route('stats',()=>{
  const keys=[['geral','Todas'],['primeira-liga','Liga'],['champions','Champions'],['taca-portugal','Taça de Portugal'],['taca-liga','Taça da Liga']].filter(([k])=>k==='geral'||officialDone(k).length);
  if(!keys.some(k=>k[0]===ST_COMP))ST_COMP='geral';
  const viewChips=`<div class="tk-seg" style="margin:14px 0 4px">${[['numeros','Números'],['analise','Análise']].map(([k,l])=>`<button class="${ST_VIEW===k?'on':''}" onclick="ST_VIEW='${k}';render()">${l}</button>`).join('')}</div>`;
  if(ST_VIEW==='analise')return `<div><div class="kick">Época 2026/27 · jogos oficiais</div><div class="h1">Análise</div></div>${viewChips}
  <div class="chips an-chips">${keys.map(([k,l])=>`<button class="chip ${ST_COMP===k?'on':''}" onclick="ST_COMP='${k}';render()">${l}</button>`).join('')}</div><div class="an-wrap">${analiseUI(ST_COMP)}</div>`;
  const {fx,side,per,T}=stCompute(ST_COMP),L=stLeaders(ST_COMP),hs=side.home,as=side.away,N=fx.length||1,n=T.n||1;
  const hrow=(a,l,b)=>`<div style="display:grid;grid-template-columns:60px 1fr 60px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)"><b class="num" style="font-size:21px">${a}</b><span style="text-align:center;font-size:13px;color:var(--sub)">${l}</span><b class="num" style="font-size:21px;text-align:right">${b}</b></div>`;
  const mx=Math.max(1,...per.map(p=>Math.max(p.f,p.a))),lab=['0-15','16-30','31-45','46-60','61-75','76-90'];
  const vs=(a,l,b,d=0)=>{const t=(a||0)+(b||0)||1;return `<div class="sbar"><div class="top"><b class="win">${fmt1(a,d)}</b><span>${l}</span><b>${fmt1(b,d)}</b></div><div class="bars"><i class="us" style="width:${a/t*100}%"></i><i style="width:${b/t*100}%"></i></div></div>`};
  const pts=T.W*3+T.D;
  return `<div><div class="kick">Época 2026/27 · jogos oficiais</div><div class="h1">Estatísticas</div></div>${viewChips}
  <div class="chips sec" style="margin-top:14px">${keys.map(([k,l])=>`<button class="chip ${ST_COMP===k?'on':''}" onclick="ST_COMP='${k}';ST_PERIOD=null;render()">${l}</button>`).join('')}</div>
  <div class="grid3" style="margin-top:12px"><div class="panel kpi"><span>Jogos</span><b class="num">${fx.length}</b><small>${T.W}V · ${T.D}E · ${T.L}D</small></div><div class="panel kpi neon"><span>Vitórias</span><b class="num">${fx.length?Math.round(T.W/N*100)+'%':'—'}</b><small>${pts} pts (3/1/0)</small></div><div class="panel kpi"><span>Saldo</span><b class="num">${T.gf-T.ga>0?'+':''}${T.gf-T.ga}</b><small>${T.gf} marcados · ${T.ga} sofridos</small></div></div>
  <div class="cols">
   <section class="sec"><div class="kick" style="margin-bottom:10px">Total · Casa · Fora</div>${(()=>{
     const tt={m:hs.m+as.m,pts:hs.pts+as.pts,gf:hs.gf+as.gf,ga:hs.ga+as.ga,cs:hs.cs+as.cs,w:hs.w+as.w,d:hs.d+as.d,l:hs.l+as.l};
     const f1=v=>v.toFixed(1).replace('.',','),ppg=x=>x.m?f1(x.pts/x.m):'—',pct=(v,t)=>t?v/t*100:0;
     const pill=(k,cls,x)=>`<div class="hf-p ${cls}"><span class="hf-k">${k}</span><b class="num">${ppg(x)}</b><small>pts/jogo · ${x.m} jogos</small>
       <div class="hf-wdl"><i class="w" style="flex:${x.w||0.0001}"></i><i class="d" style="flex:${x.d||0.0001}"></i><i class="l" style="flex:${x.l||0.0001}"></i></div>
       <div class="hf-rec"><span>${x.w}V</span><span>${x.d}E</span><span>${x.l}D</span></div></div>`;
     const split=(lab,a,b,unit,rate)=>{const t=a+b;return `<div class="hf-r"><div class="hf-rh"><span>${lab}</span><b class="num">${t}</b></div>
       <div class="hf-bar">${t?`<i class="c" style="width:${pct(a,t)}%"><em>${a}</em></i><i class="f" style="width:${pct(b,t)}%"><em>${b}</em></i>`:'<i class="z"></i>'}</div>
       ${rate?`<div class="hf-rt"><span>${rate(hs)} casa</span><span>${rate(as)} fora</span></div>`:''}</div>`};
     const pg=k=>x=>x.m?f1(x[k]/x.m)+'/jogo':'—';
     return `<div class="panel hf"><div class="hf-pills">${pill('Total','t',tt)}${pill('Casa','c',hs)}${pill('Fora','f',as)}</div>
       <div class="hf-rows">${split('Golos marcados',hs.gf,as.gf,'',pg('gf'))}${split('Golos sofridos',hs.ga,as.ga,'',pg('ga'))}${split('Jogos sem sofrer',hs.cs,as.cs,'',x=>x.m?Math.round(x.cs/x.m*100)+'%':'—')}</div>
       <div class="hf-leg"><span><i class="c"></i>Casa</span><span><i class="f"></i>Fora</span></div></div>`})()}</section>
   <section class="sec"><div class="kick" style="margin-bottom:10px">Golos por período</div><div class="panel pad"><div class="bars6">${per.map((p,i)=>`<button class="${ST_PERIOD===i?'on':''}" onclick="ST_PERIOD=ST_PERIOD===${i}?null:${i};render()"><div class="pair"><div class="b f" style="height:${p.f/mx*100}%"><em>${p.f}</em></div><div class="b a" style="height:${p.a/mx*100}%"><em>${p.a}</em></div></div><label>${lab[i]}</label></button>`).join('')}</div>
    ${ST_PERIOD!=null?`<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line);font-size:12.5px;line-height:1.7">${per[ST_PERIOD].goals.sort((a,b)=>a.date-b.date).map(g=>`<div class="${g.ours?'':'mut'}"><b class="mono">${esc(g.t)}'</b> ${esc(shortName(g.who))} · ${g.ours?'vs':'pelo'} ${esc(g.opp||'')}</div>`).join('')||'<span class="mut">Sem golos neste período.</span>'}</div>`:''}
    <div class="legend"><span><i style="background:var(--neon)"></i>Marcados</span><span><i style="background:#6f8079"></i>Sofridos</span><span class="mut">Toca num período para ver os golos</span></div></div></section>
  </div>
  <section class="sec"><div class="sec-h"><span class="kick">Líderes do plantel</span><button class="link" onclick="ST_LEAD=ST_LEAD==='goals'?null:'goals';render()">${ST_LEAD==='goals'?'Fechar':'Ver marcadores'}</button></div>
   ${ST_LEAD==='goals'?`<div style="margin-bottom:10px">${leadCard('goals','Marcadores',L.goals,v=>v)}</div>`:''}
   <div class="grid2">${leadCard('goals2','Golos',L.goals,v=>v)}${leadCard('assists','Assistências',L.assists,v=>v)}${leadCard('rating','Nota média',L.rating,v=>fmt1(v),10)}${leadCard('kp','Passes-chave',L.kp,v=>v)}${leadCard('dr','Dribles certos',L.dr,v=>v)}${leadCard('duel','Duelos ganhos',L.duel,v=>Math.round(v)+'%',100)}${leadCard('xg','Golos esperados (xG)',L.xg,v=>fmt1(v))}</div></section>
  <div class="cols">
   <section class="sec"><div class="kick" style="margin-bottom:10px">Análise da equipa · por jogo</div>${(()=>{
      const f1=(v,d=1)=>v==null||!isFinite(v)?'—':v.toFixed(d).replace('.',',');
      const gf=T.gf/N,ga=T.ga/N,xg=T.xgN?T.xg/T.xgN:null,xga=T.xgN?T.xga/T.xgN:null,sh=T.n?T.sh/n:null,sha=T.n?T.sha/n:null,co=T.n?T.cor/n:null,coa=T.n&&T.cora?T.cora/n:null,csp=N?T.cs/N*100:0;
      const seg=(v,o,max,inv)=>{const k=12,on=Math.round(Math.min(1,(v||0)/max)*k),oo=o==null?-1:Math.round(Math.min(1,o/max)*k);
        return `<div class="ax-seg">${Array.from({length:k},(_,i)=>`<i class="${i<on?(inv?'on-r':'on'):''}${i===oo-1?' mk':''}"></i>`).join('')}</div>`};
      const delta=(d,goodUp,txt)=>{if(d==null||!isFinite(d))return '';if(Math.abs(d)<0.05)return `<span class="ax-d">≈</span> ${txt.replace(/^(acima|abaixo) d[oa]s? ?/,'em linha com o ').replace(/^que o adversário/,'igual ao adversário').replace(/golos (acima|abaixo) do esperado/,'em linha com o esperado')}`;const up=d>=0,good=goodUp?up:!up;return `<span class="ax-d ${good?'g':'b'}">${up?'▲':'▼'} ${f1(Math.abs(d))}</span> ${txt}`};
      const tile=(ic,lab,val,unit,bar,note)=>`<div class="ax-t"><div class="ax-h"><span class="ax-ic">${ic}</span><span>${lab}</span></div><div class="ax-v"><b class="num">${val}</b><small>${unit}</small></div>${bar}<div class="ax-n">${note}</div></div>`;
      const eff=xg!=null?gf-xg:null,conv=T.gf&&T.sh?T.sh/T.gf:null,ontar=T.sh?T.sot/T.sh*100:null;
      return `<div class="panel ax">
        <div class="ax-top"><div><span class="ax-k">Balanço por jogo</span><b class="num">${gf-ga>=0?'+':''}${f1(gf-ga)}</b><small>saldo de golos</small></div>
          <div class="ax-dual"><div><span>Ataque</span><i style="width:${Math.min(100,gf/4*100)}%"></i><b class="num">${f1(gf)}</b></div><div><span>Defesa</span><i class="r" style="width:${Math.min(100,ga/4*100)}%"></i><b class="num">${f1(ga)}</b></div></div></div>
        <div class="ax-g">
        ${tile(AXI.goal,'Golos marcados',f1(gf),'/jogo',seg(gf,ga,4),delta(gf-ga,true,'que o adversário'))}
        ${tile(AXI.xg,'Golos esperados (xG)',f1(xg),'/jogo',seg(xg,xga,4),eff!=null?delta(eff,true,eff>=0?'golos acima do esperado':'golos abaixo do esperado'):'Sem dados de xG')}
        ${tile(AXI.shot,'Remates',f1(sh,0),'/jogo',seg(sh,sha,25),conv?`1 golo a cada <b>${f1(conv)}</b> remates · ${Math.round(ontar)}% à baliza`:'')}
        ${tile(AXI.def,'Golos sofridos',f1(ga),'/jogo',seg(ga,xga,4,1),xga!=null?delta(ga-xga,false,ga<=xga?'abaixo do xG contra':'acima do xG contra'):'')}
        ${tile(AXI.flag,'Cantos',f1(co),'/jogo',seg(co,coa,10),coa!=null?delta(co-coa,true,'que o adversário'):`${T.cor} cantos em ${n} jogos`)}
        ${tile(AXI.glove,'Jogos sem sofrer',T.cs,`de ${N}`,`<div class="ax-bar"><i style="width:${csp}%"></i></div>`,`<b>${Math.round(csp)}%</b> dos jogos com a baliza a zero`)}
        </div>
        <div class="ax-leg"><span><i class="on"></i>Sporting</span><span><i class="mk"></i>Média do adversário (xG contra nos sofridos)</span></div></div>`})()}
    <div class="mut" style="font-size:11px;margin:8px 2px">Médias de ${T.n} dos ${fx.length} jogos com estatísticas.</div>
    <div class="panel pad grid3">${donut(T.posN?T.pos/T.posN:null,'Posse')}${donut(T.passN?T.pass/T.passN:null,'Passe certo')}${donut(T.sh?T.sot/T.sh*100:null,'Remates à baliza')}</div></section>
   <section class="sec"><div class="kick" style="margin-bottom:10px">Sporting vs adversários · total</div><div class="panel pad">${vs(T.gf,'Golos',T.ga)}${T.xgN?vs(T.xg,'Golos esperados (xG)',T.xga,1):''}${T.n?vs(T.sh,'Remates',T.sha)+vs(T.sot,'Remates à baliza',T.sota):''}</div></section>
  </div>`;
});

/* ---- Classificações ---- */
let CL_COMP='primeira-liga';
route('classificacao',()=>{
  const sc=D['standings-competitions']||{};const opts=[['primeira-liga','Liga Portugal'],['champions','Champions'],['taca-portugal','Taça de Portugal'],['taca-liga','Taça da Liga']];
  const c=sc[CL_COMP]||(CL_COMP==='primeira-liga'?D.standings:null)||{};let body='';
  if((c.table||[]).length)body=`<div class="panel" style="overflow-x:auto"><table class="tbl"><tr><th>#</th><th style="text-align:left">Equipa</th><th>J</th><th>V</th><th>E</th><th>D</th><th>DG</th><th>Pts</th></tr>${c.table.map(r=>`<tr class="${r.team?.id==SPORTING_ID?'us':''}"><td class="mono">${r.position}</td><td class="tm">${crest(r.team,'xs')}${esc(r.team?.shortName||r.team?.name)}</td><td>${r.playedGames}</td><td>${r.won}</td><td>${r.draw}</td><td>${r.lost}</td><td>${r.goalDifference>0?'+':''}${r.goalDifference}</td><td><b>${r.points}</b></td></tr>`).join('')}</table></div>`;
  else if((c.rounds||[]).length)body=c.rounds.map(r=>`<div class="month">${esc(r.label||r.stage)}</div>${(r.matchups||[]).map(m=>`<div class="panel pad" style="margin-bottom:10px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px"><div style="display:flex;gap:8px;align-items:center">${crest(m.home,'sm')}<b style="font-size:13px">${esc(m.home?.name)}</b></div><div class="num" style="font-size:20px;font-weight:700">${m.homeScore!=null?m.homeScore+' – '+m.awayScore:'<span class="mut" style="font-size:12px">'+esc(m.date_label||'por jogar')+'</span>'}</div><div style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><b style="font-size:13px;text-align:right">${esc(m.away?.name)}</b>${crest(m.away,'sm')}</div></div>`).join('')}`).join('');
  else body='<div class="panel empty">Sem dados para esta competição.</div>';
  return `<div><div class="kick">Época 2026/27</div><div class="h1">Classificações</div></div><div class="chips sec" style="margin:14px 0">${opts.map(([k,l])=>`<button class="chip ${CL_COMP===k?'on':''}" onclick="CL_COMP='${k}';render()">${l}</button>`).join('')}</div>${body}`;
});

/* ---- Modalidades ---- */
const SPORT_IC=Object.fromEntries(Object.entries({futsal:'football','hoquei-em-patins':'ball',judo:'uniform-martial-arts',ginastica:'gym',hoquei:'ball',andebol:'goal-net',basquetebol:'basketball',voleibol:'volleyball','voleibol-feminino':'volleyball','basquetebol-feminino':'basketball',atletismo:'running'}).map(([k,v])=>[k,fi(v)]));
function modUpcoming(n){const now=Date.now();return (D.modalidades?.sports||[]).flatMap(s=>(s.fixtures||[]).map(x=>({...x,label:s.label,key:s.key}))).filter(x=>Date.parse(x.date)>now-2*3600e3&&!x.score&&x.home_score==null).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)).slice(0,n)}
function modRow(x){const d=new Date(x.date);return `<div class="li" style="padding:12px 16px"><div style="display:flex;gap:12px;align-items:center"><span style="font-size:22px">${SPORT_IC[x.key||x.sport]||fi('court-sport')}</span><div><b>${esc(x.label||x.sport_label)} · ${x.home_away==='casa'?'Sporting vs ':'vs '}${esc(x.opponent)}${x.home_away==='fora'?' (fora)':''}</b><small>${esc(x.competition||'')}</small></div></div><small style="text-align:right;white-space:nowrap">${WD[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}<br><b class="mono" style="color:var(--txt)">${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}</b></small></div>`}
let MOD_SP=null;
route('modalidades',()=>{
  const sp=D.modalidades?.sports||[];if(!MOD_SP&&sp[0])MOD_SP=sp[0].key;const s=sp.find(x=>x.key===MOD_SP)||sp[0];
  if(!s)return '<div class="panel empty">Sem dados das modalidades.</div>';
  const now=Date.now(),up=(s.fixtures||[]).filter(x=>Date.parse(x.date)>now-2*3600e3).slice(0,8),res=(s.results||[]).slice(0,8);
  const tb=Array.isArray(s.standings)?s.standings[0]:s.standings;
  return `<div><div class="kick">Ecletismo</div><div class="h1">Modalidades</div></div>
  <div class="chips sec" style="margin:14px 0">${sp.map(x=>`<button class="chip ${x.key===s.key?'on':''}" onclick="MOD_SP='${x.key}';render()">${SPORT_IC[x.key]||''} ${esc(x.label)}</button>`).join('')}</div>
  <div class="cols"><section><div class="kick" style="margin-bottom:10px">Próximos jogos</div><div class="panel">${up.map(x=>modRow({...x,label:s.label,key:s.key})).join('')||'<div class="empty">Sem jogos agendados.</div>'}</div>
   <div class="kick" style="margin:20px 0 10px">Resultados</div><div class="panel">${res.map(r=>`<div class="li" style="padding:12px 16px"><span>${esc(r.home||r.home_team||'')} <b class="num">${esc(r.home_score??r.score?.home??'')}–${esc(r.away_score??r.score?.away??'')}</b> ${esc(r.away||r.away_team||r.opponent||'')}</span><small>${r.date?dayISO(String(r.date).slice(0,10)):''}</small></div>`).join('')||'<div class="empty">Sem resultados.</div>'}</div></section>
  <section class="sec">${tb?`<div class="kick" style="margin-bottom:10px">${esc(tb.competition||'Classificação')}</div><div class="panel" style="overflow-x:auto"><table class="tbl"><tr><th>#</th><th style="text-align:left">Equipa</th><th>J</th><th>Pts</th></tr>${(tb.table||tb.rows||[]).slice(0,16).map((r,i)=>`<tr class="${r.sporting||/sporting/i.test(r.team?.name||r.team||r.name||'')?'us':''}"><td class="mono">${r.pos||r.position||i+1}</td><td class="tm">${esc(r.team?.name||r.team||r.name)}</td><td>${r.played??r.playedGames??''}</td><td><b>${r.points??''}</b></td></tr>`).join('')}</table></div>`:''}</section></div>`;
});

/* ---- Notícias ---- */
let NW_SRC='all';
route('noticias',()=>{
  const items=[...(D.news?.items||[]),...(D.modalidades?.news||[])];const srcs=[...new Set(items.map(n=>n.source).filter(Boolean))];
  const list=items.filter(n=>NW_SRC==='all'||n.source===NW_SRC).sort((a,b)=>Date.parse(b.published||0)-Date.parse(a.published||0)).slice(0,60);
  return `<div><div class="kick">Atualidade</div><div class="h1">Notícias</div></div><div class="chips sec" style="margin:14px 0">${['all',...srcs].map(s=>`<button class="chip ${NW_SRC===s?'on':''}" onclick="NW_SRC='${esc(s)}';render()">${s==='all'?'Todas':esc(s)}</button>`).join('')}</div>
  <div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${list.map(newsCard).join('')}</div>`;
});

/* ---- Definições ---- */
route('definicoes',()=>`<div><div class="kick">App</div><div class="h1">Definições</div></div>
 <div class="panel pad sec" style="margin-top:14px">
  <div class="li"><div><b>Notificações de jogo</b><small>Golos, início e final, mesmo com a app fechada</small></div><button class="btn sm ${alertsOn()?'ghost':''}" onclick="enableAlerts()">${alertsOn()?'Desligar':'Ativar'}</button></div>
  <div class="li"><div><b>Modo calmo</b><small>Desliga o fundo animado e as transições</small></div><button class="btn sm ghost" onclick="LS.set('calm',!LS.get('calm',false));document.body.classList.toggle('calm',LS.get('calm',false));render()">${LS.get('calm',false)?'Ligado':'Desligado'}</button></div>
  <div class="li"><div><b>Dados da Fan Zone</b><small>Palpites, onze ideal e votos ficam só neste dispositivo</small></div><button class="btn sm ghost" onclick="if(confirm('Apagar palpites, onze ideal e votos deste dispositivo?')){Object.keys(localStorage).filter(k=>k.startsWith('ldn.')).forEach(k=>localStorage.removeItem(k));render()}">Apagar</button></div>
  <div class="li"><div><b>Estatísticas de utilização</b><small>Dados anónimos de utilização (Google Analytics) para melhorar a app. Sem publicidade.</small></div><button class="btn sm ${LS.get('consent',null)==='yes'?'':'ghost'}" onclick="consentSet(LS.get('consent',null)==='yes'?'no':'yes')">${LS.get('consent',null)==='yes'?'Ligadas':'Desligadas'}</button></div>
  <div class="li"><div><b>Atalho de pesquisa</b><small>Ctrl/⌘ + K em qualquer ecrã</small></div><kbd>⌘K</kbd></div>
 </div>
 <div class="panel pad sec"><div class="kick">Fontes</div><p class="sub" style="margin:8px 0 0;line-height:1.6">FotMob (jogos, estatísticas, momentum, remates), Transfermarkt (valores e transferências), Sporting.pt, Record, A Bola, O Jogo, Federação de Patinagem, 365Scores e Flashscore (modalidades). Dados atualizados automaticamente a cada 10 minutos.</p></div>
 <div class="mut" style="text-align:center;font-size:11px;margin-top:20px">Lion's Den · app de adeptos, não oficial</div>`);
/* ---- Estatísticas › Análise: leitura da época a partir dos dados dos jogos (FotMob) ---- */
let ST_VIEW='numeros';
const pctOf=v=>{const m=String(v??'').match(/\((\d+(?:\.\d+)?)%\)/);return m?+m[1]:null};
const r1=v=>v==null||!isFinite(v)?'—':(Math.round(v*10)/10).toLocaleString('pt-PT');
const r2=v=>v==null||!isFinite(v)?'—':(Math.round(v*100)/100).toLocaleString('pt-PT');
const pc=v=>v==null||!isFinite(v)?'—':Math.round(v)+'%';
function anTeam(key){
  const fx=officialDone(key).filter(f=>IDX.det[String(f.id)]?.statistics);
  const S={},O={},cnt={},add=(o,k,v)=>{if(v==null||!isFinite(v))return;o[k]=(o[k]||0)+v;if(o===S)cnt[k]=(cnt[k]||0)+1};
  const P={},PO={},pcnt={},addp=(o,k,v)=>{if(v==null)return;o[k]=(o[k]||0)+v;if(o===P)pcnt[k]=(pcnt[k]||0)+1};
  const split={home:{n:0,xg:0,xga:0,sh:0,pos:0},away:{n:0,xg:0,xga:0,sh:0,pos:0}};let gf=0,ga=0,n=0;
  const map=[['pos','Ball possession'],['xg','Expected goals (xG)'],['xgop','xG open play'],['xgsp','xG set play'],['xgot','xG on target (xGOT)'],['sh','Total shots'],['sot','Shots on target'],['shin','Shots inside box'],['shout','Shots outside box'],['blk','Blocked shots'],['bc','Big chances'],['bcm','Big chances missed'],['box','Touches in opposition box'],['passes','Passes'],['opph','Opposition half'],['tack','Tackles'],['int','Interceptions'],['clr','Clearances'],['saves','Keeper saves'],['duels','Duels won'],['fouls','Fouls committed'],['yc','Yellow cards'],['rc','Red cards'],['cor','Corners'],['off','Offsides'],['wood','Hit woodwork']];
  const pmap=[['passacc','Accurate passes'],['longacc','Accurate long balls'],['crossacc','Accurate crosses'],['ground','Ground duels won'],['aerial','Aerial duels won'],['drib','Successful dribbles']];
  for(const f of fx){const det=IDX.det[String(f.id)],us=isHome(f);n++;const [h,a]=[f.goals?.home,f.goals?.away];gf+=(us?h:a)||0;ga+=(us?a:h)||0;
    for(const [k,name] of map){const it=statItem(det,name);if(!it)continue;add(S,k,numOf(us?it.home:it.away));add(O,k,numOf(us?it.away:it.home))}
    for(const [k,name] of pmap){const it=statItem(det,name);if(!it)continue;addp(P,k,pctOf(us?it.home:it.away));addp(PO,k,pctOf(us?it.away:it.home))}
    const sp=split[us?'home':'away'],g=k=>{const it=statItem(det,k);return it?[numOf(us?it.home:it.away),numOf(us?it.away:it.home)]:[0,0]};sp.n++;sp.xg+=g('Expected goals (xG)')[0]||0;sp.xga+=g('Expected goals (xG)')[1]||0;sp.sh+=g('Total shots')[0]||0;sp.pos+=g('Ball possession')[0]||0}
  const avg=k=>cnt[k]?S[k]/cnt[k]:null,oavg=k=>cnt[k]?O[k]/cnt[k]:null,pavg=k=>pcnt[k]?P[k]/pcnt[k]:null,poavg=k=>pcnt[k]?PO[k]/pcnt[k]:null;
  return {fx,n,gf,ga,avg,oavg,pavg,poavg,S,O,cnt,split};
}
function anPlayers(){const PA=D['player-analysis']?.players||{};const out=[];
  for(const [id,p] of Object.entries(PA)){const sq=IDX.pByFid[id];if(!sq||!p.minutes)continue;const t=p.totals||{},v=k=>t[k]?.[0]??0,tot=k=>t[k]?.[1]??null,m90=p.minutes/90;
    out.push({id,p:sq,name:sq.name,gk:!!p.gk,min:p.minutes,m:p.matches,rating:p.rating,m90,goals:v('goals'),assists:v('assists'),xg:v('expected_goals'),npxg:v('expected_goals_non_penalty'),xa:v('expected_assists'),sh:v('total_shots'),chances:v('chances_created'),bcc:v('big_chance_created_team_title'),bcm:v('big_chance_missed_title'),
      drib:v('dribbles_succeeded'),duelW:v('duel_won'),duelL:v('duel_lost'),aerW:v('aerials_won'),aerT:tot('aerials_won'),tackles:v('matchstats.headers.tackles'),int:v('interceptions'),rec:v('recoveries'),clr:v('clearances'),def:v('defensive_actions'),
      fin3:v('passes_into_final_third'),lbp:v('line_breaking_passes'),passA:v('accurate_passes'),passT:tot('accurate_passes'),dispo:v('dispossessed'),past:v('dribbled_past'),fouls:v('fouls'),wasF:v('was_fouled'),boxT:v('touches_opp_box'),
      dist:v('physical_metrics_distance_covered'),top:v('physical_metrics_topspeed'),spr:v('physical_metrics_number_of_sprints'),saves:v('saves'),gp:v('goals_prevented'),gc:v('goals_conceded'),xgotf:v('expected_goals_on_target_faced'),err:v('errors_led_to_goal')})}
  return out}
function anLeaders(list,fn,{min=450,n=3,dir=-1,filter=()=>true}={}){return list.filter(x=>x.min>=min&&filter(x)).map(x=>({x,v:fn(x)})).filter(o=>o.v!=null&&isFinite(o.v)).sort((a,b)=>dir*(a.v-b.v)).slice(0,n)}
const anNames=(arr,fmt)=>arr.map(o=>`<b>${esc(shortName(o.x.name))}</b> (${fmt(o.v)})`).join(', ');
/* análise em texto corrido: identidade, ataque, defesa, tendência, adversários, dependências e conclusão */
function anNarrative(key,T,PL){
  const a=T.avg,o=T.oavg,pa=T.pavg,po=T.poavg,n=T.n,P=[];
  const fx=[...T.fx].sort((x,y)=>x.date-y.date),us=f=>isHome(f);
  const st=(f,name,our=true)=>{const it=statItem(IDX.det[String(f.id)],name);if(!it)return null;return numOf(our===us(f)?it.home:it.away)};
  const mean=(arr)=>{const v=arr.filter(x=>x!=null&&isFinite(x));return v.length?v.reduce((s,x)=>s+x,0)/v.length:null};
  /* 1. identidade */
  const pos=a('pos'),opph=a('opph'),passes=a('passes'),box=a('box'),oBox=o('box'),tack=a('tack'),int=a('int'),oPass=o('passes');
  P.push(['Como joga o Sporting',`Com <b>${pc(pos)}</b> de posse média e cerca de <b>${Math.round(passes||0)}</b> passes por jogo (${pc(pa('passacc'))} certos), o Sporting é uma equipa que ${pos>=58?'assume o jogo e constrói com paciência':'alterna posse com transições rápidas'}. ${opph&&passes?(()=>{const sh=opph/(passes*(pa('passacc')||85)/100)*100;return `<b>${pc(sh)}</b> dos passes certos são feitos no meio-campo adversário, ${sh>=50?'o que mostra uma equipa instalada perto da área contrária':'por isso uma boa parte da construção ainda acontece atrás, a atrair a pressão adversária'}.`})():''} ${box!=null?`Toca <b>${r1(box)}</b> vezes por jogo na área adversária, contra ${r1(oBox)} dos adversários — ${box>oBox*1.5?'um domínio territorial claro':'uma vantagem territorial moderada'}.`:''} ${tack!=null?`Sem bola, faz ${r1(tack)} desarmes e ${r1(int)} interceções por jogo; os adversários ficam-se pelos ${Math.round(oPass||0)} passes, ${oPass&&passes&&oPass<passes*.75?'sinal de que o Sporting lhes tira a bola e o tempo':'o que mostra que nem sempre consegue sufocar a saída de bola adversária'}.`:''}`]);
  /* 2. ataque */
  const sh=a('sh'),sin=T.S.shin,sout=T.S.shout,bc=a('bc'),xgop=T.S.xgop,xgsp=T.S.xgsp,xgot=T.S.xgot;
  const topSc=[...PL].sort((x,y)=>y.goals-x.goals).slice(0,3),gTot=PL.reduce((s,x)=>s+x.goals,0)||1,share=topSc.length?topSc[0].goals/gTot*100:0;
  P.push(['Ataque em detalhe',`O Sporting cria <b>${r1(bc)}</b> grandes oportunidades por jogo e remata ${r1(sh)} vezes, ${sin&&T.S.sh?`${pc(sin/T.S.sh*100)} delas dentro da área`:''}. ${xgop!=null&&T.S.xg?`<b>${pc(xgop/T.S.xg*100)}</b> do perigo nasce de jogo corrido e ${pc((xgsp||0)/T.S.xg*100)} de bolas paradas.`:''} ${xgot!=null&&T.S.xg?`O xG dos remates à baliza (xGOT) é ${r1(xgot)} para ${r1(T.S.xg)} de xG: ${xgot>T.S.xg?'os remates saem bem colocados, o que ajuda a explicar a eficácia acima da média':'a colocação dos remates fica aquém da qualidade das oportunidades'}.`:''} ${topSc.length?`Nos golos, <b>${esc(shortName(topSc[0].name))}</b> é a principal referência com ${topSc[0].goals} golos (${pc(share)} dos golos dos jogadores com dados), seguido de ${topSc.slice(1).map(x=>`${esc(shortName(x.name))} (${x.goals})`).join(' e ')}. ${share>35?'Há uma dependência clara de um finalizador — se ele falhar, a equipa perde muito.':'Os golos estão bem distribuídos, o que torna a equipa menos previsível.'}`:''}`]);
  /* 3. defesa */
  const osh=o('sh'),osot=o('sot'),saves=a('saves'),clr=a('clr'),blk=a('blk');
  const csG=fx.filter(f=>(us(f)?f.goals?.away:f.goals?.home)===0).length;
  P.push(['Defesa em detalhe',`Os adversários rematam ${r1(osh)} vezes por jogo e só ${r1(osot)} à baliza. O Sporting manteve a baliza a zero em <b>${csG}</b> dos ${n} jogos (${pc(csG/n*100)}). ${saves!=null?`O guarda-redes faz ${r1(saves)} defesas por jogo, `:''}${clr!=null?`a equipa faz ${r1(clr)} alívios`:''}${blk!=null?` e bloqueia ${r1(o('blk'))} remates adversários por jogo`:''}. ${T.ga>(T.O.xg||0)?'Os golos sofridos ficam acima do perigo concedido: há lances isolados (erros, desvios ou grande eficácia adversária) a pesar no balanço.':'Os golos sofridos ficam abaixo do perigo concedido, sinal de boa resposta nos momentos decisivos.'} ${pa('aerial')!=null?`Nos duelos aéreos ganha ${pc(pa('aerial'))}, ${pa('aerial')<50?'um ponto a vigiar nos cruzamentos e bolas paradas defensivas':'o que dá segurança na área'}.`:''}`]);
  /* 4. tendência */
  if(fx.length>=8){const k=Math.min(6,Math.floor(fx.length/2)),A=fx.slice(0,fx.length-k),B=fx.slice(-k);
    const m=(set,name,our)=>mean(set.map(f=>st(f,name,our)));const gfB=B.reduce((s,f)=>s+((us(f)?f.goals?.home:f.goals?.away)||0),0),gaB=B.reduce((s,f)=>s+((us(f)?f.goals?.away:f.goals?.home)||0),0);
    const dxg=m(B,'Expected goals (xG)',true)-m(A,'Expected goals (xG)',true),dxga=m(B,'Expected goals (xG)',false)-m(A,'Expected goals (xG)',false);
    P.push(['Tendência recente',`Nos últimos <b>${k} jogos</b> o Sporting marcou ${gfB} e sofreu ${gaB}. Comparando com o resto da época, o xG por jogo ${dxg>=0?'subiu':'desceu'} ${r2(Math.abs(dxg))} (${r2(m(A,'Expected goals (xG)',true))} → ${r2(m(B,'Expected goals (xG)',true))}) e o xG concedido ${dxga<=0?'desceu':'subiu'} ${r2(Math.abs(dxga))} (${r2(m(A,'Expected goals (xG)',false))} → ${r2(m(B,'Expected goals (xG)',false))}). ${dxg>.15&&dxga<.1?'A equipa está em crescendo, a criar mais sem se desequilibrar.':dxg<-.15&&dxga>.1?'Fase menos boa: cria menos e concede mais do que no início da época.':dxga>.15?'O ataque mantém-se, mas a defesa tem estado mais exposta nos últimos jogos.':dxg<-.15?'A defesa mantém-se, mas o ataque tem gerado menos perigo.':'O rendimento está estável ao longo da época.'}`])}
  /* 5. contra quem */
  const tbl=D.standings?.table||[],posOf=id=>tbl.find(t=>String(t.team?.id)===String(id))?.position;
  const lf=fx.filter(f=>compKey(f.competition?.name)==='primeira-liga');
  if(lf.length>=4&&tbl.length){const opp=f=>us(f)?f.away:f.home,res=f=>{const [g1,g2]=us(f)?[f.goals?.home,f.goals?.away]:[f.goals?.away,f.goals?.home];return g1>g2?'W':g1<g2?'L':'D'};
    const top=lf.filter(f=>(posOf(opp(f)?.id)||99)<=6),rest=lf.filter(f=>(posOf(opp(f)?.id)||99)>6),sum=set=>{const w=set.filter(f=>res(f)==='W').length,d=set.filter(f=>res(f)==='D').length;return {n:set.length,w,d,l:set.length-w-d,pts:w*3+d}};
    const tS=sum(top),rS=sum(rest),xgT=mean(top.map(f=>st(f,'Expected goals (xG)',true))),xgaT=mean(top.map(f=>st(f,'Expected goals (xG)',false)));
    P.push(['Contra quem',`Na Liga, frente às equipas do top 6 (${tS.n} jogos): <b>${tS.w}V ${tS.d}E ${tS.l}D</b> (${tS.n?r1(tS.pts/tS.n):'—'} pts/jogo)${xgT!=null?`, com ${r2(xgT)} xG criado e ${r2(xgaT)} concedido por jogo`:''}. Contra as restantes (${rS.n} jogos): <b>${rS.w}V ${rS.d}E ${rS.l}D</b> (${rS.n?r1(rS.pts/rS.n):'—'} pts/jogo). ${tS.n&&rS.n?(tS.pts/tS.n<rS.pts/rS.n-.8?'A diferença está nos jogos grandes: é aí que se perdem os pontos que separam o Sporting do título.':'O Sporting responde bem tanto nos jogos grandes como nos teoricamente mais fáceis.'):''}`])}
  /* 6. conclusão */
  const fin=T.gf-(T.S.xg||0);
  P.push(['Conclusão',`${(T.S.xg||0)/n>(T.O.xg||0)/n+.6?'Pelos números, o Sporting é uma das equipas mais dominantes da época: cria muito mais do que concede e tem a bola na maior parte do tempo.':'O Sporting é competitivo, mas sem uma superioridade esmagadora nos números de fundo.'} ${fin>3?'A eficácia acima do esperado tem dado pontos — convém lembrar que este tipo de eficácia raramente se mantém durante uma época inteira, por isso o volume de oportunidades é o que mais importa preservar.':fin<-2?'Se a finalização normalizar, os resultados devem melhorar sem ser preciso mudar muito.':''} As prioridades de melhoria apontadas pelos dados são ${[(T.S.xgsp||0)/(T.S.xg||1)<.18?'tirar mais partido das bolas paradas':null,T.ga>(T.O.xg||0)?'reduzir os erros que transformam pouco perigo em golos':null,(pa('crossacc')||30)<27?'ser mais eficaz nos cruzamentos':null,(pa('aerial')||55)<50?'ganhar mais duelos aéreos':null].filter(Boolean).join(', ').replace(/, ([^,]*)$/,' e $1')||'manter a consistência'}.`]);
  return P.map(([t,x])=>`<div class="an-par"><h3>${t}</h3><p>${x}</p></div>`).join('');
}
function analiseUI(key){
  const T=anTeam(key),n=T.n;
  if(n<3)return `<div class="panel pad empty">Ainda há poucos jogos com estatísticas detalhadas nesta competição para uma análise sólida (${n}).</div>`;
  const a=T.avg,o=T.oavg,pa=T.pavg,po=T.poavg;
  const gfpg=T.gf/n,gapg=T.ga/n,xg=a('xg'),xga=o('xg'),fin=T.gf-(T.S.xg||0),def=(T.O.xg||0)-T.ga;
  const conv=T.S.sh?T.gf/T.S.sh*100:null,convO=T.O.sh?T.ga/T.O.sh*100:null,sotp=T.S.sh?T.S.sot/T.S.sh*100:null,sotpO=T.O.sh?T.O.sot/T.O.sh*100:null;
  const xgPerShot=T.S.sh?T.S.xg/T.S.sh:null,xgaPerShot=T.O.sh?T.O.xg/T.O.sh:null,spShare=T.S.xg?(T.S.xgsp||0)/T.S.xg*100:null,spShareA=T.O.xg?(T.O.xgsp||0)/T.O.xg*100:null;
  const bcConv=T.S.bc?(T.S.bc-(T.S.bcm||0))/T.S.bc*100:null;
  /* forças e fraquezas: cada indicador comparado com os adversários e com referências simples */
  const items=[];const push=(good,score,title,txt)=>items.push({good,score,title,txt});
  if(xg!=null&&xga!=null){const d=xg-xga;push(d>0,Math.abs(d)*3,'Domínio das oportunidades',`Cria em média <b>${r2(xg)} xG</b> por jogo e concede <b>${r2(xga)}</b>: uma diferença de ${d>0?'+':''}${r2(d)} por jogo${d>.6?', sinal de uma equipa que manda claramente nos jogos':d>0?', vantagem positiva mas curta':' — os adversários têm criado mais perigo do que o Sporting'}.`)}
  if(a('pos')!=null)push(a('pos')>=55,Math.abs(a('pos')-50)/6,'Controlo da bola',`Média de <b>${pc(a('pos'))}</b> de posse${pa('passacc')!=null?` e <b>${pc(pa('passacc'))}</b> de passes certos (adversários: ${pc(po('passacc'))})`:''}. ${a('pos')>=58?'O Sporting dita o ritmo e obriga os adversários a defender baixo.':a('pos')>=50?'Equilíbrio na posse, com períodos em que cede a iniciativa.':'Joga muitas vezes sem bola, o que exige mais transições.'}`);
  if(fin!=null&&T.S.xg){push(fin>=0,Math.abs(fin)/2,'Finalização',`Marcou <b>${T.gf}</b> golos para <b>${r1(T.S.xg)} xG</b> (${fin>=0?'+':''}${r1(fin)}). ${fin>3?'Os avançados estão a converter acima do esperado — eficácia é uma arma.':fin>=-1?'A finalização está em linha com a qualidade das oportunidades.':'Está a desperdiçar: com a mesma qualidade de oportunidades, uma equipa média marcaria mais.'}${bcConv!=null?` Converteu <b>${pc(bcConv)}</b> das grandes oportunidades (${T.S.bc} criadas, ${T.S.bcm||0} falhadas).`:''}`)}
  if(def!=null&&T.O.xg){push(def>=0,Math.abs(def)/2,'Defesa e guarda-redes',`Sofreu <b>${T.ga}</b> golos para <b>${r1(T.O.xg)} xG</b> contra (${def>=0?'menos ':'mais '}${r1(Math.abs(def))} do que o esperado). ${def>2?'A última linha e o guarda-redes estão a evitar golos que seriam normais.':def>=-1?'Os golos sofridos correspondem ao perigo concedido.':'Está a sofrer mais do que o perigo concedido justifica — erros individuais ou falta de sorte.'}`)}
  if(xgPerShot!=null)push(xgPerShot>=.11,Math.abs(xgPerShot-.1)*30,'Qualidade dos remates',`Remata <b>${r1(a('sh'))}</b> vezes por jogo (${pc(sotp)} à baliza), com <b>${r2(xgPerShot)} xG por remate</b>. ${a('shout')!=null?`${pc(T.S.shout/T.S.sh*100)} dos remates são de fora da área. `:''}${xgPerShot>=.13?'Procura bem as zonas de finalização em vez de rematar de longe.':xgPerShot<.09?'Remata muitas vezes de posições pouco favoráveis — falta chegar com bola à área.':''}`);
  if(xgaPerShot!=null)push(xgaPerShot<=.1&&o('sh')<=11,Math.abs(.11-xgaPerShot)*30+Math.abs(11-(o('sh')||11))/4,'Proteção da área',`Os adversários rematam <b>${r1(o('sh'))}</b> vezes por jogo, com ${r2(xgaPerShot)} xG por remate (${pc(sotpO)} à baliza). ${xgaPerShot<=.09?'Obriga a rematar de longe: a área está bem fechada.':xgaPerShot>=.12?'Quando os adversários rematam, fazem-no de zonas perigosas — há espaços entre linhas e na área.':''}`);
  if(spShare!=null)push(spShare>=25,Math.abs(spShare-22)/6,'Bolas paradas (ataque)',`<b>${pc(spShare)}</b> do xG do Sporting nasce de bolas paradas, com ${r1(a('cor'))} cantos por jogo. ${spShare>=30?'É uma fonte importante de golos.':spShare<18?'Pouco aproveitamento dos lances de bola parada — margem para trabalhar.':''}`);
  if(spShareA!=null)push(spShareA<=28,Math.abs(spShareA-28)/6,'Bolas paradas (defesa)',`<b>${pc(spShareA)}</b> do perigo dos adversários vem de bolas paradas. ${spShareA>=35?'É por aqui que o Sporting mais sofre.':'Controlo razoável nas bolas paradas defensivas.'}`);
  if(pa('aerial')!=null)push(pa('aerial')>=52,Math.abs(pa('aerial')-50)/5,'Jogo aéreo',`Ganha <b>${pc(pa('aerial'))}</b> dos duelos aéreos e <b>${pc(pa('ground'))}</b> dos duelos no chão.`);
  if(pa('crossacc')!=null)push(pa('crossacc')>=28,Math.abs(pa('crossacc')-25)/5,'Cruzamentos',`Só <b>${pc(pa('crossacc'))}</b> dos cruzamentos chegam a um colega (adversários: ${pc(po('crossacc'))}). ${pa('crossacc')<25?'Os cruzamentos são pouco produtivos — melhor procurar combinações por dentro.':''}`);
  if(a('fouls')!=null)push(a('fouls')<=o('fouls'),Math.abs(a('fouls')-o('fouls'))/3,'Disciplina',`<b>${r1(a('fouls'))}</b> faltas e <b>${r1(a('yc'))}</b> amarelos por jogo (adversários: ${r1(o('fouls'))} faltas). ${T.S.rc?`${T.S.rc} expulsão(ões) na época.`:'Sem expulsões nesta seleção de jogos.'}`);
  if(a('off')!=null&&a('off')>=2.5)push(false,a('off')/2,'Foras de jogo',`<b>${r1(a('off'))}</b> foras de jogo por jogo — muitas desmarcações em profundidade a sair cedo de mais.`);
  const goods=items.filter(x=>x.good).sort((a,b)=>b.score-a.score),bads=items.filter(x=>!x.good).sort((a,b)=>b.score-a.score);
  /* casa vs fora */
  const sp=T.split,sh=s=>s.n?`<b>${r2(s.xg/s.n)}</b> xG · <b>${r2(s.xga/s.n)}</b> xGA · ${pc(s.pos/s.n)} posse`:'—';
  /* períodos de jogo */
  const {per}=stCompute(key),lab=['0-15','16-30','31-45','46-60','61-75','76-90+'];const bestP=per.map((p,i)=>({i,d:p.f-p.a,f:p.f,a:p.a}));const strong=[...bestP].sort((a,b)=>b.d-a.d)[0],weak=[...bestP].sort((a,b)=>a.d-b.d)[0];
  /* jogadores */
  const PL=anPlayers(),out=PL.filter(x=>!x.gk);
  const L={
    rating:anLeaders(out,x=>x.rating,{min:600}),
    ga90:anLeaders(out,x=>(x.goals+x.assists)/x.m90),
    xgi90:anLeaders(out,x=>(x.xg+x.xa)/x.m90),
    over:anLeaders(out,x=>x.goals-x.xg,{min:300}),
    under:anLeaders(out,x=>x.goals-x.xg,{min:300,dir:1}),
    chances:anLeaders(out,x=>x.chances/x.m90),
    fin3:anLeaders(out,x=>x.fin3/x.m90),
    drib:anLeaders(out,x=>x.drib/x.m90),
    duels:anLeaders(out,x=>x.duelW+x.duelL>=30?x.duelW/(x.duelW+x.duelL)*100:null),
    aer:anLeaders(out,x=>x.aerT>=15?x.aerW/x.aerT*100:null),
    def:anLeaders(out,x=>(x.tackles+x.int)/x.m90),
    rec:anLeaders(out,x=>x.rec/x.m90),
    pass:anLeaders(out,x=>x.passT>=200?x.passA/x.passT*100:null),
    lbp:anLeaders(out,x=>x.lbp/x.m90),
    dist:anLeaders(out,x=>x.dist?x.dist/x.m90/1000:null),
    top:anLeaders(out,x=>x.top||null,{min:200}),
    dispo:anLeaders(out,x=>x.dispo/x.m90,{dir:1}),
    past:anLeaders(out,x=>x.past/x.m90,{min:600}),
    fouls:anLeaders(out,x=>x.fouls/x.m90,{min:600})};
  const gk=PL.filter(x=>x.gk&&x.min>=270).sort((a,b)=>b.min-a.min);
  const card=(t,ic,body,cls='')=>`<div class="an-card ${cls}"><div class="an-h">${fi(ic)}<b>${t}</b></div><div class="an-b">${body}</div></div>`;
  const li=x=>`<div class="an-it ${x.good?'g':'b'}"><b>${x.title}</b><p>${x.txt}</p></div>`;
  const lead=(t,arr,fmt)=>arr.length?`<div class="an-lead"><span>${t}</span><div>${anNames(arr,fmt)}</div></div>`:'';
  const top3=goods.slice(0,3).map(x=>x.title.toLowerCase()),bot3=bads.slice(0,3).map(x=>x.title.toLowerCase());
  const resumo=`Em <b>${n} jogos</b> com estatísticas detalhadas, o Sporting marcou <b>${T.gf}</b> (${r1(gfpg)} por jogo) e sofreu <b>${T.ga}</b> (${r1(gapg)}). ${top3.length?`Os pontos mais fortes da equipa são ${top3.join(', ').replace(/, ([^,]*)$/,' e $1')}.`:''} ${bot3.length?`Onde há mais margem para crescer: ${bot3.join(', ').replace(/, ([^,]*)$/,' e $1')}.`:''}`;
  return `
  <div class="panel pad an-sum"><div class="kick" style="margin-bottom:8px">Resumo da época</div><p>${resumo}</p>
    <div class="grid3 an-k"><div><small>xG por jogo</small><b>${r2(xg)}</b></div><div><small>xG contra</small><b>${r2(xga)}</b></div><div><small>Posse</small><b>${pc(a('pos'))}</b></div><div><small>Golos − xG</small><b>${fin>=0?'+':''}${r1(fin)}</b></div><div><small>Conversão</small><b>${pc(conv)}</b></div><div><small>Conv. adv.</small><b>${pc(convO)}</b></div></div></div>
  <section class="sec"><div class="kick" style="margin-bottom:10px">Leitura da época</div><div class="panel pad an-text">${anNarrative(key,T,PL)}</div></section>
  <section class="sec"><div class="kick" style="margin-bottom:10px">${fi('arrow-up-right')} Onde o Sporting é bom</div><div class="an-list">${goods.map(li).join('')||'<div class="mut">Sem dados suficientes.</div>'}</div></section>
  <section class="sec"><div class="kick" style="margin-bottom:10px">${fi('bullseye')} Onde tem de melhorar</div><div class="an-list">${bads.map(li).join('')||'<div class="mut">Nenhum indicador abaixo das referências.</div>'}</div></section>
  <section class="sec"><div class="kick" style="margin-bottom:10px">Momentos do jogo</div><div class="an-grid">
    ${card('Casa vs Fora','home',`<p><b>Em casa</b> (${sp.home.n} jogos): ${sh(sp.home)}.</p><p><b>Fora</b> (${sp.away.n} jogos): ${sh(sp.away)}.</p><p class="mut">${sp.home.n&&sp.away.n?(sp.home.xg/sp.home.n-sp.home.xga/sp.home.n)>(sp.away.xg/sp.away.n-sp.away.xga/sp.away.n)+.4?'A equipa é bem mais dominante em Alvalade do que fora.':'O rendimento é parecido dentro e fora de casa.':''}</p>`)}
    ${card('Por períodos','stopwatch',`<p>Melhor fase: <b>${lab[strong.i]}'</b> (${strong.f} marcados, ${strong.a} sofridos).</p><p>Fase mais frágil: <b>${lab[weak.i]}'</b> (${weak.f} marcados, ${weak.a} sofridos).</p><p class="mut">${per.slice(3).reduce((s,p)=>s+p.f,0)>per.slice(0,3).reduce((s,p)=>s+p.f,0)?'Marca mais na segunda parte — a equipa cresce com o desgaste do adversário.':'Marca mais na primeira parte — entra forte nos jogos.'}</p>`)}
  </div></section>
  <section class="sec"><div class="kick" style="margin-bottom:10px">Quem é melhor em campo</div><div class="an-grid">
    ${card('Os mais influentes','star',`${lead('Melhor nota média',L.rating,v=>r2(v))}${lead('Golos + assist. por 90',L.ga90,v=>r2(v))}${lead('xG + xA por 90',L.xgi90,v=>r2(v))}`)}
    ${card('Finalização','football',`${lead('Marcam acima do xG',L.over,v=>(v>=0?'+':'')+r1(v))}${lead('Abaixo do xG',L.under,v=>r1(v))}<p class="mut">Golos marcados menos golos esperados; positivo = finaliza melhor do que a média.</p>`)}
    ${card('Criação','bolt',`${lead('Ocasiões criadas por 90',L.chances,v=>r1(v))}${lead('Passes para o último terço por 90',L.fin3,v=>r1(v))}${lead('Passes que quebram linhas por 90',L.lbp,v=>r1(v))}${lead('Dribles por 90',L.drib,v=>r1(v))}`)}
    ${card('Defesa e duelos','shield',`${lead('Desarmes + interceções por 90',L.def,v=>r1(v))}${lead('Recuperações por 90',L.rec,v=>r1(v))}${lead('Duelos ganhos',L.duels,pc)}${lead('Duelos aéreos ganhos',L.aer,pc)}`)}
    ${card('Passe','arrows-repeat',`${lead('Precisão de passe',L.pass,pc)}`)}
    ${card('Físico','running',`${lead('Distância por 90 (km)',L.dist,v=>r1(v))}${lead('Velocidade máxima (km/h)',L.top,v=>r1(v))}`)}
    ${gk.length?card('Guarda-redes','hand-paper',gk.map(g=>`<p><b>${esc(shortName(g.name))}</b> · ${g.m} jogos · ${g.saves} defesas · ${g.gc} golos sofridos para ${r1(g.xgotf)} xGOT · <b>${g.gp>=0?'+':''}${r2(g.gp)}</b> golos evitados${g.err?` · ${g.err} erro(s) que deram golo`:''}</p>`).join('')+`<p class="mut">Golos evitados = xGOT enfrentado − golos sofridos; positivo é bom.</p>`):''}
    ${card('A melhorar individualmente','bullseye',`${lead('Mais perdas de bola por 90',L.dispo,v=>r1(v))}${lead('Mais vezes driblados por 90',L.past,v=>r1(v))}${lead('Mais faltas por 90',L.fouls,v=>r1(v))}`,'warn')}
  </div></section>
  <div class="mut" style="font-size:11px;margin-top:14px;line-height:1.5">Fonte: estatísticas dos jogos e dos jogadores da FotMob (jogos oficiais da época 2026/27 com dados detalhados). Líderes individuais com pelo menos 450 minutos, salvo indicação. Os textos são gerados automaticamente a partir destes números.</div>`;
}
/* ---- Fan Zone ---- */
const FORMS={'4-3-3':[[50,92],[15,72],[38,75],[62,75],[85,72],[30,50],[50,55],[70,50],[18,24],[50,18],[82,24]],
 '4-4-2':[[50,92],[15,72],[38,75],[62,75],[85,72],[15,46],[38,50],[62,50],[85,46],[38,20],[62,20]],
 '4-2-3-1':[[50,92],[15,72],[38,75],[62,75],[85,72],[38,57],[62,57],[18,34],[50,36],[82,34],[50,15]],
 '3-4-3':[[50,92],[27,75],[50,77],[73,75],[12,50],[38,53],[62,53],[88,50],[20,22],[50,17],[80,22]],
 '3-5-2':[[50,92],[27,75],[50,77],[73,75],[10,50],[32,55],[50,46],[68,55],[90,50],[38,20],[62,20]]};
const SLOT_G=f=>{const d=f.split('-').map(Number);const out=['GR'];d.forEach((n,k)=>{for(let q=0;q<n;q++)out.push(k===0?'DEF':k===d.length-1?'AV':'MED')});return out};
/* ---- Palpites: o jogo ----
   Mercados e pontos — iguais aos do servidor (scripts/fetch_data.py → compute_fan_leaderboard).
   ⚡ Duplo ×2 uma vez por mês. Medalhas por jogo: ouro ≥8 pts, prata ≥5, bronze ≥3 (antes do Duplo). */
const PM={
  ht:{t:'Ao intervalo',ic:'pause',pts:1,o:[['W','Sporting a ganhar'],['D','Empate'],['L','Sporting a perder']]},
  fg:{t:'Minuto do 1.º golo',ic:'stopwatch',pts:2,o:[['1',"1'–15'"],['2',"16'–30'"],['3',"31'–45'+"],['4',"46'–60'"],['5',"61'–75'"],['6',"76'–90'+"],['0','Sem golos']]},
  late:{t:'Golo nos últimos 15 minutos?',ic:'flame c-gold',pts:1,o:[['S','Sim'],['N','Não']]},
  rc:{t:'Cartão vermelho no jogo?',ic:'rectangle-vertical c-red',pts:1,o:[['S','Sim'],['N','Não']]},
  yc:{t:'Cartões amarelos no jogo',ic:'rectangle-vertical c-gold',pts:1,o:[['L','Até 3'],['M','4 a 6'],['H','7 ou mais']]},
  pos:{t:'Posse de bola do Sporting',ic:'arrows-repeat',pts:1,o:[['L','Menos de 45%'],['M','45% a 55%'],['H','Mais de 55%']]},
  sot:{t:'Remates à baliza do Sporting',ic:'bullseye',pts:1,o:[['L','Até 4'],['M','5 a 7'],['H','8 ou mais']]},
  cor:{t:'Cantos do Sporting',ic:'flag',pts:1,o:[['L','Até 4'],['M','5 a 7'],['H','8 ou mais']]}
};
const PM_KEYS=Object.keys(PM),PRED_KEYS=['scorer','any',...PM_KEYS];
const PRED_MAX=3+1+1+PM_KEYS.reduce((s,k)=>s+PM[k].pts,0);
const fic=(n,c='')=>n==='boot'?`<i class="fi ic-boot ${c}" aria-hidden="true"></i>`:`<i class="fi fi-${n} ${c}" aria-hidden="true"></i>`;
const MEDAL=pts=>pts>=8?['gold','Ouro',fic('medal','c-gold')]:pts>=5?['silver','Prata',fic('medal','c-silver')]:pts>=3?['bronze','Bronze',fic('medal','c-bronze')]:null;
function predStat(det,re){const it=(det?.statistics?.statistics?.[0]?.groups||[]).flatMap(g=>g.statisticsItems||[]).find(i=>re.test(i.name||'')&&i.home!=null);return it||null}
function predOutcome(f){
  if(!finished(f))return null;const [h,a]=scoreOf(f);if(h==null)return null;
  const det=IDX.det[String(f.id)],inc=det?.incidents?.incidents||[],home=isHome(f);
  const goals=inc.filter(i=>i.incidentType==='goal').map(i=>({...i,t:+i.time||0})).sort((x,y)=>x.t-y.t);
  const us=home?h:a,them=home?a:h,o={h,a,res:Math.sign(us-them)};
  if(goals.length>=h+a){
    const sp=goals.filter(g=>!!g.isHome===home),op=goals.filter(g=>!!g.isHome!==home);
    const hs=sp.filter(g=>g.t<=45).length,ho=op.filter(g=>g.t<=45).length;o.ht=hs>ho?'W':hs<ho?'L':'D';
    const t=goals[0]?.t;o.fg=!goals.length?'0':t<=15?'1':t<=30?'2':t<=45?'3':t<=60?'4':t<=75?'5':'6';
    o.late=goals.some(g=>g.t>75)?'S':'N';
    o.first=sp[0]?norm(sp[0].player?.name||''):'';o.ours=sp.filter(g=>!g.ownGoal).map(g=>norm(g.player?.name||''));
  }
  if(inc.length)o.rc=inc.some(i=>i.incidentType==='card'&&/red/i.test(i.cardType||''))?'S':'N';
  const n=(it,side)=>it?parseFloat(side?it.home:it.away):NaN;
  const band=(v,lo,hi)=>isNaN(v)?null:v<=lo?'L':v<=hi?'M':'H';
  const pz=n(predStat(det,/possession/i),home);if(!isNaN(pz))o.pos=pz<45?'L':pz<=55?'M':'H';
  const yc=predStat(det,/^yellow cards$/i);if(yc){const v=(+yc.home||0)+(+yc.away||0);o.yc=v<=3?'L':v<=6?'M':'H'}
  o.sot=band(n(predStat(det,/^shots on target$/i),home),4,7);o.cor=band(n(predStat(det,/^corners$/i),home),4,7);
  return o;
}
const surname=fid=>norm(shortName(IDX.pByFid[fid]?.name||'')).split(' ').pop();
function predBreakdown(f,pr){
  const o=predOutcome(f);if(!pr||!o)return null;const rows=[];
  const exact=pr.h===o.h&&pr.a===o.a,win=Math.sign((isHome(f)?pr.h-pr.a:pr.a-pr.h))===o.res;
  rows.push({k:'res',t:'Resultado',ic:'flag-checkered',pick:`${pr.h}–${pr.a}`,pts:exact?3:win?1:0,ok:exact||win,note:exact?'exato!':win?'vencedor certo':''});
  if(pr.scorer&&o.first!=null){const ok=!!o.first&&o.first.includes(surname(pr.scorer));rows.push({k:'first',t:'1.º marcador',ic:'football',pick:shortName(IDX.pByFid[pr.scorer]?.name||''),pts:ok?1:0,ok})}
  if(pr.any&&o.ours){const ok=o.ours.some(n=>n.includes(surname(pr.any)));rows.push({k:'any',t:'Marca no jogo',ic:'boot',pick:shortName(IDX.pByFid[pr.any]?.name||''),pts:ok?1:0,ok})}
  for(const k of PM_KEYS)if(pr[k]&&o[k]!=null){const ok=pr[k]===o[k];rows.push({k,t:PM[k].t,ic:PM[k].ic,pick:(PM[k].o.find(x=>x[0]===pr[k])||[])[1]||pr[k],pts:ok?PM[k].pts:0,ok})}
  const sum=rows.reduce((s,r)=>s+r.pts,0),dbl=!!pr.x2&&predDoubleValid(f),hits=rows.filter(r=>r.ok).length;
  const badges=[];if(exact)badges.push(['bullseye-arrow','Resultado exato']);if(rows.find(r=>r.k==='first'&&r.ok)&&rows.find(r=>r.k==='any'&&r.ok))badges.push(['football','Faro de golo']);
  if(rows.length>=8&&hits===rows.length)badges.push(['gem','Pleno']);if(dbl&&sum>=5)badges.push(['bolt','Duplo certeiro']);
  return {rows,sum,dbl,total:dbl?sum*2:sum,exact,hits,medal:MEDAL(sum),badges};
}
function predDoubleValid(f){const m=new Date(f.date*1000).toISOString().slice(0,7);
  const first=IDX.fx.filter(x=>new Date(x.date*1000).toISOString().slice(0,7)===m&&LS.get('pred.'+x.id,null)?.x2).sort((a,b)=>a.date-b.date)[0];
  return !first||String(first.id)===String(f.id)}
function predPoints(f,pr){const b=predBreakdown(f,pr);return b?b.total:null}
let PD=null; // boletim em edição
function predDraft(nx){const id=String(nx.id);if(!PD||PD.id!==id){const pr=LS.get('pred.'+id,null)||{};PD={id,h:pr.h??(isHome(nx)?2:1),a:pr.a??(isHome(nx)?0:2),x2:!!pr.x2};PRED_KEYS.forEach(k=>PD[k]=pr[k]||'')}return PD}
function pdSet(k,v,el){if(!PD)return;PD[k]=PD[k]===v?'':v;vibrate(8);render()}
function pdStep(k,d){if(!PD)return;PD[k]=Math.max(0,Math.min(15,PD[k]+d));vibrate(6);render()}
function pdX2(){if(!PD)return;const nx=IDX.fx.find(x=>String(x.id)===PD.id);const m=new Date(nx.date*1000).toISOString().slice(0,7);
  const other=IDX.fx.find(x=>String(x.id)!==PD.id&&new Date(x.date*1000).toISOString().slice(0,7)===m&&LS.get('pred.'+x.id,null)?.x2);
  if(!PD.x2&&other){toast(`<b>Já usaste o Duplo este mês</b><div class="sub">em ${esc(other.home?.name)} x ${esc(other.away?.name)}</div>`);return}
  PD.x2=!PD.x2;vibrate(15);render()}
function savePred(id){if(!PD||PD.id!==String(id))return;const o={h:PD.h,a:PD.a,x2:PD.x2,at:Date.now()};PRED_KEYS.forEach(k=>o[k]=PD[k]);
  LS.set('pred.'+id,o);vibrate([20,40,30]);pgConfetti();
  toast('<span style="font-size:22px;color:var(--gold)">'+fic('ticket')+'</span><div><b>Boletim entregue!</b><div class="sub">Podes mudar até ao apito inicial. Boa sorte, leão!</div></div>');render()}
function pgConfetti(){const box=document.createElement('div');box.className='pg-confetti';const cols=['#1df2a0','#f2c94c','#61c9ff','#ff5d6c','#fff'];
  for(let i=0;i<46;i++){const s=document.createElement('i');s.style.cssText=`left:${50+(Math.random()-.5)*30}%;background:${cols[i%5]};--x:${(Math.random()-.5)*520}px;--y:${-(180+Math.random()*420)}px;--r:${Math.random()*720-360}deg;animation-delay:${Math.random()*.12}s`;box.appendChild(s)}
  document.body.appendChild(box);setTimeout(()=>box.remove(),1800)}
function predCount(p){return PRED_KEYS.filter(k=>p[k]).length+1}
function lockIn(ts){const s=Math.max(0,ts-Date.now()/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?`${d}d ${h}h`:h?`${h}h ${m}m`:`${m}m`}
function predUI(nx){
  const p=predDraft(nx),locked=nx.date*1000<Date.now(),saved=LS.get('pred.'+nx.id,null);
  const n=predCount(p),N=PRED_KEYS.length+1,max=p.x2?PRED_MAX*2:PRED_MAX;
  const tile=k=>`<div class="pg-tile ${p[k]?'done':''}"><div class="pg-th"><span class="pg-ic">${fic(PM[k].ic)}</span><b>${PM[k].t}</b><span class="pg-coin">+${PM[k].pts}</span></div><div class="pg-ch">${PM[k].o.map(([v,l])=>`<button class="pg-opt ${p[k]===v?'on':''}" ${locked?'disabled':''} onclick="pdSet('${k}','${v}')">${l}</button>`).join('')}</div></div>`;
  const opts=sel=>`<option value="">Escolher jogador</option>${IDX.squad.filter(x=>posGroup(x.position)!=='GR').map(x=>`<option value="${x.fotmob_id}" ${String(sel)===String(x.fotmob_id)?'selected':''}>${esc(x.name)}</option>`).join('')}`;
  const pl=(k,t,ic)=>{ic=fic(ic);const pp=IDX.pByFid[p[k]];return `<div class="pg-tile ${p[k]?'done':''}"><div class="pg-th"><span class="pg-ic">${ic}</span><b>${t}</b><span class="pg-coin">+1</span></div><div class="pg-pick">${pp?`<img src="${esc(photo(pp))}" alt="" onerror="this.remove()">`:'<span class="pg-q">?</span>'}<select class="inp" aria-label="${t}" onchange="PD.${k}=this.value;render()" ${locked?'disabled':''}>${opts(p[k])}</select></div></div>`};
  const step=(k)=>`<div class="pg-step"><button onclick="pdStep('${k}',-1)" ${locked?'disabled':''} aria-label="menos">−</button><b class="num">${p[k]}</b><button onclick="pdStep('${k}',1)" ${locked?'disabled':''} aria-label="mais">+</button></div>`;
  return `<div class="pg-ticket">
   <div class="pg-head"><div><div class="pg-kick">Boletim · ${esc(nx.competition?.name||'Jogo')}</div><div class="pg-title">${esc(nx.home?.name)} <span>x</span> ${esc(nx.away?.name)}</div><div class="pg-meta">${dShort(nx.date)} · ${hhmm(nx.date)} · ${locked?'<b style="color:#ff6b7a">fechado</b>':`fecha em <b>${lockIn(nx.date)}</b>`}</div></div>
    <div class="pg-ring" style="--p:${Math.round(n/N*100)}"><b>${n}</b><small>/${N}</small></div></div>
   <div class="pg-bar"><i style="width:${Math.round(n/N*100)}%"></i></div><div class="pg-max">Em jogo: <b>${max} pts</b>${p.x2?` · ${fic('bolt','c-gold')} Duplo ativo`:''}</div>
   <div class="pg-score"><div class="pg-team">${crest(nx.home,'lg')}<span>${esc(nx.home?.name)}</span>${step('h')}</div><div class="pg-vs"><span>RESULTADO</span><small>3 exato · 1 vencedor</small></div><div class="pg-team">${crest(nx.away,'lg')}<span>${esc(nx.away?.name)}</span>${step('a')}</div></div>
   <div class="pg-sec">Golos do Sporting</div>
   ${pl('scorer','1.º marcador do Sporting','football')}${pl('any','Marca durante o jogo','boot')}
   <div class="pg-sec">O jogo</div>
   <div class="pg-grid">${tile('ht')}${tile('late')}</div>${tile('fg')}
   <div class="pg-sec">Números do jogo</div>
   <div class="pg-grid">${tile('pos')}${tile('sot')}${tile('cor')}${tile('yc')}</div>${tile('rc')}
   <button class="pg-x2 ${p.x2?'on':''}" onclick="pdX2()" ${locked?'disabled':''}><span class="pg-bolt">${fic('bolt')}</span><div style="flex:1;text-align:left"><b>Duplo</b><div class="sub">Os pontos deste jogo contam a dobrar · 1 vez por mês</div></div><span class="pg-sw"></span></button>
   <button class="pg-go" onclick="savePred('${nx.id}')" ${locked?'disabled':''}>${locked?'Boletim fechado':saved?'Atualizar boletim':'Entregar boletim'}</button>
   <div class="pg-foot">Medalhas por jogo: ${fic('medal','c-gold')} 8+ pts · ${fic('medal','c-silver')} 5+ · ${fic('medal','c-bronze')} 3+ · Máximo ${PRED_MAX} pts (${PRED_MAX*2} com ${fic('bolt','c-gold')} Duplo)</div></div>`;
}
function medalShelf(bs){const c={gold:0,silver:0,bronze:0},bd={};bs.forEach(b=>{if(b.medal)c[b.medal[0]]++;b.badges.forEach(([i,t])=>{bd[t]=bd[t]||[i,0];bd[t][1]++})});
  return `<div class="pg-shelf"><div class="pg-med g"><span>${fic('medal','c-gold')}</span><b>${c.gold}</b></div><div class="pg-med s"><span>${fic('medal','c-silver')}</span><b>${c.silver}</b></div><div class="pg-med b"><span>${fic('medal','c-bronze')}</span><b>${c.bronze}</b></div>${Object.entries(bd).map(([t,[i,n]])=>`<div class="pg-badge" title="${esc(t)}"><span>${fic(i)}</span><small>${esc(t)}${n>1?' ×'+n:''}</small></div>`).join('')}</div>`}
function predHistUI(hist){
  const items=hist.slice().reverse().map(f=>[f,predBreakdown(f,LS.get('pred.'+f.id))]).filter(x=>x[1]);
  if(!items.length)return '';
  return `<div class="month">O teu palmarés</div>${medalShelf(items.map(x=>x[1]))}
   <div class="month">Os teus boletins</div><div style="display:grid;gap:8px">${items.map(([f,b])=>{const [h,a]=scoreOf(f);
    return `<details class="pg-res ${b.medal?'m-'+b.medal[0]:''}"><summary><span class="pg-rm">${b.medal?b.medal[2]:fic('ticket','c-mut')}</span><div style="flex:1;min-width:0"><b>${esc(f.home?.name)} ${h}–${a} ${esc(f.away?.name)}</b><small>${dShort(f.date)} · ${b.hits}/${b.rows.length} certos${b.dbl?` · ${fic('bolt','c-gold')} Duplo`:''}</small></div><span class="pg-pts num">+${b.total}</span></summary>
     ${b.badges.length?`<div class="pg-bdg">${b.badges.map(([i,t])=>`<span>${fic(i)} ${esc(t)}</span>`).join('')}</div>`:''}
     <div class="pg-rows">${b.rows.map(r=>`<div class="pg-row ${r.ok?'ok':'ko'}"><span class="pg-ri">${fic(r.ok?'check':'cross-small')}</span><span class="pg-rt">${fic(r.ic)} ${esc(r.t)}<small>${esc(r.pick)}${r.note?' · '+r.note:''}</small></span><b>${r.pts?'+'+r.pts:'0'}</b></div>`).join('')}${b.dbl?`<div class="pg-row ok"><span class="pg-ri">${fic('bolt')}</span><span class="pg-rt">Duplo<small>${b.sum} × 2</small></span><b>+${b.sum}</b></div>`:''}</div></details>`}).join('')}</div>`;
}
/* níveis: pensados para ~5 pts por jogo e ~55 jogos por época (o topo exige várias épocas) */
const PRED_LEVELS=[[0,'Cria'],[15,'Leão Novato'],[40,'Leão de Bancada'],[80,'Sócio Fiel'],[140,'Rugido Verde'],[220,'Garra Leonina'],[320,'Juba de Ouro'],[450,'Lenda de Alvalade'],[620,'Guardião do Leão'],[850,'Rei da Selva'],[1150,'Imortal 1906']];
function predLevel(total){const L=PRED_LEVELS;
  let i=L.length-1;while(i>0&&total<L[i][0])i--;const cur=L[i],nxt=L[i+1];return {name:cur[1],from:cur[0],to:nxt?.[0],next:nxt?.[1],pct:nxt?Math.round((total-cur[0])/(nxt[0]-cur[0])*100):100,idx:i}}
let FAN_TAB='palpite',FAN_T_SEEN=null;
function fanStats(){const hist=IDX.fx.filter(f=>LS.get('pred.'+f.id,null)&&finished(f));
  const bs=hist.map(f=>predBreakdown(f,LS.get('pred.'+f.id))).filter(Boolean);const total=bs.reduce((s,b)=>s+b.total,0),exact=bs.filter(b=>b.exact).length;
  const pl=predLevel(total),lvl=[pl.name,...(pl.idx>=7?['b-gold','crown','var(--gold)']:pl.idx>=4?['b-neon','paw-claws','var(--neon)']:pl.idx>=2?['b-blue','paw','#61c9ff']:['b-mut','lion','var(--neon)'])];
  return {hist,total,exact,lvl}}
/* ---- A tua Trading Card (adepto) ---- */
const FC_LAB={out:[['VEL','Velocidade'],['REM','Remate'],['PAS','Passe'],['DRI','Drible'],['DEF','Defesa'],['FÍS','Físico']],gk:[['MER','Mergulho'],['MÃO','Mãos'],['PON','Pontapé'],['REF','Reflexos'],['VEL','Velocidade'],['POS','Posicionamento']]};
const FC_UNLOCK={holo:20,legend:40};
function fcGet(){return {name:'',num:'',pos:'MED',attrs:[72,72,72,72,72,72],since:'',tier:'base',photo:null,...LS.get('fancard',{})}}
function fcSet(k,v,re=true){const c=fcGet();c[k]=v;try{localStorage.setItem('ldn.fancard',JSON.stringify(c))}catch(e){if(k==='photo'){toast('<b>Foto demasiado grande</b><div class="sub">Experimenta outra imagem.</div>');return}}if(re)render()}
function fanCardP(){const c=fcGet(),st=fanStats(),gk=c.pos==='GR',lab=gk?FC_LAB.gk:FC_LAB.out;
  const attrs=lab.map(([k,l],i)=>({k,l,v:Math.max(40,Math.min(99,+c.attrs[i]||70))}));
  const ovr=Math.round(attrs.reduce((s,a)=>s+a.v,0)/attrs.length);
  const tier=c.tier==='legend'&&st.total>=FC_UNLOCK.legend?'legend':c.tier==='holo'&&st.total>=FC_UNLOCK.holo?'holo':'base';
  const k=tier==='legend'?'g':'h';
  const badges=[{t:st.lvl[0],ti:'Nível de adepto: '+st.lvl[0],k,ic:st.lvl[2]},...(st.exact?[{t:'Palpites exatos',n:st.exact,ti:`${st.exact} palpites exatos`,k,ic:'bullseye'}]:[]),...(c.since?[{t:'Sócio '+c.since,ti:'Sócio desde '+c.since,k,ic:'id-badge'}]:[])];
  const logo=NB+'logo.svg',name=(c.name||'').trim()||'O Teu Nome';
  const d={g:c.pos,ovr,attrs,legend:tier==='legend',holo:tier==='holo',hon:null,tro:0,traits:[st.lvl[0]],badges,
    cut:c.photo?{src:c.photo,fan:1}:{src:logo,full:0,logo:1},hd:logo,
    rows:[['Nível',st.lvl[0]],['Pontos Fan Zone',st.total],['Palpites',st.hist.length],['Palpites exatos',st.exact],['Sócio desde',c.since||'—']]};
  return {fotmob_id:'fan',name,shirtNumber:c.num===''?'':c.num,position:c.pos,fan:d}}
function fcPhoto(inp){const f=inp.files&&inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{
    const M=640,sc=Math.min(1,M/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*sc);cv.height=Math.round(im.height*sc);
    cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);fcSet('photo',cv.toDataURL('image/jpeg',.82))};im.src=r.result};r.readAsDataURL(f)}
function fcAttr(i,v,re){const c=fcGet();c.attrs[i]=+v;LS.set('fancard',c);const o=document.getElementById('fcv'+i);if(o)o.textContent=v;if(re)render()}
function fanCardUI(){const c=fcGet(),st=fanStats(),p=fanCardP(),gk=c.pos==='GR',lab=gk?FC_LAB.gk:FC_LAB.out;
  const tiers=[['base','Base',0],['holo','Holo',FC_UNLOCK.holo],['legend','Legend',FC_UNLOCK.legend]];
  return `${tcCardHTML(p)}
  <div class="tc-actions"><div class="seg tc-side">${[['front','Frente'],['back','Verso'],['both','Ambas']].map(([k,l])=>`<button class="${TC_SIDE===k?'on':''}" onclick="TC_SIDE='${k}';this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">${l}</button>`).join('')}</div>
  <div style="margin-top:10px">${shareBar(`tcExport.bind(null,'fan')`)}<button class="btn ghost" style="width:100%;margin-top:8px" onclick="tcWallpaper('fan')">${fi('mobile-notch')} Guardar como wallpaper</button></div></div>
  <div class="panel pad sec fc-form" style="margin-top:14px">
   <div class="kick">Cria a tua carta</div>
   <div><label>Nome na carta</label><input class="inp" maxlength="24" value="${esc(c.name)}" placeholder="Ex.: Carlos Pereira" onchange="fcSet('name',this.value)"></div>
   <div class="grid2"><div><label>Número</label><input class="inp" type="number" min="0" max="99" inputmode="numeric" value="${esc(String(c.num))}" placeholder="Ex.: 7" onchange="fcSet('num',this.value===''?'':String(Math.max(0,Math.min(99,Math.round(+this.value)))))"></div>
    <div><label>Sócio desde</label><input class="inp" type="number" min="1906" max="${new Date().getFullYear()}" inputmode="numeric" value="${esc(String(c.since||''))}" placeholder="Opcional" onchange="fcSet('since',this.value&&+this.value>=1906&&+this.value<=${new Date().getFullYear()}?String(Math.round(+this.value)):'')"></div></div>
   <div><label>Posição</label><div class="chips">${['GR','DEF','MED','AV'].map(g=>`<button class="chip ${c.pos===g?'on':''}" onclick="fcSet('pos','${g}')">${g}</button>`).join('')}</div></div>
   <div><label>Foto</label><div class="grid2"><button class="btn ghost" onclick="document.getElementById('fcFile').click()">${fi('camera')} ${c.photo?'Trocar foto':'Escolher foto'}</button>${c.photo?`<button class="btn ghost" onclick="fcSet('photo',null)">${fi('rotate-left')} Remover foto</button>`:'<div></div>'}<input id="fcFile" type="file" accept="image/*" hidden onchange="fcPhoto(this)"></div></div>
   <div><label>Atributos · Overall ${p.fan.ovr}</label><div style="display:grid;gap:8px">${lab.map(([k,l],i)=>`<div class="fc-attr"><span title="${l}">${k}</span><input type="range" min="40" max="99" value="${p.fan.attrs[i].v}" oninput="fcAttr(${i},this.value)" onchange="fcAttr(${i},this.value,1)"><b id="fcv${i}">${p.fan.attrs[i].v}</b></div>`).join('')}</div></div>
   <div><label>Raridade</label><div class="chips">${tiers.map(([k,l,n])=>{const ok=st.total>=n;return `<button class="chip ${c.tier===k&&ok?'on':''} ${ok?'':'lock'}" ${ok?`onclick="fcSet('tier','${k}')"`:`onclick="toast('<b>${l} bloqueada</b><div class=\'sub\'>Desbloqueia com ${n} pontos nos palpites (tens ${st.total}).</div>')"`}>${l}${ok?'':` · ${n} pts`}</button>`}).join('')}</div>
    <div class="mut" style="font-size:11.5px;margin-top:8px;line-height:1.5">Holo desbloqueia com ${FC_UNLOCK.holo} pontos e Legend com ${FC_UNLOCK.legend} pontos nos palpites. As cartas Holo e Legend mostram os teus badges: nível de adepto, palpites exatos e ano de sócio.</div></div>
   <div class="mut" style="font-size:11px">A carta e a foto ficam guardadas só neste dispositivo.</div>
  </div>`}
route('fan',(t)=>{
  if(t&&t!==FAN_T_SEEN&&['palpite','ranking','passaporte','onze','carta','wall'].includes(t))FAN_TAB=t;FAN_T_SEEN=t;
  const nx=nextMatch();
  const {hist,total,exact,lvl}=fanStats();
  let body='';
  if(FAN_TAB==='palpite'){
    body=(nx?predUI(nx):'<div class="panel empty">Sem próximo jogo agendado.</div>')+predHistUI(hist);
  }
  if(FAN_TAB==='onze'){
    const st=LS.get('xi',{f:'4-3-3',p:[]}),fm=FORMS[st.f]||FORMS['4-3-3'];
    body=`<div class="chips" style="margin-bottom:12px">${Object.keys(FORMS).map(f=>`<button class="chip ${st.f===f?'on':''}" onclick="LS.set('xi',{...LS.get('xi',{p:[]}),f:'${f}'});render()">${f}</button>`).join('')}</div>
     <div class="pitch" id="xiPitch"><svg class="lines" viewBox="0 0 68 105" preserveAspectRatio="none" fill="none" stroke="rgba(255,255,255,.3)" stroke-width=".4"><path d="M0 52.5h68"/><circle cx="34" cy="52.5" r="9.15"/><path d="M13.84 0V16.5H54.16V0M13.84 105V88.5H54.16V105M24.84 0V5.5H43.16V0M24.84 105V99.5H43.16V105"/></svg>
      ${fm.map(([x,y],i)=>{const p=IDX.pByFid[st.p[i]];return `<button class="slot ${p?'full':''}" style="left:${x}%;top:${y}%" onclick="pickXI(${i})"><span class="c">${p?`<img src="${esc(photo(p))}" alt="" onerror="this.remove()">`:'+'}</span><span class="nm">${p?esc(shortName(p.name).split(' ').pop()):SLOT_G(st.f)[i]}</span></button>`}).join('')}</div>
     ${xiMatchPicker()}
     ${shareBar('exportXI')}
     <button class="btn ghost" style="width:100%;margin-top:8px" onclick="LS.set('xi',{f:LS.get('xi',{f:'4-3-3'}).f,p:[]});render()">Limpar onze</button>
     <div class="mut" style="font-size:11px;margin-top:10px;text-align:center">Toca numa posição para escolher o jogador. Fica guardado neste dispositivo.</div>`;
  }
  if(FAN_TAB==='wall'){body=wallUI()}
  if(FAN_TAB==='carta'){body=fanCardUI()}
  if(FAN_TAB==='ranking'&&!USER){body=`<div class="panel pad" style="text-align:center">${fic('ranking-podium','c-neon')}<div class="h2" style="margin:8px 0 6px">Classificação</div><p class="mut" style="margin:0 0 14px">A classificação é só para quem tem conta. Entra para veres a tua posição e competir com os outros leões.</p><button class="pg-go" onclick="authSheet()">Entrar para competir</button></div>`}
  else if(FAN_TAB==='ranking'){body=rankingUI()}
  if(FAN_TAB==='passaporte'){body=passportUI()}
  return `<div><div class="kick">Comunidade</div><div class="h1">Fan Zone</div></div>
  ${(()=>{const L=predLevel(total),bs=hist.map(f=>predBreakdown(f,LS.get('pred.'+f.id))).filter(Boolean),md=bs.filter(b=>b.medal).length;
    return `<div class="pg-hud sec"><div class="pg-av" style="color:${lvl[3]}">${fi(lvl[2])}<span class="pg-lv">NV ${L.idx+1}</span></div><div style="flex:1;min-width:0"><div class="pg-hn">${esc(L.name)}</div><div class="pg-xp"><i style="width:${L.pct}%"></i></div><div class="pg-hs">${L.to!=null?`${total}/${L.to} pts para <b>${esc(L.next)}</b>`:'Nível máximo'}</div></div><div class="pg-hk"><div><b class="num">${total}</b><small>pts</small></div><div><b class="num">${exact}</b><small>exatos</small></div><div><b class="num">${md}</b><small>medalhas</small></div></div></div>`})()}
  ${accountCard()}
  <div class="tabs">${[['palpite','Palpites'],...(USER?[['ranking','Classificação']]:[]),['passaporte','Passaporte'],['onze','Onze ideal'],['carta','A tua carta'],['wall','Wallpaper']].map(([k,l])=>`<button class="${FAN_TAB===k?'on':''}" onclick="FAN_TAB='${k}';render()">${l}</button>`).join('')}</div>${body}
`;
});
function pickXI(i){
  const st=LS.get('xi',{f:'4-3-3',p:[]}),g=SLOT_G(st.f)[i];
  const list=IDX.squad.slice().sort((a,b)=>(posGroup(a.position)===g?0:1)-(posGroup(b.position)===g?0:1)||(ana(b)?.rating||0)-(ana(a)?.rating||0));
  openSheet(`<div class="kick" style="margin-bottom:10px">Escolher · ${POS_L[g]}</div>${list.map(p=>`<button class="vote" style="width:100%;margin-bottom:6px;${st.p.includes(String(p.fotmob_id))?'opacity:.4':''}" onclick="setXI(${i},'${p.fotmob_id}')"><img src="${esc(photo(p))}" alt=""><div style="flex:1;text-align:left"><b>${esc(p.name)}</b><div class="mut" style="font-size:11px">${POS_L[posGroup(p.position)]}${ana(p)?.rating?' · '+fi('star',1)+' '+fmt1(ana(p).rating):''}</div></div><span class="mono mut">${esc(p.shirtNumber??'')}</span></button>`).join('')}`);
}
function setXI(i,fid){const st=LS.get('xi',{f:'4-3-3',p:[]});st.p=st.p.map(x=>x===fid?null:x);st.p[i]=fid;LS.set('xi',st);closeSheet();vibrate(15);render()}

// ---- partilha: X (quadrado + tweet), Instagram (story 9:16) e guardar no telemóvel (formato wallpaper)
const APP_URL='https://lionsdenscp.web.app';
const SVG_X='<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L1 2h6.4l4.4 5.9L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z"/></svg>';
const SVG_IG='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg>';
function shareBar(fn){return `<div class="share-bar"><button class="btn sb-x" onclick="${fn}('x')">${SVG_X}<span>Partilhar no X</span></button><button class="btn sb-ig" onclick="${fn}('ig')">${SVG_IG}<span>Instagram Stories</span></button><button class="btn ghost sb-save" onclick="${fn}('save')">${fi('download')}<span>Guardar no telemóvel (3:4)</span></button></div>`}
const isIOSUA=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function shareSize(mode){if(mode==='x')return [1080,1080];if(mode==='save')return [1080,1440];return [1080,1920]}
function copyText(t){try{navigator.clipboard?.writeText(t)}catch{}}
// entrega a imagem conforme o destino
async function deliverShare(mode,blob,{name,tweet,title}){
  const file=new File([blob],name,{type:'image/png'});
  const canFiles=navigator.canShare&&navigator.canShare({files:[file]});
  const download=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)};
  if(mode==='x'){
    if(canFiles){try{await navigator.share({files:[file],text:tweet,title});toast('<b>Escolhe o X</b><span class="mut">O texto também ficou copiado, se precisares de o colar.</span>','',4000);return}catch(e){if(e&&e.name==='AbortError')return}}
    download();window.open('https://x.com/intent/post?text='+encodeURIComponent(tweet),'_blank','noopener');
    toast('<b>Imagem guardada</b><span class="mut">Anexa-a ao tweet que abriu no X.</span>','',6000);return;
  }
  if(mode==='ig'){
    if(canFiles){try{await navigator.share({files:[file],title});toast('<b>Escolhe Instagram → Story</b><span class="mut">O link da app ficou copiado para o autocolante de link.</span>','',5000);return}catch(e){if(e&&e.name==='AbortError')return}}
    download();toast('<b>Imagem guardada</b><span class="mut">No Instagram: Story → escolhe a imagem. O link da app está copiado.</span>','',6000);return;
  }
  // guardar no telemóvel: no iPhone só a folha de partilha permite "Guardar imagem"
  if(isIOSUA()&&canFiles){try{await navigator.share({files:[file],title});return}catch(e){if(e&&e.name==='AbortError')return}}
  download();vibrate(20);toast('<b>Imagem guardada</b> no telemóvel','',3000);
}
function xiMatch(){const id=LS.get('xi.match',null);if(id==='none')return null;const f=id&&IDX.fx.find(x=>String(x.id)===String(id)&&!finished(x));return f||nextMatch()||null}
function xiMatchPicker(){
  const up=IDX.fx.filter(f=>!finished(f)&&f.date*1000>Date.now()-2.4*3600e3).slice(0,10),cur=xiMatch(),none=LS.get('xi.match',null)==='none';
  return `<div style="margin-top:12px"><div class="kick" style="margin-bottom:6px">Jogo</div><select class="inp" aria-label="Jogo do onze" onchange="LS.set('xi.match',this.value)">${up.map(f=>`<option value="${f.id}" ${!none&&cur&&String(cur.id)===String(f.id)?'selected':''}>${esc(f.home?.name)} X ${esc(f.away?.name)} · ${dShort(f.date)}</option>`).join('')}<option value="none" ${none||!up.length?'selected':''}>Sem jogo</option></select></div>`;
}
function xiTweet(){const m=xiMatch();return (m?`Este é o meu onze para o ${m.home?.name} X ${m.away?.name}! 🦁`:'Este é o meu onze do Sporting! 🦁')+`\n\n📲 Faz o teu em ${APP_URL}/#/fan/onze`}
let XI_FMT='story';
async function exportXI(mode='ig'){
  if(mode==='share')mode='ig';
  const tweet=xiTweet(),mt=xiMatch();if(mode==='x')copyText(tweet);if(mode==='ig')copyText(APP_URL+'/#/fan/onze');
  toast('<b>A preparar a imagem…</b>','',1200);
  const st=LS.get('xi',{f:'4-3-3',p:[]}),fm=FORMS[st.f];const SQ=mode!=='ig',[W,H]=shareSize(mode),OY=0,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const SANS='Inter, system-ui, sans-serif';
  try{await Promise.all([document.fonts.load('900 80px Inter'),document.fonts.load('700 26px Inter')])}catch{}
  const img=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src});
  const localPhoto=p=>{const h=D['player-photos']?.players?.[String(p?.fotmob_id)];return h?`${NB}../assets/players-hd/${p.fotmob_id}.webp?v=${h.v}`:null};
  const players=fm.map((_,i)=>IDX.pByFid[st.p[i]]||null);
  const [logo,...faces]=await Promise.all([img(NB+'logo.svg'),...players.map(p=>img(localPhoto(p)))]);
  // fundo hi-tech igual ao da Trading Card
  const accA=a=>`rgba(29,242,160,${a})`;
  await hudBackground(x,W,H,{acc:'#1df2a0',accA,watermark:st.f,left:`SCP // O MEU ONZE // ${st.f}`,right:'LIONSDEN.SYS // ONZE 26/27',tag1:'O MEU ONZE',tag2:mt?`${String(mt.home?.name).toUpperCase()} X ${String(mt.away?.name).toUpperCase()}`.slice(0,30):'ÉPOCA 26/27',compact:SQ});
  // título
if(!SQ){
  x.textAlign='left';x.fillStyle='#fff';x.font=`900 78px ${SANS}`;x.fillText('O MEU',80,300+OY);x.fillStyle='#1df2a0';x.shadowColor='rgba(29,242,160,.55)';x.shadowBlur=30;x.fillText('ONZE',80+x.measureText('O MEU ').width,300+OY);x.shadowBlur=0;
  x.font='700 26px ui-monospace,Menlo,monospace';x.fillStyle='rgba(233,255,246,.6)';x.fillText(mt?`${String(mt.home?.name).toUpperCase()} X ${String(mt.away?.name).toUpperCase()} // ${st.f}`.slice(0,58):`SPORTING CP // ${st.f}`,84,346+OY);}
  // relvado em perspetiva
  const top=SQ?126:430+OY,bot=SQ?H-74:H-250,tw=SQ?1:.72,P=(sx,sy)=>{const t=sy/100,y=top+(bot-top)*t,k=tw+(1-tw)*t,hw=(W-(SQ?140:120))/2*k;return [W/2+(sx/100-.5)*2*hw,y,k]};
  const quad=(y0,y1,fill)=>{const [l0,a0]=P(0,y0),[r0]=P(100,y0),[l1,a1]=P(0,y1),[r1]=P(100,y1);x.beginPath();x.moveTo(l0,a0);x.lineTo(r0,a0);x.lineTo(r1,a1);x.lineTo(l1,a1);x.closePath();x.fillStyle=fill;x.fill()};
  x.save();x.shadowColor='rgba(29,242,160,.55)';x.shadowBlur=70;quad(0,100,'#0f442d');x.shadowBlur=30;x.shadowColor='rgba(29,242,160,.5)';quad(0,100,'#0f442d');x.restore();
  for(let i=0;i<10;i++)quad(i*10,(i+1)*10,i%2?'#0d3b27':'#0f442d');
  const vg=x.createLinearGradient(0,top,0,bot);vg.addColorStop(0,'rgba(2,8,6,.55)');vg.addColorStop(.35,'rgba(2,8,6,0)');vg.addColorStop(1,'rgba(2,8,6,.35)');quad(0,100,vg);
  x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=3;const line=pts=>{x.beginPath();pts.forEach(([a,b],i)=>{const [X,Y]=P(a,b);i?x.lineTo(X,Y):x.moveTo(X,Y)});x.stroke()};
  x.save();x.strokeStyle='rgba(29,242,160,.85)';x.lineWidth=4;x.shadowColor='#1df2a0';x.shadowBlur=18;line([[0,0],[100,0],[100,100],[0,100],[0,0]]);x.restore();line([[0,50],[100,50]]);line([[30,100],[30,84],[70,84],[70,100]]);line([[30,0],[30,16],[70,16],[70,0]]);
  {const [cx,cy,k]=P(50,50);x.beginPath();SQ?x.arc(cx,cy,92,0,7):x.ellipse(cx,cy,95*k,70*k,0,0,7);x.stroke()}
  // jogadores (de trás para a frente, para as fotos de baixo ficarem por cima)
  const order=fm.map((v,i)=>i).sort((a,b)=>fm[a][1]-fm[b][1]);
  // quadrado: agrupa os jogadores por linha (defesa, meio, ataque…) e distribui as linhas por igual na altura
  const RS=SQ?(st.f==='4-2-3-1'?54:58):0,PH=SQ?38:36;let POS=null;
  if(SQ){const ys=[...new Set(fm.map(v=>v[1]))].sort((a,b)=>a-b),rows=[];ys.forEach(y=>{const r=rows[rows.length-1];if(r&&y-r[r.length-1]<=7)r.push(y);else rows.push([y])});
    const rowOf=y=>rows.findIndex(r=>r.includes(y)),n=rows.length,y0=top+RS+14,y1=bot-RS-PH+6,gap=n>1?(y1-y0)/(n-1):0;
    POS=fm.map(([sx,sy])=>{const ri=rowOf(sy),r=rows[ri],mean=r.reduce((a,b)=>a+b,0)/r.length;return [70+(W-140)*(.06+.88*sx/100),y0+gap*ri+(sy-mean)*3,1]})}
  for(const i of order){const [sx,sy]=fm[i],p=players[i],[cx,cy,k]=SQ?POS[i]:P(sx,sy),R=SQ?RS:68*(.86+.14*k);
    x.save();x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=24;x.shadowOffsetY=10;x.beginPath();x.arc(cx,cy,R+5,0,7);x.fillStyle=p?'#1df2a0':'rgba(255,255,255,.2)';x.fill();x.restore();
    x.save();x.beginPath();x.arc(cx,cy,R,0,7);x.clip();const rg=x.createRadialGradient(cx,cy-R*.3,R*.2,cx,cy,R);rg.addColorStop(0,'#1b5a3e');rg.addColorStop(1,'#0a2418');x.fillStyle=rg;x.fillRect(cx-R,cy-R,2*R,2*R);
    const f=faces[i];if(f){const s=2.05*R;x.drawImage(f,cx-s/2,cy-R*.92,s,s)}else if(p){x.fillStyle='#1df2a0';x.font=`900 ${R*.8}px ${SANS}`;x.textAlign='center';x.fillText(String(p.shirtNumber??''),cx,cy+R*.28)}x.restore();
    if(p){// número
      const bR=SQ?22:20,bx=cx+R*(SQ?.78:.72),by=cy-R*(SQ?.66:-.62);x.beginPath();x.arc(bx,by,bR,0,7);x.fillStyle='#04140d';x.fill();x.lineWidth=3;x.strokeStyle='#1df2a0';x.stroke();x.fillStyle='#1df2a0';x.font=`800 ${SQ?22:20}px ${SANS}`;x.textAlign='center';x.fillText(String(p.shirtNumber??''),bx,by+(SQ?8:7));
      // nome
      const nm=kitName(p.name);let fs=SQ?26:22;
      if(SQ){const near=POS.filter((q,j)=>j!==i&&Math.abs(q[1]-cy)<R*1.2).map(q=>Math.abs(q[0]-cx));const room=(near.length?Math.min(...near):W)-14;x.font=`800 ${fs}px ${SANS}`;while(fs>17&&x.measureText(nm).width+26>room){fs--;x.font=`800 ${fs}px ${SANS}`}}
      x.font=`800 ${fs}px ${SANS}`;const ph=SQ?PH:36,tw2=x.measureText(nm).width+(SQ?26:28),ny=SQ?cy+R-6:cy+R+16;
      x.fillStyle='rgba(3,12,8,.82)';x.beginPath();x.roundRect(cx-tw2/2,ny,tw2,ph,ph/2);x.fill();x.strokeStyle='rgba(29,242,160,.45)';x.lineWidth=2;x.stroke();
      x.fillStyle='#fff';x.fillText(nm,cx,ny+(SQ?ph/2+fs*.36:25))}
    x.textAlign='left'}
  await hudLink(x,W,H,accA,SQ?H-36:H-128,SQ);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));
  await deliverShare(mode,blob,{name:mode==='x'?'o-meu-onze-x.png':mode==='save'?'o-meu-onze-3x4.png':'o-meu-onze-story.png',tweet,title:'O meu onze do Sporting'});
}




/* ---- Calendário, mapas, odds ---- */
const icsEsc=v=>String(v??'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
const icsZ=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
function icsEvent(f){const s=tsDate(f.date),e=new Date(s.getTime()+120*60000);
  return 'BEGIN:VEVENT\r\nUID:lionsden-'+f.id+'@lionsdenscp.web.app\r\nDTSTAMP:'+icsZ(new Date())+'\r\nDTSTART:'+icsZ(s)+'\r\nDTEND:'+icsZ(e)+'\r\nSUMMARY:'+icsEsc(`${f.home?.name} vs ${f.away?.name}`)+'\r\nLOCATION:'+icsEsc([f.venue?.name,f.venue?.city].filter(Boolean).join(', '))+'\r\nDESCRIPTION:'+icsEsc([compLabel(f.competition?.name),f.transmission?('TV: '+f.transmission):''].filter(Boolean).join(' · '))+'\r\nBEGIN:VALARM\r\nTRIGGER:-PT1H\r\nACTION:DISPLAY\r\nDESCRIPTION:Jogo do Sporting daqui a 1 hora\r\nEND:VALARM\r\nEND:VEVENT\r\n'}
function downloadICS(list,name){const ics='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Lions Den//PT\r\nCALSCALE:GREGORIAN\r\n'+list.map(icsEvent).join('')+'END:VCALENDAR\r\n';
  const b=new Blob([ics],{type:'text/calendar;charset=utf-8'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1500);toast('<b>'+fi('calendar')+' Calendário criado</b><span class="sub">Abre o ficheiro para adicionar</span>')}
function addCal(id){const f=IDX.fx.find(x=>String(x.id)===String(id));if(f)downloadICS([f],'lions-den-'+f.id+'.ics')}
function addAllCal(){const l=IDX.fx.filter(f=>!finished(f));if(l.length)downloadICS(l,'sporting-proximos-jogos.ics')}
function gcalUrl(f){const s=tsDate(f.date),e=new Date(s.getTime()+120*60000);return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(`${f.home?.name} vs ${f.away?.name}`)+'&dates='+icsZ(s)+'/'+icsZ(e)+'&location='+encodeURIComponent([f.venue?.name,f.venue?.city].filter(Boolean).join(', '))+'&details='+encodeURIComponent(compLabel(f.competition?.name)+(f.transmission?' · TV: '+f.transmission:''))}
function mapsQuery(f,det){const v=f.venue||{};return (v.lat!=null&&v.lon!=null)?`${v.lat},${v.lon}`:[det?.event?.venue?.name||v.name,det?.event?.venue?.city||v.city].filter(Boolean).join(', ')}
function oddsFor(f){const o=D['betano-odds']?.fixtures?.[String(f.id)];const bk=o?.bookmakers&&Object.values(o.bookmakers)[0];const m=bk?.[0]?.odds?.[0];return m?{h:m.home,d:m.draw,a:m.away,src:o.source,name:Object.keys(o.bookmakers)[0]}:null}
function matchInfoExtras(f,upcoming){
  if(!upcoming)return '';
  const o=oddsFor(f);
  return `<div class="sec"><div class="kick" style="margin-bottom:10px">Adicionar ao calendário</div><div class="grid2"><button class="btn" onclick="addCal('${f.id}')">${fi('calendar')} Calendário (.ics)</button><a class="btn ghost" href="${gcalUrl(f)}" target="_blank" rel="noopener">Google Calendar${EXT}</a></div></div>
  ${o?`<div class="sec"><div class="kick" style="margin-bottom:10px">Cotações 1X2</div><div class="grid3">${[[f.home?.name,o.h],['Empate',o.d],[f.away?.name,o.a]].map(([l,v])=>`<div class="panel kpi" style="text-align:center"><span>${esc(shortName(l))}</span><b class="num">${esc(v)}</b></div>`).join('')}</div><div class="mut" style="font-size:10.5px;margin-top:6px">${esc(o.src||'')} · apenas informativo. Joga com responsabilidade (18+).</div></div>`:''}`;
}
function venueBlock(f,det){
  const q=mapsQuery(f,det),name=det?.event?.venue?.name||f.venue?.name||'Por confirmar',city=det?.event?.venue?.city||f.venue?.city||'';
  return `<div class="panel pad"><div class="li"><span class="mut">Estádio</span><b>${esc(name)}${city?' · '+esc(city):''}</b></div>${f.transmission?`<div class="li"><span class="mut">Transmissão</span><b>${esc(f.transmission)}</b></div>`:''}${det?.event?.referee?.name?`<div class="li"><span class="mut">Árbitro</span><b>${esc(det.event.referee.name)}</b></div>`:''}${det?.event?.attendance?`<div class="li"><span class="mut">Assistência</span><b>${Number(det.event.attendance).toLocaleString('pt-PT')}</b></div>`:''}</div>
  ${q?`<div class="panel sec" style="margin-top:12px;overflow:hidden"><iframe title="Mapa" src="https://www.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed" style="width:100%;height:260px;border:0;display:block;filter:saturate(.8)" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
  <div class="grid2" style="margin-top:10px"><a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}">${fi('compass-alt')} Direções</a><a class="btn ghost" target="_blank" rel="noopener" href="https://waze.com/ul?q=${encodeURIComponent(q)}&navigate=yes">Waze${EXT}</a></div>`:''}
`;
}

/* ---- Estádio ---- */
const GATES=[['1','A1 · A3 · A5 · A7'],['2','A9 · A11 · A13'],['3','B21 · B23'],['4','A15 · A17 · A19 · A21'],['5','A23 · A25 · A27 · A28 · B25 · B27 · B29 · B31 · B32'],['6','A22 · A24 · A26 · B24 · B26 · B28 · B30'],['7','B12 · B14 · B16 · B18 · B20 · B22'],['8','B8 · B10'],['9','A8 · A10 · A12 · A14 · A16 · A18 · A20'],['10','A2 · A4 · A6'],['11','B2 · B4']];
let GATE_Q='',ST_PH=0;
const ST_PHOTOS=[['https://images.pexels.com/photos/34304310/pexels-photo-34304310.jpeg?auto=compress&cs=tinysrgb&w=1400','Vista aérea geral do Estádio José Alvalade'],['https://images.pexels.com/photos/34304314/pexels-photo-34304314.jpeg?auto=compress&cs=tinysrgb&w=1400','Vista aérea do interior do Estádio José Alvalade'],['https://images.pexels.com/photos/34304313/pexels-photo-34304313.jpeg?auto=compress&cs=tinysrgb&w=1400','Vista exterior do Estádio José Alvalade']];
function stPhoto(d){ST_PH=(ST_PH+d+ST_PHOTOS.length)%ST_PHOTOS.length;$$('#stCar .slide').forEach((x,i)=>x.classList.toggle('on',i===ST_PH));$$('#stCar .dots i').forEach((x,i)=>x.classList.toggle('on',i===ST_PH))}
setInterval(()=>{if($('#stCar')&&!document.hidden)stPhoto(1)},5000);
route('estadio',()=>{
  const home=IDX.fx.filter(f=>!finished(f)&&isHome(f)).slice(0,3);
  const gq=norm(GATE_Q).replace(/\s/g,'');const gates=GATES.filter(([g,s])=>!gq||norm(s).replace(/\s/g,'').includes(gq)||('porta'+g)===gq||g===gq);
  return `<div><div class="kick">José Alvalade · Alvalade XXI</div><div class="h1">Estádio</div></div>
  <section class="panel sec st-car" id="stCar" style="margin-top:14px;padding:0">${ST_PHOTOS.map(([u,a],i)=>`<div class="slide ${i===ST_PH?'on':''}"><img src="${u}" alt="${esc(a)}" loading="${i?'lazy':'eager'}"></div>`).join('')}
   <div class="shade"></div><button class="icon-btn nav l" onclick="stPhoto(-1)" aria-label="Anterior">${fi('angle-small-left')}</button><button class="icon-btn nav r" onclick="stPhoto(1)" aria-label="Seguinte">${fi('angle-small-right')}</button>
   <div class="cap" style="justify-content:flex-end"><div class="dots">${ST_PHOTOS.map((_,i)=>`<i class="${i===ST_PH?'on':''}"></i>`).join('')}</div></div></section>
  <div class="grid3" style="margin-top:10px"><div class="panel kpi"><span>Lugares</span><b class="num" style="font-size:21px">52 095</b></div><div class="panel kpi"><span>Relvado</span><b class="num" style="font-size:21px">105×68</b></div><div class="panel kpi neon"><span>Desde</span><b class="num">2003</b></div></div>
  <section class="sec"><div class="sec-h"><span class="kick">Diagrama do estádio</span></div><div class="st-diag"><img src="../assets/mapa-estadio-alvalade.svg?v=3" alt="Diagrama de setores do Estádio José Alvalade" draggable="false" oncontextmenu="return false"></div></section>
  <section class="sec"><div class="sec-h"><span class="kick">Portas e setores</span></div><input class="inp" placeholder="Procura o teu setor (ex.: A15)" value="${esc(GATE_Q)}" oninput="GATE_Q=this.value;clearTimeout(window._gq);window._gq=setTimeout(()=>{render();const i=document.querySelector('.inp');i&&(i.focus(),i.setSelectionRange(99,99))},350)">
   <div class="panel" style="margin-top:10px">${gates.map(([g,s])=>`<div class="li" style="padding:12px 16px"><b style="color:var(--neon);font-family:var(--f-d)">Porta ${g}</b><span class="mono" style="font-size:12px;text-align:right">${s}</span></div>`).join('')||'<div class="empty">Setor não encontrado.</div>'}</div></section>
  <section class="sec"><div class="kick" style="margin-bottom:10px">Acessos</div><div class="panel pad">
   <div class="li"><div><b>${fi('subway')} Metro</b><small>Linhas Verde e Amarela · Estação Campo Grande</small></div></div>
   <div class="li"><div><b>${fi('bus')} Autocarro</b><small>Terminal Rodoviário do Campo Grande · ligações urbanas, suburbanas e interurbanas</small></div></div>
   <div class="li"><div><b>${fi('car-side')} Automóvel</b><small>2.ª Circular, Eixo Norte-Sul, IC19 e CRIL. Acessos por Campo Grande ou Telheiras.</small></div></div></div></section>
  <section class="sec"><div class="kick" style="margin-bottom:10px">Localização</div><div class="panel" style="overflow:hidden"><iframe title="Mapa do Estádio José Alvalade" src="https://www.google.com/maps?q=Est%C3%A1dio+Jos%C3%A9+Alvalade,+Lisboa&z=16&output=embed" style="width:100%;height:260px;border:0;display:block" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
   <div class="grid2" style="margin-top:10px"><a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=Est%C3%A1dio%20Jos%C3%A9%20Alvalade%2C%20Lisboa">${fi('compass-alt')} Direções</a><a class="btn ghost" target="_blank" rel="noopener" href="https://waze.com/ul?q=Est%C3%A1dio%20Jos%C3%A9%20Alvalade%20Lisboa&navigate=yes">Waze${EXT}</a></div></section>
  ${home.length?`<section class="sec"><div class="sec-h"><span class="kick">Próximos jogos em Alvalade</span><a class="link" href="https://tickets.sporting.pt/pt" target="_blank" rel="noopener">Bilhetes${EXT}</a></div>${home.map(matchRowCard).join('<div style="height:8px"></div>')}</section>`:''}`;
});

/* ---- TV ---- */
/* ---- TV ---- */
let TV_CAT='todos';
function tvAge(t){t=String(t||'').toLowerCase();const m=t.match(/(\d+)\s*(segundo|minuto|hora|dia|semana|m[eê]s|mese|ano)/);if(!m)return /agora|ao vivo|live/.test(t)?0:1e9;
  const n=+m[1],u=m[2];return n*(u.startsWith('seg')?1/60:u.startsWith('min')?1:u.startsWith('hora')?60:u.startsWith('dia')?1440:u.startsWith('sem')?10080:u.startsWith('m')?43200:525600)}
const TV_CATS=[['todos','Todos'],['jogo','Resumos & golos',/resumo|golo|highlights|melhores momentos/i],['pos','Pós-jogo',/p[óo]s-?jogo|flash|reac/i],['ante','Antevisão',/antevis|pr[ée]-?jogo|confer[êe]ncia/i],['bast','Bastidores',/backstage|bastidor|treino|balne|dentro|behind/i],['outros','Outros']];
function tvCat(v){for(const [k,,re] of TV_CATS.slice(1,-1))if(re.test(v.title||''))return k;return 'outros'}
function tvPlay(el,id){el.closest('.tvh-media,.tv-card-media')&&playYT(el,id)}
route('tv',()=>{
  const all=(D.youtube?.items||[]).map((v,i)=>({...v,age:tvAge(v.published_text||v.published),i,cat:tvCat(v)})).sort((a,b)=>a.age-b.age||a.i-b.i);
  if(!all.length)return '<div><div class="kick">Vídeos oficiais do Sporting CP</div><div class="h1">TV</div></div><div class="panel empty sec">Sem vídeos de momento.</div>';
  const cnt=k=>k==='todos'?all.length:all.filter(v=>v.cat===k).length;
  const list=TV_CAT==='todos'?all:all.filter(v=>v.cat===TV_CAT);
  const hero=list[0],rest=list.slice(1);
  const th=v=>`https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg`,mx=v=>`https://i.ytimg.com/vi/${esc(v.id)}/maxresdefault.jpg`;
  const isNew=v=>v.age<=2880,live=v=>/a transmitir|ao vivo|em direto/i.test(v.published_text||'');
  const catLbl=k=>(TV_CATS.find(c=>c[0]===k)||['',''])[1];
  const card=v=>`<article class="tv-card"><div class="tv-card-media vthumb" onclick="playYT(this,'${esc(v.id)}')"><img src="${th(v)}" alt="" loading="lazy"><span class="tv-pl">${IC.play}</span>${isNew(v)?'<span class="tv-new">Novo</span>':''}</div>
     <div class="tv-card-b"><div class="tv-meta"><span class="tv-cat c-${v.cat}">${esc(catLbl(v.cat))}</span><span>${esc(v.published_text||'')}</span></div><div class="tv-t">${esc(v.title)}</div>
     <a class="tv-yt" href="${esc(v.url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">YouTube${EXT}</a></div></article>`;
  return `<div class="sec-h"><div><div class="kick">Vídeos oficiais do Sporting CP</div><div class="h1">TV</div></div><a class="btn sm ghost" href="https://www.youtube.com/@SportingCP" target="_blank" rel="noopener">Canal${EXT}</a></div>
  <div class="chips tv-chips" style="margin-top:12px">${TV_CATS.filter(([k])=>cnt(k)).map(([k,l])=>`<button class="chip ${TV_CAT===k?'on':''}" onclick="TV_CAT='${k}';render()">${l} <span class="mut">${cnt(k)}</span></button>`).join('')}</div>
  ${hero?`<section class="panel tvh sec" style="margin-top:12px">
     <div class="tvh-media vthumb" onclick="playYT(this,'${esc(hero.id)}')"><img src="${mx(hero)}" alt="" onload="if(this.naturalWidth<200)this.src='${th(hero)}'" onerror="this.onerror=null;this.src='${th(hero)}'"><span class="tv-pl big">${IC.play}</span>
       <div class="tvh-tag">${live(hero)?'<span class="tv-live">● Direto</span>':''}<span class="tv-new">Mais recente</span></div></div>
     <div class="tvh-b"><div class="tv-meta"><span class="tv-cat c-${hero.cat}">${esc(catLbl(hero.cat))}</span><span>${esc(hero.published_text||'')}</span></div><div class="tvh-t">${esc(hero.title)}</div>
       <div class="tvh-act"><button class="btn sm" onclick="playYT(this.closest('.tvh').querySelector('.tvh-media'),'${esc(hero.id)}')">${IC.play} Ver agora</button><a class="btn sm ghost" href="${esc(hero.url)}" target="_blank" rel="noopener">Abrir no YouTube${EXT}</a></div></div></section>`:''}
  ${rest.length?`<div class="sec-h" style="margin-top:20px"><span class="kick">Mais vídeos</span><span class="mut" style="font-size:11px">do mais recente para o mais antigo</span></div><div class="tv-grid">${rest.map(card).join('')}</div>`:''}`;
});

/* ---- Bilhetes ---- */
route('bilhetes',()=>`<div><div class="kick">Bilheteira oficial do Sporting CP</div><div class="h1">Bilheteira</div></div>
  <div class="panel pad sec" style="margin-top:12px;text-align:center"><p class="sub" style="margin:0 0 14px;line-height:1.5">A bilheteira do Sporting não pode ser aberta dentro da app, por isso abre no browser.</p>
  <a class="btn" href="https://tickets.sporting.pt/pt" target="_blank" rel="noopener">Abrir bilheteira${EXT}</a></div>`);

/* ---- Fontes ---- */
const SOURCES=[['Tipografia',[['Inter','Letra principal da app, das imagens exportadas e das Trading Cards (Rasmus Andersson, Google Fonts, SIL Open Font License; alojada na própria app).','https://fonts.google.com/specimen/Inter'],['Sporting CP 120 Years 2026','Letra e números da camisola no gerador de wallpaper (fonte de MazuFontLocker).','https://www.mazufontlocker.com/'],['Federant','Letra de reserva do gerador de wallpaper (Cyreal, Google Fonts, SIL Open Font License).','https://fonts.google.com/specimen/Federant'],['Special Elite','Carimbo do passaporte (Google Fonts, Apache 2.0).','https://fonts.google.com/specimen/Special+Elite']]],
 ['Imagens',[['Pexels · Caio Cezar','Fotografias aéreas do Estádio José Alvalade na página do estádio.','https://www.pexels.com/search/est%C3%A1dio%20jos%C3%A9%20alvalade/'],['Wikimedia Commons','Fotografias dos estádios dos adversários (Luz, Dragão, Municipal de Braga e outros) nas páginas dos jogos.','https://commons.wikimedia.org/'],['Loja Verde','Fotos oficiais dos jogadores (base e festejo) usadas nas Trading Cards e nos destaques, com o fundo removido; nomes das camisolas no gerador de wallpaper.','https://lojaverde.sporting.pt/'],['Transfermarkt','Retratos dos jogadores (ampliados para alta resolução).','https://www.transfermarkt.pt/'],['FotMob','Emblemas dos clubes e fotografias dos jogadores.','https://www.fotmob.com/'],['Flaticon · UIcons','Ícones da app (modalidades, calendário, direções, estrelas, troféus, passaporte…), incluindo a taça e a chuteira dos badges das Trading Cards (trophy e soccer-boots, solid rounded). Uicons by Flaticon.','https://www.flaticon.com/uicons'],['Troféus','Fotografias dos troféus oficiais (Liga, Taça de Portugal, Taça da Liga e Supertaça), recortadas e convertidas a preto e branco.',''],['Wikisporting','Fotografia do plantel na página Plantel.','https://www.wikisporting.com/'],['Footy Headlines','Novo emblema da AS Roma (as fontes de dados ainda mostram o antigo).','https://www.footyheadlines.com/'],['YouTube · Sporting CP','Miniaturas dos vídeos.','https://www.youtube.com/@SportingCP']]],
 ['Dados de futebol',[['FotMob','Jogos, estatísticas, momentum, mapas de remates, onzes e notas.','https://www.fotmob.com/'],['Football Soccer API (FSAPI)','Jogos, detalhes de partidas, árbitros e estádios.','https://www.football-soccer.com/'],['Liga Portugal · media kits','Histórico de confrontos de sempre (dados zerozero), somado com os jogos seguintes.','https://www.ligaportugal.pt/'],['BetStudy','Confrontos diretos com os próximos adversários.','https://www.betstudy.com/'],['Transfermarkt','Valores de mercado, transferências e lesões.','https://www.transfermarkt.pt/'],['365Scores e ESPN','Detalhes de jogos quando faltam dados.','https://www.365scores.com/'],['FBref','Estatísticas e informação histórica de competições.','https://fbref.com/'],['ZeroZero','Informação complementar de jogadores e carreiras.','https://www.zerozero.pt/'],['SofaScore','Informação complementar de jogos quando disponível.','https://www.sofascore.com/'],['EA SPORTS FC 27 · FC Ratings','Ratings e atributos usados como base do Overall das Trading Cards.','https://www.fcratings.com/clubs/sporting-cp-237']]],
 ['Dados confirmados à mão',[['Liga Portugal, DN e SAPO','Prémios da época 2025/26 (Melhor Marcador e Onze do Ano) nas Trading Cards Holo.','https://www.ligaportugal.pt/'],['FPF · Conselho de Arbitragem e Sport TV','Árbitros nomeados e canais de transmissão quando ainda não estão nas fontes de dados.','https://www.fpf.pt/'],['Comunicados à CMVM','Valores de transferências e direitos económicos (via A Bola, ECO/Lusa, Renascença e RTP/Lusa).','https://www.cmvm.pt/'],['Flashscore e DNotícias','Complemento ao histórico de confrontos.','https://www.flashscore.pt/']]],
 ['Modalidades',[['Sporting.pt','Calendário oficial das modalidades.','https://www.sporting.pt/'],['365Scores','Jogos, resultados e competições europeias das modalidades.','https://www.365scores.com/'],['Flashscore','Resultados e classificações (futsal, andebol).','https://www.flashscore.pt/'],['Federação de Patinagem de Portugal','Hóquei em patins.','https://hp.fpp.pt/']]],
 ['Notícias e conteúdo',[['Sporting Clube de Portugal','Notícias e conteúdos institucionais do clube.','https://www.sporting.pt/'],['Record, A Bola, O Jogo, Maisfutebol','Notícias (descobertas através do Google News; a fonte original é sempre indicada).','https://news.google.com/'],['YouTube · Sporting CP','Vídeos oficiais e resumos.','https://www.youtube.com/@SportingCP']]],
 ['Estádio e localização',[['Sporting CP · conteúdos oficiais','Mapa de setores e portas.','https://scpconteudos.pt/'],['Google Maps / OpenStreetMap','Mapas, direções e localização dos estádios (geocodificação com Nominatim).','https://www.openstreetmap.org/'],['Waze','Direções até ao estádio.','https://www.waze.com/']]],
 ['Cotações',[['SportyTrader / Betano','Cotações apresentadas quando disponíveis. Apenas informativas.','https://www.betano.pt/'],['Odds-API.io e OddsPapi','Mercados da Betano, quando as chaves de API estão configuradas.','https://odds-api.io/']]],
 ['Tecnologia',[['Firebase (Google)','Alojamento da app, contas da Fan Zone e base de dados dos palpites.','https://firebase.google.com/'],['Idiomorph','Atualização suave do ecrã quando chegam dados novos (BSD 2-Clause).','https://github.com/bigskysoftware/idiomorph'],['rembg · BiRefNet','Remoção do fundo das fotos dos jogadores.','https://github.com/danielgatis/rembg'],['Real-ESRGAN','Ampliação dos retratos dos jogadores para alta resolução.','https://github.com/xinntao/Real-ESRGAN'],['Jina Reader','Leitura de páginas públicas quando o acesso direto é bloqueado.','https://jina.ai/reader/'],['Cloudflare Workers','Proxy para obter dados do ZeroZero e do SofaScore.','https://workers.cloudflare.com/']]]];
route('fontes',()=>`<div><div class="kick">Transparência</div><div class="h1">Fontes</div><div class="sub">Fontes de dados, informação e conteúdos utilizados na Lion's Den.</div></div>
 ${SOURCES.map(([cat,list])=>`<section class="sec"><div class="kick" style="margin-bottom:10px">${cat}</div><div class="panel pad">${list.map(([n,d,u])=>u?`<a class="li src-li" href="${u}" target="_blank" rel="noopener"><div><b>${esc(n)}</b><small>${esc(d)}</small></div><span class="link">${esc(u.replace(/^https?:\/\/(www\.)?/,'').split('/')[0])}${EXT}</span></a>`:`<div class="li src-li"><div><b>${esc(n)}</b><small>${esc(d)}</small></div></div>`).join('')}</div></section>`).join('')}
 <div class="panel pad sec" style="background:linear-gradient(140deg,rgba(242,201,76,.1),transparent)"><div class="kick" style="color:var(--gold)">Aviso</div><p class="sub" style="margin:8px 0 0;line-height:1.6">${DISCLAIMER} Marcas, nomes e imagens pertencem aos respetivos titulares.</p></div>`);
/* ===== Parte 7: funcionalidades extra ===== */

/* ---- menu flutuante (dock "Mais") ---- */
/* ---- instalar a app (PWA) ----
   Chrome/Edge/Samsung no Android e computador: usa o pedido de instalação nativo (beforeinstallprompt).
   iPhone/iPad (Safari, Chrome iOS…) e browsers sem esse pedido: mostra os passos certos para esse browser. */
let INSTALL_EVT=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();INSTALL_EVT=e});
window.addEventListener('appinstalled',()=>{INSTALL_EVT=null;closeSheet&&closeSheet();toast(`<b>${fi('check')} App instalada</b><div class="sub">Já tens a Lion's Den no ecrã principal.</div>`)});
async function installApp(){
  toggleFloat(false);
  if(isStandalone()){toast(`<b>${fi('check')} Já estás na app instalada</b>`);return}
  if(INSTALL_EVT){const ev=INSTALL_EVT;INSTALL_EVT=null;try{ev.prompt();const r=await ev.userChoice;if(r&&r.outcome==='accepted')return}catch(e){}}
  const ua=navigator.userAgent,ios=/iP(hone|ad|od)/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),
    inApp=/FBAN|FBAV|Instagram|Line\/|Twitter|TikTok|GSA\//.test(ua),android=/Android/.test(ua),
    step=(ic,t,d)=>`<div class="inst-step">${fi(ic)}<div><b>${t}</b>${d?`<small>${d}</small>`:''}</div></div>`;
  let steps;
  if(inApp)steps=step('globe','Abre este link no browser',ios?'Toca em ⋯ ou no ícone de partilha e escolhe “Abrir no Safari”.':'Toca em ⋮ e escolhe “Abrir no Chrome” (ou no teu browser).')+step('download','Depois toca outra vez em “Instalar app”','Os browsers dentro das redes sociais não deixam instalar apps.');
  else if(ios)steps=step('arrow-up-from-square','Toca em Partilhar',/CriOS|EdgiOS|FxiOS/.test(ua)?'É o ícone do quadrado com a seta, junto à barra de endereço.':'É o ícone do quadrado com a seta, na barra de baixo do Safari.')
    +step('square-plus','Escolhe “Adicionar ao ecrã principal”','Se não aparecer, desliza a lista de opções para baixo.')+step('check','Toca em “Adicionar”','A Lion\'s Den fica no ecrã principal como uma app.');
  else if(android)steps=step('menu-dots','Abre o menu do browser','Os três pontos ⋮ no canto superior (ou ☰ em baixo, no Samsung Internet).')
    +step('mobile-notch','Escolhe “Instalar app” ou “Adicionar ao ecrã principal”','')+step('check','Confirma em “Instalar”','A Lion\'s Den fica com ícone próprio, como as outras apps.');
  else steps=step('download','Clica no ícone de instalar na barra de endereço','No Chrome e no Edge aparece à direita do endereço. Também está no menu ⋮ → “Instalar Lion\'s Den”.')+step('mobile-notch','No telemóvel é ainda mais simples','Abre lionsdenscp.web.app no telemóvel e toca em “Instalar app” no menu Mais.');
  openSheet(`<div class="kick">Instalar app</div><div class="h2" style="margin:6px 0 4px">Lion's Den no ecrã principal</div><p class="mut" style="margin:0 0 14px;font-size:13.5px">Abre como uma app, em ecrã inteiro e mais rápida. É grátis e não ocupa quase espaço.</p><div class="inst-steps">${steps}</div>`)}
const FLOAT_ITEMS=[['#/modalidades','mod','Modalidades'],['#/tv','tv','TV'],['#/estadio','st','Estádio'],['#/bilhete','tkm','O Meu Bilhete'],['https://tickets.sporting.pt/pt','tk','Bilheteira'],['#/mercado','mk','Mercado'],['#/fan','fan','Fan Zone'],['https://lojaverde.sporting.pt','shop','Loja Verde'],['https://sportingnumminuto.pt/pt','soc','Sócios'],['https://gamebox.sporting.pt/estadio','gb','Gamebox'],['#/fontes','src','Fontes'],['#/definicoes','cfg','Definições']];
function toggleFloat(force){
  const m=$('#floatMenu');const open=force!=null?force:!m.classList.contains('open');m.classList.toggle('open',open);$('#dockMore')?.classList.toggle('on-more',open);
  if(open){m.innerHTML=`<div class="fm-head"><span class="kick">Explorar</span><button class="icon-btn" onclick="toggleFloat(false);openPalette()" aria-label="Pesquisar">${fi('search')}</button></div><div class="fm-grid">${FLOAT_ITEMS.map(([h,ic,l],i)=>`<a href="${h}" ${h.startsWith('http')?'target="_blank" rel="noopener"':''} style="animation-delay:${i*.025}s" onclick="toggleFloat(false)">${MENU_IC[ic]||''}<span>${l}</span></a>`).join('')}</div>${isStandalone()?'':`<button class="fm-install" style="animation-delay:${FLOAT_ITEMS.length*.025}s" onclick="installApp()">${fi('download')}<span><b>Instalar app</b><small>Adiciona a Lion's Den ao ecrã principal</small></span>${fi('angle-small-right')}</button>`}<div class="fm-foot">${DISCLAIMER}</div>`}
}
document.addEventListener('click',e=>{const m=$('#floatMenu');if(m?.classList.contains('open')&&!e.target.closest('#floatMenu,#dockMore'))toggleFloat(false)});
window.addEventListener('hashchange',()=>toggleFloat(false));

/* ---- rostos ---- */
const face=(p,size=34,ring=true)=>p?`<img class="face" src="${esc(size>64?photoLo(p):photoSm(p))}" alt="" style="width:${size}px;height:${size}px${ring?'':';box-shadow:none'}" loading="lazy" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='${esc(photo(p))}'}else{this.style.visibility='hidden'}">`:'';
function playerByName(name){const n=norm(name);if(!n)return null;const last=n.split(' ').pop();return IDX.squad.find(p=>norm(p.name)===n)||IDX.squad.find(p=>{const q=norm(p.name).split(' ');return q[q.length-1]===last&&(q[0][0]===n[0])})||null}
function playerByFid(id){return IDX.pByFid[String(id)]||null}
const plink=(p,label)=>p?`<a class="plink" href="${playerHref(p)}">${label??esc(shortName(p.name))}</a>`:esc(label||'');

/* ---- Início: destaques, tabela, forma ---- */
const _homeRoute=ROUTES.inicio;
route('inicio',()=>{
  let html=_homeRoute();
  const L=stLeaders('geral');
  const top=[['Melhor marcador',L.goals[0],v=>v+' golos'],['Mais assistências',L.assists[0],v=>v+' assist.'],['Melhor nota',L.rating[0],v=>fi('star',1)+' '+fmt1(v,2)]].filter(x=>x[1]);
  const t=(D.standings?.table||[]);const us=t.findIndex(r=>r.team?.id==SPORTING_ID);
  const mini=t.length?t.slice(0,Math.max(5,us+2)).slice(-6):[];
  const form=officialDone().slice(-6);
  const extra=`<section class="sec"><div class="sec-h"><span class="kick">Destaques do plantel</span><a class="link" href="#/stats">Estatísticas</a></div><div class="stars">${top.map(([l,x,f])=>`<a class="panel hover star" href="${playerHref(x.p)}">${(()=>{const c=tcCut(x.p);return c.full?`<img class="cut" src="${esc(c.src)}" alt="" onerror="this.onerror=null;this.className='';this.src='${esc(photo(x.p))}'">`:`<img src="${esc(photoAction(x.p)||photo(x.p))}" alt="" onerror="this.onerror=null;this.src='${esc(photoLo(x.p))}'">`})()}<div class="sc"><span class="kick" style="font-size:9.5px">${l}</span><b>${esc(shortName(x.p.name))}</b><em>${f(x.v)}</em></div></a>`).join('')}</div></section>
  <div class="cols"><section class="sec"><div class="sec-h"><span class="kick">Liga Portugal</span><a class="link" href="#/classificacao">Tabela completa</a></div><div class="panel">${mini.map(r=>`<a class="li tbl-row ${r.team?.id==SPORTING_ID?'us':''}" href="#/classificacao" style="padding:11px 16px"><span style="display:flex;gap:10px;align-items:center"><b class="mono" style="width:20px;color:var(--mut)">${r.position}</b>${crest(r.team,'xs')}${esc(r.team?.shortName||r.team?.name)}</span><span class="mono"><span class="mut">${r.playedGames}J</span> <b>${r.points}</b></span></a>`).join('')}</div></section>
  <section class="sec"><div class="sec-h"><span class="kick">Forma · últimos 6</span><span class="mut" style="font-size:11px">mais antigo → recente</span></div><div class="grid3" style="grid-template-columns:repeat(6,1fr);gap:6px">${form.map(f=>{const r=resultOf(f),[h,a]=scoreOf(f);return `<a class="panel hover formc ${r}" href="#/jogo/${f.id}">${crest(opp(f),'sm')}<b>${{W:'V',D:'E',L:'D'}[r]}</b><small>${isHome(f)?h+'-'+a:a+'-'+h}</small></a>`}).join('')}</div></section></div>`;
  html=html.replace(/<section class="sec"><div class="sec-h"><span class="kick">Modalidades · próximos jogos[\s\S]*?<\/section>/,'');
  const i=html.indexOf('<section class="sec"><div class="sec-h"><span class="kick">Notícias');
  return i>0?html.slice(0,i)+extra+modBrief()+html.slice(i):html+extra+modBrief();
});
function modBrief(){
  const sp=(D.modalidades?.sports||[]).filter(s=>(s.fixtures||[]).length||(s.results||[]).length);if(!sp.length)return '';
  const now=Date.now();
  const cards=sp.map(s=>{
    const nx=(s.fixtures||[]).filter(x=>Date.parse(x.date)>now-2*3600e3).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))[0];
    const last=(s.results||[]).slice().sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))[0];
    const tb=Array.isArray(s.standings)?s.standings[0]:s.standings;const me=(tb?.rows||[]).find(r=>r.sporting);
    const d=nx?new Date(nx.date):null;
    return `<a class="panel hover mb-card" href="#/modalidades" onclick="MOD_SP='${s.key}'" style="--sc:${SPORT_COL[s.key]||'var(--neon)'}"><div class="top"><span class="lbl"><span style="font-size:20px">${SPORT_IC[s.key]||fi('court-sport')}</span>${esc(s.label)}</span>${me?`<span class="pos">${me.pos}.º</span>`:''}</div>
     ${last?`<div class="row"><div><small>Último</small>${esc(last.sporting_home?last.away:last.home)}</div><span class="res" style="color:${last.outcome==='V'?'var(--neon)':last.outcome==='D'?'#ff8d98':'var(--gold)'}">${last.outcome||''} ${last.home_score}–${last.away_score}</span></div>`:''}
     ${nx?`<div class="row"><div><small>Próximo</small>${nx.home_away==='casa'?'vs ':'@ '}${esc(nx.opponent)}</div><span class="mono" style="text-align:right;font-weight:700">${WD[d.getDay()]} ${d.getDate()}<br><span class="mut" style="font-weight:500">${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}</span></span></div>`:'<div class="row mut">Sem jogos agendados</div>'}
     ${me?`<div class="row mut" style="font-size:11px">${esc(tb.competition||'')} · ${me.points} pts</div>`:''}</a>`}).join('');
  const today=modUpcoming(40).filter(x=>new Date(x.date).toDateString()===new Date().toDateString());
  return `<section class="sec"><div class="sec-h"><span class="kick">Modalidades · brief</span><a class="link" href="#/modalidades">Ver tudo</a></div>
   ${today.length?`<div class="panel" style="margin-bottom:10px"><div class="kick neon" style="padding:12px 16px 0">Hoje</div>${today.map(modRow).join('')}</div>`:''}
   <div class="rail mb">${cards}</div></section>`;
}

/* ---- Plantel: cartões com cara em destaque (substitui) ---- */
holoCard=function(p){
  const a=ana(p),mk=IDX.market[String(p.fotmob_id)];
  return `<a class="holo cut" href="${playerHref(p)}" data-holo><div class="in"><img src="${esc(photoLo(p))}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.display='none'"><div class="shine"></div>
   <span class="no">${esc(p.shirtNumber??'')}</span><span class="pos badge b-neon">${posGroup(p.position)}</span>
   <div class="bot"><b>${esc(shortName(p.name))}</b><div class="meta"><span>${mk?.marketValue?money(mk.marketValue):natPT(p.nationality)}</span>${a?.rating?`<span class="rt">${fi('star',1)} ${fmt1(a.rating,1)}</span>`:''}</div>
   <div class="mini">${[['J',p.stats?.matches],['G',p.stats?.goals],['A',p.stats?.assists]].map(([k,v])=>`<span><i>${k}</i>${v??0}</span>`).join('')}</div></div></div></a>`;
};

/* ---- Treinador ---- */
const COACH_HISTORY=[{season:'2026/27',club:'Sporting',cur:1},{season:'24/25–26/27',club:'Lyon',matches:83,wins:47,draws:12,losses:24},{season:'2024/25',club:'AC Milan',matches:24,wins:12,draws:6,losses:6},{season:'22/23–23/24',club:'Lille',matches:90,wins:47,draws:25,losses:18},{season:'19/20–20/21',club:'Roma',matches:102,wins:53,draws:21,losses:28},{season:'16/17–18/19',club:'Shakhtar Donetsk',matches:128,wins:95,draws:17,losses:16},{season:'2015/16',club:'SC Braga',matches:46,wins:22,draws:12,losses:12},{season:'2014/15',club:'Paços de Ferreira',matches:34,wins:12,draws:11,losses:11},{season:'2013/14',club:'FC Porto',matches:37,wins:21,draws:9,losses:7},{season:'2012/13',club:'Paços de Ferreira',matches:41,wins:22,draws:13,losses:6},{season:'2011/12',club:'Desportivo das Aves',matches:38,wins:16,draws:16,losses:6},{season:'09/10–10/11',club:'Pinhalnovense',matches:72,wins:33,draws:21,losses:18},{season:'2008/09',club:'Odivelas',matches:35,wins:11,draws:10,losses:14},{season:'2007/08',club:'1.º Dezembro',matches:34,wins:13,draws:11,losses:10}];
const COACH_START=Date.parse('2026-11-04T00:00:00Z')/1000;
route('treinador',()=>{
  const ms=IDX.fx.filter(f=>finished(f)&&f.date>=COACH_START&&f.goals?.home!=null);const W=ms.filter(f=>resultOf(f)==='W').length,E=ms.filter(f=>resultOf(f)==='D').length,L=ms.length-W-E;
  const rows=COACH_HISTORY.map(r=>r.cur?{...r,matches:ms.length,wins:W,draws:E,losses:L}:r);
  const tot=rows.reduce((a,r)=>({m:a.m+r.matches,w:a.w+r.wins}),{m:0,w:0});
  return `${backLink('#/clube')}<section class="panel ph" style="margin-top:10px"><div class="art"></div><img class="photo" src="${photoHD(361759)}" alt="" onerror="this.remove()"><div class="info"><span class="badge b-gold">Treinador</span><div class="h1" style="margin-top:10px">${esc(D.squad?.coach||'Paulo Fonseca')}</div><div class="facts"><div><span>Nacionalidade</span>Portugal</div><div><span>No Sporting desde</span>4 Nov 2026</div><div><span>Carreira</span><b style="color:var(--neon)">${tot.m} jogos · ${Math.round(tot.w/tot.m*100)}% vitórias</b></div></div></div></section>
  <div class="grid3 sec" style="margin-top:12px"><div class="panel kpi neon"><span>Vitórias</span><b class="num">${W}</b></div><div class="panel kpi"><span>Empates</span><b class="num" style="color:var(--gold)">${E}</b></div><div class="panel kpi"><span>Derrotas</span><b class="num" style="color:#ff8d98">${L}</b></div></div>
  <section class="sec"><div class="kick" style="margin-bottom:10px">Jogos no Sporting</div><div class="panel">${ms.slice().reverse().map(f=>`<div class="row-line">${matchRow(f)}</div>`).join('')||'<div class="empty">Ainda sem jogos.</div>'}</div></section>
  <section class="sec"><div class="kick" style="margin-bottom:10px">Carreira</div><div class="panel" style="overflow-x:auto"><table class="tbl"><tr><th style="text-align:left;padding-left:16px">Época</th><th style="text-align:left">Clube</th><th>J</th><th>V</th><th>E</th><th>D</th><th>%V</th></tr>${rows.map(r=>`<tr class="${r.cur?'us':''}"><td style="text-align:left;padding-left:16px" class="mono">${esc(r.season)}</td><td style="text-align:left">${esc(r.club)}</td><td>${r.matches}</td><td>${r.wins}</td><td>${r.draws}</td><td>${r.losses}</td><td>${r.matches?Math.round(r.wins/r.matches*100)+'%':'—'}</td></tr>`).join('')}</table></div></section>`;
});
const _clubRoute=ROUTES.clube;
route('clube',()=>_clubRoute().replace(/<div class="month">Treinador<\/div><div class="panel pad"/,'<div class="month">Treinador</div><a href="#/treinador" class="panel hover pad"').replace(/(<div class="sub">Treinador principal<\/div><\/div>)<\/div>/,'$1<span class="link" style="margin-left:auto">Ver '+fi('arrow-small-right')+'</span></a>'));

/* ---- Classificações com zonas ---- */
const ZONES={
 'primeira-liga':[[1,1,'z-cl','Liga dos Campeões'],[2,2,'z-clq','Pré-eliminatórias da Champions'],[3,3,'z-el','Liga Europa'],[4,4,'z-ecl','Liga Conferência'],[16,16,'z-po','Play-off de manutenção'],[17,18,'z-rel','Descida de divisão']],
 'champions':[[1,8,'z-cl','Oitavos de final'],[9,24,'z-clq','Play-off de acesso aos oitavos'],[25,36,'z-rel','Eliminados']]};
let CL_OPEN=null;
route('classificacao',()=>{
  const sc=D['standings-competitions']||{};const opts=[['primeira-liga','Liga Portugal'],['champions','Champions'],['taca-portugal','Taça de Portugal'],['taca-liga','Taça da Liga']];
  const c=sc[CL_COMP]||(CL_COMP==='primeira-liga'?D.standings:null)||{};let body='';
  const zones=ZONES[CL_COMP]||[];const zOf=pos=>zones.find(z=>pos>=z[0]&&pos<=z[1]);
  const tm=t=>IDX.fx.filter(f=>opp(f)?.id==t?.id);
  if((c.table||[]).length){
    const T=c.table,lead=T[0],me=T.find(r=>r.team?.id==SPORTING_ID),maxP=Math.max(1,...T.map(r=>r.points));
    const tot=CL_COMP==='primeira-liga'?34:CL_COMP==='champions'?8:null;
    const zc=z=>z?z[2]:'';const sg=v=>(v>0?'+':'')+v;
    let hero='';
    if(me){const i=T.indexOf(me),above=T[i-1],below=T[i+1],z=zOf(me.position),ppg=me.playedGames?(me.points/me.playedGames).toFixed(2).replace('.',','):'—';
      hero=`<section class="panel st-hero"><div class="st-pos"><span>Sporting</span><b class="num">${me.position}º</b><small>${z?esc(z[3]):'&nbsp;'}</small></div>
        <div class="st-hk"><div><b class="num">${me.points}</b><span>pontos</span></div><div><b class="num">${ppg}</b><span>pts/jogo</span></div><div><b class="num">${sg(me.goalDifference)}</b><span>dif. golos</span></div></div>
        <div class="st-gaps">${me.position>1?`<div class="up"><span>Para o líder</span><b class="num">−${lead.points-me.points}</b><em>${esc(lead.team?.shortName||lead.team?.name)}</em></div>`:`<div class="up"><span>Líder</span><b class="num">1º</b><em>${below?'+'+(me.points-below.points)+' pts':''}</em></div>`}
          ${above&&me.position>2?`<div><span>Para o ${above.position}º</span><b class="num">−${above.points-me.points}</b><em>${esc(above.team?.shortName||above.team?.name)}</em></div>`:''}
          ${below?`<div class="${me.points===below.points?'eq':'dn'}"><span>Sobre o ${below.position}º</span><b class="num">${me.points===below.points?'=':'+'+(me.points-below.points)}</b><em>${esc(below.team?.shortName||below.team?.name)}</em></div>`:''}</div>
        ${tot?`<div class="st-prog"><div><i style="width:${Math.min(100,me.playedGames/tot*100)}%"></i></div><span>${me.playedGames}/${tot} jornadas · ${Math.max(0,tot-me.playedGames)*3} pontos em jogo</span></div>`:''}</section>`}
    const row=(r,idx)=>{const z=zOf(r.position),us=r.team?.id==SPORTING_ID,open=CL_OPEN===String(r.team?.id),games=tm(r.team),g=games.find(f=>!finished(f))||games[games.length-1];
      const nm=esc(r.team?.shortName||r.team?.name),pg=r.playedGames||1;
      return `<div class="st-row ${us?'us':''} ${open?'open':''} ${zc(z)}" style="--d:${Math.min(idx,20)*22}ms">
        <button class="st-main" onclick="CL_OPEN=CL_OPEN==='${r.team?.id}'?null:'${r.team?.id}';render()">
          <span class="st-z"></span><span class="st-n num">${r.position}</span>${crest(r.team,'xs')}<span class="st-tm">${nm}</span>
          <span class="st-bar"><i style="width:${r.points/maxP*100}%"></i></span>
          <span class="st-c num">${r.playedGames}</span><span class="st-c num ${r.goalDifference>0?'pos':r.goalDifference<0?'neg':''}">${sg(r.goalDifference)}</span><b class="st-pts num">${r.points}</b></button>
        ${open?`<div class="st-x"><div class="st-wdl"><i class="w" style="flex:${r.won||.001}"></i><i class="d" style="flex:${r.draw||.001}"></i><i class="l" style="flex:${r.lost||.001}"></i></div>
          <div class="st-xg"><div><b class="num">${r.won}</b><span>V</span></div><div><b class="num">${r.draw}</b><span>E</span></div><div><b class="num">${r.lost}</b><span>D</span></div><div><b class="num">${r.goalsFor??'—'}</b><span>GM</span></div><div><b class="num">${r.goalsAgainst??'—'}</b><span>GS</span></div><div><b class="num">${(r.points/pg).toFixed(1).replace('.',',')}</b><span>pts/j</span></div></div>
          ${me&&!us?`<div class="st-vs">${r.points>me.points?`${nm} está <b>${r.points-me.points}</b> pts à frente do Sporting`:r.points<me.points?`Sporting está <b>${me.points-r.points}</b> pts à frente`:'Igualados em pontos com o Sporting'}</div>`:''}
          ${g&&!us?`<a class="btn sm ghost" href="#/jogo/${g.id}" style="margin-top:10px">${finished(g)?'Ver último jogo':'Ver próximo jogo'} vs Sporting ${fi('arrow-small-right')}</a>`:''}</div>`:''}</div>`};
    body=`${hero}<div class="st-head"><span>#</span><span>Equipa</span><span></span><span>J</span><span>DG</span><span>Pts</span></div>
      <div class="st-list">${T.map(row).join('')}</div>
      ${zones.length?`<div class="zlegend">${zones.map(z=>`<span><i class="${z[2]}"></i>${z[3]}</span>`).join('')}</div>`:''}
      <div class="mut" style="font-size:11px;margin-top:8px">Toca numa equipa para ver o detalhe.</div>`;
    if(me)after(()=>{const b=$('#stJump');if(b)b.onclick=()=>document.querySelector('.st-row.us')?.scrollIntoView({behavior:'smooth',block:'center'})});
  }else if((c.rounds||[]).length)body=c.rounds.map(r=>`<div class="month">${esc(r.label||r.stage)}</div>${(r.matchups||[]).map(m=>{const g=IDX.fx.find(f=>compKey(f.competition?.name)===CL_COMP&&(opp(f)?.id==m.home?.id||opp(f)?.id==m.away?.id));return `<${g?`a href="#/jogo/${g.id}"`:'div'} class="panel ${g?'hover':''} pad" style="margin-bottom:10px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px"><div style="display:flex;gap:8px;align-items:center">${crest(m.home,'sm')}<b style="font-size:13px">${esc(m.home?.name)}</b></div><div class="num" style="font-size:20px;font-weight:700;text-align:center">${m.homeScore!=null?m.homeScore+' – '+m.awayScore:'<span class="mut" style="font-size:12px">'+esc(m.date_label||'por jogar')+'</span>'}</div><div style="display:flex;gap:8px;align-items:center;justify-content:flex-end"><b style="font-size:13px;text-align:right">${esc(m.away?.name)}</b>${crest(m.away,'sm')}</div></${g?'a':'div'}>`}).join('')}`).join('');
  else body='<div class="panel empty">Sem dados para esta competição.</div>';
  return `<div><div class="kick">Época 2026/27</div><div class="h1">Classificações</div></div><div class="chips sec" style="margin:14px 0">${opts.map(([k,l])=>`<button class="chip ${CL_COMP===k?'on':''}" onclick="CL_COMP='${k}';render()">${l}</button>`).join('')}</div>${body}`;
});

const _matchRow=matchRow;
matchRow=function(f){
  let h=_matchRow(f);if(!finished(f))return h;
  const g=(IDX.det[String(f.id)]?.incidents?.incidents||[]).filter(i=>i.incidentType==='goal').sort((a,b)=>(+a.time||0)-(+b.time||0));
  if(!g.length)return h;
  const line=`<div class="row-sc">${g.map(x=>`<span class="${(!!x.isHome===isHome(f))?'us':''}">${fi('football')} ${esc(shortName(x.player?.name||x.description).split(' ').pop())} ${esc(x.time)}'</span>`).join('')}</div>`;
  return h.replace(/(<div style="margin-top:2px">[\s\S]*?<\/div>)(<\/div>)/,`$1${line}$2`);
};
/* ---- Leitor de notícias ---- */
let NEWS_ALL=[];
function newsItems(){
  const a=(D.news?.items||[]).map(n=>({...n,_t:Date.parse(n.published||0)/1000||0}));
  const m=(D.modalidades?.news||[]).map(n=>({title:n.title,url:n.url,source:n.source||'Sporting.pt',image:n.image||n.cover,description:n.summary,published:n.published||n.date_iso,_t:Date.parse(n.published||n.date_iso||0)/1000||0,article_text:n.article_text,category:'modalidades',sport:n.sport}));
  const BADIMG=/\.svg(\?|$)|\/icons?\/|logo|img_80x100/i;
  [...a,...m].forEach(n=>{if(n.image&&BADIMG.test(n.image))n.image=null;if(n.article_text&&/URL Source:|Google Translate/.test(String(n.article_text).slice(0,3000)))n.article_text=null});
  const seen=new Set();NEWS_ALL=[...a,...m].filter(n=>{const k=norm(n.title).slice(0,70);if(seen.has(k))return false;seen.add(k);return true}).sort((x,y)=>y._t-x._t);
  NEWS_ALL.forEach((n,i)=>n._i=i);return NEWS_ALL;
}
const NEWS_CAT=n=>{const t=norm((n.category||'')+' '+n.title+' '+(n.description||''));if(/modalidade|futsal|andebol|hoquei|voleibol|basquetebol|atletismo|judo|ginastica/.test(t)||n.category==='modalidades')return 'modalidades';if(/feminin|leoas/.test(t))return 'feminino';if(RUMOR_WORDS_RE.test(n.title))return 'mercado';return 'futebol'};
const RUMOR_WORDS_RE=/mercado|interess|propost|contrata|transfer|refor[çc]o|empr[ée]st|cl[áa]usula|sa[íi]da|renova/i;
const readMins=n=>Math.max(1,Math.round(String(n.article_text||n.description||'').split(/\s+/).length/200));
function openArticle(i){
  const n=NEWS_ALL[i];if(!n)return;const saved=LS.get('saved',[]);const on=saved.includes(n.url);
  const body=n.article_text?String(n.article_text).split(/\n{1,}/).filter(x=>x.trim()).map(p=>`<p>${esc(p)}</p>`).join(''):`<p>${esc(n.description||'')}</p><p class="mut">Texto completo disponível na fonte original.</p>`;
  const people=IDX.squad.filter(p=>{const l=norm(p.name).split(' ').pop();return l.length>3&&norm(n.title+' '+(n.article_text||n.description||'')).includes(l)}).slice(0,6);
  openSheet(`${n.image?`<div class="reader-img" style="background-image:url('${esc(n.image)}')"></div>`:''}<div style="display:flex;gap:8px;align-items:center;margin-top:12px"><span class="badge b-neon">${esc(n.source||'')}</span><span class="mut" style="font-size:11px">${n._t?ago(n._t)+' · ':''}${readMins(n)} min de leitura</span></div>
   <h2 class="h2" style="margin:10px 0 12px;font-size:22px;line-height:1.25">${esc(n.title)}</h2>
   ${people.length?`<div class="chips" style="margin-bottom:12px">${people.map(p=>`<a class="chip" href="${playerHref(p)}">${face(p,20,false)} ${esc(shortName(p.name))}</a>`).join('')}</div>`:''}
   <div class="reader">${body}</div>
   <div class="grid3" style="margin-top:16px"><button class="btn ghost sm" onclick="toggleSave(${i})">${on?fi('star',1)+' Guardada':fi('star')+' Guardar'}</button><button class="btn ghost sm" onclick="shareNews(${i})">Partilhar</button><a class="btn sm" href="${esc(n.url)}" target="_blank" rel="noopener">Abrir fonte${EXT}</a></div>`);
  const r=LS.get('read',[]);if(!r.includes(n.url)){r.push(n.url);LS.set('read',r.slice(-300))}
}
function toggleSave(i){const n=NEWS_ALL[i];let s=LS.get('saved',[]);s=s.includes(n.url)?s.filter(x=>x!==n.url):[...s,n.url];LS.set('saved',s);openArticle(i);vibrate(15)}
async function shareNews(i){const n=NEWS_ALL[i];try{if(navigator.share){await navigator.share({title:n.title,url:n.url});return}}catch{}try{await navigator.clipboard.writeText(n.url);toast('<b>Link copiado</b>')}catch{}}
let NW_CAT='todas',NW_Q='',NW_N=24;
function newsTile(n,big){const read=LS.get('read',[]).includes(n.url);return `<button class="panel hover nt ${big?'big':''} ${read?'read':''}" onclick="openArticle(${n._i})"><div class="img${n.image?'':' noimg'}" style="background-image:url('${esc(n.image||'')}')" data-src="${esc(n.source||'')}"></div><div class="tx"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span class="badge b-neon">${esc(n.source||'')}</span><span class="badge b-mut">${{futebol:'Futebol',mercado:'Mercado',modalidades:'Modalidades',feminino:'Feminino'}[NEWS_CAT(n)]}</span></div><b>${esc(n.title)}</b><small>${n._t?ago(n._t):''} · ${readMins(n)} min${LS.get('saved',[]).includes(n.url)?' · '+fi('star',1):''}</small></div></button>`}
route('noticias',()=>{
  const all=newsItems();const saved=LS.get('saved',[]);const q=norm(NW_Q);
  let list=all.filter(n=>NW_CAT==='todas'||(NW_CAT==='guardadas'?saved.includes(n.url):NEWS_CAT(n)===NW_CAT)).filter(n=>!q||norm(n.title+' '+(n.description||'')).includes(q));
  const srcs={};all.forEach(n=>srcs[n.source]=(srcs[n.source]||0)+1);
  const trend=IDX.squad.map(p=>{const l=norm(p.name).split(' ').pop();return {p,c:l.length>3?all.slice(0,80).filter(n=>norm(n.title).includes(l)).length:0}}).filter(x=>x.c).sort((a,b)=>b.c-a.c).slice(0,8);
  const [hero,...rest]=list;
  return `<div class="sec-h"><div><div class="kick">News Center</div><div class="h1">Notícias</div></div><span class="mut mono" style="font-size:11px">${all.length} artigos</span></div>
  <div class="pal-in panel" style="margin-top:12px;border-radius:16px">${fi('search')}<input id="nwq" placeholder="Pesquisar notícias…" value="${esc(NW_Q)}" oninput="NW_Q=this.value;clearTimeout(window._nq);window._nq=setTimeout(()=>{render();const i=$('#nwq');i&&(i.focus(),i.setSelectionRange(99,99))},300)"></div>
  <div class="chips" style="margin-top:12px">${[['todas','Todas'],['futebol','Futebol'],['mercado','Mercado'],['modalidades','Modalidades'],['feminino','Feminino'],['guardadas',fi('star',1)+' Guardadas']].map(([k,l])=>`<button class="chip ${NW_CAT===k?'on':''}" onclick="NW_CAT='${k}';NW_N=24;render()">${l}</button>`).join('')}</div>
  ${trend.length?`<div class="sec"><div class="kick" style="margin-bottom:10px">Em destaque nas notícias</div><div class="chips">${trend.map(x=>`<button class="chip" onclick="NW_Q='${esc(shortName(x.p.name).split(' ').pop())}';render()">${face(x.p,22,false)} ${esc(shortName(x.p.name))} <span class="mut">${x.c}</span></button>`).join('')}</div></div>`:''}
  ${hero?`<div class="sec">${newsTile(hero,true)}</div>`:'<div class="panel empty sec">Sem notícias nesta seleção.</div>'}
  <div class="ngrid" style="margin-top:12px">${rest.slice(0,NW_N).map(n=>newsTile(n)).join('')}</div>${rest.length>NW_N?`<button class="btn ghost" style="width:100%;margin-top:12px" onclick="NW_N+=24;render()">Carregar mais (${rest.length-NW_N})</button>`:''}
  <div class="mut" style="font-size:11px;margin-top:14px">Fontes: ${Object.entries(srcs).map(([s,c])=>esc(s)+' ('+c+')').join(' · ')}</div>`;
});
newsCard=function(n){const all=NEWS_ALL.length?NEWS_ALL:newsItems();const x=all.find(y=>y.url===n.url);return x?newsTile(x).replace('class="panel hover nt','class="panel hover nt rail-t'):''};

/* ---- Modalidades completas ---- */
function modEuro(s){
  return (s.europe||[]).map(c=>{
    const t=c.table;const ko=!t;const col=SPORT_COL[s.key]||'var(--neon)';
    const tbl=t?`<div class="panel" style="overflow-x:auto;margin-bottom:8px"><table class="tbl"><tr><th>#</th><th style="text-align:left">Equipa</th><th>J</th><th>V</th><th>E</th><th>D</th><th>Pts</th></tr>${(t.rows||[]).map((r,i)=>`<tr class="${r.sporting?'us':''}"><td class="mono">${r.pos||i+1}</td><td class="tm">${esc(r.team?.name||r.team)}</td><td>${r.played??''}</td><td>${r.won??''}</td><td>${r.drawn??''}</td><td>${r.lost??''}</td><td><b>${r.points??''}</b></td></tr>`).join('')}</table>${c.note?`<div class="mut" style="font-size:11.5px;padding:8px 12px 10px">${esc(c.note)}</div>`:''}</div>`:'';
    const games=(c.games||[]).map(g=>{const oc=g.played?(g.outcome==='V'?'var(--neon)':g.outcome==='D'?'#ff8d98':'var(--gold)'):'var(--mut)';
      const sc=g.played?`<span class="num" style="color:${oc}">${g.home_score}–${g.away_score}</span>`:`<span class="mono" style="opacity:.7">${new Date(g.date).toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})}</span>`;
      return `<div class="li" style="padding:10px 14px"><div><b style="font-size:13.5px">${esc(g.home)} ${sc} ${esc(g.away)}</b><small>${[g.stage,g.played?'':'Próximo',g.venue].filter(Boolean).map(esc).join(' · ')}</small></div><small>${dayISO(String(g.date).slice(0,10))}</small></div>`}).join('');
    return `<div class="month" style="margin-top:16px">${SPORT_IC[s.key]||''} ${esc(s.label)} · ${fi('globe')} ${esc(c.competition)}${c.stage?` <span style="opacity:.6">· ${esc(c.stage)}</span>`:''}</div>${tbl}<div class="panel modc" style="--sc:${col}"><div class="kick" style="padding:10px 14px 0">${ko?'Eliminatória · jogos':'Percurso na prova'}</div>${games||'<div class="empty">Sem jogos.</div>'}</div>`;
  }).join('');
}
let MOD_TAB='cal';MOD_SP='todas';
const SPORT_COL={futsal:'#1df2a0','hoquei-em-patins':'#61c9ff',andebol:'#ffb547',basquetebol:'#ff8d5c','basquetebol-feminino':'#ff8d5c',voleibol:'#f2c94c','voleibol-feminino':'#f2c94c',atletismo:'#c79bff',judo:'#ff6b9a',ginastica:'#7de3ff'};
route('modalidades',()=>{
  const sp=D.modalidades?.sports||[];const keys=['todas',...sp.map(s=>s.key)];if(!keys.includes(MOD_SP))MOD_SP='todas';
  const pick=MOD_SP==='todas'?sp:sp.filter(s=>s.key===MOD_SP);const now=Date.now();
  const fx=pick.flatMap(s=>(s.fixtures||[]).map(x=>({...x,label:s.label,key:s.key}))).filter(x=>Date.parse(x.date)>now-2*3600e3).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
  const rs=pick.flatMap(s=>(s.results||[]).map(x=>({...x,label:s.label,key:s.key}))).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  const nw=(D.modalidades?.news||[]).filter(n=>MOD_SP==='todas'||n.sport===MOD_SP||norm(n.title).includes(norm((sp.find(s=>s.key===MOD_SP)||{}).label||'')));
  newsItems();
  const W=rs.filter(r=>r.outcome==='V').length,E=rs.filter(r=>r.outcome==='E').length,Lr=rs.filter(r=>r.outcome==='D').length;
  let body='';
  if(MOD_TAB==='cal'){let d='';body=fx.slice(0,40).map(x=>{const k=new Date(x.date).toDateString();const h=k!==d?(d=k,`<div class="month">${WD[new Date(x.date).getDay()]}, ${new Date(x.date).getDate()} ${MONTHS_L[new Date(x.date).getMonth()]}</div>`):'';return h+`<div class="panel modc" style="--sc:${SPORT_COL[x.key]||'var(--neon)'}">${modRow(x)}</div>`}).join('')||'<div class="panel empty">Sem jogos agendados.</div>'}
  if(MOD_TAB==='res')body=rs.slice(0,40).map(r=>`<div class="panel modc" style="--sc:${SPORT_COL[r.key]||'var(--neon)'};margin-bottom:8px"><div class="li" style="padding:12px 16px"><div style="display:flex;gap:12px;align-items:center"><span style="font-size:20px">${SPORT_IC[r.key]||fi('court-sport')}</span><div><b>${esc(r.home)} <span class="num" style="color:${r.outcome==='V'?'var(--neon)':r.outcome==='D'?'#ff8d98':'var(--gold)'}">${r.home_score}–${r.away_score}</span> ${esc(r.away)}</b><small>${esc(r.label)} · ${esc(r.competition||'')}</small></div></div><small>${dayISO(String(r.date).slice(0,10))}</small></div></div>`).join('')||'<div class="panel empty">Sem resultados.</div>';
  if(MOD_TAB==='tab')body=pick.map(s=>{const tb=Array.isArray(s.standings)?s.standings[0]:s.standings;const eu=modEuro(s);if(!tb)return eu;return `<div class="month">${SPORT_IC[s.key]||''} ${esc(s.label)} · ${esc(tb.competition||'')}</div><div class="panel" style="overflow-x:auto"><table class="tbl"><tr><th>#</th><th style="text-align:left">Equipa</th><th>J</th><th>V</th><th>E</th><th>D</th><th>DG</th><th>Pts</th></tr>${(tb.rows||tb.table||[]).map((r,i)=>`<tr class="${r.sporting?'us':''}"><td class="mono">${r.pos||i+1}</td><td class="tm">${esc(r.team?.name||r.team)}</td><td>${r.played??''}</td><td>${r.won??''}</td><td>${r.drawn??''}</td><td>${r.lost??''}</td><td>${r.gd>0?'+':''}${r.gd??''}</td><td><b>${r.points??''}</b></td></tr>`).join('')}</table></div>${eu}`}).join('')||'<div class="panel empty">Sem classificações.</div>';
  if(MOD_TAB==='news')body=`<div class="ngrid">${nw.map(n=>{const x=NEWS_ALL.find(y=>y.url===n.url);return x?newsTile(x):''}).join('')}</div>`||'<div class="panel empty">Sem notícias.</div>';
  return `<div><div class="kick">Ecletismo leonino</div><div class="h1">Modalidades</div></div>
  <div class="grid3 sec" style="margin-top:14px"><div class="panel kpi neon"><span>Vitórias</span><b class="num">${W}</b></div><div class="panel kpi"><span>Empates</span><b class="num" style="color:var(--gold)">${E}</b></div><div class="panel kpi"><span>Derrotas</span><b class="num" style="color:#ff8d98">${Lr}</b></div></div>
  <div class="chips" style="margin-top:12px">${keys.map(k=>{const s=sp.find(x=>x.key===k);return `<button class="chip ${MOD_SP===k?'on':''}" onclick="MOD_SP='${k}';render()">${k==='todas'?'Todas':(SPORT_IC[k]||'')+' '+esc(s.label)}</button>`}).join('')}</div>
  <div class="tabs">${[['cal','Calendário',fx.length],['res','Resultados',rs.length],['tab','Classificações'],['news','Notícias',nw.length]].map(([k,l,n])=>`<button class="${MOD_TAB===k?'on':''}" onclick="MOD_TAB='${k}';render()">${l}${n!=null?` <span style="opacity:.6">${n}</span>`:''}</button>`).join('')}</div>${body}`;
});

/* ---- Match Center: rostos, golos, vídeo, tabela ---- */
const _timeline=timeline;
timeline=function(det,f){
  const inc=(det?.incidents?.incidents||[]).slice().sort((a,b)=>(+a.time||0)-(+b.time||0));
  if(!inc.length)return '<div class="empty">Sem eventos registados.</div>';
  return '<div class="tl">'+inc.map((i,n)=>{
    const t=i.incidentType,side=i.isHome?'l':'r',us=!!i.isHome===isHome(f);let who='',cls='';
    const pp=us?(playerByFid(i.player?.id)||playerByName(i.player?.name)):null;
    if(t==='goal'){cls='goal';who=`${us&&pp?face(pp,30):fi('football')} <span><b>${pp?plink(pp):esc(shortName(i.player?.name||i.description))}</b>${i.assist?`<small>assist. ${esc(shortName(i.assist.name||i.assist))}</small>`:'<small>Golo</small>'}</span>`}
    else if(t==='card'){who=`<span class="card-${i.cardType==='red'?'r':'y'}"></span> <span>${pp?plink(pp):esc(shortName(i.player?.name||i.description))}</span>`}
    else if(t==='substitution'){const s=i.swap||[];const pin=us?playerByFid(s[0]?.id):null,pout=us?playerByFid(s[1]?.id):null;who=`<span><span style="color:var(--neon)">▲</span> ${pin?plink(pin):esc(shortName(s[0]?.name))}<small><span style="color:#ff8d98">▼</span> ${pout?plink(pout):esc(shortName(s[1]?.name))}</small></span>`}
    else return '';
    return `<div class="ev ${cls}" style="animation-delay:${Math.min(n*.03,.9)}s">${side==='l'?`<div class="who l">${who}</div>`:'<div></div>'}<div class="min">${esc(i.time)}'</div>${side==='r'?`<div class="who r">${who}</div>`:'<div></div>'}</div>`;
  }).join('')+'</div>';
};
const _pitch=pitchLineup;
pitchLineup=function(det,f){
  let h=_pitch(det,f);
  return h.replace(/<div class="pl ([^"]*)" style="([^"]*)"><div class="n">([^<]*)<\/div>(<span class="rt">[^<]*<\/span>)?<div class="nm">([^<]*)<\/div><\/div>/g,(m,cls,st,num,rt,nm)=>{
    if(cls.includes('opp'))return m;
    const L=det.lineups,t=isHome(f)?L.home:L.away;const pl=(t.players||[]).find(p=>String(p.shirtNumber)===num&&!p.substitute);const pp=pl&&(playerByFid(pl.player?.id)||playerByName(pl.player?.name));
    return pp?`<a class="pl ${cls}" style="${st}" href="${playerHref(pp)}"><div class="n" style="padding:0;overflow:hidden;background:#0b2a1e;border:2px solid var(--neon)"><img src="${esc(photoLo(pp))}" alt="" style="width:100%;height:100%;object-fit:cover"></div>${rt||''}<div class="nm">${nm}</div></a>`:m});
};
const _jogo=ROUTES.jogo;
route('jogo',id=>{
  let h=_jogo(id);const f=IDX.fx.find(x=>String(x.id)===String(id));if(!f)return h;
  const t=MC_TAB[id];
  {const pc=!liveInfo(f).live?pressCard(f):'';if(pc){const k=h.indexOf('<div class="tabs');h=k>0?h.slice(0,k)+pc+h.slice(k):pc+h}}
  const vid=(D['match-videos']?.videos||[]).find(v=>String(v.match_id)===String(id));
  if(vid&&vid.video_id&&(t==null||t==='resumo')){
    h=h.replace(/<a class="panel hover pad" href="[^"]*" target="_blank" rel="noopener" style="display:flex;gap:12px;align-items:center;margin-bottom:12px"><img src="[^"]*" alt="" style="width:110px[^>]*><div><div class="kick neon">Resumo em vídeo<\/div>[\s\S]*?<\/a>/,
     `<div class="panel" style="margin-bottom:12px;overflow:hidden"><div class="vwrap" id="vw" onclick="this.innerHTML='<iframe src=&quot;https://www.youtube-nocookie.com/embed/${esc(vid.video_id)}?autoplay=1&amp;rel=0&quot; allow=&quot;autoplay; encrypted-media; picture-in-picture&quot; allowfullscreen></iframe>'" style="background-image:url('${esc(vid.thumbnail)}')"><span class="btn" style="width:64px;height:64px;border-radius:50%;padding:0">${IC.play}</span></div><div class="pad" style="padding:12px 16px;display:flex;justify-content:space-between;gap:10px;align-items:center"><div style="font-size:13px;font-weight:600">${esc(vid.title)}</div><a class="link" href="${esc(vid.url)}" target="_blank" rel="noopener" style="white-space:nowrap">YouTube${EXT}</a></div></div>`);
  }
  const det=IDX.det[String(id)];
  // marcadores das duas equipas por baixo de cada emblema + homem do jogo
  const isOwnGoal=g=>!!(g.ownGoal||g.isOwnGoal||/owngoal/i.test(g.incidentClass||'')||/own|autogolo/i.test(g.description||''));
  const allGoals=(det?.incidents?.incidents||[]).filter(i=>i.incidentType==='goal').sort((a,b)=>(+a.time||0)-(+b.time||0));
  if(allGoals.length){
    const side=home=>allGoals.filter(g=>!!g.isHome===home).map(g=>{const us=home===isHome(f);const p=us?(playerByFid(g.player?.id)||playerByName(g.player?.name)):null;const nm=esc(shortName(g.player?.name||g.description));return `<div class="sc-g">${p?`<a href="${playerHref(p)}">${face(p,18,false)}${nm}</a>`:`<span class="sc-n">${fi('football')}${nm}</span>`}<span class="mut">${esc(g.time)}'${(isOwnGoal(g)||(!us&&!!playerByFid(g.player?.id)))?' <b class="sc-ag" title="Autogolo">AG</b>':''}</span></div>`}).join('');
    h=h.replace('</section>\n  <div class="tabs">',`<div class="scorers"><div>${side(true)}</div><div></div><div>${side(false)}</div></div></section>\n  <div class="tabs">`);
  }
  if(finished(f)&&(t==null||t==='resumo')){
    const off=(D.manual?.man_of_the_match||{})[String(id)];
    const pl=[...(det?.lineups?.home?.players||[]).map(p=>({...p,_h:true})),...(det?.lineups?.away?.players||[]).map(p=>({...p,_h:false}))].filter(p=>p.statistics?.rating);
    const best=pl.sort((a,b)=>(+b.statistics.rating)-(+a.statistics.rating))[0];
    const offP=off&&playerByName(off.name);
    const bestUs=best&&(best._h===isHome(f));const bestP=bestUs?(playerByFid(best.player?.id)||playerByName(best.player?.name)):null;
    const card=(lbl,name,team,extra,p,col)=>`<${p?`a href="${playerHref(p)}"`:'div'} class="panel ${p?'hover':''} pad motm" style="--mc:${col}">${p?`<img src="${esc(photo(p))}" alt="" onerror="this.src='${esc(photoLo(p))}'">`:'<div class="motm-ic">'+fi('medal')+'</div>'}<div><div class="kick" style="color:var(--mc)">${lbl}</div><div style="font-weight:800;font-size:17px;margin-top:2px">${esc(name)}</div><div class="mut" style="font-size:12px">${esc(team)}${extra?' · '+extra:''}</div></div></${p?'a':'div'}>`;
    let motm='';
    if(off)motm+=card('Homem do jogo · oficial',off.name,off.team||'Sporting CP','',offP,'var(--gold)');
    if(best&&(!off||norm(off.name)!==norm(best.player?.name)))motm+=card(off?'Melhor nota em campo':'Homem do jogo',best.player?.name,best._h?f.home?.name:f.away?.name,'nota <b style="color:var(--neon)">'+fmt1(+best.statistics.rating)+'</b> (FotMob)',bestP,off?'var(--neon)':'var(--gold)');
    h=h.replace(/<div class="panel pad" style="display:flex;gap:12px;align-items:center;margin-bottom:12px;background:linear-gradient\(120deg,rgba\(242,201,76,.16\),transparent\)">[\s\S]*?<\/div><\/div><\/div>/,'');
    if(motm)h=h.replace('</div>\n  ',`</div>\n  `).replace(/(<div class="tabs">[\s\S]*?<\/div>)/,`$1<div class="motm-wrap">${motm}</div>`);
  }
  // tabela na antevisão
  if((t==null||t==='pre')&&!finished(f)&&compKey(f.competition?.name)==='primeira-liga'){
    const tb=D.standings?.table||[];const ids=[f.home?.id,f.away?.id];
    const rows=tb.filter(r=>ids.includes(r.team?.id));
    if(rows.length)h+=`<section class="sec"><div class="kick" style="margin-bottom:10px">Na tabela</div><div class="panel">${rows.map(r=>`<div class="li tbl-row ${r.team?.id==SPORTING_ID?'us':''}" style="padding:11px 16px"><span style="display:flex;gap:10px;align-items:center"><b class="mono" style="width:24px">${r.position}.º</b>${crest(r.team,'xs')}${esc(r.team?.name)}</span><span class="mono">${r.won}V ${r.draw}E ${r.lost}D · <b>${r.points} pts</b></span></div>`).join('')}</div></section>`;
  }
  return h;
});

/* ---- Estatísticas: resultados, recordes, cartões, comparar épocas ---- */
let ST_CMP=['2026/27','2025/26'];
const _stats=ROUTES.stats;
route('stats',()=>{
  let h=_stats();
  const fx=officialDone(ST_COMP);const T={W:0,D:0,L:0};fx.forEach(f=>T[resultOf(f)]++);const n=fx.length||1;
  const margin=f=>{const [a,b]=scoreOf(f);return isHome(f)?a-b:b-a};
  const best=fx.slice().sort((a,b)=>margin(b)-margin(a))[0],worst=fx.slice().sort((a,b)=>margin(a)-margin(b))[0];
  const ring=(()=>{const r=46,c=2*Math.PI*r;let off=0;return `<svg viewBox="0 0 120 120" style="width:130px">${[['W','#1df2a0'],['D','#f2c94c'],['L','#ff5d6c']].map(([k,col])=>{const len=T[k]/n*c;const s=`<circle cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-width="12" stroke-dasharray="${len} ${c}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>`;off+=len;return s}).join('')}<text x="60" y="58" text-anchor="middle" fill="#fff" font-family="Inter" font-weight="700" font-size="24">${fx.length}</text><text x="60" y="76" text-anchor="middle" fill="#7c9a8d" font-size="10">JOGOS</text></svg>`})();
  const cards=IDX.squad.map(p=>({p,y:p.stats?.yellow||0,r:p.stats?.red||0})).filter(x=>x.y||x.r).sort((a,b)=>b.r*3+b.y-(a.r*3+a.y)).slice(0,5);
  const res=f=>f?`<a class="panel hover pad" href="#/jogo/${f.id}" style="display:flex;gap:10px;align-items:center">${crest(opp(f),'sm')}<div><b class="num">${esc(f.home?.name)} ${scoreOf(f).join('–')} ${esc(f.away?.name)}</b><small class="mut" style="display:block">${compLabel(f.competition?.name)} · ${dayISO(new Date(f.date*1000).toISOString())}</small></div></a>`:'<div class="panel empty">—</div>';
  const hist=D['team-stats-history']?.seasons||{};const seasons=Object.keys(hist).sort().reverse();
  const sc=s=>{const x=hist[s]||{};const m=x.matches||0;return {m,w:x.wins||0,d:x.draws||0,l:x.losses||0,g:x.goals||0,ga:x.goals_against||0,cs:x.clean_sheets||0}};
  const A=sc(ST_CMP[0]),B=sc(ST_CMP[1]);
  const crow=(l,a,b,f=v=>v,inv)=>`<div class="cmp"><b class="${(inv?a<b:a>b)?'wa':''}">${f(a)}</b><span>${l}</span><b class="${(inv?b<a:b>a)?'wb':''}">${f(b)}</b></div>`;
  const pct=x=>x.m?Math.round(x.w/x.m*100)+'%':'—';
  const extra=`<div class="cols"><section class="sec"><div class="kick" style="margin-bottom:10px">Resultados</div><div class="panel pad" style="display:flex;align-items:center;gap:18px">${ring}<div style="flex:1">${[['Vitórias',T.W,'var(--neon)'],['Empates',T.D,'var(--gold)'],['Derrotas',T.L,'#ff8d98']].map(([l,v,c])=>`<div class="li"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${c};margin-right:8px"></i>${l}</span><b class="num">${v} <span class="mut" style="font-size:11px">${Math.round(v/n*100)}%</span></b></div>`).join('')}</div></div></section>
   <section class="sec"><div class="kick" style="margin-bottom:10px">Maior vitória · pior resultado</div><div style="display:grid;gap:8px">${res(best)}${worst&&margin(worst)<0?res(worst):'<div class="panel pad mut">Sem derrotas nesta seleção '+fi('lion')+'</div>'}</div></section></div>
  ${cards.length?`<section class="sec"><div class="kick" style="margin-bottom:10px">Disciplina</div><div class="panel pad">${cards.map(x=>`<a class="li" href="${playerHref(x.p)}"><span style="display:flex;gap:10px;align-items:center">${face(x.p,30)}${esc(shortName(x.p.name))}</span><span>${x.y?`<span class="card-y"></span> ${x.y} `:''}${x.r?` <span class="card-r"></span> ${x.r}`:''}</span></a>`).join('')}</div></section>`:''}
  ${seasons.length>1?`<section class="sec"><div class="kick" style="margin-bottom:10px">Comparar épocas</div><div class="panel pad"><div class="grid2"><select class="inp" aria-label="Primeiro jogador" onchange="ST_CMP[0]=this.value;render()">${seasons.map(s=>`<option ${s===ST_CMP[0]?'selected':''}>${s}</option>`).join('')}</select><select class="inp" aria-label="Segundo jogador" onchange="ST_CMP[1]=this.value;render()">${seasons.map(s=>`<option ${s===ST_CMP[1]?'selected':''}>${s}</option>`).join('')}</select></div>
   <div style="margin-top:10px">${crow('Jogos',A.m,B.m)}${crow('Vitórias',A.w,B.w)}${crow('% vitórias',A.m?A.w/A.m:0,B.m?B.w/B.m:0,v=>Math.round(v*100)+'%')}${crow('Golos marcados',A.g,B.g)}${crow('Golos sofridos',A.ga,B.ga,v=>v,1)}${crow('Golos por jogo',A.m?A.g/A.m:0,B.m?B.g/B.m:0,v=>fmt1(v,2))}${crow('Jogos sem sofrer',A.cs,B.cs)}</div><div class="mut" style="font-size:11px;margin-top:8px">Competições oficiais. Não inclui seleções nem particulares.</div></div></section>`:''}`;
  return h+extra;
});

/* ---- arranque extra ---- */
(function(){
  const dock=$('#dock');if(dock&&!$('#dockMore')){const b=document.createElement('button');b.id='dockMore';b.setAttribute('aria-label','Mais');b.innerHTML=fi('menu-dots')+'<span>Mais</span>';b.onclick=e=>{e.stopPropagation();toggleFloat()};dock.appendChild(b)}
  if(!$('#floatMenu')){const m=document.createElement('div');m.id='floatMenu';m.className='float-menu';document.body.appendChild(m)}
})();

/* ---- Media center por jogo (só pós-jogo) ---- */
let MED_F='todos';
const MED_OPEN=new Set();
function mediaBlock(f){
  const m=D['match-media']?.matches?.[String(f.id)]||{quotes:[],videos:[]};
  const hv=(D['match-videos']?.videos||[]).find(v=>String(v.match_id)===String(f.id));
  const vids=(m.videos||[]).filter(v=>v.kind!=='Resumo'&&v.id!==hv?.video_id);
  /* vídeos do canal do Sporting (pós-jogo, flash, conferência) mesmo que o media center ainda não os tenha recolhido */
  {const oppT=norm((isHome(f)?f.away:f.home)?.name||'').split(/\s+/).filter(w=>w.length>3&&!/^(club|clube|futebol|sport)$/.test(w));
   (D.youtube?.items||[]).forEach(v=>{const t=norm(v.title||''),ts=v.published_ts||v.first_seen||0;if(vids.some(x=>x.id===v.id))return;
     if(!/pos-jogo|pos jogo|flash|conferencia|reac/.test(t)||/youth league|sub-|feminino|antevis/.test(t))return;if(!oppT.some(w=>t.includes(w)))return;if(ts<f.date-3600||ts>f.date+6*86400)return;
     vids.push({id:v.id,title:v.title,url:v.url,kind:/flash/.test(t)?'Flash interview':/conferencia/.test(t)?'Conferência':'Pós-jogo',published:ts,channel:'Sporting CP'})})}
  const ws=t=>new Set(norm(t).split(/[^a-z0-9]+/).filter(w=>w.length>3));
  /* jogador citado na 3.ª pessoa (ou na pergunta) não é quem fala: é o treinador */
  (m.quotes||[]).forEach(q=>{const tm=norm(q.title||'').match(/(?:tudo o que (?:disse|diz|falou)|as palavras de|a conferencia de(?: imprensa de)?|o que disse)\s+(.{3,60})$/);const coach=D.squad?.coach||'Paulo Fonseca';
    if(tm&&norm(coach).split(' ').some(w=>w.length>3&&tm[1].includes(w))&&q.speaker!==coach){q.speaker=coach;q.role='Treinador';q.fid=null}});
  (m.quotes||[]).forEach(q=>{if(q.role!=='Jogador'||q.team!=='sporting')return;const toks=norm(q.speaker).split(/[^a-z0-9]+/).filter(w=>w.length>3);const t=' '+norm(q.text)+' ',c0=norm(q.context||''),c=/descreveu|disse|afirmou|referiu|explicou|garantiu|considerou|admitiu|sublinhou|destacou|acrescentou|confessou|frisou/.test(c0)?'':c0;
    if(toks.some(w=>new RegExp('\\b'+w+'\\b').test(t)||new RegExp('\\b'+w+'\\b').test(c))){q.speaker=D.squad?.coach||'Paulo Fonseca';q.role='Treinador';q.fid=null}});
  const all=[];[...(m.quotes||[]).filter(q=>q.phase!=='Antevisão'&&q.team==='sporting')].sort((a,b)=>b.text.length-a.text.length).forEach(q=>{const a=ws(q.text);if(all.some(o=>{const b=ws(o.text);let c=0;a.forEach(w=>{if(b.has(w))c++});return c/Math.max(1,Math.min(a.size,b.size))>=(o.speaker===q.speaker?.33:.55)}))return;all.push(q)});
  all.sort((a,b)=>(a.role!=='Treinador')-(b.role!=='Treinador')||(a.published||0)-(b.published||0));const nS=all.filter(q=>q.team==='sporting').length;
  const oppName=(isHome(f)?f.away:f.home)?.name||'Adversário';
  if(!finished(f))return `<div class="panel empty">O media center abre no fim do jogo, com as flash interviews, as conferências de imprensa e os vídeos oficiais.</div>`;
  if(!all.length&&!vids.length)return `<div class="panel empty">Ainda não há declarações nem vídeos deste jogo. As reações da flash interview e da conferência de imprensa aparecem aqui automaticamente à medida que são publicadas.</div>`;
  const qs=all.filter(q=>MED_F==='todos'||(MED_F==='treinadores'?q.role==='Treinador':q.role==='Jogador'));
  const qcard=(q,i)=>{const p=q.fid?playerByFid(q.fid):(q.team==='sporting'?playerByName(q.speaker):null);
    const coachImg=q.team==='sporting'&&q.role==='Treinador'?photoHD(361759):'';
    const av=p?`<img src="${esc(photoSm(p))}" alt="">`:coachImg?`<img src="${coachImg}" alt="">`:`<span>${esc(initials(q.speaker))}</span>`;
    const art=NEWS_ALL.length?NEWS_ALL:newsItems();const ai=art.findIndex(n=>n.url===q.url);
    const key=f.id+':'+i,long=q.text.length>420,open=MED_OPEN.has(key);
    return `<article class="panel qcard ${q.team==='sporting'?'us':''}"><div class="qmark">“</div>
     <div class="qhead"><${p?`a href="${playerHref(p)}"`:'div'} class="qwho"><div class="qav">${av}</div><div><b>${esc(q.speaker)}</b><small>${esc(q.role)} · ${q.team==='sporting'?'Sporting CP':esc(oppName)}</small></div></${p?'a':'div'}></div>
     ${q.context?`<div class="qctx">${esc(q.context)}</div>`:''}
     <p class="${long&&!open?'clamp':''}">${esc(q.text)}</p>
     ${long?`<button class="link qmore" onclick="MED_OPEN.${open?'delete':'add'}('${key}');render()">${open?'Mostrar menos':'Ler declaração completa'}</button>`:''}
     <div class="qmeta"><span class="mut">${q.published?new Date(q.published*1000).toLocaleString('pt-PT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''}</span>${ai>=0?`<button class="link" onclick="openArticle(${ai})">${esc(q.source||'Notícia')} ${fi('arrow-small-right')}</button>`:`<a class="link" href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.source||'Fonte')}${EXT}</a>`}</div></article>`};
  return `<div class="panel pad media-hero"><div><div class="kick neon">Media center · pós-jogo</div><div style="font-weight:800;font-size:18px;margin-top:4px">${esc(f.home?.name)} ${scoreOf(f).join('–')} ${esc(f.away?.name)}</div><div class="sub">${all.length} declarações · ${vids.length} vídeos do Sporting</div></div><div class="mic">${fi('microphone')}</div></div>
  ${vids.length?`<div class="sec-h" style="margin-top:16px"><span class="kick">Vídeos</span></div><div class="vgrid">${vids.map(v=>{const ok=v.embed!==false;const th=`https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg`;
     return `<div class="panel vcard"><div class="vframe vthumb" ${ok?`onclick="playYT(this,'${esc(v.id)}')"`:''}><img class="vimg" src="https://i.ytimg.com/vi/${esc(v.id)}/maxresdefault.jpg" alt="" loading="lazy" onload="if(this.naturalWidth<200)this.src='${th}'" onerror="this.onerror=null;this.src='${th}'">${ok?`<span class="vplay">${IC.play}</span>`:`<a class="vyt" href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">Ver no YouTube${EXT}</a>`}</div><div class="vinfo"><div class="vtags"><span class="badge ${v.kind==='Flash interview'||v.kind==='Conferência'?'b-neon':'b-red'}">${esc(v.kind)}</span><span class="mut">${esc(v.channel||'YouTube')}${ok?'':' · só disponível no YouTube'}</span></div><div class="vt">${esc(v.title)}</div></div></div>`}).join('')}</div>`:''}
  ${all.length?`<div class="sec-h" style="margin-top:18px"><span class="kick">Declarações</span><span class="mut" style="font-size:11px">flash interview e conferência de imprensa</span></div>
   <div class="chips" style="margin-bottom:10px">${[['todos','Todas',all.length],['treinadores','Treinador'],['jogadores','Jogadores']].map(([k,l,n])=>`<button class="chip ${MED_F===k?'on':''}" onclick="MED_F='${k}';render()">${esc(l)}${n!=null?` <span class="mut">${n}</span>`:''}</button>`).join('')}</div>
   <div class="qgrid">${qs.map((q,i)=>qcard(q,all.indexOf(q))).join('')||'<div class="panel empty">Sem declarações neste filtro.</div>'}</div>
   <div class="mut" style="font-size:11px;margin-top:10px">Respostas completas recolhidas automaticamente das notícias publicadas após o jogo (Record, O Jogo, A Bola, Sporting.pt). Toca na fonte para ler a notícia.</div>`:''}`;
}

function playYT(el,id){
  el.onclick=null;el.classList.remove('vthumb');
  el.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
}

/* ---- Jogos: modo calendário ---- */
const shortTeam=n=>(n||'').replace(/ Futebol SAD| SAD$/,'');
const DOW=['S','T','Q','Q','S','S','D'];
const WD_CAL=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const ymKey=d=>d.getFullYear()+'-'+d.getMonth();
let CAL_SEL=null;
function calView(cf){
  const all=IDX.fx.filter(f=>cf==='all'||(compKey(f.competition?.name)||'amigaveis')===cf);
  if(!all.length)return '<div class="panel empty sec">Sem jogos nesta seleção.</div>';
  const first=tsDate(all[0].date),last=tsDate(all[all.length-1].date);
  const months=[];for(let d=new Date(first.getFullYear(),first.getMonth(),1);d<=last;d=new Date(d.getFullYear(),d.getMonth()+1,1))months.push(new Date(d));
  const now=new Date();let mk=LS.get('calMonth','');
  if(!months.some(m=>ymKey(m)===mk)){const nm=nextMatch();const ref=nm?tsDate(nm.date):now;mk=ymKey(months.find(m=>ymKey(m)===ymKey(ref))?ref:months[months.length-1])}
  const [Y,M]=mk.split('-').map(Number);
  const inMonth=all.filter(f=>{const d=tsDate(f.date);return d.getFullYear()===Y&&d.getMonth()===M});
  const byDay={};inMonth.forEach(f=>{const d=tsDate(f.date).getDate();(byDay[d]=byDay[d]||[]).push(f)});
  if(!CAL_SEL||!inMonth.some(f=>f.id===CAL_SEL)){const nm=inMonth.find(f=>!finished(f))||inMonth[inMonth.length-1];CAL_SEL=nm?.id||null}
  // faixa de meses com o ano a separar
  let strip='',py=null;
  months.forEach(m=>{if(py!==null&&m.getFullYear()!==py)strip+=`<span class="cal-y">${m.getFullYear()}</span>`;py=m.getFullYear();const k=ymKey(m);
    strip+=`<button class="cal-m ${k===mk?'on':''}" ${k===mk?'id="calMon"':''} onclick="LS.set('calMonth','${k}');CAL_SEL=null;render()">${MONTHS_L[m.getMonth()][0].toUpperCase()+MONTHS_L[m.getMonth()].slice(1)}</button>`});
  // grelha (semana começa à segunda)
  const startDow=(new Date(Y,M,1).getDay()+6)%7,days=new Date(Y,M+1,0).getDate();
  let cells='';for(let i=0;i<startDow;i++)cells+='<div></div>';
  for(let d=1;d<=days;d++){
    const fs=byDay[d]||[],f=fs[0],isToday=now.getFullYear()===Y&&now.getMonth()===M&&now.getDate()===d;
    if(!f){cells+=`<div class="cal-d ${isToday?'today':''}"><span>${d}</span></div>`;continue}
    const r=resultOf(f),li=liveInfo(f),ck=compKey(f.competition?.name);
    cells+=`<button class="cal-d has ${f.id===CAL_SEL?'sel':''} ${isToday?'today':''}" onclick="calPick(${f.id})" title="${esc(opp(f)?.name||'')}">
      ${crest(opp(f),'cal-c')}<i class="cal-ha ${isHome(f)?'h':'a'}">${isHome(f)?'C':'F'}</i>
      <em class="cal-dot ${li.live?'live':r?'r'+r:'up'} ${ck||'amg'}"></em></button>`;
  }
  const cards=inMonth.map(f=>{const d=tsDate(f.date),[h,a]=scoreOf(f),li=liveInfo(f),fin=finished(f),r=resultOf(f);
    const st=li.live?`<span class="cal-st live">● Ao vivo ${esc(li.min||'')}</span>`:fin?`<span class="cal-st fin ${r?'r'+r:''}">${r==='W'?'Vitória':r==='L'?'Derrota':r==='D'?'Empate':'Terminado'}</span>`:`<span class="cal-st">${f.status?.short==='postponed'?'Adiado':'Agendado'}</span>`;
    const comp=compLabel(f.competition?.name)||'Particular',rnd=f.competition?.round;
    return `<article class="panel cal-card ${f.id===CAL_SEL?'sel':''}" data-id="${f.id}">
      <div class="cal-k">${esc(comp)}${rnd?` · ${esc(/^\d+$/.test(rnd)?'Jornada '+rnd:rnd)}`:''}</div>
      <div class="cal-when">${WD_CAL[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].toLowerCase()} · ${hhmm(f.date)}</div>
      <div class="cal-vs"><div class="cal-t ${isHome(f)?'us':''}">${crest(f.home,'lg')}<b>${esc(shortTeam(f.home?.name))}</b></div>
        <div class="cal-sc">${h!=null&&(fin||li.live)?`<span>${h}</span><i>–</i><span>${a}</span>`:`<span class="t">${hhmm(f.date)}</span>`}${st}</div>
        <div class="cal-t ${!isHome(f)?'us':''}">${crest(f.away,'lg')}<b>${esc(shortTeam(f.away?.name))}</b></div></div>
      <a class="btn ghost cal-go" href="#/jogo/${f.id}">${fin||li.live?'Match Center':'Antevisão do jogo'}</a>
      <div class="cal-v">${esc(f.venue?.name||'')}${f.transmission?` · ${fi('tv-retro')} ${esc(f.transmission)}`:''}</div></article>`}).join('');
  after(()=>{const m=document.getElementById('calMon');m&&m.scrollIntoView({inline:'center',block:'nearest'});
    const c=document.querySelector('.cal-card.sel');c&&c.parentElement.scrollTo({left:c.offsetLeft-(c.parentElement.clientWidth-c.clientWidth)/2});
    const rail=document.querySelector('.cal-rail');if(rail&&!rail._b){rail._b=1;let t;rail.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{const mid=rail.scrollLeft+rail.clientWidth/2;let best=null,bd=1e9;rail.querySelectorAll('.cal-card').forEach(el=>{const dd=Math.abs(el.offsetLeft+el.clientWidth/2-mid);if(dd<bd){bd=dd;best=el}});
      if(best&&+best.dataset.id!==CAL_SEL){CAL_SEL=+best.dataset.id;rail.querySelectorAll('.cal-card').forEach(el=>el.classList.toggle('sel',el===best));document.querySelectorAll('.cal-d.has').forEach(el=>el.classList.toggle('sel',el.getAttribute('onclick')===`calPick(${CAL_SEL})`))}},90)})}});
  return `<div class="cal sec">
   <div class="cal-strip">${strip}</div>
   <div class="panel cal-grid-w"><div class="cal-grid cal-h">${DOW.map(x=>`<div>${x}</div>`).join('')}</div><div class="cal-grid">${cells}</div>
    <div class="cal-leg"><span><i class="cal-ha h">C</i> Casa</span><span><i class="cal-ha a">F</i> Fora</span><span><em class="cal-dot rW"></em>V</span><span><em class="cal-dot rD"></em>E</span><span><em class="cal-dot rL"></em>D</span><span><em class="cal-dot up"></em>Por jogar</span></div></div>
   ${inMonth.length?`<div class="cal-rail">${cards}</div>`:`<div class="panel empty" style="margin-top:14px">Sem jogos em ${MONTHS_L[M]}.</div>`}
  </div>`;
}
function calPick(id){CAL_SEL=id;document.querySelectorAll('.cal-d.has').forEach(el=>el.classList.toggle('sel',el.getAttribute('onclick')===`calPick(${id})`));
  const c=document.querySelector(`.cal-card[data-id="${id}"]`);if(c){document.querySelectorAll('.cal-card').forEach(el=>el.classList.toggle('sel',el===c));c.parentElement.scrollTo({left:c.offsetLeft-(c.parentElement.clientWidth-c.clientWidth)/2,behavior:'smooth'})}}

/* ---- Palmarés no Sporting (estilo honours list) ---- */
const TROPHY_ART={'Liga Portugal':['liga','Campeonatos Nacionais','Campeonato Nacional'],'Taça de Portugal':['taca-portugal','Taças de Portugal','Taça de Portugal'],'League Cup':['taca-liga','Taças da Liga','Taça da Liga'],'Super Cup':['supertaca','Supertaças','Supertaça Cândido de Oliveira']};
const HON_ORDER=['Liga Portugal','Taça de Portugal','League Cup','Super Cup'];
function honoursBlock(tro){
  if(!tro.length)return `<div class="sec"><div class="kick" style="margin-bottom:10px">Palmarés no Sporting</div><div class="panel pad mut">Ainda sem troféus pelo Sporting.</div></div>`;
  const list=[...tro].sort((x,y)=>(HON_ORDER.indexOf(x.name)+99*(HON_ORDER.indexOf(x.name)<0))-(HON_ORDER.indexOf(y.name)+99*(HON_ORDER.indexOf(y.name)<0)));
  const total=list.reduce((n,x)=>n+x.seasons.length,0);
  return `<div class="sec"><div class="sec-h"><span class="kick">Palmarés no Sporting</span><span class="mut" style="font-size:12px">${total} ${total===1?'título':'títulos'}</span></div>
   <div class="panel hon">${list.map(x=>{const art=TROPHY_ART[x.name],n=x.seasons.length;
     return `<div class="hon-i"><div class="hon-top"><b class="hon-n">${n}</b>${art?`<img src="../assets/trophies/${art[0]}.webp?v=5" alt="" loading="lazy">`:`<span class="hon-ph">${fi('trophy')}</span>`}</div>
      <div class="hon-l">${esc(art?(n>1?art[1]:art[2]):(TROPH[x.name]||x.name))}</div>
      <div class="hon-s">${x.seasons.map(s=>s.replace(/^(\d{4})\/\d{2}(\d{2})$/,'$1/$2')).join(' · ')}</div></div>`}).join('')}</div></div>`;
}

/* ---- Fan Zone: gerador de wallpaper da camisola ---- */
const WALL_DEF={name:'LEÃO',num:'10',bg:'estadio',res:'1170x2532',clock:true,ano:true,style:'tecido'};
function wallState(){return {...WALL_DEF,...LS.get('wall',{})}}
function wallSet(k,v){const st=wallState();st[k]=v;LS.set('wall',st);wallDraw()}
function wallUI(){
  const st=wallState();
  const players=IDX.squad.filter(p=>p.shirtNumber!=null).sort((a,b)=>a.shirtNumber-b.shirtNumber);
  after(()=>wallDraw());
  return `<div class="wall">
   <div class="wall-prev panel"><canvas id="wallCv" width="585" height="1266"></canvas></div>
   <div class="wall-form">
    <div class="panel pad">
     <div class="kick" style="margin-bottom:10px">A tua camisola</div>
     <label class="wl">Nome<input class="inp" maxlength="13" value="${esc(st.name)}" oninput="wallSet('name',kitClean(this.value))" placeholder="O TEU NOME"></label>
     <label class="wl">Número<input class="inp" inputmode="numeric" maxlength="2" value="${esc(st.num)}" oninput="this.value=this.value.replace(/\D/g,'').slice(0,2);wallSet('num',this.value)"></label>
     <label class="wl">Ou escolhe um jogador<select class="inp" aria-label="Jogador" onchange="if(this.value){const [n,k]=this.value.split('|');wallSet('name',n);wallSet('num',k);render()}"><option value="">—</option>${players.map(p=>`<option value="${esc(kitName(p.name))}|${p.shirtNumber}">${p.shirtNumber} · ${esc(p.name)}</option>`).join('')}</select></label>
    </div>
    <div class="panel pad" style="margin-top:10px">
     <div class="kick" style="margin-bottom:10px">Equipamento</div>
     <div class="chips" style="margin-bottom:14px">${[['principal','Principal'],['alternativo','Alternativo'],['verde','120 Anos'],['rosa','Pink October'],['gr','Guarda-redes'],['stromp','Stromp']].map(([k,l])=>`<button class="chip ${(st.kit||'principal')===k?'on':''}" onclick="wallSet('kit','${k}');render()">${l}</button>`).join('')}</div>
     <div class="kick" style="margin:14px 0 10px">Fonte</div>
     <div class="chips" style="margin-bottom:6px">${[['sporting','Sporting'],['liga','Liga Portugal']].map(([k,l])=>{const dis=k==='liga'&&st.kit==='stromp';return `<button class="chip ${(st.font||'sporting')===k&&!(dis)||(k==='sporting'&&st.kit==='stromp')?'on':''}" ${dis?'disabled style="opacity:.4"':''} onclick="wallSet('font','${k}');render()">${l}</button>`}).join('')}</div>
     ${st.kit==='stromp'?'<div class="mut" style="font-size:11px;margin-bottom:8px">O equipamento Stromp usa sempre a fonte própria.</div>':''}
     <div class="kick" style="margin:14px 0 10px">Ecrã</div>
     <div class="chips">${[['1170x2532','iPhone'],['1080x2400','Android'],['1440x3200','Android QHD']].map(([k,l])=>`<button class="chip ${st.res===k?'on':''}" onclick="wallSet('res','${k}');render()">${l}</button>`).join('')}</div>
     <label class="wtog"><input type="checkbox" ${st.clock?'checked':''} onchange="wallSet('clock',this.checked)"> Espaço para o relógio do ecrã de bloqueio</label>
     <label class="wtog"><input type="checkbox" ${st.ano!==false?'checked':''} onchange="wallSet('ano',this.checked)"> Mostrar “120”</label>
    </div>
    <button class="btn" style="width:100%;margin-top:12px" onclick="wallSave()">⬇ Guardar wallpaper</button>
    <div class="mut" style="font-size:11px;margin-top:8px;line-height:1.5">Imagem em alta resolução para o ecrã do telemóvel. Escolhe o equipamento, o nome e o número. As cores e a fonte seguem cada camisola.</div>
   </div></div>`;
}
/* nomes impressos nas camisolas 26/27, como na personalização "Jogador" da Loja Verde (lojaverde.sporting.pt, dez. 2026).
   Exceção pedida: Andersen sem inicial. Jogadores sem camisola na Loja usam o apelido (R. Dias indicado pelo Carlos). */
const KIT_NAMES={'Rui Silva':'RUI SILVA','Silas Andersen':'S. ANDERSEN','Sergi Altimira':'S. ALTIMIRA','Zeno Debast':'DEBAST','Fotis Ioannidis':'IOANNIDIS','João Simões':'J. SIMÕES','Rafael Nel':'NEL','Geny Catamo':'GENY','Nuno Santos':'NUNO SANTOS','Georgios Vagiannidis':'VAGIANNIDIS','Rodrigo Zalazar':'ZALAZAR','Moncef Zekri':'M. ZEKRI','Nestory Irankunda':'IRANKUNDA','Maxi Araújo':'M. ARAÚJO','Pedro Lima':'PEDRO LIMA','Iván Fresneda':'FRESNEDA','Gonçalo Inácio':'G. INÁCIO','Jesse Derry':'DERRY','Kaique Pereira':'KAIQUE P.','Luís Guilherme':'L. GUILHERME','Diego Callai':'D. CALLAI','Ibrahima Ba':'BA','Flávio Gonçalves':'FLAVIO G.','Eduardo Quaresma':'E. QUARESMA','Issa Doumbia':'I. DOUMBIA','Luis Suárez':'SUÁREZ','Francisco Silva':'FRANCISCO S.','Rodrigo Dias':'R. DIAS'};
/* a fonte da camisola não tem letras com til: Õ/Ã/Ñ passam a O/A/N */
const kitClean=t=>String(t||'').toUpperCase().replace(/[ÕÃÑ]/g,c=>({'Õ':'O','Ã':'A','Ñ':'N'})[c]);
function kitName(n){if(KIT_NAMES[n])return kitClean(KIT_NAMES[n]);const w=(n||'').trim().split(/\s+/);return kitClean(w.length>1?w[w.length-1]:w[0]||'')}
let WALL_FONT=null;
async function wallFont(){if(WALL_FONT)return WALL_FONT;const r={letters:'Georgia',digits:'Georgia'};
  try{const f=new FontFace('LDKitL','url('+NB+'fonts/kit-letters.ttf)');await f.load();document.fonts.add(f);r.letters='LDKitL';r.kit=true}catch{try{const f=new FontFace('LDKitF','url('+NB+'fonts/Federant-Regular.ttf)');await f.load();document.fonts.add(f);r.letters='LDKitF'}catch{}}
  if(r.kit)r.digits='LDKitL';else{try{const f=new FontFace('LDKitD','url(../assets/CustomDigits.ttf)');await f.load();document.fonts.add(f);r.digits='LDKitD'}catch{}}
  try{const f=new FontFace('LDStromp','url('+NB+'fonts/kit-stromp.ttf)');await f.load();document.fonts.add(f);r.stromp='LDStromp'}catch{r.stromp=r.letters}
  try{const f=new FontFace('LDLiga','url('+NB+'fonts/liga-2526.ttf)');await f.load();document.fonts.add(f);r.liga='LDLiga'}catch(e){console.warn(e)}
  WALL_FONT=r;return r}
let WALL_KIT=null;
function wallKitImg(){if(WALL_KIT)return Promise.resolve(WALL_KIT);return new Promise(r=>{const i=new Image();i.onload=()=>{WALL_KIT=i;r(i)};i.onerror=()=>r(null);i.src='../assets/kit/costas-120.webp'})}
let WALL_BG=null;
function wallBgImg(){if(WALL_BG)return Promise.resolve(WALL_BG);return new Promise(r=>{const i=new Image();i.onload=()=>{WALL_BG=i;r(i)};i.onerror=()=>r(null);i.src='../assets/estadio3.png'})}
async function wallRender(cv,W,H){
  const st=wallState(),fonts=await wallFont(),font=fonts.letters,ctx=cv.getContext('2d');cv.width=W;cv.height=H;
  return await wallFabric(ctx,W,H,st,fonts);
  const G='#0f5a37',GD='#0a4127',WH='#f3f4f1';
  // fundo
  if(st.bg==='preto'){ctx.fillStyle='#050807';ctx.fillRect(0,0,W,H)}
  else if(st.bg==='riscas'){ctx.fillStyle='#0b3f27';ctx.fillRect(0,0,W,H);const h=H/14;for(let i=0;i<14;i+=2){ctx.fillStyle='rgba(255,255,255,.07)';ctx.fillRect(0,i*h,W,h)}}
  else{const g=ctx.createRadialGradient(W/2,H*.38,0,W/2,H*.45,H*.75);g.addColorStop(0,'#1a7a4c');g.addColorStop(.55,'#0b3d26');g.addColorStop(1,'#03140c');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)}
  if(st.bg==='estadio'){const im=await wallBgImg();if(im){ctx.save();ctx.globalAlpha=.55;const sc=Math.max(W/im.width,H*.62/im.height);const iw=im.width*sc,ih=im.height*sc;ctx.filter='blur(1px)';ctx.drawImage(im,(W-iw)/2,0,iw,ih);ctx.restore();
     const f=ctx.createLinearGradient(0,0,0,H);f.addColorStop(0,'rgba(3,20,12,.15)');f.addColorStop(.42,'rgba(3,20,12,.55)');f.addColorStop(1,'rgba(3,12,8,1)');ctx.fillStyle=f;ctx.fillRect(0,0,W,H)}}
  // camisola real (costas do equipamento dos 120 anos)
  const kit=await wallKitImg();const KW=977,KH=1353;
  const S=W*.9,sc=S/KW,x0=(W-S)/2,top=st.clock?H*.27:H*.13;
  const glow=ctx.createRadialGradient(W/2,top+KH*sc*.4,0,W/2,top+KH*sc*.45,S*.8);glow.addColorStop(0,'rgba(29,242,160,.20)');glow.addColorStop(1,'rgba(29,242,160,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  if(kit){ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=S*.05;ctx.shadowOffsetY=S*.025;ctx.drawImage(kit,x0,top,KW*sc,KH*sc);ctx.restore()}
  const K=(x,y)=>[x0+x*sc,top+y*sc];
  // nome e número a dourado, como na camisola de jogo
  const goldFill=(y,h)=>{const g=ctx.createLinearGradient(0,y-h,0,y);g.addColorStop(0,'#e2bf5c');g.addColorStop(.5,'#c99a2e');g.addColorStop(1,'#a97b1c');return g};
  const draw=(s,fontFam,cy,targetH,spacing)=>{ctx.textBaseline='alphabetic';ctx.textAlign='left';let size=100;ctx.font=`${size}px ${fontFam}`;
    const m=ctx.measureText(s.replace(/[^A-Z0-9]/g,'')||'0');const capH=(m.actualBoundingBoxAscent||size*.7);size=size*targetH/capH;ctx.font=`${size}px ${fontFam}`;
    let ws=[...s].map(c=>ctx.measureText(c).width),sp=size*spacing,tw=ws.reduce((a,b)=>a+b,0)+sp*(s.length-1);
    const maxW=KW*sc*.56;if(tw>maxW){const k=maxW/tw;size*=k;ctx.font=`${size}px ${fontFam}`;ws=[...s].map(c=>ctx.measureText(c).width);sp=size*spacing;tw=ws.reduce((a,b)=>a+b,0)+sp*(s.length-1)}
    let x=W/2-tw/2;const h=targetH*sc;
    [...s].forEach((c,i)=>{ctx.save();ctx.fillStyle=goldFill(cy,h);ctx.shadowColor='rgba(0,0,0,.28)';ctx.shadowBlur=size*.02;ctx.shadowOffsetY=size*.01;ctx.fillText(c,x,cy);ctx.restore();
      ctx.save();ctx.globalAlpha=.18;ctx.fillStyle='#000';ctx.globalCompositeOperation='source-atop';ctx.restore();x+=ws[i]+sp})};
  const name=(st.name||'').trim().toUpperCase().slice(0,13);
  if(name)draw(name,fonts.letters,K(0,292)[1],46*sc,.07);
  const num=String(st.num||'').slice(0,2);
  if(num)draw(num,fonts.digits,K(0,800)[1],420*sc,.02);
  // assinatura discreta
  ctx.font=`${W*.022}px ${font}`;ctx.textAlign='center';ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillText('LION’S DEN · 1906',W/2,H*.965);
}
async function wallDraw(){const cv=document.getElementById('wallCv');if(!cv)return;const [w,h]=wallState().res.split('x').map(Number);const k=585/w;await wallRender(cv,Math.round(w*k),Math.round(h*k))}
async function wallSave(){const st=wallState(),[w,h]=st.res.split('x').map(Number);const cv=document.createElement('canvas');await wallRender(cv,w,h);
  cv.toBlob(async b=>{const fn=`sporting-${st.kit&&st.kit!=='principal'?st.kit+'-':''}${(st.name||'leao').toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${st.num||''}.png`;
    const iOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    // iPhone/iPad: o browser não deixa gravar diretamente nas Fotos, por isso abre a folha "Guardar imagem"
    if(iOS){try{const file=new File([b],fn,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e&&e.name==='AbortError')return}}
    // Android e computador: descarrega logo para o telemóvel (pasta Transferências / Galeria)
    const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
    toast('<b>Wallpaper guardado</b> nas Transferências');vibrate(20)},'image/png')}

/* estilo Tecido: o ecrã inteiro é a malha das costas da camisola 2026/27, nome e número a dourado liso */
function wallNoise(seed){let s=seed>>>0;const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;const N=64,g=new Float32Array(N*N);for(let i=0;i<N*N;i++)g[i]=rnd();
  const f=t=>t*t*(3-2*t);return (x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=f(x-xi),yf=f(y-yi),i0=((xi%N)+N)%N,j0=((yi%N)+N)%N,i1=(i0+1)%N,j1=(j0+1)%N;
    const a=g[j0*N+i0],b=g[j0*N+i1],c=g[j1*N+i0],d=g[j1*N+i1];return a+(b-a)*xf+(c-a)*yf+(a-b-c+d)*xf*yf}}
async function wallFabric(ctx,W,H,st,fonts){
  const alt=!!st.kit&&st.kit!=='principal';
  const LIGA=st.font==='liga'&&st.kit!=='stromp'&&fonts.liga,OUT=(st.kit==='alternativo'||st.kit==='rosa')?'#ffffff':st.kit==='gr'?'#2a2a2a':'#000000';
  const LMARK=null,LBADGE=null;
  /* fonte Liga Portugal (glifos vetorizados da fonte oficial, com contorno) */
  /* emblema "LP Betclic" (como nas camisolas) */
  /* emblema "LP Betclic" oficial (imagem), com a tinta da cor do número */
  const ligaBadge=(cx,cy,h,rot,ink,bgc)=>{if(!LBADGE)return;const w=h*LBADGE.width/LBADGE.height;const c=document.createElement('canvas');c.width=Math.ceil(w*2);c.height=Math.ceil(h*2);const g=c.getContext('2d');
    g.fillStyle=bgc||'#fff';g.fillRect(0,0,c.width,c.height);const t=document.createElement('canvas');t.width=c.width;t.height=c.height;const tg=t.getContext('2d');tg.drawImage(LBADGE,0,0,c.width,c.height);tg.globalCompositeOperation='source-in';tg.fillStyle=ink;tg.fillRect(0,0,c.width,c.height);g.drawImage(t,0,0);
    ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.drawImage(c,-w/2,-h/2,w,h);ctx.restore()};
  const runs=(row,w)=>{const r=[];let st=-1;for(let i=0;i<w;i++){const on=row[i*4+3]>140;if(on&&st<0)st=i;if(!on&&st>=0){r.push([st,i]);st=-1}}if(st>=0)r.push([st,w]);return r};
  const ligaPut=(s,set,cx,base,capH,spacing,maxW,col)=>{const fam=fonts.liga,NUM=set==='N';ctx.textBaseline='alphabetic';ctx.textAlign='left';let size=100;ctx.font=`${size}px ${fam}`;
    const m=ctx.measureText(s.replace(/[^A-Z0-9]/g,'')||'0');size=size*capH/(m.actualBoundingBoxAscent||70);ctx.font=`${size}px ${fam}`;
    let ws=[...s].map(c=>ctx.measureText(c).width),sp=size*spacing,tw=ws.reduce((a,b)=>a+b,0)+sp*(s.length-1);
    if(tw>maxW){const k=maxW/tw;size*=k;ctx.font=`${size}px ${fam}`;ws=[...s].map(c=>ctx.measureText(c).width);sp=size*spacing;tw=ws.reduce((a,b)=>a+b,0)+sp*(s.length-1)}
    const lw=Math.max(2,size*(NUM?.018:.05));let x=cx-tw/2;const xs=[];ctx.save();ctx.lineJoin='round';ctx.miterLimit=2;
    [...s].forEach((c,i)=>{xs.push(x);ctx.lineWidth=lw;ctx.strokeStyle=OUT;ctx.strokeText(c,x,base);x+=ws[i]+sp});
    [...s].forEach((c,i)=>{ctx.fillStyle=col;ctx.fillText(c,xs[i],base)});ctx.restore();
    if(!NUM||true)return;
    /* logos da Liga em cada algarismo: "LP Betclic" no topo e o símbolo da Liga em baixo */
    const ink=OUT;
    [...s].forEach((c,i)=>{ctx.font=`${size}px ${fam}`;const mm=ctx.measureText(c),L=Math.floor(mm.actualBoundingBoxLeft),R=Math.ceil(mm.actualBoundingBoxRight),A=Math.ceil(mm.actualBoundingBoxAscent),Dd=Math.ceil(mm.actualBoundingBoxDescent||0);
      const gw=L+R+4,gh=A+Dd+4;if(gw<4||gh<4)return;const oc=document.createElement('canvas');oc.width=gw;oc.height=gh;const ox=oc.getContext('2d',{willReadFrequently:true});ox.font=`${size}px ${fam}`;ox.textBaseline='alphabetic';ox.fillStyle='#000';ox.fillText(c,L+2,A+2);
      const px=xs[i]-L-2,py=base-A-2,row=y=>ox.getImageData(0,Math.max(0,Math.min(gh-1,Math.round(y))),gw,1).data;
      const bh=size*.042,bw=bh*(LBADGE?LBADGE.width/LBADGE.height:4);
      let rt=[bh*1.25,bh*1.8,bh*2.4].map(yy=>runs(row(yy),gw).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0]).filter(Boolean).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];let rtY=bh*1.25;
      {const c2=[bh*1.25,bh*1.8,bh*2.4];for(const yy of c2){const r=runs(row(yy),gw).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];if(r&&r[1]-r[0]>=bw*1.02){rt=r;rtY=yy;break}}}
      if(false)rt=runs(row(bh*1.25),gw).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];
      if(rt&&rt[1]-rt[0]>=bw*1.02){const cxr=Math.min(rt[1]-bw/2-bh*.3,Math.max(rt[0]+bw/2+bh*.3,(rt[0]+rt[1])/2));ligaBadge(px+cxr,py+rtY,bh,0,ink,col)}
      else{const rs=runs(row(bw*.8),gw).sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0];if(rs&&rs[1]-rs[0]>=bh*1.1)ligaBadge(px+(rs[0]+rs[1])/2,py+bw*.75,bh,Math.PI/2,ink,col)}
      if(LMARK){const SH=LMARK.height*.58,mh=size*.085,mw=mh*LMARK.width/SH,yy=gh-2-Dd-mh*.75;const rb=runs(row(yy),gw).filter(r=>r[1]-r[0]>=mw*1.4).sort((a,b)=>a[0]-b[0])[0];
        if(rb){const mc=document.createElement('canvas');mc.width=Math.ceil(mw);mc.height=Math.ceil(mh);const mx=mc.getContext('2d');mx.drawImage(LMARK,0,0,LMARK.width,SH,0,0,mw,mh);mx.globalCompositeOperation='source-in';mx.fillStyle=OUT;mx.fillRect(0,0,mw,mh);
          ctx.drawImage(mc,px+(rb[0]+rb[1])/2-mw/2,py+yy-mh/2)}}
    })};
  const put=(s,fam,cx,base,capH,spacing,maxW,col)=>{if(LIGA&&s!=='120'&&(fam===fonts.letters||fam===fonts.digits)){return ligaPut(s,/^\d+$/.test(s)?'N':'L',cx,base,capH,spacing,maxW,col)}ctx.textBaseline='alphabetic';ctx.textAlign='left';let size=100;ctx.font=`${size}px ${fam}`;
    const m=ctx.measureText(s.replace(/[^A-Z0-9]/g,'')||'0');size=size*capH/(m.actualBoundingBoxAscent||70);ctx.font=`${size}px ${fam}`;
    let ws=[...s].map(c=>ctx.measureText(c).width),sp=size*spacing,tw=ws.reduce((a,b)=>a+b,0)+sp*(s.length-1);
    if(tw>maxW){const k=maxW/tw;size*=k;ctx.font=`${size}px ${fam}`;ws=[...s].map(c=>ctx.measureText(c).width);sp=size*spacing;tw=ws.reduce((a,b)=>a+b,0)+sp*(s.length-1)}
    let x=cx-tw/2;ctx.fillStyle=col;[...s].forEach((c,i)=>{ctx.fillText(c,x,base);x+=ws[i]+sp})};
  const name=(st.name||'').trim().toUpperCase().slice(0,13),num=String(st.num||'').slice(0,2);
  const nameH=W*.08,gap=W*.085,numH=W*.58,blockH=(name?nameH+gap:0)+(num?numH:0);
  const zTop=st.clock?H*.27:H*.12;
  if(!alt){
    const G='#2c4a3e',WH='#e9eeee',GOLD='#ccb066',GOLD120='#d7bb72';
    ctx.fillStyle=G;ctx.fillRect(0,0,W,H);
    const y1=H*.79,y2=H*.855,y3=H*.925;
    ctx.fillStyle=WH;ctx.fillRect(0,y1,W,y2-y1);ctx.fillStyle=G;ctx.fillRect(0,y2,W,y3-y2);ctx.fillStyle=WH;ctx.fillRect(0,y3,W,H-y3);
    ctx.save();ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=Math.max(1,W/650);ctx.setLineDash([W/170,W/260]);
    for(const y of [y1,y3]){ctx.beginPath();ctx.moveTo(0,y-W*.005);ctx.lineTo(W,y-W*.005);ctx.stroke()}ctx.restore();
    if(st.ano!==false)put('120',fonts.digits,W/2,H*.045+W*.035,W*.035,.04,W,GOLD120);
    const zBot=y1-H*.045,start=zTop+Math.max(0,(zBot-zTop-blockH)/2);
    if(name)put(name,fonts.letters,W/2,start+nameH,nameH,.07,W*.86,GOLD);
    if(num)put(num,fonts.digits,W/2,start+(name?nameH+gap:0)+numH,numH,.04,W*.88,GOLD);
  }else if(st.kit==='verde'||st.kit==='rosa'||st.kit==='gr'||st.kit==='stromp'){
    const k=st.kit,K={verde:{bg:'#253d32',ink:'#ccb066',t120:'#d7bb72',above:true},rosa:{bg:'#f6f4f8',ink:'#cc0f69',t120:'#cc0f69',above:false},gr:{bg:'#17171a',ink:'#ffffff',t120:'#d6be71',above:true},stromp:{bg:'#f4f4f4',ink:'#0b0b0b',t120:'#0b0b0b',above:true}}[k];
    ctx.fillStyle=K.bg;ctx.fillRect(0,0,W,H);
    if(k==='rosa'){
      // degradé de pontos (halftone) para a base rosa
      const yA=H*.66,yB=H*.8;ctx.fillStyle='#df1268';ctx.fillRect(0,yB,W,H-yB);
      const st2=W/70;for(let y=yA;y<yB+st2;y+=st2){const t=(y-yA)/(yB-yA);for(let x=((y/st2)%2?st2/2:0);x<W+st2;x+=st2){ctx.fillStyle='#e0186c';ctx.beginPath();ctx.arc(x,y,Math.max(0,st2*.62*t+.2),0,7);ctx.fill()}}
      ctx.fillStyle='#e8538f';ctx.globalAlpha=.25;ctx.fillRect(0,yB,W,H*.02);ctx.globalAlpha=1;
    }
    if(k==='gr'){
      // padrão real das costas do equipamento de guarda-redes
      {const im=await wallImg('../assets/kit/gr-padrao.webp?v=7');if(im){const sc=Math.max(W/im.width,H/im.height),iw=im.width*sc,ih=im.height*sc;ctx.drawImage(im,(W-iw)/2,(H-ih)/2,iw,ih)}}
      // painéis laterais pretos lisos
    }
    if(k==='stromp'){
      // bipartido: quarto inferior esquerdo verde (e faixa superior esquerda junto à manga)
      ctx.fillStyle='#284735';ctx.fillRect(0,H*.66,W*.5,H*.34);
      ctx.fillStyle='#111';ctx.beginPath();ctx.moveTo(W*.22,0);ctx.quadraticCurveTo(W*.5,H*.06,W*.78,0);ctx.lineTo(W*.69,0);ctx.quadraticCurveTo(W*.5,H*.035,W*.31,0);ctx.closePath();ctx.fill();
    }
    const fam=k==='stromp'?fonts.stromp:fonts.letters,dfam=k==='stromp'?fonts.stromp:fonts.digits;
    if(st.ano!==false&&k!=='stromp')put('120',fonts.digits,W/2,H*.05+W*.035,W*.035,.04,W,K.t120);
    const zBot=k==='rosa'?H*.64:k==='stromp'?H*.64:H*.86,start=zTop+Math.max(0,(zBot-zTop-blockH)/2);
    if(K.above){if(name)put(name,fam,W/2,start+nameH,nameH,.05,W*.84,K.ink);if(num)put(num,dfam,W/2,start+(name?nameH+gap:0)+numH,numH,.04,W*.86,K.ink)}
    else{if(num)put(num,dfam,W/2,start+numH,numH,.04,W*.84,K.ink);if(name)put(name,fam,W/2,start+(num?numH+gap:0)+nameH,nameH,.05,W*.8,K.ink)}
  }else{
    // alternativo: dourado-areia, gola e vivos pretos; número por cima do V, nome por baixo, 120 a preto
    const SAND='#c8a263',BLK='#1a1816';
    ctx.fillStyle=SAND;ctx.fillRect(0,0,W,H);
    const numTop=st.clock?H*.29:H*.15,numBase=numTop+(num?numH:0),yv=numBase+H*.022,yc=yv+H*.07;
    // vivos: dos ombros junto à gola, abrem para os lados, descem e fecham em V por baixo do número
    const lw=Math.max(3,W/120),xl=W*.075,xr=W*.925;
    ctx.save();ctx.strokeStyle=BLK;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
    ctx.moveTo(W*.2,-lw);ctx.quadraticCurveTo(xl-W*.01,H*.12,xl,H*.3);ctx.lineTo(xl+W*.005,yv);ctx.quadraticCurveTo(W*.3,yc-H*.012,W/2,yc);
    ctx.quadraticCurveTo(W*.7,yc-H*.012,xr-W*.005,yv);ctx.lineTo(xr,H*.3);ctx.quadraticCurveTo(xr+W*.01,H*.12,W*.8,-lw);ctx.stroke();ctx.restore();
    // costura subtil do painel (mesma cor, só relevo)
    ctx.save();ctx.strokeStyle='rgba(90,66,30,.2)';ctx.lineWidth=lw*.5;ctx.beginPath();ctx.moveTo(xl+W*.03,numTop-H*.015);ctx.quadraticCurveTo(W/2,numTop-H*.09,xr-W*.03,numTop-H*.015);ctx.stroke();ctx.restore();
    // gola preta grossa no topo
    ctx.fillStyle=BLK;ctx.beginPath();ctx.moveTo(W*.2,0);ctx.quadraticCurveTo(W*.5,H*.07,W*.8,0);ctx.lineTo(W*.7,0);ctx.quadraticCurveTo(W*.5,H*.04,W*.3,0);ctx.closePath();ctx.fill();
    if(st.ano!==false)put('120',fonts.digits,W/2,H*.075+W*.035,W*.035,.04,W,BLK);
    if(num)put(num,fonts.digits,W/2,numBase,numH,.04,W*.78,BLK);
    if(name)put(name,fonts.letters,W/2,yc+H*.035+nameH,nameH,.05,W*.8,BLK);
  }
  if(st.kit==='gr')return; // o padrão do guarda-redes já é a foto do tecido: sem malha/pregas extra por cima
  // ---- relevo do tecido: pregas suaves (campo de alturas) iluminadas de cima à esquerda ----
  const sc=6,w=Math.ceil(W/sc),h=Math.ceil(H/sc),n1=wallNoise(7),n2=wallNoise(19);
  const folds=[[.92,.08,-.6,.22,.55],[.08,.62,-.55,.26,-.45]];
  const hf=new Float32Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=i/w,y=j*sc/W;let v=0;
    for(const [fx,fy,ang,wid,amp] of folds){const ca=Math.cos(ang),sa=Math.sin(ang);const d=(-(x-fx)*sa+(y-fy*H/W)*ca);const along=(x-fx)*ca+(y-fy*H/W)*sa;
      const ww=wid*(0.75+0.5*n1(along*3+fx*10,fy*7));v+=amp*Math.exp(-(d*d)/(ww*ww))*(0.7+0.6*n2(along*4,amp*5))}
    v+=0.12*(n1(x*2,y*2)-.5);hf[j*w+i]=v}
  const img=ctx.createImageData(w,h),L=[-.55,-.65,.52];
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const k=j*w+i;const dx=(hf[k+1]-hf[k-1])*9,dy=(hf[k+w]-hf[k-w])*9;
    const nl=1/Math.hypot(dx,dy,1),dot=(-dx*L[0]-dy*L[1]+L[2])*nl;let sh=128+(dot-.52)*90+hf[k]*6;sh=Math.max(95,Math.min(165,sh));
    const o=k*4;img.data[o]=img.data[o+1]=img.data[o+2]=sh;img.data[o+3]=255}
  for(let i=0;i<w;i++){for(const j of [0,h-1]){const o=(j*w+i)*4,o2=((j?h-2:1)*w+i)*4;img.data.set(img.data.slice(o2,o2+4),o)}}
  for(let j=0;j<h;j++){for(const i of [0,w-1]){const o=(j*w+i)*4,o2=(j*w+(i?w-2:1))*4;img.data.set(img.data.slice(o2,o2+4),o)}}
  const hc=document.createElement('canvas');hc.width=w;hc.height=h;hc.getContext('2d').putImageData(img,0,0);
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.globalCompositeOperation='soft-light';ctx.drawImage(hc,0,0,W,H);ctx.restore();
  // ---- malha desportiva: furos em quincôncio + fio do tecido ----
  const t=Math.max(7,Math.round(W/118)),tile=document.createElement('canvas');tile.width=t;tile.height=Math.round(t*0.866*2);const tc=tile.getContext('2d'),th=tile.height;
  const hole=(x,y)=>{tc.fillStyle='rgba(0,0,0,.42)';tc.beginPath();tc.ellipse(x,y,t*.2,t*.16,0,0,7);tc.fill();tc.fillStyle='rgba(255,255,255,.09)';tc.beginPath();tc.ellipse(x,y+t*.17,t*.16,t*.05,0,0,7);tc.fill()};
  hole(t*.25,th*.25);hole(t*.75,th*.75);
  ctx.save();ctx.globalCompositeOperation='multiply';ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.globalAlpha=.75;ctx.fillRect(0,0,W,H);ctx.restore();
  const nz=document.createElement('canvas');nz.width=nz.height=160;const nzc=nz.getContext('2d'),nd=nzc.createImageData(160,160);let sd=99;
  for(let i=0;i<nd.data.length;i+=4){sd=(sd*1103515245+12345)>>>0;const v=118+((sd>>>16)%22);nd.data[i]=nd.data[i+1]=nd.data[i+2]=v;nd.data[i+3]=255}
  nzc.putImageData(nd,0,0);ctx.save();ctx.globalCompositeOperation='overlay';ctx.globalAlpha=.5;ctx.fillStyle=ctx.createPattern(nz,'repeat');ctx.fillRect(0,0,W,H);ctx.restore();
  // vinheta
  const v=ctx.createRadialGradient(W/2,H*.48,W*.35,W/2,H*.5,H*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.22)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
}

const WALL_IMGS={};function wallImg(src){if(WALL_IMGS[src])return Promise.resolve(WALL_IMGS[src]);return new Promise(r=>{const i=new Image();i.onload=()=>{WALL_IMGS[src]=i;r(i)};i.onerror=()=>r(null);i.src=src})}
/* ---- Contas (Firebase Auth) + palpites online + classificação + passaporte ---- */
// Configuração pública da app web do Firebase (não é segredo; a segurança está nas regras do Firestore).
const FB_CFG={apiKey:'AIzaSyCUSz46cs9Y_UO-j0_qUFDaZuW5wb_5YW0',authDomain:'lionsdenscp.firebaseapp.com',projectId:'lionsdenscp',appId:'1:654324693165:web:c36a66cc43963f8762ee24'};
const FB_V='10.12.2';
let FB=null,FB_LOADING=null,USER=null,PROFILE=null;
const fbReady=()=>!!FB_CFG.apiKey;
async function fb(){
  if(FB)return FB;if(!fbReady())return null;if(FB_LOADING)return FB_LOADING;
  FB_LOADING=(async()=>{
    const base=`https://www.gstatic.com/firebasejs/${FB_V}/`;
    const [A,U,S]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
    const host=location.hostname,authDomain=/\.(web\.app|firebaseapp\.com)$/.test(host)?host:(FB_CFG.authDomain||'lionsdenscp.firebaseapp.com');
    const app=A.initializeApp({...FB_CFG,authDomain});const auth=U.getAuth(app);auth.languageCode='pt';const db=S.getFirestore(app);
    FB={A,U,S,app,auth,db};
    try{await U.getRedirectResult(auth)}catch(e){}
    U.onAuthStateChanged(auth,async u=>{USER=u;PROFILE=null;LS.set('fb.had',!!u);
      if(u){try{const d=await S.getDoc(S.doc(db,'users',u.uid));PROFILE=d.exists()?d.data():null}catch{}
        if(!PROFILE)askNick();else{syncPicksDown();closeSheet()}}
      render()});
    return FB})();
  return FB_LOADING;
}
const fbErr=e=>{const c=String(e?.code||e?.message||e);return c.includes('popup-closed')||c.includes('cancelled-popup')?'Janela fechada antes de terminar.':c.includes('invalid-credential')||c.includes('wrong-password')||c.includes('user-not-found')?'Email ou palavra-passe incorretos.':c.includes('email-already')?'Já existe uma conta com este email. Entra com ela.':c.includes('weak-password')?'A palavra-passe precisa de pelo menos 6 caracteres.':c.includes('invalid-email')?'Email inválido.':c.includes('too-many')?'Demasiadas tentativas. Tenta daqui a pouco.':c.includes('network')?'Sem ligação à internet.':'Não foi possível concluir. Tenta outra vez.'};
function authSheet(mode='entrar'){
  if(!fbReady()){openSheet(`<div class="kick">Contas</div><div class="h2" style="margin:6px 0 10px">Brevemente</div><p class="mut" style="line-height:1.5">As contas estão a ser ativadas. Até lá, os palpites ficam guardados neste dispositivo e continuam a contar pontos aqui.</p>`);return}
  fb();
  openSheet(`<div class="auth">
   <div class="kick">Fan Zone</div><div class="h2" style="margin:4px 0 4px">${mode==='criar'?'Criar conta':'Entrar'}</div>
   <p class="mut" style="margin:0 0 16px;font-size:13px;line-height:1.5">Compete com outros sportinguistas na classificação de palpites. Só aparece o teu nick.</p>
   <button class="btn g-btn" onclick="fbGoogle()"><svg viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Continuar com Google</button>
   <div class="or"><span>ou com email</span></div>
   <input id="auEmail" class="inp" type="email" autocomplete="email" placeholder="Email">
   <input id="auPass" class="inp" type="password" autocomplete="${mode==='criar'?'new-password':'current-password'}" placeholder="Palavra-passe" style="margin-top:8px">
   ${mode==='criar'?`<input id="auNick" class="inp" maxlength="16" autocomplete="nickname" placeholder="Nick (3 a 16 letras ou números)" style="margin-top:8px">`:''}
   <div id="auErr" class="au-err"></div>
   <button class="btn" style="width:100%;margin-top:12px" onclick="fbEmail('${mode}')">${mode==='criar'?'Criar conta':'Entrar'}</button>
   <div style="display:flex;justify-content:space-between;margin-top:14px;font-size:13px">${mode==='criar'?`<button class="link" onclick="authSheet('entrar')">Já tenho conta</button>`:`<button class="link" onclick="authSheet('criar')">Criar conta nova</button><button class="link" onclick="fbReset()">Esqueci-me da palavra-passe</button>`}</div>
  </div>`);
}
const auErr=m=>{const e=$('#auErr');if(e)e.textContent=m||''};
async function fbGoogle(){const F=await fb();if(!F)return;const p=new F.U.GoogleAuthProvider();
  const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  try{if(standalone&&/iP(hone|ad|od)/.test(navigator.userAgent))await F.U.signInWithRedirect(F.auth,p);else await F.U.signInWithPopup(F.auth,p)}
  catch(e){if(String(e?.code).includes('popup-blocked'))return F.U.signInWithRedirect(F.auth,p);auErr(fbErr(e))}}
async function fbEmail(mode){const F=await fb();if(!F)return;const em=$('#auEmail').value.trim(),pw=$('#auPass').value;
  if(mode==='criar'){const nk=($('#auNick')?.value||'').trim();const v=nickErr(nk);if(v)return auErr(v);
    if(await nickTaken(nk))return auErr('Esse nick já está a ser usado.');
    try{const c=await F.U.createUserWithEmailAndPassword(F.auth,em,pw);await saveNick(c.user,nk)}catch(e){auErr(fbErr(e))}}
  else{try{await F.U.signInWithEmailAndPassword(F.auth,em,pw)}catch(e){auErr(fbErr(e))}}}
async function fbReset(){const F=await fb();const em=$('#auEmail')?.value.trim();if(!em)return auErr('Escreve o teu email primeiro.');
  try{await F.U.sendPasswordResetEmail(F.auth,em);auErr('');toast('<b>Email enviado</b><div class="sub">Segue o link para criares uma nova palavra-passe.</div>')}catch(e){auErr(fbErr(e))}}
async function fbSignOut(){const F=await fb();if(F)await F.U.signOut(F.auth);USER=null;PROFILE=null;toast('<b>Sessão terminada</b>');render()}
const nickErr=n=>!/^[A-Za-z0-9_.]{3,16}$/.test(n)?'O nick tem de ter 3 a 16 caracteres: letras, números, _ ou .':null;
async function nickTaken(n){const F=await fb();try{const d=await F.S.getDoc(F.S.doc(F.db,'nicks',n.toLowerCase()));return d.exists()}catch{return false}}
async function saveNick(user,nk){const F=await fb();const b=F.S.writeBatch(F.db);
  b.set(F.S.doc(F.db,'nicks',nk.toLowerCase()),{uid:user.uid});
  b.set(F.S.doc(F.db,'users',user.uid),{nick:nk,createdAt:F.S.serverTimestamp()});
  await b.commit();PROFILE={nick:nk};pushLocalPicks();closeSheet();toast(`<span style="font-size:22px;color:var(--neon)">${fi('lion')}</span><div><b>Bem-vindo, ${esc(nk)}</b><div class="sub">Os teus palpites já contam para a classificação.</div></div>`);render()}
function askNick(){openSheet(`<div class="kick">Último passo</div><div class="h2" style="margin:4px 0 6px">Escolhe o teu nick</div>
  <p class="mut" style="font-size:13px;line-height:1.5;margin:0 0 12px">É o nome que aparece na classificação. Não pode ser mudado depois.</p>
  <input id="auNick" class="inp" maxlength="16" placeholder="ex.: LeaoDeAlvalade"><div id="auErr" class="au-err"></div>
  <button class="btn" style="width:100%;margin-top:12px" onclick="confirmNick()">Confirmar</button>
  <button class="link" style="margin-top:12px" onclick="fbSignOut();closeSheet()">Cancelar e sair</button>`)}
async function confirmNick(){const nk=($('#auNick').value||'').trim();const v=nickErr(nk);if(v)return auErr(v);
  if(await nickTaken(nk))return auErr('Esse nick já está a ser usado.');
  try{await saveNick(USER,nk)}catch(e){auErr('Não foi possível guardar o nick. Tenta outro.')}}
/* palpites na nuvem */
async function pushPick(mid,p){if(!USER||!PROFILE)return false;const F=await fb();if(!F)return false;
  const f=IDX.fxById?.[mid]||IDX.fx.find(x=>String(x.id)===String(mid));if(f&&f.date*1000<=Date.now())return false;
  const base={uid:USER.uid,mid:String(mid),nick:PROFILE.nick,h:+p.h,a:+p.a,scorer:String(p.scorer||''),ts:F.S.serverTimestamp()};
  const extra=predExtra(p),ref=F.S.doc(F.db,'picks',`${mid}_${USER.uid}`);
  try{await F.S.setDoc(ref,extra?{...base,extra}:base);return true}catch(e){
    if(extra){try{await F.S.setDoc(ref,base);return true}catch(e2){console.warn(e2)}}else console.warn(e);return false}}
// restantes mercados num só campo de texto: "any=123;ht=W;fg=3;rc=N;pos=H;x2=1"
function predExtra(p){return ['any',...PM_KEYS].filter(k=>p[k]).map(k=>k+'='+p[k]).concat(p.x2?['x2=1']:[]).join(';').slice(0,200)}
function parseExtra(s){const o={};String(s||'').split(';').forEach(kv=>{const [k,v]=kv.split('=');if(k&&v)o[k]=k==='x2'?v==='1':v});return o}
function pushLocalPicks(){IDX.fx.filter(f=>f.date*1000>Date.now()).forEach(f=>{const p=LS.get('pred.'+f.id,null);if(p)pushPick(f.id,p)})}
async function syncPicksDown(){if(!USER)return;const F=await fb();try{const q=await F.S.getDocs(F.S.query(F.S.collection(F.db,'picks'),F.S.where('uid','==',USER.uid)));
  q.forEach(d=>{const x=d.data();const cur=LS.get('pred.'+x.mid,null);if(!cur)LS.set('pred.'+x.mid,{h:x.h,a:x.a,scorer:x.scorer,...parseExtra(x.extra),at:x.ts?.toMillis?.()||Date.now(),cloud:true})});render()}catch{}}
const _savePredLocal=savePred;
savePred=async function(id){_savePredLocal(id);const p=LS.get('pred.'+id,null);if(p&&USER&&PROFILE){const ok=await pushPick(id,p);if(ok){p.cloud=true;LS.set('pred.'+id,p)}}};
/* conta no topo da Fan Zone */
function accountCard(){
  if(USER&&PROFILE){const lb=D['fan-leaderboard'],me=lb?.users?.[USER.uid];const rk=me?rankOf(USER.uid,'geral'):null;
    return `<div class="panel pad acct"><div class="acct-av">${esc(PROFILE.nick.slice(0,1).toUpperCase())}</div><div style="flex:1;min-width:0"><b>${esc(PROFILE.nick)}</b><div class="sub">${me?`${rk}.º lugar · ${me.pts} pts · ${me.exact} exatos`:'Ainda sem jogos pontuados'}</div></div><button class="link" onclick="fbSignOut()">Sair</button></div>`}
  if(USER&&!PROFILE)return `<div class="panel pad acct"><div style="flex:1">Falta escolher o teu nick.</div><button class="btn" onclick="askNick()">Escolher</button></div>`;
  return `<div class="panel pad acct"><div style="flex:1;min-width:0"><b>Compete na classificação</b><div class="sub">Entra ou cria conta para os teus palpites contarem contra outros sportinguistas.</div></div><button class="btn" onclick="authSheet()">Entrar</button></div>`;
}
/* classificação (calculada pelo servidor a partir dos palpites e publicada em data/fan-leaderboard.json) */
let RK_TAB='geral';
function rkLast(){const lb=D['fan-leaderboard'];const sc=Object.entries(lb?.scored||{}).filter(([,v])=>v.picks>0);
  const fx=id=>IDX.fx.find(f=>String(f.id)===id);return sc.map(([id])=>fx(id)).filter(Boolean).sort((a,b)=>a.date-b.date)}
function rankList(kind){const lb=D['fan-leaderboard'];if(!lb?.users)return [];const mk=new Date().toISOString().slice(0,7);
  const order=rkLast(),last=order[order.length-1],lid=last&&String(last.id);
  const rows=Object.entries(lb.users).map(([uid,u])=>{const h=u.hist||{};const lp=lid&&h[lid]!=null?h[lid]:null;
    const pts=kind==='mes'?(u.months?.[mk]||0):kind==='ultimo'?(lp||0):u.pts;
    return {uid,nick:u.nick,pts,exact:u.exact||0,played:u.played||0,medals:u.medals||{},hits:u.hits||0,mk:u.mk||0,
      form:order.slice(-5).map(f=>h[String(f.id)]),prev:kind==='geral'&&lp!=null?u.pts-lp:null,inLast:lp!=null,streak:u.streak||0}})
    .filter(x=>kind==='geral'||(kind==='mes'?(x.pts>0||lb.users[x.uid].monthsPlayed?.[mk]):x.inLast));
  rows.sort((a,b)=>b.pts-a.pts||b.exact-a.exact||a.nick.localeCompare(b.nick));
  if(kind==='geral'){const pv=rows.map(r=>({uid:r.uid,p:r.prev??r.pts,e:r.exact})).sort((a,b)=>b.p-a.p||b.e-a.e);const pr={};pv.forEach((x,i)=>pr[x.uid]=i+1);
    rows.forEach((r,i)=>{r.move=r.prev==null?0:pr[r.uid]-(i+1)})}
  return rows}
function rankOf(uid,kind){const l=rankList(kind);let pos=0,prev=null;for(let i=0;i<l.length;i++){if(!prev||l[i].pts!==prev.pts||l[i].exact!==prev.exact)pos=i+1;prev=l[i];if(l[i].uid===uid)return pos}return null}
const rkMed=m=>`${m.gold?`<span>${fic('medal','c-gold')}${m.gold}</span>`:''}${m.silver?`<span>${fic('medal','c-silver')}${m.silver}</span>`:''}${m.bronze?`<span>${fic('medal','c-bronze')}${m.bronze}</span>`:''}`;
const rkForm=f=>`<span class="rk-form">${f.map(v=>`<i class="${v==null?'nb':v>=8?'g':v>=5?'s':v>=3?'b':v>0?'p':'z'}" style="height:${v==null?3:Math.max(4,Math.min(18,(v||0)*1.4+4))}px" title="${v==null?'não jogou':v+' pts'}"></i>`).join('')}</span>`;
function rankingUI(){
  const l=rankList(RK_TAB),lb=D['fan-leaderboard'],order=rkLast(),last=order[order.length-1];
  const meIdx=USER?l.findIndex(x=>x.uid===USER.uid):-1,me=meIdx>=0?l[meIdx]:null;
  const mv=x=>x.move>0?`<span class="rk-mv up">${fic('caret-up')}${x.move}</span>`:x.move<0?`<span class="rk-mv dn">${fic('caret-down')}${-x.move}</span>`:'<span class="rk-mv eq">–</span>';
  const row=(x,i)=>`<div class="rk-row2 ${USER&&x.uid===USER.uid?'me':''}" style="--d:${Math.min(i,12)*35}ms"><span class="rk-n">${i+1}</span>${RK_TAB==='geral'?mv(x):''}<div class="rk-who"><b>${esc(x.nick)}</b><small>${rkMed(x.medals)}${x.exact?`<span>${fic('bullseye-arrow','c-neon')}${x.exact}</span>`:''}${x.played?`<span class="mut">${x.played} ${x.played===1?'jogo':'jogos'}</span>`:''}</small></div>${rkForm(x.form)}<span class="rk-p num">${x.pts}</span></div>`;
  const pod=l.slice(0,3);const podium=pod.length?`<div class="rk-podium">${[1,0,2].filter(i=>pod[i]).map(i=>{const x=pod[i];return `<div class="rk-pd p${i+1} ${USER&&x.uid===USER.uid?'me':''}"><div class="rk-crown">${[fic('crown','c-gold'),fic('medal','c-silver'),fic('medal','c-bronze')][i]}</div><div class="rk-ava">${esc(x.nick.slice(0,1).toUpperCase())}</div><b>${esc(x.nick)}</b><span class="num">${x.pts}<small> pts</small></span><div class="rk-step">${i+1}</div></div>`}).join('')}</div>`:'';
  const total=l.length,pct=me&&total>1?Math.max(1,Math.round((meIdx+1)/total*100)):null;
  const myCard=me?`<div class="rk-me"><div><small>A tua posição</small><b class="num">${meIdx+1}.º</b></div><div><small>Pontos</small><b class="num">${me.pts}</b></div><div><small>Média</small><b class="num">${me.played?fmt1(me.pts/me.played):'—'}</b></div><div><small>Medalhas</small><b>${rkMed(me.medals)||'—'}</b></div></div>`:'';
  const tabs=[['geral','Geral'],['mes','Este mês'],['ultimo','Último jogo']];
  return `<div class="rk-tabs">${tabs.map(([k,t])=>`<button class="${RK_TAB===k?'on':''}" onclick="RK_TAB='${k}';render()">${t}</button>`).join('')}</div>
   ${RK_TAB==='ultimo'&&last?`<div class="rk-sub">${esc(last.home?.name)} ${scoreOf(last).join('–')} ${esc(last.away?.name)} · ${dShort(last.date)}</div>`:''}
   ${l.length?`${podium}${myCard}<div class="rk-list">${l.slice(0,50).map(row).join('')}${meIdx>=50?`<div class="rk-gap">⋯</div>${row(l[meIdx],meIdx)}`:''}</div>`:`<div class="panel empty">A classificação começa no primeiro jogo terminado com boletins de contas registadas.</div>`}
   <div class="mut" style="font-size:11px;margin-top:12px;line-height:1.5">Barras: pontos nos últimos 5 jogos (${fic('medal','c-gold')} 8+ · ${fic('medal','c-silver')} 5+ · ${fic('medal','c-bronze')} 3+). ${fic('caret-up','c-neon')}${fic('caret-down','c-red')} mudança desde o jogo anterior. Só contam boletins entregues antes do apito inicial. ${lb?.updated?`Atualizada ${new Date(lb.updated).toLocaleString('pt-PT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}.`:''}</div>
   ${!USER?`<button class="pg-go" style="margin-top:12px" onclick="authSheet()">Entrar para competir</button>`:''}`;
}
/* ---- Passaporte (pessoal, só neste dispositivo) ---- */
const PP_DB=new Promise(r=>{try{const q=indexedDB.open('ld-passaporte',1);q.onupgradeneeded=()=>{const s=q.result.createObjectStore('fotos',{keyPath:'id',autoIncrement:true});s.createIndex('mid','mid')};q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
async function ppTx(mode,fn){const db=await PP_DB;if(!db)return null;return new Promise((res,rej)=>{const t=db.transaction('fotos',mode),s=t.objectStore('fotos');let out;const q=fn(s);if(q)q.onsuccess=()=>out=q.result;t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error)})}
const ppPhotos=mid=>ppTx('readonly',s=>s.index('mid').getAll(String(mid))).then(x=>x||[]);
const ppAll=()=>ppTx('readonly',s=>s.getAll()).then(x=>x||[]);
const ppMeta=mid=>LS.get('pass.'+mid,null);
function ppSet(mid,k,v){const m=ppMeta(mid)||{where:'estadio',ts:Date.now()};m[k]=v;LS.set('pass.'+mid,m)}
async function ppCompress(file){const img=await createImageBitmap(file).catch(()=>null);if(!img)return null;const M=2048,k=Math.min(1,M/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));return {blob,w:c.width,h:c.height}}
async function ppAdd(mid,input){const files=[...(input.files||[])].slice(0,20);if(!files.length)return;if(!ppMeta(mid))ppSet(mid,'where','estadio');
  toast('<b>A guardar fotos…</b>','',1500);
  for(const f of files){const c=await ppCompress(f);if(c)await ppTx('readwrite',s=>s.add({mid:String(mid),blob:c.blob,w:c.w,h:c.h,ts:Date.now()}))}
  input.value='';vibrate(20);toast(`<b>${files.length} ${files.length>1?'fotos guardadas':'foto guardada'}</b><div class="sub">No passaporte deste jogo, só neste telemóvel.</div>`);render()}
const PP_URLS=[];function ppURL(b){const u=URL.createObjectURL(b);PP_URLS.push(u);return u}
function ppRevoke(){while(PP_URLS.length)URL.revokeObjectURL(PP_URLS.pop())}
async function ppFill(mid){const g=document.querySelector(`.pp-grid[data-mid="${mid}"]`);if(!g)return;const ph=await ppPhotos(mid);
  g.innerHTML=ph.length?ph.map(p=>`<button class="pp-ph" onclick="ppView(${p.id})"><img src="${ppURL(p.blob)}" alt=""></button>`).join(''):`<div class="mut" style="grid-column:1/-1;font-size:13px;padding:6px 2px">Ainda sem fotos deste jogo.</div>`;
  const n=document.querySelector(`[data-ppn="${mid}"]`);if(n)n.textContent=ph.length}
async function ppView(id){const p=await ppTx('readonly',s=>s.get(id));if(!p)return;
  openSheet(`<img src="${ppURL(p.blob)}" alt="" style="width:100%;border-radius:16px;display:block">
   <div class="grid2" style="margin-top:12px"><button class="btn ghost" onclick="ppShare(${id})">Partilhar</button><button class="btn ghost danger" onclick="ppDel(${id},'${p.mid}')">Apagar</button></div>`)}
async function ppShare(id){const p=await ppTx('readonly',s=>s.get(id));const file=new File([p.blob],`passaporte-${p.mid}-${id}.jpg`,{type:'image/jpeg'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]})}catch{}}else{const a=document.createElement('a');a.href=ppURL(p.blob);a.download=file.name;a.click()}}
async function ppDel(id,mid){await ppTx('readwrite',s=>s.delete(id));closeSheet();toast('<b>Foto apagada</b>');render()}
function ppRemove(mid){localStorage.removeItem('ldn.pass.'+mid);ppPhotos(mid).then(ph=>Promise.all(ph.map(p=>ppTx('readwrite',s=>s.delete(p.id))))).then(()=>render())}
const PP_WHERE=[['estadio','No estádio','court-sport'],['casa','Em casa','tv-retro'],['cafe','Café / tasca','beer'],['fora','Deslocação','plane-alt']];
/* código do jogo no passaporte: competição + jornada/eliminatória (ex.: LP.J12) */
function ppCode(f){
  const cn=String(f.competition?.name||''),rd=String(f.competition?.round||'').trim();
  const same=IDX.fx.filter(x=>x.competition?.name===cn).sort((a,b)=>a.date-b.date),i=same.findIndex(x=>String(x.id)===String(f.id))+1;
  const rmap=r=>{const t=r.toLowerCase();if(/final/.test(t)&&!/semi|meia|quart|oitav|1\/2|1\/4|1\/8/.test(t))return 'F';if(/semi|meia|1\/2/.test(t))return 'MF';if(/quart|1\/4/.test(t))return 'QF';if(/oitav|1\/8|round of 16/.test(t))return 'OF';if(/play.?off/.test(t))return 'PO';const e=t.match(/(\d+)\s*(ª|a)?\s*(elim|round)/);if(e)return e[1]+'E';const j=t.match(/\d+/);return j?'J'+j[0]:''};
  if(/liga portugal|primeira/i.test(cn))return 'LP.J'+(rd.match(/\d+/)?.[0]||i);
  if(/champions/i.test(cn))return 'UCL.'+(rd?rmap(rd):(i<=8?'J'+i:['PO','PO','OF','OF','QF','QF','MF','MF','F'][i-9]||String(i)));
  if(/europa league/i.test(cn))return 'UEL.'+(rd?rmap(rd):(i<=8?'J'+i:String(i)));
  if(/ta[cç]a de portugal/i.test(cn)){if(rd)return 'TP.'+rmap(rd);const seq=['3E','4E','OF','QF','MF','MF','F'],mo=same[0]?new Date(same[0].date*1000).getMonth():9;const off=mo>=8&&mo<=9?0:mo===10?1:mo===11?2:3;return 'TP.'+(seq[off+i-1]||i)}
  if(/league cup|ta[cç]a da liga/i.test(cn))return 'TL.'+(rd?rmap(rd):(['QF','MF','F'][i-1]||i));
  if(/super ?cup|superta[cç]a/i.test(cn))return 'ST.F';
  if(/friend|amig/i.test(cn))return 'PART.'+String(i).padStart(2,'0');
  return (cn.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase()||'JG')+'.'+i;
}
let PP_EDIT={};
function ppSave(mid){const m=ppMeta(mid)||{where:'estadio',ts:Date.now()};m.saved=true;m.savedAt=Date.now();LS.set('pass.'+mid,m);PP_EDIT[mid]=false;vibrate([20,40,20]);toast('<b>Passaporte carimbado '+fi('check')+'</b><div class="sub">Guardado neste telemóvel.</div>');render()}
let PP_PAPER_URL=null;const PP_STAMP_URL={};
function ppPaperURL(){if(PP_PAPER_URL)return PP_PAPER_URL;try{const c=document.createElement('canvas');c.width=760;c.height=1100;const x=c.getContext('2d');ppPaper(x,0,0,760,1100,false);PP_PAPER_URL=c.toDataURL('image/jpeg',.82)}catch{PP_PAPER_URL=''}return PP_PAPER_URL}
function ppStampURL(mid,where,dd){const k=mid+'|'+where+'|'+dd;if(PP_STAMP_URL[k])return PP_STAMP_URL[k];try{const S=300,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');
  ppStamp(x,S/2,S/2,128,-.2,{top:"LION'S DEN",bot:'SPORTING CP',mid:String(where||'').toUpperCase(),date:dd,font:'"Special Elite", "Courier New", monospace'});PP_STAMP_URL[k]=c.toDataURL('image/png')}catch{PP_STAMP_URL[k]=''}return PP_STAMP_URL[k]}
function ppImmerse(mid){const v=document.querySelector(`.ppv[data-mid="${mid}"]`)||document.querySelector('.ppv');if(!v)return;const u=ppPaperURL();if(u)v.style.setProperty('--paper',`url(${u})`);
  ppImg(NB+'lion.svg').then(li=>{if(!li)return;const F=ppFoil(440,440,li,true);
    v.style.setProperty('--foil',`url(${F.foil.toDataURL('image/png')})`);v.style.setProperty('--foilmask',`url(${F.mask.toDataURL('image/png')})`);v.classList.add('foil')});
  const st=v.querySelector('.ppv-stamp');if(st&&!st.dataset.done){const run=()=>{const url=ppStampURL(mid,st.dataset.w||'',st.dataset.d||'');if(url){st.innerHTML=`<img src="${url}" alt="">`;st.classList.add('grunge');st.dataset.done=1}};
    (document.fonts?.load?document.fonts.load('30px "Special Elite"').catch(()=>{}):Promise.resolve()).then(run)}}
async function ppFillView(mid){ppImmerse(mid);const g=document.querySelector(`.ppv-photos[data-mid="${mid}"]`);if(!g)return;const ph=await ppPhotos(mid);
  g.innerHTML=ph.length?ph.map((p,i)=>`<button class="ppv-pol" style="--r:${[-3,2.5,-1.5,3,-2.5,1.5][i%6]}deg" onclick="ppView(${p.id})"><img src="${ppURL(p.blob)}" alt=""></button>`).join(''):'<div class="ppv-nophoto">Sem fotos — toca em Editar para juntar as tuas.</div>';
  const n=document.querySelector(`[data-ppvn="${mid}"]`);if(n)n.textContent=ph.length}
function passportBlock(f){
  const mid=String(f.id),m=ppMeta(mid);
  const editing=!m||!m.saved||PP_EDIT[mid];
  if(!editing)return passportView(f,m);
  after(()=>{ppRevoke();ppFill(mid)});
  return `<div class="panel pad pp-card"><div class="pp-stamp ${m?'on':''}"><span>${m?fi('check'):'+'}</span></div>
    <div class="kick neon">${m?.saved?'Editar passaporte':'O meu passaporte'}</div><div style="font-weight:800;font-size:17px;margin-top:4px">${esc(f.home?.name)} ${finished(f)?scoreOf(f).join('–'):'vs'} ${esc(f.away?.name)}</div>
    <div class="sub">${dShort(f.date)} · ${esc(f.venue?.name||'')}</div>
    <div class="kick" style="margin:16px 0 8px">Onde viste o jogo</div>
    <div class="chips">${PP_WHERE.map(([k,l,ic])=>`<button class="chip ${m?.where===k?'on':''}" onclick="ppSet('${mid}','where','${k}');render()">${fi(ic)} ${l}</button>`).join('')}</div>
    ${m?.where==='estadio'||m?.where==='fora'?`<input class="inp" style="margin-top:10px" placeholder="Bancada, porta, lugar (opcional)" value="${esc(m?.seat||'')}" onchange="ppSet('${mid}','seat',this.value)">`:''}
    <input class="inp" style="margin-top:10px" placeholder="Com quem foste (opcional)" value="${esc(m?.with||'')}" onchange="ppSet('${mid}','with',this.value)">
    <textarea class="inp" rows="3" style="margin-top:10px;resize:none;display:block;line-height:1.45" placeholder="Uma nota sobre o jogo (o que sentiste, o momento do jogo…)" onchange="ppSet('${mid}','note',this.value)">${esc(m?.note||'')}</textarea>
    <div class="sec-h" style="margin-top:14px;align-items:center"><span class="kick">Fotos · <span data-ppn="${mid}">…</span></span>
      <label class="btn ghost" style="padding:8px 14px;cursor:pointer;font-size:13px">${fi('square-plus')} Adicionar<input type="file" accept="image/*" multiple hidden onchange="ppAdd('${mid}',this)"></label></div>
    <div class="pp-grid" data-mid="${mid}"></div>
    <div class="${m?.saved?'grid2':''} pp-actions" style="margin-top:16px">${m?.saved?`<button class="btn ghost" onclick="PP_EDIT['${mid}']=false;render()">Cancelar</button>`:''}<button class="btn" onclick="document.activeElement&&document.activeElement.blur();setTimeout(()=>ppSave('${mid}'),30)">${m?.saved?'Guardar alterações':'Guardar no passaporte'}</button></div>
    <div class="mut" style="font-size:11px;margin-top:12px;line-height:1.5">O passaporte é pessoal: as fotos e notas ficam só neste dispositivo e não são enviadas para nenhum servidor.${m?` <button class="link" onclick="if(confirm('Remover este jogo do passaporte, incluindo as fotos?'))ppRemove('${mid}')">Remover do passaporte</button>`:''}</div></div>`;
}
function passportView(f,m){
  const mid=String(f.id);after(()=>{ppRevoke();ppFillView(mid)});
  const r=resultOf(f),[h,a]=scoreOf(f),where=(PP_WHERE.find(x=>x[0]===m.where)||['',''])[1];
  const n=Object.keys(localStorage).filter(k=>k.startsWith('ldn.pass.')).map(k=>k.slice(9)).map(id=>IDX.fx.find(x=>String(x.id)===id)).filter(Boolean).sort((x,y)=>x.date-y.date).findIndex(x=>String(x.id)===mid)+1;
  const d=new Date(f.date*1000),dd=d.toLocaleDateString('pt-PT',{day:'2-digit',month:'short',year:'numeric'}).toUpperCase().replace(/\./g,'');
  const code='SCP'+String(mid).slice(-6);
  return `<div class="ppv" data-mid="${mid}">
    <div class="ppv-top"><div><div class="ppv-k">Passaporte Leonino</div><div class="ppv-sub">Sporting Clube de Portugal · Desde 1906</div></div><div class="ppv-no">${esc(ppCode(f))}</div></div>
    <div class="ppv-match">
      <div class="ppv-team">${crest(f.home)}<span>${esc(f.home?.name)}</span></div>
      <div class="ppv-score">${h!=null?`${h}<i>–</i>${a}`:'vs'}<small>${r==='W'?'Vitória':r==='L'?'Derrota':r==='D'?'Empate':''}</small></div>
      <div class="ppv-team">${crest(f.away)}<span>${esc(f.away?.name)}</span></div>
    </div>
    <div class="ppv-fields">
      <div><span>Competição</span><b>${esc(compLabel(f.competition?.name)||'Particular')}</b></div>
      <div><span>Data</span><b>${dd}</b></div>
      <div><span>Onde vi</span><b>${esc(where)}</b></div>
      ${m.seat?`<div><span>Lugar</span><b>${esc(m.seat)}</b></div>`:''}
      <div class="${m.seat?'w':''}"><span>Estádio</span><b>${esc(f.venue?.name||'—')}</b></div>
      ${m.with?`<div class="w"><span>Com</span><b>${esc(m.with)}</b></div>`:''}
    </div>
    <div class="ppv-row">${m.note?`<blockquote class="ppv-note">${esc(m.note)}</blockquote>`:'<span style="flex:1"></span>'}
    <div class="ppv-stamp ${r?'r'+r:''}" data-w="${esc(where)}" data-d="${esc(d.toLocaleDateString('pt-PT',{day:'2-digit',month:'2-digit',year:'numeric'}))}"><div><small>${esc(where.toUpperCase())}</small><b>${dd}</b><small>LION'S DEN</small></div></div></div>
    <div class="ppv-photos" data-mid="${mid}"></div>
    <div class="ppv-mrz">P&lt;SCP&lt;&lt;${esc((f.home?.name||'').toUpperCase().replace(/[^A-Z]/g,''))}&lt;${esc((f.away?.name||'').toUpperCase().replace(/[^A-Z]/g,''))}&lt;&lt;&lt;&lt;<br>${code}&lt;${d.toISOString().slice(2,10).replace(/-/g,'')}&lt;${h??0}${a??0}&lt;&lt;&lt;<span data-ppvn="${mid}">0</span>F&lt;&lt;&lt;&lt;</div>
  </div>
  <div style="margin-top:14px">${shareBar(`ppStory.bind(null,'${mid}')`)}</div>
  <div class="grid2" style="margin-top:8px"><button class="btn ghost" onclick="PP_EDIT['${mid}']=true;render()">${fi('pencil')} Editar</button><label class="btn ghost" style="cursor:pointer;text-align:center">${fi('square-plus')} Fotos<input type="file" accept="image/*" multiple hidden onchange="ppAdd('${mid}',this)"></label></div>
  <div class="mut" style="font-size:11px;margin-top:10px;line-height:1.5;text-align:center">Guardado só neste dispositivo.</div>`;
}
function passportUI(){
  const ks=Object.keys(localStorage).filter(k=>k.startsWith('ldn.pass.')).map(k=>k.slice(9));
  const list=[...new Set(ks)].map(mid=>IDX.fx.find(f=>String(f.id)===mid)).filter(Boolean).sort((a,b)=>b.date-a.date);
  let W=0,Dr=0,Lo=0,gs=0,st=0;list.forEach(f=>{const r=resultOf(f);if(r==='W')W++;else if(r==='D')Dr++;else if(r==='L')Lo++;const [h,a]=scoreOf(f);if(h!=null)gs+=isHome(f)?h:a;if(ppMeta(f.id)?.where==='estadio')st++});
  after(async()=>{ppRevoke();const all=await ppAll();const by={};all.forEach(p=>{(by[p.mid]=by[p.mid]||[]).push(p)});
    document.querySelectorAll('.pp-thumb[data-mid]').forEach(el=>{const ph=by[el.dataset.mid];if(ph&&ph.length){el.style.backgroundImage=`url(${ppURL(ph[ph.length-1].blob)})`;el.classList.add('has');const n=el.querySelector('.pp-n');if(n)n.textContent=ph.length}});
    const t=document.getElementById('ppTot');if(t)t.textContent=all.length});
  return `<div class="panel pad pp-head"><div class="kick neon">O meu passaporte leonino</div>
    <div class="pp-stats"><div><b class="num">${list.length}</b><span>jogos</span></div><div><b class="num">${st}</b><span>no estádio</span></div><div><b class="num">${W}/${Dr}/${Lo}</b><span>V/E/D</span></div><div><b class="num">${gs}</b><span>golos vistos</span></div><div><b class="num" id="ppTot">…</b><span>fotos</span></div></div></div>
   <button class="btn" style="width:100%;margin:12px 0" onclick="ppPick()">＋ Adicionar jogo ao passaporte</button>
   ${list.length?`<div class="pp-list">${list.map(f=>{const r=resultOf(f),m=ppMeta(f.id);return `<a class="panel pp-item" href="#/jogo/${f.id}" onclick="MC_TAB['${f.id}']='passaporte'"><div class="pp-thumb" data-mid="${f.id}"><span class="pp-n">0</span></div>
      <div class="pp-info"><div class="pp-comp">${esc(compLabel(f.competition?.name)||'Particular')} · ${dShort(f.date)}</div><div class="pp-vs">${crest(f.home,'sm')}<b>${scoreOf(f).join('–')}</b>${crest(f.away,'sm')}</div>
      <div class="pp-meta"><span class="cal-st fin ${r?'r'+r:''}" style="margin:0">${r==='W'?'Vitória':r==='L'?'Derrota':r==='D'?'Empate':'—'}</span><span class="mut">${(PP_WHERE.find(x=>x[0]===m?.where)||['',''])[1]}</span></div></div></a>`}).join('')}</div>`
   :`<div class="panel empty">Ainda não tens jogos no passaporte. Abre um jogo e vai ao separador "Passaporte", ou usa o botão acima.</div>`}
   <div class="mut" style="font-size:11px;margin-top:10px;line-height:1.5">O passaporte é pessoal e fica guardado só neste dispositivo (fotos incluídas).</div>`;
}
function ppPick(){const past=IDX.fx.filter(f=>f.date*1000<Date.now()).sort((a,b)=>b.date-a.date);
  openSheet(`<div class="kick" style="margin-bottom:10px">Escolhe o jogo</div>${past.map(f=>`<button class="vote" style="width:100%;margin-bottom:6px" onclick="closeSheet();MC_TAB['${f.id}']='passaporte';location.hash='#/jogo/${f.id}'">${crest(opp(f),'sm')}<div style="flex:1;text-align:left"><b>${esc(f.home?.name)} ${scoreOf(f).join('–')} ${esc(f.away?.name)}</b><div class="sub">${esc(compLabel(f.competition?.name)||'Particular')} · ${dShort(f.date)}</div></div>${ppMeta(f.id)?`<span class="badge b-neon">${fi('check')}</span>`:''}</button>`).join('')}`)}
// arranque: só carrega o Firebase se a pessoa já tinha sessão iniciada
if(LS.get('fb.had',false))setTimeout(()=>fb(),1200);

/* ---- Passaporte → imagem Story 1080×1920 ---- */
IC.ig=`<i class="fi fi-ig b" aria-hidden="true"></i>`;
function ppImg(src){return new Promise(r=>{if(!src)return r(null);const i=new Image();i.crossOrigin='anonymous';i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
function ppWrap(x,t,maxW){const words=String(t||'').split(/\s+/),lines=[];let cur='';for(const w of words){const tt=cur?cur+' '+w:w;if(x.measureText(tt).width>maxW&&cur){lines.push(cur);cur=w}else cur=tt}if(cur)lines.push(cur);return lines}
function ppRR(x,X,Y,W,H,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath()}
/* ---- passaporte exportado: papel, capa, página de vistos e carimbo grunge ---- */
let PP_NOISE=null;
function ppNoise(x){if(PP_NOISE)return x.createPattern(PP_NOISE,'repeat');const c=document.createElement('canvas');c.width=c.height=220;const g=c.getContext('2d'),id=g.createImageData(220,220),d=id.data;
  for(let i=0;i<d.length;i+=4){const v=Math.random()<.5?0:255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=Math.random()*16}g.putImageData(id,0,0);PP_NOISE=c;return x.createPattern(c,'repeat')}
function ppPaper(x,X,Y,W,H,main){
  x.save();if(main){x.shadowColor='rgba(0,0,0,.35)';x.shadowBlur=30;x.shadowOffsetY=10}
  x.beginPath();x.moveTo(X,Y);x.lineTo(X+W-30,Y);x.arcTo(X+W,Y,X+W,Y+30,30);x.lineTo(X+W,Y+H-30);x.arcTo(X+W,Y+H,X+W-30,Y+H,30);x.lineTo(X,Y+H);x.closePath();
  const g=x.createLinearGradient(X,Y,X+W,Y+H);g.addColorStop(0,'#f4efdf');g.addColorStop(.6,'#efe7d2');g.addColorStop(1,'#e6dcc2');x.fillStyle=g;x.fill();x.restore();
  x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();
  /* guilloché: rosetas e ondas finas, como nas páginas de um passaporte */
  x.lineWidth=1.3;const cx=X+W*.78,cy=Y+H*.2;
  for(let k=0;k<26;k++){x.strokeStyle=`rgba(18,90,58,${k%2?.05:.08})`;x.beginPath();for(let t=0;t<=Math.PI*2+.01;t+=.02){const r=60+k*16+10*Math.sin(12*t+k*.5);const px=cx+r*Math.cos(t),py=cy+r*Math.sin(t);t?x.lineTo(px,py):x.moveTo(px,py)}x.stroke()}
  x.lineWidth=1;for(let j=0;j<H;j+=22){x.strokeStyle='rgba(18,90,58,.045)';x.beginPath();for(let i=0;i<=W;i+=8){const py=Y+j+7*Math.sin(i/38+j/60);i?x.lineTo(X+i,py):x.moveTo(X,py)}x.stroke()}
  /* fibras e grão */
  for(let i=0;i<140;i++){const fx=X+Math.random()*W,fy=Y+Math.random()*H,l=6+Math.random()*16,a=Math.random()*Math.PI;x.strokeStyle=`rgba(${Math.random()<.5?'120,90,40':'40,90,60'},.09)`;x.lineWidth=.8;x.beginPath();x.moveTo(fx,fy);x.quadraticCurveTo(fx+l/2*Math.cos(a+.6),fy+l/2*Math.sin(a+.6),fx+l*Math.cos(a),fy+l*Math.sin(a));x.stroke()}
  x.fillStyle=ppNoise(x);x.fillRect(X,Y,W,H);
  /* sombra da dobra (lado da lombada) e bordos envelhecidos */
  if(main){const gs=x.createLinearGradient(X,0,X+90,0);gs.addColorStop(0,'rgba(60,45,20,.30)');gs.addColorStop(.35,'rgba(60,45,20,.10)');gs.addColorStop(1,'rgba(60,45,20,0)');x.fillStyle=gs;x.fillRect(X,Y,90,H)}
  const v=x.createRadialGradient(X+W/2,Y+H/2,Math.min(W,H)*.45,X+W/2,Y+H/2,Math.max(W,H)*.75);v.addColorStop(0,'rgba(120,95,50,0)');v.addColorStop(1,'rgba(120,95,50,.16)');x.fillStyle=v;x.fillRect(X,Y,W,H);
  x.restore()}
function ppCover(x,X,Y,W,H){x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=60;x.shadowOffsetY=26;ppRR(x,X,Y,W,H,34);const g=x.createLinearGradient(X,Y,X+W,Y+H);g.addColorStop(0,'#0f3a26');g.addColorStop(1,'#072016');x.fillStyle=g;x.fill();x.restore();
  x.save();ppRR(x,X,Y,W,H,34);x.clip();x.fillStyle=ppNoise(x);x.globalAlpha=.9;x.fillRect(X,Y,W,H);x.globalAlpha=1;
  /* pele: pequenas manchas */for(let i=0;i<400;i++){x.fillStyle=`rgba(0,0,0,${Math.random()*.08})`;x.beginPath();x.arc(X+Math.random()*W,Y+Math.random()*H,1+Math.random()*3,0,7);x.fill()}
  x.strokeStyle='rgba(212,175,90,.35)';x.lineWidth=2;x.setLineDash([6,6]);ppRR(x,X+10,Y+10,W-20,H-20,26);x.stroke();x.setLineDash([]);x.restore();
  /* páginas por baixo (espessura do caderno) */
  x.save();x.fillStyle='#d8ccae';for(let i=3;i>0;i--){x.globalAlpha=.6;x.fillRect(X+18,Y+16+i*2,W-36,H-32);}x.restore()}
function ppLeftPage(x,X,Y,W,H,f,mid,bare){ppPaper(x,X,Y,W,H,false);x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();
  /* curvatura junto à lombada */const g=x.createLinearGradient(X,0,X+W,0);g.addColorStop(0,'rgba(60,45,20,.05)');g.addColorStop(.85,'rgba(60,45,20,.14)');g.addColorStop(1,'rgba(30,20,5,.45)');x.fillStyle=g;x.fillRect(X,Y,W,H);
  x.translate(X+W-30,Y+H*.5);x.rotate(-Math.PI/2);x.textAlign='center';x.font='800 20px Inter, sans-serif';x.fillStyle='rgba(15,90,58,.35)';x.letterSpacing='12px';x.fillText('VISTOS · JOGOS',0,0);x.letterSpacing='0px';x.restore();
  if(!bare)ppStamp(x,X+W-62,Y+H*.22,50,.35,{top:"LION'S DEN",bot:'SPORTING CP',mid:'ALVALADE',date:'1906',font:'"Special Elite", monospace',alpha:.35});
  if(!bare)ppStamp(x,X+W-60,Y+H*.8,46,-.5,{top:'PASSAPORTE',bot:'LEONINO',mid:'VISTO',date:'SCP',font:'"Special Elite", monospace',alpha:.3});
  /* costura da lombada */x.save();x.strokeStyle='rgba(15,58,38,.45)';x.lineWidth=2;x.setLineDash([10,9]);x.beginPath();x.moveTo(X+W+1,Y+20);x.lineTo(X+W+1,Y+H-20);x.stroke();x.restore()}
/* película holográfica (como a laminagem de um passaporte): ondas, leões e texto em arco-íris */
function ppFoil(w,h,lion,seal){w=Math.round(w);h=Math.round(h);const mk=document.createElement('canvas');mk.width=w;mk.height=h;const m=mk.getContext('2d');
  m.fillStyle='rgba(255,255,255,.22)';m.fillRect(0,0,w,h);
  m.strokeStyle='#fff';const amp=h*.07,step=h*.11;for(let j=-2;j<h/step+3;j++){m.lineWidth=step*(.18+.14*Math.abs(Math.sin(j*1.7)));m.beginPath();for(let i=0;i<=w;i+=6){const yy=j*step+amp*Math.sin(i/(w*.16)+j*.9)+amp*.5*Math.sin(i/(w*.05)+j);i?m.lineTo(i,yy):m.moveTo(i,yy)}m.stroke()}
  m.lineWidth=1;for(let j=0;j<h;j+=5){m.globalAlpha=.35;m.beginPath();for(let i=0;i<=w;i+=6){const yy=j+3*Math.sin(i/22+j/9);i?m.lineTo(i,yy):m.moveTo(i,yy)}m.stroke()}m.globalAlpha=1;
  m.font=`700 ${Math.round(h*(seal?.07:.055))}px Inter, sans-serif`;m.globalAlpha=.9;for(let r=0;r<3;r++){m.save();m.translate(0,h*(.12+r*.36));m.rotate(-.04);m.fillText('PASSAPORTE LEONINO · SPORTING CP · 1906 · '.repeat(4),-r*80,0);m.restore()}m.globalAlpha=1;
  if(lion&&seal){const L=h*.6,lx=w/2-L/2,ly=h/2-L*.52,d=h*.035;
    /* espaço limpo à volta do leão: apaga as riscas numa silhueta dilatada */
    m.save();m.globalCompositeOperation='destination-out';for(let a=0;a<Math.PI*2;a+=Math.PI/12)for(const r of [d*.5,d])m.drawImage(lion,lx+r*Math.cos(a),ly+r*Math.sin(a),L,L*1.04);m.restore();
    m.drawImage(lion,lx,ly,L,L*1.04)}
  else if(lion){const L=h*.36;for(let r=0;r<2;r++)for(let c=0;c<4;c++){const lx=w*(.12+c*.26)+(r%2?w*.13:0),ly=h*(.22+r*.5);m.save();m.globalAlpha=.95;m.translate(lx,ly);m.drawImage(lion,-L/2,-L/2,L,L*1.04);m.restore()}}
  const fc=document.createElement('canvas');fc.width=w;fc.height=h;const f=fc.getContext('2d');
  const cols=['#ecc3da','#e8ecf0','#eedcae','#c9e6d8','#c3dcef','#dccdef','#ecc3da','#e8ecf0','#c9e6d8','#c3dcef','#dccdef'];
  const g=f.createLinearGradient(0,0,w,h);cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));f.fillStyle=g;f.fillRect(0,0,w,h);
  const g2=f.createLinearGradient(w,0,0,h);g2.addColorStop(.3,'rgba(255,255,255,0)');g2.addColorStop(.5,'rgba(255,255,255,.75)');g2.addColorStop(.7,'rgba(255,255,255,0)');f.fillStyle=g2;f.fillRect(0,0,w,h);
  f.globalCompositeOperation='destination-in';f.drawImage(mk,0,0);return {foil:fc,mask:mk}}
/* carimbo com tinta irregular (grunge) */
function ppStamp(x,cx,cy,R,rot,o){const S=Math.ceil(R*2+24),c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.translate(S/2,S/2);
  const ink='#1b5a3a';g.strokeStyle=ink;g.fillStyle=ink;g.lineWidth=7;g.beginPath();g.arc(0,0,R-4,0,7);g.stroke();g.lineWidth=2.5;g.beginPath();g.arc(0,0,R-16,0,7);g.stroke();g.beginPath();g.arc(0,0,R*.56,0,7);g.stroke();
  const arc=(txt,rad,top,size)=>{g.font=`${size}px ${o.font}`;g.textAlign='center';g.textBaseline='middle';const chars=[...txt];const w=chars.map(ch=>g.measureText(ch).width);const tot=w.reduce((a,b)=>a+b,0)+chars.length*2;let ang=-tot/2/rad;
    chars.forEach((ch,i)=>{const a=ang+(w[i]/2+1)/rad;g.save();g.rotate(top?a:-a);g.translate(0,top?-rad:rad);g.fillText(ch,0,0);g.restore();ang+=(w[i]+2)/rad})};
  arc(o.top,R-34,true,Math.round(R*.17));arc(o.bot,R-34,false,Math.round(R*.17));
  [-1,1].forEach(sd=>{g.save();g.translate(sd*(R-34),0);g.font=`${Math.round(R*.16)}px ${o.font}`;g.textAlign='center';g.textBaseline='middle';g.fillText('★',0,0);g.restore()});
  g.textAlign='center';g.textBaseline='middle';g.font=`${Math.round(R*.13)}px ${o.font}`;g.fillText(o.mid,0,-R*.22);g.font=`${Math.round(R*.2)}px ${o.font}`;g.fillText(o.date,0,R*.04);g.font=`${Math.round(R*.12)}px ${o.font}`;g.fillText('1906',0,R*.28);
  /* desgaste: manchas de baixa frequência + grão + riscos */
  try{const N=14,grid=Array.from({length:(N+1)*(N+1)},()=>Math.random());const id=g.getImageData(0,0,S,S),d=id.data;const tilt=Math.random()*Math.PI*2;
    for(let yy=0;yy<S;yy++)for(let xx=0;xx<S;xx++){const i=(yy*S+xx)*4;if(!d[i+3])continue;const gx=xx/S*N,gy=yy/S*N,ix=gx|0,iy=gy|0,fx=gx-ix,fy=gy-iy;
      const v=grid[iy*(N+1)+ix]*(1-fx)*(1-fy)+grid[iy*(N+1)+ix+1]*fx*(1-fy)+grid[(iy+1)*(N+1)+ix]*(1-fx)*fy+grid[(iy+1)*(N+1)+ix+1]*fx*fy;
      const press=.75+.35*Math.cos(Math.atan2(yy-S/2,xx-S/2)-tilt);let a=(v*.55+.62)*press-(Math.random()<.07?.7:0)-Math.random()*.14;a=Math.max(0,Math.min(1,a));d[i+3]=d[i+3]*a}
    g.putImageData(id,0,0)}catch{}
  g.globalCompositeOperation='destination-out';for(let i=0;i<6;i++){g.strokeStyle='rgba(0,0,0,.8)';g.lineWidth=1+Math.random()*2;g.beginPath();const a=Math.random()*7,l=R*1.6;g.moveTo(-l/2*Math.cos(a),-l/2*Math.sin(a));g.lineTo(l/2*Math.cos(a),l/2*Math.sin(a));g.stroke()}
  x.save();x.translate(cx,cy);x.rotate(rot);x.globalCompositeOperation='multiply';x.globalAlpha=o.alpha??.95;x.drawImage(c,-S/2,-S/2);x.globalAlpha=(o.alpha??.95)*.3;x.drawImage(c,-S/2+3,-S/2+2);x.restore()}
async function ppStoryCanvas(mid,HH=1920,noBg=false){
  const f=IDX.fx.find(x=>String(x.id)===String(mid)),m=ppMeta(mid)||{};if(!f)return null;
  try{await Promise.all([document.fonts.load('44px "Special Elite"'),document.fonts.load('800 40px Inter'),document.fonts.load('600 30px Inter')])}catch{}
  const W=1080,H=HH,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const TY='"Special Elite", "Courier New", monospace',SANS='Inter, system-ui, sans-serif';
  const r=resultOf(f),[h,a]=scoreOf(f),where=(PP_WHERE.find(z=>z[0]===m.where)||['',''])[1];
  const d=new Date(f.date*1000),dd=d.toLocaleDateString('pt-PT',{day:'2-digit',month:'2-digit',year:'numeric'});
  const ids=Object.keys(localStorage).filter(k=>k.startsWith('ldn.pass.')).map(k=>k.slice(9)).map(id=>IDX.fx.find(z=>String(z.id)===id)).filter(Boolean).sort((p,q)=>p.date-q.date);
  const no=String((ids.findIndex(z=>String(z.id)===String(mid))+1)||1).padStart(3,'0');
  const crestLocal=async t=>t?.id?(await ppImg(`../assets/crests/${t.id}.png`))||(await ppImg(crestUrl(t))):await ppImg(crestUrl(t));
  const [hImg,aImg]=await Promise.all([crestLocal(f.home),crestLocal(f.away)]);
  const lion=await ppImg(NB+'logo.svg'),lionOnly=await ppImg(NB+'lion.svg');
  const photos=(await ppPhotos(mid)).slice(-3);const pImgs=await Promise.all(photos.map(p=>ppImg(URL.createObjectURL(p.blob))));
  // fundo
  if(!noBg)await hudBackground(x,W,H,{acc:'#1df2a0',left:'SCP // PASSAPORTE LEONINO',right:'LIONSDEN.SYS // PASSAPORTE',bgOnly:true});
  // layout do cartão
  const CX=104,CW=W-132,P=56,PCX=CX+CW/2;x.font=`italic 500 34px ${SANS}`;const noteLines=m.note?ppWrap(x,m.note,CW-2*P-300).slice(0,6):[];
  const fields=[['Competição',compLabel(f.competition?.name)||'Particular'],['Data',dd],['Onde vi',where||'—'],...(m.seat?[['Lugar',m.seat]]:[['Estádio',f.venue?.name||'—']]),...(m.seat?[['Estádio',f.venue?.name||'—',1]]:[]),...(m.with?[['Com',m.with,1]]:[])];
  x.font=`600 38px ${SANS}`;const half=(CW-2*P-40)/2;
  const rows=[];let row=[];fields.forEach(fd=>{if(fd[2]){if(row.length){rows.push(row);row=[]}rows.push([fd])}else{row.push(fd);if(row.length===2){rows.push(row);row=[]}}});if(row.length)rows.push(row);
  /* tamanho de letra que cabe numa linha (até 30px); se não couber, quebra */
  const fitF=(t,mw)=>{for(let f=38;f>=30;f-=2){x.font=`600 ${f}px ${SANS}`;if(x.measureText(String(t)).width<=mw)return f}return 38};
  rows.forEach(rw=>rw.forEach(fd=>{fd.fs=fitF(fd[1],rw.length===1?CW-2*P:half)}));
  const rowH=rows.map(rw=>Math.max(...rw.map(fd=>{x.font=`600 ${fd.fs}px ${SANS}`;return ppWrap(x,fd[1],rw.length===1?CW-2*P:half).length}))*50+46);
  /* marcadores dos golos, por baixo de cada emblema */
  const ogl=g=>!!(g.ownGoal||g.isOwnGoal||/owngoal/i.test(g.incidentClass||'')||/own|autogolo/i.test(g.description||''));
  const goals=(IDX.det[String(mid)]?.incidents?.incidents||[]).filter(i=>i.incidentType==='goal').sort((p,q)=>(+p.time||0)-(+q.time||0));
  const scL=home=>goals.filter(g=>!!g.isHome===home).map(g=>`${shortName(g.player?.name||g.description||'')} ${g.time}'${ogl(g)||(home!==isHome(f)&&!!playerByFid(g.player?.id))?' (AG)':''}${/pen/i.test(g.incidentClass||'')||g.penalty?' (g.p.)':''}`);
  const scH=scL(true),scA=scL(false);x.font=`700 32px ${SANS}`;
  const nameN=Math.max(ppWrap(x,f.home?.name,260).slice(0,2).length,ppWrap(x,f.away?.name,260).slice(0,2).length);
  const scN=Math.max(scH.length,scA.length);const scBlock=scN?nameN*38-38+20+scN*36:0;
  /* fotos: maiores (1 → grande, 2 → lado a lado, 3 → 2+1 se couber; senão em linha) */
  const okP=pImgs.filter(Boolean),nP=okP.length,inW=CW-2*P,PG=30,FB=46;let pL=[],photoH=0;
  const noteH=noteLines.length?Math.max(noteLines.length*48+40,220):0;
  const fixedH=()=>P+90+40+250+scBlock+rowH.reduce((s,v)=>s+v,0)+30+noteH+(noteH?0:40)+60+P+(H<1800?210:250);
  if(nP){const avail=H-fixedH();
    const row=(cnt,pw,y0)=>{const tot=cnt*pw+(cnt-1)*PG;return Array.from({length:cnt},(_,i)=>({x:PCX-tot/2+i*(pw+PG),y:y0,w:pw}))};
    if(nP===1){const pw=Math.max(240,Math.min(520,avail-FB));pL=row(1,pw,0);photoH=pw+FB}
    else if(nP===2){const pw=Math.max(240,Math.min((inW-PG)/2,avail-FB));pL=row(2,pw,0);photoH=pw+FB}
    else{/* 3 fotos: uma grande à esquerda + duas empilhadas à direita */
      let b=Math.max(300,Math.min((2*(inW-FB-2*PG))/3+FB+PG,avail-FB));const sm=(b-FB-PG)/2,tot=b+PG+sm,x0=PCX-tot/2;
      pL=[{x:x0,y:0,w:b},{x:x0+b+PG,y:0,w:sm},{x:x0+b+PG,y:sm+FB+PG,w:sm}];photoH=b+FB}}
  const CH=P+90+40+250+scBlock+rowH.reduce((s,v)=>s+v,0)+30+noteH+(noteH?0:40)+(photoH?photoH+40:0)+P;
  const CY=Math.max(H<1800?100:160,(H-CH)/2-10);
  x.font=`800 30px ${SANS}`;x.fillStyle='rgba(255,255,255,.85)';x.textAlign='center';x.letterSpacing='10px';x.fillText("LION'S DEN",W/2,CY-50);x.letterSpacing='0px';
  // passaporte aberto: capa, página esquerda (vistos) e página do jogo, ligeiramente rodado
  const ROT=-.022,RCX=W/2,RCY=CY+CH/2;x.save();x.translate(RCX,RCY);x.rotate(ROT);x.translate(-RCX,-RCY);
  ppCover(x,-520,CY-22,W-10+520,CH+44);
  ppLeftPage(x,-500,CY-4,CX+500,CH+8,f,mid);
  ppPaper(x,CX,CY,CW,CH,true);
  /* selo translúcido do logo da app, no mesmo sítio e tom do passaporte na app (canto superior direito) */
  if(lion){const k=CW/360,sz=Math.round(132*k),lc=document.createElement('canvas');lc.width=lc.height=sz;const lx=lc.getContext('2d');lx.drawImage(lion,0,0,sz,sz);
    try{const id=lx.getImageData(0,0,sz,sz),d=id.data;for(let i=0;i<d.length;i+=4){const g=d[i]*.3+d[i+1]*.59+d[i+2]*.11;d[i]=d[i+1]=d[i+2]=g}lx.putImageData(id,0,0)}catch{}
    const LX=CX+CW+40*k-110*k-sz/2,LY=CY+(70+110)*k-sz/2;
    x.save();ppRR(x,CX,CY,CW,CH,40);x.clip();x.globalAlpha=.07;x.drawImage(lc,LX,LY,sz,sz);x.restore();
    /* selo redondo holográfico (película com ondas, leões e texto em arco-íris) */
    if(lionOnly){const R=sz*.46,F=ppFoil(sz,sz,lionOnly,true);x.save();ppRR(x,CX,CY,CW,CH,40);x.clip();x.beginPath();x.arc(LX+sz/2,LY+sz/2,R,0,7);x.clip();x.globalAlpha=.6;x.drawImage(F.foil,LX,LY,sz,sz);x.restore();
      x.save();x.globalAlpha=.22;const rg=x.createLinearGradient(LX,LY,LX+sz,LY+sz);['#e7c9d9','#e9e2c4','#cfe3da','#c9dbe8','#d9cfe8'].forEach((c,i)=>rg.addColorStop(i/4,c));x.strokeStyle=rg;x.lineWidth=4;x.beginPath();x.arc(LX+sz/2,LY+sz/2,R,0,7);x.stroke();x.restore()}
  }
  let y=CY+P;x.textAlign='left';
  x.font=`800 30px ${SANS}`;x.fillStyle='#0f5a3a';x.letterSpacing='8px';x.fillText('PASSAPORTE LEONINO',CX+P,y+30);x.letterSpacing='0px';
  x.textAlign='right';x.font=`700 32px ui-monospace, Menlo, monospace`;x.fillStyle='#0f4a2f';x.fillText(ppCode(f),CX+CW-P,y+30);
  x.textAlign='left';x.font=`500 24px ${SANS}`;x.fillStyle='#6b6a5c';x.letterSpacing='2px';x.fillText('Sporting Clube de Portugal · Desde 1906',CX+P,y+72);x.letterSpacing='0px';
  y+=100;x.fillStyle='rgba(18,80,52,.4)';x.fillRect(CX+P,y,CW-2*P,3);y+=40;
  // jogo
  const colL=CX+P+130,colR=CX+CW-P-130,crestS=140;
  const drawCrest=(img,cx,t)=>{if(img){const k=Math.min(crestS/img.width,crestS/img.height);x.drawImage(img,cx-img.width*k/2,y+(crestS-img.height*k)/2,img.width*k,img.height*k)}else{x.fillStyle='#d9d1b9';x.beginPath();x.arc(cx,y+crestS/2,crestS/2,0,7);x.fill();x.fillStyle='#1c2a22';x.font=`800 44px ${SANS}`;x.textAlign='center';x.fillText(initials(t?.name),cx,y+crestS/2+16)}
    x.textAlign='center';x.fillStyle='#1c2a22';x.font=`700 32px ${SANS}`;ppWrap(x,t?.name,260).slice(0,2).forEach((l,i)=>x.fillText(l,cx,y+crestS+46+i*38))};
  drawCrest(hImg,colL,f.home);drawCrest(aImg,colR,f.away);
  x.textAlign='center';x.fillStyle='#0f2a1d';x.font=`800 130px ${SANS}`;x.fillText(h!=null?`${h}–${a}`:'vs',PCX,y+112);
  x.font=`800 24px ${SANS}`;x.fillStyle='#6b6a5c';x.letterSpacing='6px';x.fillText(r==='W'?'VITÓRIA':r==='L'?'DERROTA':r==='D'?'EMPATE':'',PCX,y+160);x.letterSpacing='0px';
  if(scN){const sy=y+crestS+46+(nameN-1)*38+44;x.font=`500 26px ${SANS}`;x.fillStyle='#3d4a41';x.textAlign='center';
    [[scH,colL],[scA,colR]].forEach(([l,cx])=>l.forEach((t,i)=>{x.fillText(t,cx,sy+i*36)}))}
  y+=250+scBlock;
  // campos
  x.textAlign='left';rows.forEach((rw,i)=>{rw.forEach((fd,j)=>{const fx=CX+P+(j?half+40:0),maxW=rw.length===1?CW-2*P:half;
    x.font=`600 22px ${SANS}`;x.fillStyle='#7d7a66';x.letterSpacing='4px';x.fillText(fd[0].toUpperCase(),fx,y+22);x.letterSpacing='0px';
    x.font=`600 ${fd.fs||38}px ${SANS}`;x.fillStyle='#1c2a22';ppWrap(x,fd[1],maxW).forEach((l,k)=>x.fillText(l,fx,y+72+k*50))});y+=rowH[i]});
  y+=30;
  // nota + carimbo
  const stR=noteH?105:88,stX=CX+CW-P-stR,stY=noteH?y+noteH/2:y-30-rowH[rowH.length-1]+stR+22+8;
  if(noteLines.length){x.fillStyle='rgba(15,90,58,.07)';x.fillRect(CX+P,y,CW-2*P-250,noteLines.length*48+30);x.fillStyle='#0f5a3a';x.fillRect(CX+P,y,6,noteLines.length*48+30);
    x.font=`italic 500 34px ${SANS}`;x.fillStyle='#2a3a30';noteLines.forEach((l,k)=>x.fillText(l,CX+P+28,y+50+k*48))}
  ppStamp(x,stX,stY,stR+22,-.2,{top:"LION'S DEN",bot:'SPORTING CP',mid:(where||'').toUpperCase(),date:dd,font:TY});
  y+=noteH;if(!noteH)y+=Math.max(0,stY+stR+22-y)+10;
  // fotos (polaroids)
  if(nP){y+=30;const rot=[-.035,.03,-.02];
    okP.forEach((im,i)=>{const L=pL[i],pw=L.w,fr=Math.round(pw*.035)+8;x.save();x.translate(L.x+pw/2,y+L.y+pw/2);x.rotate(rot[i%3]);x.shadowColor='rgba(0,0,0,.28)';x.shadowBlur=26;x.shadowOffsetY=10;x.fillStyle='#fff';x.fillRect(-pw/2,-pw/2,pw,pw+FB-fr);x.shadowColor='transparent';
      const s=Math.min(im.width,im.height),iw=pw-2*fr;x.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,-pw/2+fr,-pw/2+fr,iw,iw);
      x.save();x.translate(0,-pw/2);x.rotate(i%2?.06:-.05);x.fillStyle='rgba(238,228,196,.72)';x.fillRect(-pw*.18,-16,pw*.36,34);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(-pw*.18,-16,pw*.36,6);x.restore();x.restore()});
    pImgs.forEach(im=>{if(im&&im.src.startsWith('blob:'))URL.revokeObjectURL(im.src)})}
  x.restore();
  x.textAlign='center';x.font=`600 26px ${SANS}`;x.fillStyle='rgba(255,255,255,.55)';x.fillText('lionsdenscp.web.app',W/2,Math.min(CY+CH+95,H-60));
  cv._box={top:Math.max(0,CY-110),bot:Math.min(H,CY+CH+150)};cv._geo={CY,CH,CX,RCX,RCY,ROT,W};return cv;
}
/* 3:4 (X e guardar): recorta o cartão da versão 9:16 e centra-o num fundo 1080×1440 */
async function ppTo34(cv){const W=1080,H=1440,o=document.createElement('canvas');o.width=W;o.height=H;const x=o.getContext('2d');
  await hudBackground(x,W,H,{acc:'#1df2a0',left:'SCP // PASSAPORTE LEONINO',right:'LIONSDEN.SYS // PASSAPORTE',bgOnly:true});
  const {top,bot}=cv._box||{top:0,bot:cv.height};const h=bot-top,k=Math.min(1,(H-50)/h),dw=W*k,dh=h*k;
  const dx=(W-dw)/2,dy=(H-dh)/2;
  /* o passaporte continua para fora da margem esquerda: prolonga a página esquerda até ao bordo */
  if(dx>0&&cv._geo){const G=cv._geo;x.save();x.beginPath();x.rect(0,0,dx+6,H);x.clip();x.translate(dx,dy);x.scale(k,k);x.translate(0,-top);
    x.translate(G.RCX,G.RCY);x.rotate(G.ROT);x.translate(-G.RCX,-G.RCY);ppCover(x,-520,G.CY-22,G.W-10+520,G.CH+44);ppLeftPage(x,-500,G.CY-4,G.CX+500,G.CH+8,null,null,true);x.restore()}
  x.drawImage(cv,0,top,W,h,dx,dy,dw,dh);
  return o}
async function ppStory(mid,mode){
  if(mode==='share')mode='ig';
  toast('<b>A preparar a imagem…</b>','',1200);
  let cv=await ppStoryCanvas(mid,mode==='ig'?1920:1720,mode!=='ig');if(!cv)return;if(mode!=='ig')cv=await ppTo34(cv);
  const f=IDX.fx.find(z=>String(z.id)===String(mid));const name=`passaporte-${(f?.home?.name||'')}-${(f?.away?.name||'')}.png`.toLowerCase().replace(/[^a-z0-9.\-]+/g,'-');
  const tweet=`Eu estive lá! 🦁🟢\n\n📲 O teu passaporte em ${APP_URL}`;
  if(mode==='x')copyText(tweet);else if(mode==='ig')copyText(APP_URL);
  cv.toBlob(b=>deliverShare(mode,b,{name,tweet,title:'O meu passaporte leonino'}),'image/png');
  track('share_passport',{destino:mode});
}
/* ===== Parte 8b: estatísticas de utilização (Google Analytics 4) =====
   Só carrega depois de o utilizador aceitar (RGPD / CNPD). Sem consentimento não é enviado nada.
   Páginas da app → page_view com caminho virtual /a/<rota>; ações-chave → eventos. */
const GA_ID='G-6JDXD34N64';
let GA_ON=false;
const gaConsent=()=>LS.get('consent',null); // 'yes' | 'no' | null
function gaLoad(){
  if(GA_ON||gaConsent()!=='yes')return;GA_ON=true;
  window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};
  gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  gtag('js',new Date());
  gtag('config',GA_ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
  gtag('set','user_properties',{display_mode:isStandaloneGA()?'app':'browser'});
  const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID;document.head.appendChild(s);
  gaPage();
}
const isStandaloneGA=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const GA_TITLES={inicio:'Início',jogos:'Jogos',jogo:'Jogo',clube:'Plantel',jogador:'Jogador',classificacao:'Classificação',noticias:'Notícias',stats:'Stats',fan:'Fan Zone',
  mercado:'Mercado',modalidades:'Modalidades',estadio:'Estádio',tv:'TV',fontes:'Fontes',definicoes:'Definições',treinador:'Treinador'};
let GA_LAST='';
function gaPage(){
  if(!GA_ON)return;const r=location.hash.replace(/^#\/?/,'')||'inicio';if(r===GA_LAST)return;GA_LAST=r;
  const name=r.split('/')[0];let title=GA_TITLES[name]||name;
  try{if(name==='jogo'){const f=IDX.fx.find(x=>String(x.id)===r.split('/')[1]);if(f)title=`Jogo · ${f.home.name} vs ${f.away.name}`}
      if(name==='jogador'){const p=IDX.pByFid[r.split('/')[1]];if(p)title=`Jogador · ${p.name}`}}catch(e){}
  gtag('event','page_view',{page_location:location.origin+'/a/'+r,page_title:title+" · Lion's Den"});
}
function track(ev,params){if(GA_ON)try{gtag('event',ev,params||{})}catch(e){}}
window.addEventListener('hashchange',()=>setTimeout(gaPage,50));

// ações-chave: envolve as funções existentes sem lhes mexer
function gaWrap(name,fn){const o=window[name];if(typeof o!=='function'||o._ga)return;const w=function(...a){try{fn(...a)}catch(e){}return o.apply(this,a)};w._ga=1;window[name]=w}
gaWrap('savePred',id=>track('prediction',{match_id:String(id)}));
gaWrap('tcExport',(fid,mode)=>track('trading_card_export',{card:fid==='fan'?'adepto':(IDX.pByFid[String(fid)]?.name||String(fid)),mode,side:typeof TC_SIDE!=='undefined'?TC_SIDE:''}));
gaWrap('exportXI',mode=>track('onze_export',{mode:mode||'ig',destino:{x:'X',ig:'Instagram',save:'Telemóvel'}[mode]||mode}));
gaWrap('wallSave',()=>track('wallpaper_save'));
gaWrap('fbGoogle',()=>track('login',{method:'google'}));
gaWrap('fbEmail',mode=>track(mode==='criar'?'sign_up':'login',{method:'email'}));
gaWrap('installApp',()=>track('install_click',{native_prompt:typeof INSTALL_EVT!=='undefined'&&!!INSTALL_EVT}));
gaWrap('shareNews',()=>track('share',{content_type:'news'}));
gaWrap('openPalette',()=>track('search_open'));
window.addEventListener('appinstalled',()=>track('app_installed'));
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href^="http"]');if(!a||a.host===location.host)return;track('click_outbound',{link_domain:a.host,link_url:a.href.slice(0,100)})},true);

// aviso de consentimento: aparece uma vez, alguns segundos depois de a app abrir
function consentSet(v){LS.set('consent',v);$('#consentBar')?.remove();if(v==='yes')gaLoad();else{GA_ON=false;
  // apaga os cookies do Analytics se existirem
  document.cookie.split(';').map(c=>c.trim().split('=')[0]).filter(n=>/^_ga/.test(n)).forEach(n=>{document.cookie=`${n}=; Max-Age=0; path=/; domain=.${location.hostname}`;document.cookie=`${n}=; Max-Age=0; path=/`})}
  if(location.hash.startsWith('#/definicoes'))render()}
function consentBar(){if(gaConsent()||$('#consentBar'))return;const d=document.createElement('div');d.id='consentBar';d.className='consent-bar';
  d.innerHTML=`<div><b>${fi('stats')}<span>Ajuda-nos a melhorar a app</span></b><small>Estatísticas de utilização anónimas (Google Analytics): que páginas são vistas e de onde vêm as visitas. Sem publicidade. Podes mudar nas Definições.</small></div>
   <div class="consent-btns"><button class="btn ghost sm" onclick="consentSet('no')">Recusar</button><button class="btn sm" onclick="consentSet('yes')">Aceitar</button></div>`;
  document.body.appendChild(d)}
if(gaConsent()==='yes')setTimeout(gaLoad,1200);else if(!gaConsent())setTimeout(consentBar,4000);
/* ---- O Meu Bilhete: bilhetes (PDF) e Gamebox, guardados só neste dispositivo ---- */
const VEND='/next/vendor/';
const loadScript=src=>new Promise((res,rej)=>{if(document.querySelector(`script[data-v="${src}"]`))return res();const s=document.createElement('script');s.src=VEND+src;s.dataset.v=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)});
let PDFJS=null;
async function pdfjs(){if(PDFJS)return PDFJS;PDFJS=await import(VEND+'pdf-4.10.38.min.js');PDFJS.GlobalWorkerOptions.workerSrc=VEND+'pdf-4.10.38.worker.min.js';return PDFJS}
const TK_KEY='bilhetes',GB_KEY='gamebox';
const tkAll=()=>LS.get(TK_KEY,[])||[];
const tkSave=l=>LS.set(TK_KEY,l);
const LEAGUE_ID={liga:61,champions:42,'taca-liga':187,'taca-portugal':186,europa:73};
/* cores inspiradas nos bilhetes oficiais de cada competição */
const TK_THEME={
  champions:{a:'#000362',b:'#000ccc',c:'#0127ff',n:'UEFA Champions League'},
  liga:{a:'#00163d',b:'#00235a',c:'#2a5cb8',n:'Liga Portugal Betclic'},
  'taca-liga':{a:'#06205c',b:'#0a4fb8',c:'#33c3ff',n:'Allianz Cup'},
  'taca-portugal':{a:'#00693e',b:'#c8102e',c:'#ff5a6a',n:'Taça de Portugal'},
  supertaca:{a:'#0b2a1c',b:'#0f5132',c:'#e2b33c',n:'Supertaça'},
  europa:{a:'#2a1300',b:'#8a4300',c:'#ff8a00',n:'UEFA Europa League'},
  '':{a:'#04291a',b:'#0b6b3e',c:'#3ddc84',n:'Sporting CP'}};
const tkComp=n=>{const k=compKey(n);return k==='primeira-liga'?'liga':(k||'')};
const GB_TH={a:'#03341f',b:'#0d6b3c',c:'#3ddc84'};
const MES={jan:0,fev:1,feb:1,mar:2,abr:3,apr:3,mai:4,may:4,jun:5,jul:6,ago:7,aug:7,set:8,sep:8,out:9,oct:9,nov:10,dez:11,dec:11};

/* ---------- leitura ---------- */
async function readQR(canvas){
  try{if('BarcodeDetector' in window){const d=new BarcodeDetector({formats:['qr_code']});const r=await d.detect(canvas);if(r[0]?.rawValue)return r[0].rawValue}}catch{}
  await loadScript('jsqr-1.4.0.min.js');const x=canvas.getContext('2d');const im=x.getImageData(0,0,canvas.width,canvas.height);
  const q=window.jsQR(im.data,im.width,im.height,{inversionAttempts:'attemptBoth'});return q?.data||null;
}
function qrSVG(text,size=240){
  if(!window.qrcode||!text)return '';const q=window.qrcode(0,'M');q.addData(String(text));q.make();const n=q.getModuleCount(),c=size/(n+8);let d='';
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))d+=`M${((k+4)*c).toFixed(2)} ${((r+4)*c).toFixed(2)}h${c.toFixed(2)}v${c.toFixed(2)}h-${c.toFixed(2)}z`;
  return `<svg viewBox="0 0 ${size} ${size}" width="100%" height="100%" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
/* OCR (só quando o PDF não tem texto) — Tesseract alojado na própria app */
let OCRW=null,OCRP=null;
async function ocrWords(canvas,onp){
  await loadScript('ocr/tesseract-5.min.js');OCRP=onp;
  if(!OCRW)OCRW=await window.Tesseract.createWorker('por',1,{workerPath:VEND+'ocr/worker.min.js',corePath:VEND+'ocr/tesseract-core-lstm.wasm.js',langPath:VEND+'ocr',gzip:true,logger:m=>m.status==='recognizing text'&&OCRP?.(m.progress)});
  const {data}=await OCRW.recognize(canvas);
  return (data.words||[]).map(w=>({s:w.text,x0:w.bbox.x0,y0:w.bbox.y0,x1:w.bbox.x1,y1:w.bbox.y1}));
}
const LBL={porta:/^PORTA$/,piso:/^PISO$/,sector:/^SE[CT]{1,2}OR$/,fila:/^FILA$/,lugar:/^LUGAR$/};
const isLbl=s=>Object.values(LBL).some(r=>r.test(s.toUpperCase().replace(/[^A-Z]/g,'')));
/* parser posicional: o valor está à direita do rótulo ou por baixo dele */
function parseWords(words){
  const W=words.filter(w=>w.s&&w.s.trim()).map(w=>({...w,s:w.s.trim(),u:w.s.trim().toUpperCase().replace(/[^A-Z0-9]/g,'')}));
  const t={};
  for(const [k,re] of Object.entries(LBL)){
    const L=W.find(w=>re.test(w.u.replace(/[^A-Z]/g,'')));if(!L)continue;
    const h=Math.max(4,L.y1-L.y0),cx=(L.x0+L.x1)/2,cy=(L.y0+L.y1)/2;
    const ok=w=>w!==L&&w.u&&!isLbl(w.u)&&/^[A-Z]{0,2}\d{1,4}[A-Z]?$/.test(w.u);
    const right=W.filter(w=>ok(w)&&w.x0>=L.x1-2&&Math.abs((w.y0+w.y1)/2-cy)<h*.6&&w.x0-L.x1<h*4).sort((a,b)=>a.x0-b.x0)[0];
    const below=W.filter(w=>ok(w)&&w.y0>L.y0+h*.5&&w.y0<L.y1+h*4&&Math.abs((w.x0+w.x1)/2-cx)<Math.max(L.x1-L.x0,h*2)).sort((a,b)=>a.y0-b.y0)[0];
    const v=right||below;if(v)t[k]=v.u;
  }
  return t;
}
function parseText(T){
  T=T.replace(/\s+/g,' ');const g=re=>(T.match(re)||[])[1]||'';const t={};
  t.gates=g(/ABERTURA DE PORTAS\s*:?\s*(\d\s?H\s?\d{0,2})\s*ANTES/i).replace(/\s/g,'').toUpperCase();
  t.num=g(/\b(\d{13,20})\b/);t.season=g(/[ÉE]POCA\s*(\d{4}\s?\/\s?\d{2,4})/i).replace(/\s/g,'');
  const dm=T.match(/(\d{1,2})\s?[-\/.]\s?([a-zç]{3})[a-z]*\s?[-\/.]\s?(\d{4})\D{0,6}(\d{1,2})[:hH.](\d{2})/i)||T.match(/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})\D{0,6}(\d{1,2})[:hH.](\d{2})/);
  if(dm){const mo=isNaN(+dm[2])?MES[dm[2].toLowerCase()]:(+dm[2]-1);if(mo!=null)t.ts=Math.round(new Date(+dm[3],mo,+dm[1],+dm[4],+dm[5]).getTime()/1000)}
  const n=norm(T);t.comp=/uefa|champions|#ucl/.test(n)?'champions':/allianz|campeao de inverno|taca da liga/.test(n)?'taca-liga':/taca de portugal/.test(n)?'taca-portugal':/supertaca/.test(n)?'supertaca':/europa league/.test(n)?'europa':/betclic|liga portugal/.test(n)?'liga':'';
  const seq=T.match(/PORTA\s*(\w+)\s*PISO\s*(\w+)\s*SE[CT]{1,2}OR\s*(\w+)\s*FILA\s*(\w+)\s*LUGAR\s*(\w+)/i);
  if(seq&&/\d/.test(seq[1]))Object.assign(t,{porta:seq[1],piso:seq[2],sector:seq[3],fila:seq[4],lugar:seq[5]});
  return t;
}
/* encontra o jogo: pela data e/ou pelo nome do adversário no texto */
function tkMatchFixture(t,T){
  const n=' '+norm(T||'')+' ';const opp=f=>isHome(f)?f.away:f.home;
  const sameDay=f=>t.ts&&new Date(f.date*1000).toDateString()===new Date(t.ts*1000).toDateString();
  const nameHit=f=>{const toks=norm(opp(f)?.name||'').split(/\s+/).filter(w=>w.length>=4&&!/^(club|clube|futebol|sport|sporting|united|city)$/.test(w));return toks.some(w=>n.includes(' '+w))};
  return IDX.fx.find(f=>sameDay(f))||IDX.fx.filter(nameHit).sort((a,b)=>Math.abs(a.date*1000-Date.now())-Math.abs(b.date*1000-Date.now()))[0]||null;
}
async function renderPage(page,scale){const vp=page.getViewport({scale});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await page.render({canvasContext:x,viewport:vp}).promise;return c}
async function readPDF(file,onp){
  const lib=await pdfjs();const doc=await lib.getDocument({data:await file.arrayBuffer()}).promise;const page=await doc.getPage(1);
  const H=page.getViewport({scale:1}).height;
  const tc=await page.getTextContent();
  let words=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>{const h=Math.abs(i.transform[3])||i.height||8;const x=i.transform[4],y=H-i.transform[5];return {s:i.str,x0:x,x1:x+(i.width||h*i.str.length*.55),y0:y-h,y1:y}});
  const c=await renderPage(page,3);
  let code=await readQR(c);
  if(!code){const h=document.createElement('canvas');h.width=c.width;h.height=Math.round(c.height*.45);h.getContext('2d').drawImage(c,0,0);code=await readQR(h)}
  const txt=words.map(w=>w.s).join(' ');
  if(!/(PORTA|FILA|LUGAR)/i.test(txt)){onp?.(0);words=await ocrWords(await renderPage(page,2.4),onp)}
  return tkAnalyze(words,code);
}
/* texto + posições → dados do bilhete (PDF ou screenshot) */
function tkAnalyze(words,code){
  const splitW=[];words.forEach(w=>{const parts=w.s.split(/\s+/).filter(Boolean);if(parts.length<2){splitW.push(w);return}const per=(w.x1-w.x0)/w.s.length;let off=0;parts.forEach(p=>{const i=w.s.indexOf(p,off);splitW.push({s:p,x0:w.x0+i*per,x1:w.x0+(i+p.length)*per,y0:w.y0,y1:w.y1});off=i+p.length})});
  const T=words.map(w=>w.s).join(' ');
  const t={...parseText(T)};const pos=parseWords(splitW);for(const k in pos)if(!t[k]||!/\d/.test(t[k]))t[k]=pos[k];
  t.code=code;if(!t.num&&code&&/^\d{10,20}$/.test(code))t.num=code;
  t._T=T;return t;
}
async function imgCanvas(file,max=2200){const bmp=await createImageBitmap(file);const c=document.createElement('canvas');const k=Math.min(1,max/Math.max(bmp.width,bmp.height));c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);return c}
/* screenshot do bilhete: QR + leitura do texto da imagem */
async function readImageTicket(file,onp){const c=await imgCanvas(file);const code=await readQR(c);onp?.(0);const words=await ocrWords(c,onp);return tkAnalyze(words,code)}
async function readImageQR(file){const bmp=await createImageBitmap(file);const c=document.createElement('canvas');const k=Math.min(1,1600/Math.max(bmp.width,bmp.height));c.width=bmp.width*k;c.height=bmp.height*k;c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);return readQR(c)}

/* ---------- adicionar / editar ---------- */
let TK_DRAFT=null;
const tkMsg=(h,p)=>openSheet(`<div class="h2" style="margin-bottom:8px">${h}</div><p class="mut" style="margin:0 0 14px">${p}</p><button class="btn" style="width:100%" onclick="closeSheet()">OK</button>`);
async function tkAdd(input){
  const f=input.files?.[0];input.value='';if(!f)return;
  openSheet(`<div class="tk-load"><div class="tk-spin"></div><b>A ler o bilhete…</b><small id="tkProg">A procurar o QR Code e os dados do lugar</small></div>`);
  try{
    let t;if(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name))t=await readPDF(f,p=>{const e=$('#tkProg');if(e)e.textContent='A ler o texto do bilhete… '+Math.round(p*100)+'%'});else t=await readImageTicket(f,p=>{const e=$('#tkProg');if(e)e.textContent='A ler o texto do bilhete… '+Math.round(p*100)+'%'});
    if(!t.code){tkMsg('Não encontrei o QR Code','Experimenta o PDF original ou um screenshot onde o QR Code apareça inteiro e nítido.');return}
    const fx=tkMatchFixture(t,t._T);delete t._T;
    if(fx){t.fid=String(fx.id);t.ts=t.ts||fx.date;if(!t.comp)t.comp=tkComp(fx.competition?.name)}
    t.id='t'+Date.now();t.added=Date.now();tkForm(t,true);
  }catch(e){console.error(e);tkMsg('Não foi possível ler este ficheiro','Usa o PDF ou um screenshot do bilhete.')}
}
function tkFixtureOpts(sel){const now=Date.now()/1000;
  return IDX.fx.filter(f=>Math.abs(f.date-now)<240*86400).map(f=>`<option value="${f.id}" ${String(f.id)===String(sel)?'selected':''}>${new Date(f.date*1000).toLocaleDateString('pt-PT',{day:'2-digit',month:'2-digit'})} · ${esc(f.home.name)} x ${esc(f.away.name)}</option>`).join('')}
function tkForm(t,isNew){TK_DRAFT=t;const PH=randPH();const v=(k,l)=>`<label class="gb-f"><span>${l}</span><input class="inp" id="tf_${k}" value="${esc(t[k]||'')}" placeholder="${esc(PH[k])}" autocapitalize="characters"></label>`;
  openSheet(`<div class="kick">${isNew?'Bilhete lido':'Editar bilhete'}</div><div class="h2" style="margin:6px 0 4px">Confirma os dados</div><p class="mut" style="margin:0 0 12px;font-size:13px">Corrige o que for preciso. QR Code ${t.code?'lido ✔':'não lido'}.</p>
   <label class="gb-f"><span>Jogo</span><select class="inp" id="tf_fid"><option value="">— escolhe o jogo —</option>${tkFixtureOpts(t.fid)}</select></label>
   <div class="grid3">${v('porta','Porta')}${v('piso','Piso')}${v('sector','Setor')}</div><div class="grid3">${v('fila','Fila')}${v('lugar','Lugar')}${v('gates','Portas abrem')}</div>
   <button class="btn" style="width:100%;margin-top:8px" onclick="tkCommit(${isNew?1:0})">${isNew?'Guardar na carteira':'Guardar alterações'}</button>`)}
function tkCommit(isNew){const t={...TK_DRAFT};['porta','piso','sector','fila','lugar','gates'].forEach(k=>t[k]=($('#tf_'+k)?.value||'').trim().toUpperCase());
  const fid=$('#tf_fid')?.value||'';if(fid){const fx=IDX.fx.find(f=>String(f.id)===fid);t.fid=fid;if(fx){t.ts=fx.date;t.comp=tkComp(fx.competition?.name)||t.comp||''}}
  const l=tkAll().filter(x=>x.id!==t.id&&x.code!==t.code);l.push(t);tkSave(l);TK_DRAFT=null;closeSheet();vibrate(25);
  if(isNew){toast('<b>Bilhete adicionado à carteira</b>');location.hash='#/bilhete/'+t.id}else render(true)}
function tkEdit(id){const t=tkAll().find(x=>x.id===id);if(t)tkForm(t,false)}
function tkRemove(id){tkSave(tkAll().filter(t=>t.id!==id));closeSheet();location.hash='#/bilhete';toast('<b>Bilhete apagado</b>')}
function tkAskDel(id){openSheet(`<div class="h2" style="margin-bottom:8px">Apagar este bilhete?</div><p class="mut" style="margin:0 0 14px">Sai deste telemóvel. O bilhete original continua no teu email.</p><div class="grid2"><button class="btn ghost" onclick="closeSheet()">Cancelar</button><button class="btn" style="background:#ff5d6c;color:#fff" onclick="tkRemove('${id}')">Apagar</button></div>`)}

/* ---------- apresentação ---------- */
const dayStart=()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()};
function tkView(t){const fx=t.fid?IDX.fx.find(f=>String(f.id)===t.fid):null;
  const comp=(fx?tkComp(fx.competition?.name):'')||t.comp||'';const th=TK_THEME[comp]||TK_THEME[''];
  const home=fx?.home||{name:t.home||'Sporting CP'},away=fx?.away||{name:t.away||'Adversário'};const ts=fx?.date||t.ts;
  const vn=fx?(isHome(fx)?'Estádio José Alvalade':(fx.venue?.name||'')):'Estádio José Alvalade';
  return {t,fx,comp,th,home,away,ts,venue:vn.replace(/^Est[aá]dio\s+/i,'').replace(/^Jose Alvalade$/,'José Alvalade'),past:ts?ts*1000<dayStart():false}}
const tkStyle=th=>`--a:${th.a};--b:${th.b};--c:${th.c}`;
const COMP_LOGO={liga:'liga-betclic.png',champions:'champions.png','taca-liga':'taca-liga.png','taca-portugal':'taca-portugal.png'};
function leagueLogo(comp){const f=COMP_LOGO[comp];return f?`<span class="tk-lg"><img src="../assets/comps/${f}" alt=""></span>`:`<span class="tk-lg scp"><img src="${NB}logo.svg" alt=""></span>`}
const tkWhen=ts=>{if(!ts)return['',''];const d=new Date(ts*1000);return[d.toLocaleDateString('pt-PT',{weekday:'short',day:'numeric',month:'short'}).replace(/\./g,''),d.toLocaleTimeString('pt-PT',{hour:'2-digit',minute:'2-digit'})]};
/* passe ao estilo Apple Wallet */
function tkPass(v,{full=false,i=0}={}){const {t,th,home,away,ts,comp}=v;const [d,h]=tkWhen(ts);
  const f=(k,val)=>`<div class="wp-f"><small>${k}</small><b>${esc(val||'—')}</b></div>`;
  return `<div class="wp ${full?'full':''} ${v.past?'past':''}" style="${tkStyle(th)};--i:${i}${full?';view-transition-name:tkc':''}">
   <div class="wp-sheen"></div>
   <div class="wp-hd">${leagueLogo(comp)}<div class="wp-cn"><small>${esc(th.n)}</small><b>${esc(t.season?'Época '+t.season:(v.venue?'Estádio '+v.venue:''))}</b></div><div class="wp-dt"><small>${esc(d)}</small><b>${esc(h)}</b></div></div>
   <div class="wp-vs"><div class="wp-tm">${crest(home,'xl')}<b>${esc(home.name||'')}</b></div><span class="wp-x">×</span><div class="wp-tm">${crest(away,'xl')}<b>${esc(away.name||'')}</b></div></div>
   <div class="wp-row">${f('Porta',t.porta)}${f('Setor',t.sector)}${f('Fila',t.fila)}${f('Lugar',t.lugar)}</div>
   ${full?`<div class="wp-row sm">${f('Piso',t.piso)}${f('Portas abrem',t.gates?t.gates.replace('H',' h ').trim()+' antes':'')}${f('Estádio',v.venue)}</div>
   <div class="wp-cut"></div>
   <div class="wp-qr" onclick="tkGate('${t.id}')"><div class="wp-qri">${qrSVG(t.code,260)}</div><div class="wp-num">${esc(t.num||'')}</div></div>`:''}
  </div>`}
/* ecrã de entrada */
let WAKE=null;
async function tkGate(id){await loadScript('qrcode-gen-2.0.4.min.js');const gb=id==='gb';const t=gb?gbGet():tkAll().find(x=>x.id===id);if(!t?.code)return;
  const v=gb?null:tkView(t);const th=gb?GB_TH:v.th;const w=document.createElement('div');w.className='tk-gate';w.setAttribute('style',tkStyle(th));
  const seat=gb?[['Sec.',t.sector],['Fila',t.fila],['Lug.',t.lugar],['Porta',t.porta]]:[['Porta',t.porta],['Setor',t.sector],['Fila',t.fila],['Lugar',t.lugar]];
  w.innerHTML=`<button class="tk-gx" aria-label="Fechar" onclick="tkGateClose()">${fi('cross-small')}</button>
   <div class="tk-gh">${gb?`<span class="tk-lg scp"><img src="${NB}logo.svg" alt=""></span><div><small>Sporting Clube de Portugal</small><b>Cartão Digital · Gamebox</b></div>`:`${leagueLogo(v.comp)}<div><small>${esc(v.th.n)}</small><b>${esc(v.home.name)} × ${esc(v.away.name)}</b></div>`}</div>
   <div class="tk-gq"><div>${qrSVG(t.code,400)}</div><span>${esc(t.num||'')}</span></div>
   <div class="tk-gs">${seat.map(([k,x])=>`<div><small>${k}</small><b>${esc(x||'—')}</b></div>`).join('')}</div>
   ${gb&&t.nome?`<div class="tk-gn">${esc(t.nome)}${t.socio?' · Sócio n.º '+esc(t.socio):''}</div>`:''}<div class="tk-gt">Aumenta o brilho e aproxima o QR Code do leitor</div>`;
  document.body.appendChild(w);try{WAKE=await navigator.wakeLock?.request('screen')}catch{}vibrate(15)}
function tkGateClose(){const g=document.querySelector('.tk-gate');if(g){g.classList.add('out');setTimeout(()=>g.remove(),220)}try{WAKE?.release()}catch{}WAKE=null}
/* ---------- datas: guardadas em ISO (AAAA-MM-DD), mostradas em DD/MM/AAAA ---------- */
function toISO(str){if(!str)return '';str=String(str).trim();let m;
  if(m=str.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;
  if(m=str.match(/(\d{1,2})\s?[-\/.]\s?(\d{1,2})\s?[-\/.]\s?(\d{4})/))return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  if(m=str.match(/(\d{1,2})\s?(?:de\s)?([a-zç]{3})[a-zç]*\.?\s?(?:de\s)?(\d{4})/i)){const mo=MES[m[2].toLowerCase()];if(mo!=null)return `${m[3]}-${String(mo+1).padStart(2,'0')}-${m[1].padStart(2,'0')}`}
  return ''}
const fmtDate=iso=>{const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?`${m[3]}/${m[2]}/${m[1]}`:(iso||'')};
/* calendário da app */
let DP={};
function dpOpen(id){const cur=$('#'+id)?.value||'';const d=cur?new Date(cur+'T12:00'):new Date();DP={id,y:d.getFullYear(),m:d.getMonth(),mode:'d'};dpDraw()}
function dpDraw(){const box=$('#dp_'+DP.id);if(!box)return;const sel=$('#'+DP.id).value;const {y,m}=DP;
  if(DP.mode==='y'){const now=new Date().getFullYear();let h='';for(let k=now;k>=1940;k--)h+=`<button class="${k===y?'on':''}" onclick="DP.y=${k};DP.mode='d';dpDraw()">${k}</button>`;
    box.innerHTML=`<div class="dp-hd"><b>Escolhe o ano</b></div><div class="dp-years">${h}</div>`;box.querySelector('.dp-years .on')?.scrollIntoView({block:'center'});return}
  const first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate();let cells='';for(let i=0;i<first;i++)cells+='<span></span>';
  for(let d=1;d<=days;d++){const iso=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;cells+=`<button class="${iso===sel?'on':''}" onclick="dpSet('${iso}')">${d}</button>`}
  box.innerHTML=`<div class="dp-hd"><button onclick="DP.m--;if(DP.m<0){DP.m=11;DP.y--}dpDraw()" aria-label="Mês anterior">${fi('angle-small-left')}</button><button class="dp-t" onclick="DP.mode='y';dpDraw()">${MONTHS_L[m]} ${y}</button><button onclick="DP.m++;if(DP.m>11){DP.m=0;DP.y++}dpDraw()" aria-label="Mês seguinte">${fi('angle-small-right')}</button></div>
   <div class="dp-wd">${['S','T','Q','Q','S','S','D'].map(x=>`<span>${x}</span>`).join('')}</div><div class="dp-g">${cells}</div>`}
function dpSet(iso){$('#'+DP.id).value=iso;$('#'+DP.id+'_v').textContent=fmtDate(iso);$('#'+DP.id+'_v').classList.remove('dp-ph');const b=$('#dp_'+DP.id);if(b)b.innerHTML='';vibrate(8)}
function dpToggle(id){const b=$('#dp_'+id);if(b&&b.innerHTML){b.innerHTML='';return}dpOpen(id)}
const dateField=(id,label,val,ph)=>`<div class="gb-f"><span>${label}</span><input type="hidden" id="${id}" value="${esc(val||'')}"><button type="button" class="inp dp-btn" onclick="dpToggle('${id}')"><em id="${id}_v" class="${val?'':'dp-ph'}">${val?fmtDate(val):ph}</em>${fi('calendar')}</button><div class="dp" id="dp_${id}"></div></div>`;
/* placeholders aleatórios (só exemplos, nunca dados reais) */
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const rPick=l=>l[rnd(0,l.length-1)];
function randPH(){const y=rnd(1975,2024);return {nome:rPick(['Ana','João','Rita','Miguel','Inês','Pedro','Sofia','Tiago','Marta','Rui'])+' '+rPick(['Silva','Santos','Ferreira','Costa','Oliveira','Martins','Sousa','Lopes']),
  socio:`${rnd(1,199)}.${String(rnd(0,999)).padStart(3,'0')}-${rnd(0,9)}`,desde:`${String(rnd(1,28)).padStart(2,'0')}/${String(rnd(1,12)).padStart(2,'0')}/${y}`,
  num:String(rnd(1e12,9.9e12)),sector:rPick(['A','B','C','D'])+rnd(1,24),fila:String(rnd(1,40)),lugar:String(rnd(1,45)),porta:String(rnd(1,12)),piso:String(rnd(0,4)),gates:rPick(['1H30','2H'])}}
/* Gamebox: leitura inteligente do Cartão Digital (screenshot ou PDF) */
const gbGet=()=>LS.get(GB_KEY,null);
function lineGroups(W){const ws=[...W].sort((a,b)=>a.y0-b.y0);const L=[];ws.forEach(w=>{const h=w.y1-w.y0;const l=L.find(l=>Math.abs(l.cy-(w.y0+w.y1)/2)<h*.55);if(l){l.w.push(w)}else L.push({cy:(w.y0+w.y1)/2,w:[w]})});L.forEach(l=>l.w.sort((a,b)=>a.x0-b.x0));return L.sort((a,b)=>a.cy-b.cy)}
function valueBelow(W,L,labels){const h=L.y1-L.y0;const row=W.filter(w=>labels.includes(w)&&w!==L&&!(L.u==='sec'&&/^(fila|lug)$/.test(w.u))&&Math.abs((w.y0+w.y1)/2-(L.y0+L.y1)/2)<h*.6&&w.x0>L.x1).sort((a,b)=>a.x0-b.x0)[0];
  const xmax=row?row.x0-h*.5:1e9;const c=W.filter(w=>!labels.includes(w)&&w.y0>L.y1-h*.2&&w.y0<L.y1+h*3.5&&w.x0>=L.x0-h*1.2&&w.x0<xmax);if(!c.length)return '';
  const y=Math.min(...c.map(w=>w.y0));return c.filter(w=>w.y0<y+h*.8).sort((a,b)=>a.x0-b.x0).map(w=>w.s).join(' ')}
function gbAnalyze(words,code){
  const W=words.filter(w=>w.s&&w.s.trim()).map(w=>({...w,s:w.s.trim(),u:norm(w.s).replace(/[^a-z]/g,'')}));const T=W.map(w=>w.s).join(' ');
  const find=re=>W.find(w=>re.test(w.u));const lab={nome:find(/^nome$/),socio:find(/^socio$/),desde:find(/^desde$/),sec:find(/^sec$/),porta:find(/^porta$/)};
  const labels=W.filter(w=>/^(nome|socio|numero|desde|sec|fila|lug|porta)$/.test(w.u));const g={code};
  const v=k=>lab[k]?valueBelow(W,lab[k],labels):'';
  g.nome=v('nome').replace(/[^A-Za-zÀ-ÿ' -]/g,'').replace(/\s+/g,' ').trim();
  g.socio=(v('socio').match(/\d{1,3}[.,]?\d{3}\s?-\s?\d/)||T.match(/\b\d{1,3}\.\d{3}\s?-\s?\d\b/)||[''])[0].replace(/\s/g,'').replace(',','.');
  g.desde=toISO(v('desde'))||toISO((T.match(/\d{1,2}[-\/.]\d{1,2}[-\/.]\d{4}/)||[''])[0]);
  const sfl=(v('sec')||(T.match(/([A-Z]{1,2}\d{1,2})\s*[|Il]?\s*(\d{1,3})\s*[|Il]?\s*(\d{1,3})/)||[''])[0]).split(/[\s|]+/).map(x=>x.replace(/[^A-Za-z0-9]/g,'')).filter(Boolean);
  [g.sector,g.fila,g.lugar]=[sfl[0]||'',sfl[1]||'',sfl[2]||''];g.sector=g.sector.toUpperCase();
  g.porta=(v('porta').match(/\d{1,3}/)||[''])[0];
  g.num=(T.match(/\b\d{10,20}\b/)||[''])[0]||(code&&/^\d{8,20}$/.test(code)?code:'');
  return g}
async function gbRead(file,onp){let c;if(/pdf/i.test(file.type)||/\.pdf$/i.test(file.name)){const lib=await pdfjs();const doc=await lib.getDocument({data:await file.arrayBuffer()}).promise;c=await renderPage(await doc.getPage(1),3)}else c=await imgCanvas(file);
  const code=await readQR(c);onp?.(0);const words=await ocrWords(c,onp);return gbAnalyze(words,code)}
function gbForm(pre){const g={...(gbGet()||{}),...(pre||{})};const ph=randPH();GB_CODE=pre?.code||null;
  const f=(k,l)=>`<label class="gb-f"><span>${l}</span><input class="inp" id="gb_${k}" value="${esc(g[k]||'')}" placeholder="${esc(ph[k])}"></label>`;
  openSheet(`<div class="kick">Gamebox</div><div class="h2" style="margin:6px 0 10px">Cartão Digital</div>
   <label class="tk-add" style="margin:0 0 12px">${fi('qrcode')}<div><b>${g.code?'Ler outro Cartão Digital':'Ler o Cartão Digital'}</b><small>Screenshot ou PDF do cartão: a app lê o QR Code e os dados.</small></div><input type="file" accept="image/*,application/pdf" hidden onchange="gbQR(this)"></label>
   <div class="mut" id="gbQ" style="font-size:12px;margin:-4px 0 12px">${g.code?'QR Code guardado ✔ · confirma os dados':'Ou preenche à mão e lê só o QR Code.'}</div>
   ${f('nome','Nome')}${f('socio','Sócio número')}${dateField('gb_desde','Sócio desde',toISO(g.desde),ph.desde)}${f('num','Número por baixo do QR Code')}
   <div class="grid2">${f('sector','Setor')}${f('fila','Fila')}</div><div class="grid2">${f('lugar','Lugar')}${f('porta','Porta')}</div>
   <button class="btn" id="gbSaveBtn" style="width:100%;margin-top:12px" onclick="gbSave()">Guardar</button>${gbGet()?.code?`<button class="link" style="margin-top:12px;color:#ff6b7a" onclick="LS.set('${GB_KEY}',null);closeSheet();render(true)">Apagar Gamebox</button>`:''}`)}
let GB_CODE=null;
async function gbQR(input){const f=input.files?.[0];input.value='';if(!f)return;const q=$('#gbQ');q.textContent='A ler o cartão…';
  try{const g=await gbRead(f,p=>{const e=$('#gbQ');if(e)e.textContent='A ler os dados do cartão… '+Math.round(p*100)+'%'});
    if(!g.code){$('#gbQ').textContent='Não encontrei o QR Code. Usa um screenshot com o QR inteiro e nítido.';return}
    const cur={};['nome','socio','num','sector','fila','lugar','porta'].forEach(k=>{const v=($('#gb_'+k)?.value||'').trim();if(v)cur[k]=v});const d=$('#gb_desde')?.value;if(d)cur.desde=d;
    const merged={...cur};for(const k in g)if(g[k])merged[k]=g[k];gbForm(merged);GB_CODE=g.code;
    const n=['nome','socio','desde','sector','fila','lugar','porta'].filter(k=>g[k]).length;$('#gbQ').textContent=`QR Code lido ✔ · ${n} de 7 campos preenchidos, confirma antes de guardar`;vibrate(15)
  }catch(e){console.error(e);$('#gbQ').textContent='Não foi possível ler este ficheiro.'}}
function gbSave(){const g=gbGet()||{};const o={...g};['num','nome','socio','sector','fila','lugar','porta'].forEach(k=>o[k]=($('#gb_'+k)?.value||'').trim());o.desde=$('#gb_desde')?.value||'';o.sector=o.sector.toUpperCase();if(GB_CODE)o.code=GB_CODE;
  if(!o.code){$('#gbQ').textContent='Falta o QR Code do cartão.';return}LS.set(GB_KEY,o);GB_CODE=null;closeSheet();vibrate(20);toast('<b>Gamebox guardado</b>');render(true)}
function gbCard(g){return `<div class="gb"><i class="gb-wm" aria-hidden="true"></i><div class="wp-sheen"></div><div class="gb-top"><img src="${NB}logo.svg" alt=""><div><small>Sporting Clube de Portugal</small><b>Cartão Digital</b></div><span class="gb-tag">GAMEBOX</span></div>
  <div class="gb-qr" onclick="tkGate('gb')">${qrSVG(g.code,220)}${g.num?`<span>${esc(g.num)}</span>`:''}</div>
  <div class="gb-d"><div><small>Nome</small><b>${esc(g.nome||'—')}</b></div><div><small>Sócio n.º</small><b>${esc(g.socio||'—')}</b></div><div><small>Desde</small><b>${esc(fmtDate(toISO(g.desde)||g.desde)||'—')}</b></div></div>
  <div class="gb-s"><div><small>Sec.</small><b>${esc(g.sector||'—')}</b></div><div><small>Fila</small><b>${esc(g.fila||'—')}</b></div><div><small>Lug.</small><b>${esc(g.lugar||'—')}</b></div><div><small>Porta</small><b>${esc(g.porta||'—')}</b></div></div></div>`}
let TK_LASTK='';const tkAnim=k=>{const prev=TK_LASTK;TK_LASTK=k;if(k[0]==='d')return '';return prev!==k&&prev[0]!=='d'?'tk-in':''};
let TK_TAB=LS.get('tk.tab','gamebox'),TK_SUB='ativos';
function tkTab(x){TK_TAB=x;LS.set('tk.tab',x);render(true)}
function tkSub(x){TK_SUB=x;render(true)}
let TK_OPENED='';
function tkOpen(el,id){TK_OPENED=id;document.querySelectorAll('.wp').forEach(w=>{w.style.viewTransitionName='';w.classList.remove('tkc')});const w=el.querySelector('.wp');if(w){w.style.viewTransitionName='tkc';w.classList.add('tkc')}document.documentElement.classList.add('tk-vt');setTimeout(()=>document.documentElement.classList.remove('tk-vt'),700);vibrate(8);location.hash='#/bilhete/'+id}
route('bilhete',id=>{
  if(!window.qrcode){loadScript('qrcode-gen-2.0.4.min.js').then(()=>render(true))}
  const all=tkAll().map(tkView).sort((a,b)=>(a.ts||9e9)-(b.ts||9e9));
  if(id&&id!=='gb'){const v=all.find(x=>x.t.id===id);if(!v)return '<div class="panel empty">Bilhete não encontrado.</div>';
    TK_OPENED=id;return `<div class="${tkAnim('d'+id)}"><a class="link" href="#/bilhete">‹ Carteira</a><div class="wp-detail">${tkPass(v,{full:true})}</div>
     ${v.past?'<div class="tk-off">Bilhete inativo · o dia do jogo já passou</div>':`<button class="btn tk-go" onclick="tkGate('${v.t.id}')">${fi('qrcode')} Mostrar à entrada</button>`}
     <div class="grid3" style="margin-top:10px">${v.fx?`<a class="btn ghost" href="#/jogo/${v.fx.id}">Jogo</a>`:'<span></span>'}<button class="btn ghost" onclick="tkEdit('${v.t.id}')">Editar</button><button class="btn ghost" onclick="tkAskDel('${v.t.id}')">Apagar</button></div>
     <div class="mut" style="font-size:11px;margin-top:12px;text-align:center">Toca no QR Code para o mostrar em ecrã inteiro.</div></div>`}
  const act=all.filter(v=>!v.past),old=all.filter(v=>v.past).reverse(),gb=gbGet();
  const seg=(k,l)=>`<button class="${TK_TAB===k?'on':''}" onclick="tkTab('${k}')">${l}</button>`;
  const stack=list=>list.length?`<div class="wp-stack">${list.map((v,i)=>`<div class="wp-slot" style="--i:${i}" onclick="tkOpen(this,'${v.t.id}')">${tkPass(v,{i})}</div>`).join('')}</div>`:'';
  let body;
  if(TK_TAB==='gamebox'){
    body=gb?`${gbCard(gb)}<button class="btn tk-go" onclick="tkGate('gb')">${fi('qrcode')} Mostrar à entrada</button><button class="btn ghost" style="width:100%;margin-top:10px" onclick="gbForm()">Editar Gamebox</button>`
      :`<button class="tk-add" onclick="gbForm()">${fi('id-badge')}<div><b>Adicionar Gamebox</b><small>Cartão Digital de sócio com lugar anual: QR Code, setor, fila e lugar.</small></div></button>`;
  }else{
    const list=TK_SUB==='ativos'?act:old;
    body=`<div class="tk-chips"><button class="${TK_SUB==='ativos'?'on':''}" onclick="tkSub('ativos')">Ativos · ${act.length}</button><button class="${TK_SUB==='inativos'?'on':''}" onclick="tkSub('inativos')">Inativos · ${old.length}</button></div>
     ${stack(list)||`<div class="tk-empty">${fi('ticket')}<b>${TK_SUB==='ativos'?'Sem bilhetes ativos':'Sem bilhetes inativos'}</b><small>${TK_SUB==='ativos'?'Adiciona o PDF do teu próximo jogo.':'Os bilhetes passam para aqui depois do dia do jogo.'}</small></div>`}
     <label class="tk-add">${fi('square-plus')}<div><b>Adicionar bilhete</b><small>PDF ou screenshot do bilhete. A app lê o jogo, o lugar e o QR Code.</small></div><input type="file" accept="application/pdf,image/*" hidden onchange="tkAdd(this)"></label>`;
  }
  return `<div><div class="kick">Dia de jogo</div><div class="h1">O Meu Bilhete</div></div>
   <div class="tk-seg">${seg('gamebox','Gamebox')}${seg('bilhetes','Bilhetes')}</div><div class="${tkAnim('l'+TK_TAB+TK_SUB)}">${body}</div>
   <div class="mut" style="font-size:11px;margin-top:18px;line-height:1.5">Fica tudo guardado só neste telemóvel. Leva sempre o original: a entrada é validada pelo QR Code.</div>`;
});
addEventListener('hashchange',()=>{if(!location.hash.startsWith('#/bilhete'))TK_LASTK=''});
/* ---- arranque ---- */
function softRender(){if(document.querySelector('.sheet-wrap.open,.palette-wrap.open')||document.activeElement?.matches('input,select,textarea'))return;document.body.classList.add('no-anim');render(true);requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.remove('no-anim')))}
(async function boot(){
  if(LS.get('calm',false))document.body.classList.add('calm');
  // 1) cópia guardada → mostra já; 2) dados essenciais da rede; 3) restantes em segundo plano
  const CORE=['fixtures','standings','squad','news','manual','match-extra','team-stats','player-photos','venues','modalidades','youtube','match-media','fan-leaderboard'];
  const had=await loadCached();
  if(had<5)$('#view').innerHTML='<div class="skel" style="height:34px;width:60%"></div><div class="skel" style="height:250px;margin-top:20px;border-radius:22px"></div><div class="grid2" style="margin-top:12px"><div class="skel" style="height:90px"></div><div class="skel" style="height:90px"></div></div>';
  if(had>=5){updateLivePill();render();}
  if(had>=5){
    // já está no ecrã: vai buscar tudo em paralelo e só atualiza (sem piscar) se algo mudou
    const n=await loadAll(FILES);LAST_SCORES=snapshotScores();updateLivePill();if(n)softRender();
  }else{
    // primeira visita: na página inicial basta o essencial para o primeiro ecrã; o resto chega logo a seguir
    const home=!location.hash||/^#\/?(inicio)?$/.test(location.hash);
    const FIRST=home?['fixtures','standings','squad','manual','team-stats','player-photos','venues','mercado','fan-leaderboard']:CORE;
    await loadAll(FIRST);LAST_SCORES=snapshotScores();updateLivePill();render();
    const rest=()=>loadAll(FILES.filter(f=>!FIRST.includes(f))).then(n=>{if(n)softRender()});
    // deixa o browser pintar o primeiro ecrã antes de descarregar e processar o resto
    if(home)requestAnimationFrame(()=>setTimeout(rest,0));else rest();
  }
  if('serviceWorker' in navigator)setTimeout(()=>navigator.serviceWorker.register('/sw-v7.js',{scope:'/'}).catch(()=>{}),1500);
  POLL_T=setTimeout(poll,liveMatch()?45000:300000);setTimeout(livePoll,1500);
})();
