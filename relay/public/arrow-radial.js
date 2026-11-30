/* Arrow Beta: delegated radial reveal. Existing controls retain their handlers and semantics. */
(() => {
  'use strict';
  const selector = [
    '#addNode', '#buildFieldButton', '#connectRelayInline', '.node-source-link', '.graph-list button', '#atlasKnowledgeList button',
    '.arrival-primary.is-live', '.orbit-app .adapt-edit-button', '.orbit-app .adapt-input-form button[type="submit"]', '.waypoint-app .today-new', '.waypoint-app .primary-button',
    '.waypoint-app .new-plan-card', '#newChatBtn', '#adaptNewChatBtn',
    '[data-adapt-preview-apply]', '.auth-page .auth-submit',
    '.auth-page button.account-action', '.arrow-release-modal footer button[data-arrow-release-close]',
    'footer button[data-arrow-release-close]', '[data-arrow-radial]',
    'button.bg-ink:has(svg.lucide-message-circle-plus)'
  ].join(',');
  const eligible = el => el && !el.matches(':disabled,[aria-disabled="true"],[hidden]') &&
    !el.closest('[inert]') && el.getClientRects().length;
  function target(e) {
    const el = e.target instanceof Element ? e.target.closest(selector) : null;
    return eligible(el) ? el : null;
  }
  const cleanups=new WeakMap();
  function rgb(value) {
    const hex=value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if(hex){const s=hex[1].length===3?hex[1].split('').map(x=>x+x).join(''):hex[1];return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16));}
    const m=value.match(/^rgba?\(([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\)$/);
    return m && (m[4]===undefined || Number(m[4])>.2)?m.slice(1,4).map(Number):null;
  }
  function luminance(c){return c.map(x=>{x=x/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);}
  function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
  function chooseColors(el){
    const root=document.documentElement, rootStyle=getComputedStyle(root);
    const dark=root.dataset.arrowTheme==='dark'||(!root.dataset.arrowTheme&&matchMedia('(prefers-color-scheme: dark)').matches);
    let base=null;
    for(let p=el;p&&!base;p=p.parentElement)base=rgb(getComputedStyle(p).backgroundColor);
    base=base||(dark?[16,17,20]:[247,247,248]);
    const black=[15,16,19],white=[250,250,251];
    const accent=rgb(rootStyle.getPropertyValue('--arrow-accent-color'))||(dark?white:black);
    const candidate=contrast(accent,base)>=2.4?accent:contrast(white,base)>contrast(black,base)?white:black;
    const ink=contrast(candidate,white)>contrast(candidate,black)?white:black;
    el.style.setProperty('--ar-fill','rgb('+candidate.join(' ')+')');
    el.style.setProperty('--ar-ink','rgb('+ink.join(' ')+')');
    el.style.setProperty('--ar-rest-ink',getComputedStyle(el).color);
  }
  function reveal(el, e, active) {
    if (!el) return;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const x = e ? Math.max(0, Math.min(box.width,e.clientX-box.left)) : box.width/2;
    const y = e ? Math.max(0, Math.min(box.height,e.clientY-box.top)) : box.height/2;
    const radius = Math.max(Math.hypot(x,y),Math.hypot(box.width-x,y),Math.hypot(x,box.height-y),Math.hypot(box.width-x,box.height-y))+2;
    const wasActive = el.dataset.arrowReveal === 'active';
    // Preserve the current origin on exit so a rapid crossing cannot tear the reveal.
    if (active && !wasActive) {
      clearTimeout(cleanups.get(el));
      chooseColors(el);
      el.style.setProperty('--ar-x', x+'px');
      el.style.setProperty('--ar-y', y+'px');
      el.style.setProperty('--ar-r', radius+'px');
    }
    el.dataset.arrowReveal = active ? 'active' : 'idle';
    if (!active) {
      clearTimeout(cleanups.get(el));
      cleanups.set(el,setTimeout(()=>{if(el.dataset.arrowReveal==='idle')delete el.dataset.arrowReveal;},520));
    }
  }
  document.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const el=target(e); if(el && !el.contains(e.relatedTarget)) reveal(el,e,true);
  },true);
  document.addEventListener('pointerout', e => {
    const el=e.target instanceof Element && e.target.closest('[data-arrow-reveal]');
    if(el && !el.contains(e.relatedTarget) && !el.matches(':focus-visible')) reveal(el,null,false);
  },true);
  document.addEventListener('focusin',e=>{const el=target(e);if(el?.matches(':focus-visible'))reveal(el,null,true);},true);
  document.addEventListener('focusout',e=>{const el=e.target instanceof Element&&e.target.closest('[data-arrow-reveal]');if(el&&!el.matches(':hover'))reveal(el,null,false);},true);
  const touches=new Map();
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return;
    const el=target(e);if(el){touches.set(e.pointerId,el);reveal(el,e,true);}
  },true);
  function finish(e){const el=touches.get(e.pointerId);if(el){touches.delete(e.pointerId);reveal(el,null,false);}}
  document.addEventListener('pointerup',finish,true);
  document.addEventListener('pointercancel',finish,true);
})();
