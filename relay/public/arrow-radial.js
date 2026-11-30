/* Arrow Beta: delegated radial reveal. Existing controls retain their handlers and semantics. */
(() => {
  'use strict';
  const selector = [
    '#addNode', '#buildFieldButton', '#connectRelayInline', '.node-source-link', '.graph-list button',
    '.arrival-primary.is-live', '.waypoint-app .today-new', '.waypoint-app .primary-button',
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
      el.style.setProperty('--ar-x', x+'px');
      el.style.setProperty('--ar-y', y+'px');
      el.style.setProperty('--ar-r', radius+'px');
    }
    el.dataset.arrowReveal = active ? 'active' : 'idle';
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
