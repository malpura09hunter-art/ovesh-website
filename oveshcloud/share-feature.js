(()=>{'use strict';
const files=()=>Array.isArray(window.OVESH_STORAGE?.files)?window.OVESH_STORAGE.files:[];
const getFile=k=>files().find(f=>String(f.objectKey||f.id)===String(k));

function toast(msg){
 const t=document.getElementById('toast');
 if(t){
  t.textContent=msg;
  t.classList.remove('hidden');
  clearTimeout(window.__ovShareToast);
  window.__ovShareToast=setTimeout(()=>t.classList.add('hidden'),3500);
 }
}

function styles(){
 if(document.getElementById('ovShareStyles'))return;
 const s=document.createElement('style');
 s.id='ovShareStyles';
 s.textContent=`
 .b2-share-button{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-width:62px!important;height:34px!important;padding:0 11px!important;border:1px solid rgba(125,211,252,.42)!important;color:#dff5ff!important;background:rgba(125,211,252,.10)!important;border-radius:10px!important;cursor:pointer!important;font:inherit!important;font-size:12px!important;font-weight:700!important;position:relative!important;z-index:5!important}
 .ov-share-modal{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;padding:18px;background:rgba(2,6,15,.78);backdrop-filter:blur(16px)}
 .ov-share-modal.open{display:flex}
 .ov-share-card{width:min(520px,96vw);border:1px solid rgba(255,255,255,.13);border-radius:22px;background:#0a1220;color:#eef4ff;box-shadow:0 35px 120px rgba(0,0,0,.6);overflow:hidden}
 .ov-share-head{display:flex;align-items:center;padding:16px 18px;border-bottom:1px solid rgba(255,255,255,.08)}
 .ov-share-head strong{flex:1}
 .ov-share-close{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:inherit;border-radius:10px;width:36px;height:36px;font-size:20px;cursor:pointer}
 .ov-share-body{padding:20px}
 .ov-share-file{padding:13px;border:1px solid rgba(255,255,255,.09);border-radius:13px;background:rgba(255,255,255,.035);font-weight:700;word-break:break-word}
 .ov-share-label{display:block;margin:16px 0 8px;font-size:11px;font-weight:800;letter-spacing:.08em;opacity:.68}
 .ov-share-exp{display:flex;gap:7px;flex-wrap:wrap}
 .ov-share-exp button{border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.045);color:inherit;border-radius:10px;padding:9px 11px;cursor:pointer;font:inherit;font-size:12px;font-weight:750}
 .ov-share-exp button.active{border-color:rgba(125,211,252,.5);background:rgba(125,211,252,.13);color:#dff5ff}
 .ov-share-generate{width:100%;margin-top:14px;border:1px solid rgba(125,211,252,.35);background:rgba(125,211,252,.1);color:#dff5ff;border-radius:11px;padding:11px 14px;font-weight:850;cursor:pointer}
 .ov-share-url{display:flex;gap:8px;margin-top:14px}
 .ov-share-url input{flex:1;min-width:0;background:#050a13;border:1px solid rgba(255,255,255,.12);border-radius:11px;color:#dce8f8;padding:11px}
 .ov-share-copy{border:1px solid rgba(125,211,252,.3);background:rgba(125,211,252,.1);color:#dff5ff;border-radius:11px;padding:0 14px;font-weight:800;cursor:pointer}
 .ov-share-revoke{width:100%;margin-top:10px;border:1px solid rgba(255,110,110,.35);background:rgba(255,80,80,.08);color:#ffb3b3;border-radius:11px;padding:10px 14px;font-weight:800;cursor:pointer}
 .ov-share-note{font-size:12px;opacity:.6;line-height:1.55;margin-top:12px}
 `;
 document.head.appendChild(s);
}

function modal(){
 styles();
 if(document.getElementById('ovShareModal'))return;
 const m=document.createElement('div');
 m.id='ovShareModal';
 m.className='ov-share-modal';
 m.innerHTML=`
 <div class="ov-share-card">
  <div class="ov-share-head">
   <strong>Secure sharing · OV CLOUD</strong>
   <button class="ov-share-close" type="button" aria-label="Close">×</button>
  </div>
  <div class="ov-share-body">
   <div id="ovShareFile" class="ov-share-file"></div>
   <label class="ov-share-label">BACKBLAZE B2 LINK EXPIRATION</label>
   <div id="ovShareExp" class="ov-share-exp">
    <button type="button" data-exp="never" class="active">Never</button>
    <button type="button" data-exp="1">1 day</button>
    <button type="button" data-exp="7">7 days</button>
    <button type="button" data-exp="30">30 days</button>
   </div>
   <button id="ovShareGenerate" class="ov-share-generate" type="button">CREATE SECURE B2 LINK →</button>
   <div id="ovShareUrl"></div>
  </div>
 </div>`;
 document.body.appendChild(m);
 m.addEventListener('click',e=>{
  if(e.target===m||e.target.closest('.ov-share-close'))m.classList.remove('open');
 });
 m.querySelectorAll('[data-exp]').forEach(b=>{
  b.addEventListener('click',()=>{
   m.querySelectorAll('[data-exp]').forEach(x=>x.classList.remove('active'));
   b.classList.add('active');
  });
 });
}

async function revoke(id){
 const r=await fetch('/api/oveshcloud-share-file',{
  method:'POST',
  headers:{'Content-Type':'application/json'},
  credentials:'include',
  body:JSON.stringify({action:'revoke',shareId:id})
 });
 const x=await r.json().catch(()=>({}));
 if(!r.ok||!x.ok)throw Error(x.error||'Unable to revoke share link.');
}

async function generate(k){
 const m=document.getElementById('ovShareModal');
 const u=document.getElementById('ovShareUrl');
 const g=document.getElementById('ovShareGenerate');
 const exp=m.querySelector('[data-exp].active')?.dataset.exp||'never';

 g.disabled=true;
 g.textContent='GENERATING B2 LINK…';
 u.innerHTML='<span style="opacity:.65;padding:10px 0;display:block">Creating protected Backblaze B2 share…</span>';

 try{
  const r=await fetch('/api/oveshcloud-share-file',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   credentials:'include',
   body:JSON.stringify({action:'create',objectKey:k,expiration:exp})
  });
  const x=await r.json();
  if(!r.ok||!x.ok)throw Error(x.error||'Unable to create share link.');

  u.innerHTML=`
   <div class="ov-share-url">
    <input id="ovShareLinkInput" readonly aria-label="Share link">
    <button class="ov-share-copy" type="button">COPY</button>
   </div>
   <button id="ovShareRevoke" class="ov-share-revoke" type="button">REVOKE LINK</button>`;

  document.getElementById('ovShareLinkInput').value=x.shareUrl;

  u.querySelector('.ov-share-copy').onclick=async()=>{
   try{
    await navigator.clipboard.writeText(x.shareUrl);
   }catch{
    const input=document.getElementById('ovShareLinkInput');
    input.select();
    document.execCommand('copy');
   }
   toast('Backblaze B2 link copied.');
  };

  document.getElementById('ovShareRevoke').onclick=async e=>{
   const b=e.currentTarget;
   b.disabled=true;
   b.textContent='REVOKING…';
   try{
    await revoke(x.shareId);
    u.innerHTML='<div class="ov-share-note">Share link revoked.</div>';
    toast('B2 share link revoked.');
   }catch(err){
    b.disabled=false;
    b.textContent='REVOKE LINK';
    toast(err.message);
   }
  };

  g.style.display='none';
  m.querySelectorAll('[data-exp]').forEach(b=>b.disabled=true);
 }catch(e){
  u.innerHTML='';
  toast(e.message||'Unable to create B2 link.');
 }finally{
  g.disabled=false;
  if(g.style.display!=='none')g.textContent='CREATE SECURE B2 LINK →';
 }
}

function share(k){
 const f=getFile(k);
 if(!f){
  toast('This file is no longer available.');
  return;
 }
 modal();
 const m=document.getElementById('ovShareModal');
 const g=m.querySelector('#ovShareGenerate');

 document.getElementById('ovShareFile').textContent=f.name||'Shared file';
 document.getElementById('ovShareUrl').innerHTML='';
 g.style.display='block';
 g.disabled=false;
 g.textContent='CREATE SECURE B2 LINK →';

 m.querySelectorAll('[data-exp]').forEach(b=>{
  b.disabled=false;
  b.classList.toggle('active',b.dataset.exp==='never');
 });

 g.onclick=()=>generate(k);
 m.classList.add('open');
}

function makeButton(k){
 const b=document.createElement('button');
 b.type='button';
 b.className='b2-mini-btn b2-action b2-share-button';
 b.dataset.ovShare=k;
 b.textContent='Share';
 b.title='Create a secure Backblaze B2 share link';
 b.onclick=e=>{
  e.preventDefault();
  e.stopPropagation();
  share(k);
 };
 return b;
}

function inject(){
 styles();
 document.querySelectorAll('[data-b2-download]').forEach(d=>{
  const k=d.getAttribute('data-b2-download');
  if(!k)return;
  const wrap=d.closest('.b2-actions')||d.parentElement;
  if(!wrap||wrap.querySelector('[data-ov-share]'))return;
  wrap.insertBefore(makeButton(k),d);
 });
 document.querySelectorAll('.file-row:not(.head)').forEach(row=>{
  const d=row.querySelector('[data-b2-download]');
  if(!d)return;
  const wrap=row.querySelector('.b2-actions')||d.parentElement;
  if(!wrap||wrap.querySelector('[data-ov-share]'))return;
  wrap.insertBefore(makeButton(d.getAttribute('data-b2-download')),d);
 });
}

function boot(){
 inject();
 [100,300,700,1200,2000,3500,5000].forEach(t=>setTimeout(inject,t));
 clearInterval(window.__ovShareInterval);
 window.__ovShareInterval=setInterval(inject,1000);
}

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-ov-share]');
 if(b){
  e.preventDefault();
  e.stopPropagation();
  share(b.dataset.ovShare);
 }
},true);

new MutationObserver(()=>inject()).observe(document.body,{childList:true,subtree:true});

if(document.readyState==='loading'){
 document.addEventListener('DOMContentLoaded',boot,{once:true});
}else{
 boot();
}

window.addEventListener('ovesh:b2-files',inject);
window.OVESH_SHARE={share,inject};
})();
