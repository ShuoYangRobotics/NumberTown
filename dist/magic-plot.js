import { GRID, plotPosition, inMagicLand } from './magic-land.js';

// North is always up on the plot, even when the 3D camera rotates.
const round = value => Math.round(value*10)/10;
const pair = ({x,y}) => '('+round(x)+', '+round(y)+')';
export function mountPlot(panel, land, focus) {
  panel.innerHTML=`
    <div class="plot-heading">My coordinates</div>
    <strong id="my-point"></strong>
    <svg viewBox="-12 -12 24 24" role="img" aria-label="Position on the XY plane. East is positive X and north is positive Y.">
      <defs><pattern id="gridUnit" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" fill="none" stroke="#a9abdb" stroke-opacity=".62" stroke-width=".078"/></pattern></defs>
      <rect x="-10" y="-10" width="20" height="20" fill="url(#gridUnit)" stroke="#9890e3" stroke-width=".1"/>
      <path d="M-10 0 H10l-.75-.38M10 0l-.75.38" stroke="#55f1dc" stroke-width=".21" fill="none"/>
      <path d="M0 10 V-10l-.38.75M0-10l.38.75" stroke="#ffd175" stroke-width=".21" fill="none"/>
      <g font-size="1.55" font-weight="800" fill="white" text-anchor="middle">
        <text x="11.2" y=".5" fill="#55f1dc">X</text><text x="0" y="-10.55" fill="#ffd175">Y</text>
        <text x="-8.8" y="1.7">−10</text><text x="9" y="1.7">10</text><text x="-1" y="1.65">0</text>
        <text x="-1.6" y="-8.35">10</text><text x="-1.8" y="9.6">−10</text>
      </g>
      <path id="plot-guides" fill="none" stroke="white" stroke-dasharray=".4 .3" stroke-width=".16"/>
      <circle id="plot-dot" r=".65" fill="#fff" stroke="#f771bd" stroke-width=".31"/>
    </svg>
    <div class="plot-key"><b>X</b> East &nbsp; <b>Y</b> North</div>
    <button type="button" id="plot-resize" aria-expanded="false">Larger grid</button>`;
  const dot=panel.querySelector('#plot-dot'), guides=panel.querySelector('#plot-guides');
  const point=panel.querySelector('#my-point'), toggle=panel.querySelector('#plot-resize');
  toggle.addEventListener('click',()=>{
    const enlarged=panel.classList.toggle('enlarged');
    toggle.setAttribute('aria-expanded',String(enlarged));
    toggle.textContent=enlarged?'Small grid':'Larger grid';
    focus();
  });
  const game=panel.closest('main');
  let last='';
  return (player,time,dt)=>{
    const inside=inMagicLand(player);
    if(inside===panel.hidden) {
      panel.hidden=!inside;
      game.classList.toggle('in-magic',inside);
    }
    land.root.visible = Math.abs(player.x-GRID.x)<360 && Math.abs(player.z-GRID.z)<360;
    if(land.root.visible) land.update(player,time,dt);
    if(!inside)return;
    const p=plotPosition(player), next=pair(p);
    if(last!==next){
      point.textContent=next;
      dot.setAttribute('cx',p.x);
      dot.setAttribute('cy',-p.y);
      guides.setAttribute('d',`M0 ${-p.y} H${p.x} V0`);
      last=next;
    }
  };
}
