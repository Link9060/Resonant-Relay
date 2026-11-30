// Apply only to the assembled beta copy; the upstream Atlas pin stays immutable.
export function patchAtlasReveal(source) {
  const replace=(from,to)=>{if(source.split(from).length!==2)throw new Error('Atlas reveal patch drift: '+from.slice(0,80));source=source.replace(from,to);};
  replace('let constellationPointer = null;', 'let constellationPointer = null;\nlet arrowRevealNode=null, arrowRevealStart=0, arrowRevealOrigin=null;');
  replace('  const focusId = state.selected || state.hovered;\n  const labelIds', '  const focusId = state.selected || state.hovered;\n  if(arrowRevealNode!==state.hovered){arrowRevealNode=state.hovered;arrowRevealStart=now;arrowRevealOrigin=constellationPointer?{...constellationPointer}:null;}\n  const labelIds');
  replace('const t=(now/1700)%1,dx=b.x-a.x,dy=b.y-a.y;', 'const phase=(now/1700)%1,t=edge.a===focusId?phase:1-phase,dx=b.x-a.x,dy=b.y-a.y;');
  replace('  ctx.beginPath();\n  ctx.arc(p.x,p.y,r + (selected ? 3.4 : hovered ? 3 : 2.2),0,Math.PI*2);', [
    '  if(constellationEnabled && hovered){',
    '    const instant=!constellationMotion();',
    '    const identity=document.documentElement.dataset.arrowAdapt;',
    '    const duration=identity==="pulse"?180:identity==="atelier"?460:320;',
    '    const progress=instant?1:Math.min(1,Math.max(0,(performance.now()-arrowRevealStart)/duration));',
    '    const origin=arrowRevealOrigin||p;',
    '    const dx=origin.x-p.x,dy=origin.y-p.y,d=Math.hypot(dx,dy);',
    '    const k=d>r?r/d:1, ox=p.x+dx*k, oy=p.y+dy*k;',
    '    ctx.save();ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.clip();',
    '    ctx.fillStyle=isDarkTheme()?"#111217":"#fafafa";ctx.globalAlpha=alpha;',
    '    ctx.beginPath();ctx.arc(ox,oy,Math.max(.01,(r+Math.min(r,d))*(1-Math.pow(1-progress,3))),0,Math.PI*2);ctx.fill();ctx.restore();',
    '    ctx.strokeStyle=constellationPalette().primary;ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(p.x,p.y,r+1,0,Math.PI*2);ctx.stroke();',
    '  }',
    '  ctx.beginPath();',
    '  ctx.arc(p.x,p.y,r + (selected ? 3.4 : hovered ? 3 : 2.2),0,Math.PI*2);'
  ].join('\n'));
  return source;
}
