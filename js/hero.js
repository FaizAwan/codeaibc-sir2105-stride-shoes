/* StrideDrift hero shoe (front of stripes) + Featured poster slider.
   Posters: fetch webp -> base64 data URI -> self-contained SVG string ->
   Blob URL (image/svg+xml) as slide <img> src. Fallback: plain webp img. */
window.SD_HERO=(()=>{'use strict';const $=id=>document.getElementById(id);
const STATES=[{color:'var(--c-teal)',id:'sd-102',img:'https://codeaibc.commandercity.org/uploads/109/fce557d31084cae96f2d.png'},{color:'var(--c-orange)',id:'sd-120',img:'https://codeaibc.commandercity.org/uploads/109/f88dc13b8610cf0bf88d.png'},{color:'var(--c-pink)',id:'sd-118',img:'https://codeaibc.commandercity.org/uploads/109/08e5c67a52ef9a5fd978.png'},{color:'var(--c-green)',id:'sd-119',img:'https://codeaibc.commandercity.org/uploads/109/ef5080377448a0150c95.png'}];
let cur=0,timer=null,swapping=false;
function productFor(s){try{return window.SD.state.products.find(p=>p.id===s.id)||null}catch(e){return null}}
function apply(index,animate){const st=STATES[index];if(!st)return;cur=index;const hero=$('hero'),img=$('heroShoeImg');if(!hero||!img)return;hero.style.setProperty('--hero-bg',st.color);const p=productFor(st);
const swap=()=>{img.onerror=()=>{img.onerror=null;img.style.display='none'};img.style.display='';img.style.opacity='1';img.style.position='relative';img.style.zIndex='30';img.src=st.img;img.alt=p?p.name:'Featured StrideDrift shoe';img.classList.remove('is-out');img.classList.add('is-in');setTimeout(()=>img.classList.remove('is-in'),650);swapping=false};
if(animate&&!swapping){swapping=true;img.classList.add('is-out');setTimeout(swap,430)}else if(!swapping){swap()}
if(p){const n=$('heroShoeName'),pr=$('heroShoePrice');if(n)n.textContent=p.name;if(pr)pr.textContent=window.SD.formatPrice?window.SD.formatPrice(p.pricePkr):('Rs. '+Number(p.pricePkr).toLocaleString())}
document.querySelectorAll('.hero-dot').forEach((d,i)=>d.classList.toggle('active',i===index));
const ob=document.querySelector('.hero-order-btn');if(ob)ob.dataset.openId=st.id;}
function restart(){clearInterval(timer);timer=setInterval(()=>apply((cur+1)%STATES.length,true),2600)}
function initHero(){if(!$('heroShoeImg'))return;apply(0,false);restart();document.querySelectorAll('.hero-dot').forEach((d,i)=>d.addEventListener('click',()=>{apply(i,true);restart()}));}
/* ---- Featured poster slider ---- */
const UP='https://codeaibc.commandercity.org/uploads/109/';
const POSTERS=[{cap:'MSD3 Brand New Berlin',q:'MSD3',w:1280,h:1920,url:UP+'13bc4464cb686a149509.webp'},{cap:'Flash Tan Deluxe',q:'Flash Tan',w:1280,h:1920,url:UP+'e18f7c7bc4b076dc90d0.webp'},{cap:'White JK2319',q:'JK2319',w:1280,h:1920,url:UP+'432ead09fb6332b5e8c3.webp'},{cap:'Clark Mustard Buff Leather',q:'Clark Mustard',w:1280,h:1808,url:UP+'a304502ec8f4c24cdf18.webp'},{cap:'1997 Grey Imported',q:'1997 Grey',w:1200,h:1776,url:UP+'79a252442aecf18cdaab.webp'}];
async function posterSrc(p,img){try{const r=await fetch(p.url,{mode:'cors'});if(!r.ok)throw new Error(r.status);const b=await r.blob();const data=await new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=rej;fr.readAsDataURL(b)});const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+p.w+' '+p.h+'" preserveAspectRatio="xMidYMid meet"><image href="'+data+'" width="'+p.w+'" height="'+p.h+'" preserveAspectRatio="xMidYMid meet"/></svg>';img.src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))}catch(e){img.src=p.url}}
function initPosters(){const track=$('psTrack')||document.querySelector('.poster-slider .ps-track');if(!track||track.dataset.built)return;track.dataset.built='1';track.innerHTML='';const dotsBox=$('psDots')||document.querySelector('.ps-dots');if(dotsBox)dotsBox.innerHTML='';const cap=$('psCaption')||document.querySelector('.ps-caption');let idx=0,t=null;
POSTERS.forEach((p,i)=>{const s=document.createElement('div');s.className='ps-slide';s.setAttribute('role','button');s.setAttribute('aria-label',p.cap);const img=document.createElement('img');img.className='ps-poster';img.alt=p.cap;img.src=p.url;img.style.cssText='position:relative;z-index:10;opacity:1;filter:none;width:100%;height:100%;object-fit:contain;object-position:center;display:block;pointer-events:none;background:transparent';s.appendChild(img);posterSrc(p,img);s.addEventListener('click',()=>{const inp=$('searchInput');if(inp){inp.value=p.q;inp.dispatchEvent(new Event('input',{bubbles:true}))}const cat=document.getElementById('catalog')||document.querySelector('.catalog-section');if(cat)cat.scrollIntoView({behavior:'smooth'})});track.appendChild(s);
if(dotsBox){const d=document.createElement('button');d.className='ps-dot';d.setAttribute('aria-label','Poster '+(i+1));d.addEventListener('click',e=>{e.stopPropagation();go(i);restartP()});dotsBox.appendChild(d)}});
function go(i){idx=(i+POSTERS.length)%POSTERS.length;track.style.transform='translateX(-'+(idx*100)+'%)';if(cap)cap.textContent=POSTERS[idx].cap;if(dotsBox)[...dotsBox.children].forEach((d,j)=>d.classList.toggle('active',j===idx))}
function restartP(){clearInterval(t);t=setInterval(()=>go(idx+1),3000)}
const prev=$('psPrev')||document.querySelector('.ps-prev'),next=$('psNext')||document.querySelector('.ps-next');
if(prev)prev.addEventListener('click',e=>{e.stopPropagation();go(idx-1);restartP()});
if(next)next.addEventListener('click',e=>{e.stopPropagation();go(idx+1);restartP()});
go(0);restartP();}
function init(){initHero();initPosters()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
return{init,goTo:i=>{apply(i,true);restart()},next:()=>{apply((cur+1)%STATES.length,true);restart()},currentId:()=>STATES[cur].id};})();
