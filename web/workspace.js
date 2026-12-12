'use strict';
(() => {
  const paths={
    home:'<ellipse cx="12" cy="12" rx="5" ry="10" transform="rotate(41 12 12)"/><ellipse cx="12" cy="12" rx="5" ry="10" transform="rotate(-41 12 12)"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    radar:'<path d="M20.8 10A9 9 0 1 1 14 3.2M16.9 11A5 5 0 1 1 13 7.1M12 12 21 3"/><circle cx="12" cy="12" r="1.1"/>',
    research:'<path d="M2 5Q7 3 12 6Q17 3 22 5V19Q17 17 12 20Q7 17 2 19ZM12 6V20"/>',
    graph:'<circle cx="5" cy="12" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8 12H11Q13 12 13 10V7Q13 5 15.5 5M9 12H11Q13 12 13 14V17Q13 19 15.5 19"/>',
    lab:'<path d="M8 3H16M9 3V10L4 19Q3 21 6 21H18Q21 21 20 19L15 10V3M7 14H17"/>',
    process:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5V18C4 22 20 22 20 18V5M4 11C4 15 20 15 20 11"/>',
    ask:'<path d="M4 17Q2 16 2 13V7Q2 3 6 3H18Q22 3 22 7V13Q22 17 18 17H12L6 21V17Z M9.5 9A2.5 2.5 0 1 1 13 11L12 12M12 14H12.1"/>',
    close:'<path d="M6 6L18 18M18 6L6 18"/>'
  };
  const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[id]+'</svg>';
  const items={
    home:['Atlas','Return to the full graph'],
    radar:['Radar','Technology radar'],
    research:['Evidence','Evidence library'],
    graph:['Lineage','Trace evidence and decisions'],
    lab:['Lab','Experiments'],
    process:['Sources','Source workflow'],
    ask:['Ask','Ask the atlas']
  };
  function mount(root,{onNavigate,onClose,onAsk}){
    root.classList.add('aw-shell');
    root.innerHTML='<nav class="aw-rail" aria-label="Atlas tools">'+Object.entries(items).map(([id,[name,title]])=>
      '<button type="button" data-aw-nav="'+id+'" title="'+title+'" aria-controls="'+(id==='home'?'space-mount':'aw-panel')+'">'+icon(id)+'<span>'+name+'</span></button>').join('')+
      '</nav><aside id="aw-panel" hidden aria-labelledby="aw-heading"><div class="aw-head"><div id="aw-heading"></div><button type="button" id="aw-close" title="Close panel (Esc)" aria-label="Close panel">'+icon('close')+'</button></div><div id="aw-body" tabindex="-1"></div></aside><div id="space-mount"></div>';
    const $=s=>root.querySelector(s);
    const graphHost=$('#space-mount'),panel=$('#aw-panel'),panelBody=$('#aw-body'),rail=$('.aw-rail'),close=$('#aw-close');
    const buttons=[...rail.querySelectorAll('button')];
    let active=null;
    function setPanel(id,html=''){
      const prev=active;
      active=id&&Object.hasOwn(items,id)&&id!=='home'?id:null;
      for(const button of buttons){
        const key=button.dataset.awNav;
        if(key==='home')button.setAttribute('aria-pressed',String(!active));
        else button.setAttribute('aria-expanded',String(key===active));
      }
      panel.hidden=!active;
      root.dataset.awPanel=active||'';
      if(!active){
        panelBody.replaceChildren();
        if(prev)rail.querySelector('[data-aw-nav="'+prev+'"]').focus({preventScroll:true});
        return;
      }
      $('#aw-heading').innerHTML=icon(active)+items[active][1];
      panelBody.innerHTML=html;
      if(prev!==active){
        panelBody.scrollTop=0;
        close.focus({preventScroll:true});
      }
    }
    rail.onclick=e=>{
      const id=e.target.closest('button')?.dataset.awNav;
      if(!id)return;
      if(id==='home'||id===active){onClose();graphHost.querySelector('canvas')?.focus({preventScroll:true});}
      else if(id==='ask'&&onAsk)onAsk();
      else onNavigate(id);
    };
    close.onclick=()=>onClose();
    // On small screens, the exposed top of the graph remains a usable return path.
    graphHost.onpointerdown=()=>{
      if(active&&matchMedia('(max-width:800px)').matches)onClose();
    };
    const key=e=>{
      if(document.querySelector('dialog[open]')||e.defaultPrevented)return;
      if(e.key==='Escape'&&active){
        if(graphHost.contains(e.target)&&graphHost.querySelector('.as-results:not([hidden]),.as-help:not([hidden]),.as-inspector:not([hidden])'))return;
        e.preventDefault();e.stopImmediatePropagation();onClose();return;
      }
      if(rail.contains(e.target)&&/^Arrow/.test(e.key)){
        const dir=['ArrowDown','ArrowRight'].includes(e.key)?1:-1;
        e.preventDefault();
        buttons[(buttons.indexOf(e.target)+dir+buttons.length)%buttons.length].focus();
      }
      if(panel.contains(e.target)&&['+','=','-','Home','/'].includes(e.key))e.stopPropagation();
    };
    document.addEventListener('keydown',key,true);
    setPanel(null);
    return {graphHost,panelBody,setPanel,destroy(){
      document.removeEventListener('keydown',key,true);
      root.replaceChildren();root.classList.remove('aw-shell');delete root.dataset.awPanel;
    }};
  }
  window.ATLAS_WORKSPACE={mount};
})();
