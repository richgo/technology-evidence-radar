'use strict';
(() => {
  const icons = {
    search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
    plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
    close:'<path d="M5 5l14 14M5 19 19 5"/>',
    reset:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="3"/>',
    focus:'<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.9 2.9 0 1 1 5 2c-1.5 1-2.2 1.6-2.2 3M12 17h.01"/>',
    rotate:'<path d="M7 17Q1 16 1 12C1 5 23 5 23 12q0 4-8 5m0 0 3-4m-3 4 4 2"/><path d="M12 3v18" stroke-dasharray="2 3"/>',
    arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
    layers:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
    labels:'<path d="M4 8V4h16v4M12 4v16M8 20h8"/>',
    back:'<path d="M20 12H4m6-6-6 6 6 6"/>'
  };
  const svg = icon => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[icon]+'</svg>';
  const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tool = (name,icon,label,attrs='') => '<button data-as="'+name+'" title="'+label+'" aria-label="'+label+'" '+attrs+'>'+svg(icon)+'</button>';
  const fmt = n => n.toLocaleString('en-GB');
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const tau=2*Math.PI;
  const canon = s => String(s).toLowerCase();
  function mount(container,graph,options={}){
    const mode=options.mode||'sources',synthetic=mode==='synthetic',sources=mode==='sources';
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const groups=new Map(graph.clusters.map((d,i)=>[d.id,{...d,
      color:/^#[\da-f]{6}$/i.test(d.color)?d.color:'#8af7d7',index:i,nodes:[],edges:[],sprite:new Map()}]));
    const nodes=graph.nodes.map((n,i)=>{
      const g=groups.get(n.cluster)||groups.values().next().value;
      const node={...n,i,g,sx:0,sy:0,scale:1,depth:0,hit:0,neighbors:[],
        searchable:canon([n.label,n.type,n.cluster,n.id,n.publisher,n.kind,g.name].join(' '))};
      g.nodes.push(node);return node;
    });
    const byId=new Map(nodes.map(n=>[n.id,n]));
    const bridges=[],edges=[];
    for(const e of graph.edges){
      const a=byId.get(e.source),b=byId.get(e.target);
      if(!a||!b)continue;
      const link={a,b,label:e.label};
      a.neighbors.push({node:b,edge:link,out:true});
      b.neighbors.push({node:a,edge:link,out:false});
      (a.g===b.g?a.g.edges:bridges).push(link);edges.push(link);
    }
    const hubs=[];
    for(const group of groups.values()){
      group.hub=group.nodes.find(n=>n.type==='domain'||n.type==='catalog')||group.nodes[0];
      if(group.hub)hubs.push(group.hub);
    }
    const scene=document.createElement('section');scene.className='as-scene';scene.setAttribute('aria-label','Spatial graph explorer');
    scene.innerHTML='<canvas id="as-canvas" tabindex="0" aria-label="Interactive 3D graph. Use arrow keys to orbit, plus and minus to zoom, or search for a node."></canvas>'+
      '<div class="as-top"><div class="as-title"><div class="as-eyebrow"><i></i>'+ (sources?'Source candidates · 3D':synthetic?'Synthetic dataset · 3D':'Curated snapshot · 3D')+'</div><h1>Knowledge graph</h1><div class="as-count" id="as-count"></div></div>'+
      '<div class="as-commands"><select id="as-dataset" class="as-switch as-glass" aria-label="Dataset"><option value="sources">Source candidates</option><option value="curated">Curated</option><option value="synthetic">Stress test</option></select>'+
      '<div class="as-search-box as-glass">'+svg('search')+'<input type="search" id="as-search" autocomplete="off" placeholder="Find a node…" aria-label="Search nodes" aria-controls="as-results"><kbd>/</kbd>'+
      '<div id="as-results" class="as-results as-glass" hidden></div></div></div></div>'+
      '<div class="as-bottom"><div class="as-hint"><strong>'+svg('layers')+(sources?'Primary sources · approval pending':synthetic?'Simulation only · no research findings':'Historical demo · illustrative decisions')+'</strong><span class="as-desktop">Drag to orbit &nbsp; / &nbsp; Scroll to zoom &nbsp; / &nbsp; Click to inspect</span><span class="as-phone">Drag to orbit · Pinch to zoom · Tap a node</span></div>'+
      '<div class="as-tools as-glass" role="group" aria-label="Camera controls">'+tool('spin','rotate','Auto-rotate','aria-pressed="false"')+tool('labels','labels','Show labels','aria-pressed="true"')+'<i class="as-divider"></i>'+tool('minus','minus','Zoom out')+'<span class="as-zoom">100%</span>'+tool('plus','plus','Zoom in')+tool('reset','reset','Reset view')+'<i class="as-divider"></i>'+tool('help','help','Graph controls')+'</div></div>'+
      '<aside id="as-inspector" class="as-inspector as-float as-glass" aria-label="Node inspector" hidden></aside><aside id="as-help" class="as-glass as-float as-help" hidden>'+tool('help','close','Close help')+'<h2>Explore in 3D</h2><dl><dt>Orbit</dt><dd>Drag or arrow keys</dd><dt>Pan</dt><dd>Shift + drag</dd><dt>Zoom</dt><dd>Scroll, pinch or + / −</dd><dt>Find a node</dt><dd>/ then Enter</dd><dt>Inspect</dt><dd>Click or tap</dd><dt>Reset view</dt><dd>Home</dd><dt>Close panel</dt><dd>Esc</dd></dl><p>Each colour is a domain. Large spheres are hubs. Select a node to reveal its labelled links, then isolate its direct neighbours or follow a connection.</p></aside><div class="as-tip as-glass" hidden></div>';
    container.replaceChildren(scene);
    const $=s=>scene.querySelector(s);
    const canvas=$('canvas'),ctx=canvas.getContext('2d'),inspector=$('#as-inspector'),help=$('#as-help'),tip=$('.as-tip'),search=$('#as-search'),results=$('#as-results');
    const abort=new AbortController(), listen=(el,name,fn,opts={})=>el.addEventListener(name,fn,{...opts,signal:abort.signal});
    const camera={yaw:-.13,pitch:.20,zoom:1,tx:0,ty:0,tz:0,dx:0,dy:0};
    const home={...camera};
    let w=0,h=0,dpr=1,cx=0,cy=0,unit=1,selected=null,isolated=null,hover=null,
        labels=true,spin=false,frame=0,previousTime=0,tween=null,live=true,shown=nodes,links=edges,bounds=[],suggestions=[],past=[];
    const size=nodes.reduce((r,n)=>Math.max(r,Math.hypot(n.x,n.y,n.z)),1);
    const focal=size*3.5;
    let radar=null;
    // Reuse a page of RGB sprites rather than creating a gradient for each particle per frame.
    function dot(group,large){
      if(group.sprite.has(large))return group.sprite.get(large);
      const img=document.createElement('canvas'),s=large?96:28;
      img.width=img.height=s;
      const c=img.getContext('2d'),mid=s/2,rad=s*.32;
      const halo=c.createRadialGradient(mid,mid,rad*.7,mid,mid,mid);
      halo.addColorStop(0,group.color+'aa');halo.addColorStop(1,group.color+'00');
      c.fillStyle=halo;c.fillRect(0,0,s,s);
      const fill=c.createRadialGradient(mid-rad*.35,mid-rad*.38,0,mid,mid,rad*1.05);
      fill.addColorStop(0,'#ffffff');fill.addColorStop(.42,group.color);fill.addColorStop(1,group.color+'a8');
      c.beginPath();c.arc(mid,mid,rad,0,tau);c.fillStyle=fill;c.fill();
      group.sprite.set(large,img);return img;
    }
    for(const g of groups.values()){g.small=dot(g,false);g.large=dot(g,true)}
    function count(){
      if(radar){$('#as-count').textContent=fmt(radar.out.positions.length)+' nodes on disk';return;}
      $('#as-count').innerHTML='<span><strong>'+fmt(shown.length)+'</strong> nodes</span><i></i><span><strong>'+fmt(links.length)+'</strong> edges</span><i></i><span><strong>'+new Set(shown.map(n=>n.g.id)).size+'</strong> clusters</span>';
    }
    function request(){if(live&&!frame)frame=requestAnimationFrame(draw)}
    function resize(){
      w=scene.clientWidth;h=scene.clientHeight;if(!w||!h)return;
      dpr=Math.min(devicePixelRatio||1,2);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      request();
    }
    function go(target){
      if(reduced.matches){Object.assign(camera,target);tween=null}
      else tween={from:{...camera},to:target,start:performance.now()};
      request();
    }
    function cameraFrame(now){
      if(tween){
        const t=clamp((now-tween.start)/420,0,1),ease=1-Math.pow(1-t,3);
        for(const k in tween.to)camera[k]=tween.from[k]+(tween.to[k]-tween.from[k])*ease;
        if(t>=1)tween=null;
      }
      if(spin)camera.yaw+=Math.min(50,now-previousTime)*.000095;
      previousTime=now;
      const mobile=w<=680,margin=mobile?16:42;
      const right=(!inspector.hidden&&!mobile?w>980?384:352:0);
      const aw=Math.max(220,w-right-2*margin),top=mobile?147:100,bottom=mobile?116:73;
      const ah=Math.max(185,h-top-bottom);
      cx=margin+aw*.5+camera.dx;
      cy=top+ah*(mobile&&!inspector.hidden?.29:.5)+camera.dy;
      const y=Math.sin(camera.yaw),c=Math.cos(camera.yaw),s=Math.sin(camera.pitch),p=Math.cos(camera.pitch);
      // A perspective camera on a sphere around the selected world-space target.
      const spanX=synthetic?size*1.92:size*2.1,spanY=synthetic?size*1.39:size*1.7;
      unit=Math.min(aw/spanX,ah/spanY);
      for(let i=0;i<shown.length;i++){
        const n=shown[i],xx=n.x-camera.tx,yy=n.y-camera.ty,zz=n.z-camera.tz;
        const a=xx*c+zz*y,b=zz*c-xx*y,depth=b*p+yy*s;
        const scale=focal/Math.max(.4*focal,focal-depth);
        n.scale=scale;n.depth=depth;
        n.sx=cx+a*unit*camera.zoom*scale;n.sy=cy+(yy*p-b*s)*unit*camera.zoom*scale;
        n.visible=n.sx>-26&&n.sx<w+26&&n.sy>-26&&n.sy<h+26;
      }
    }
    const stars=Array.from({length:640},(_,i)=>[Math.sin(i*217.13)*.5+.5,Math.sin(i*17.42)*.5+.5,(i%7+1)*.12]);
    function sky(){
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle='#bbd5ff';ctx.globalAlpha=.31;
      for(const [a,b,r] of stars){
        const x=(a*w-camera.yaw*r*42%w+w)%w,y=(b*h+camera.pitch*r*25%h+h)%h;
        ctx.fillRect(x,y,r+.23,r+.23);
      }
      ctx.globalAlpha=1;
      for(const n of hubs){
        if(isolated&&!isolated.has(n))continue;
        const r=clamp(unit*camera.zoom*355*n.scale,80,650);
        if(n.sx<-r||n.sx>w+r||n.sy<-r||n.sy>h+r)continue;
        const glow=ctx.createRadialGradient(n.sx,n.sy,0,n.sx,n.sy,r);
        glow.addColorStop(0,n.g.color+'22');glow.addColorStop(.52,n.g.color+'0a');glow.addColorStop(1,n.g.color+'00');
        ctx.fillStyle=glow;ctx.fillRect(n.sx-r,n.sy-r,r*2,r*2);
      }
    }
    function lines(list,color,alpha,thick){
      ctx.beginPath();ctx.lineWidth=thick;ctx.strokeStyle=color;ctx.globalAlpha=alpha;
      for(const {a,b} of list){
        if(!a.visible&&!b.visible&&((a.sx<0&&b.sx<0)||(a.sy<0&&b.sy<0)||(a.sx>w&&b.sx>w)||(a.sy>h&&b.sy>h)))continue;
        ctx.moveTo(a.sx,a.sy);ctx.lineTo(b.sx,b.sy);
      }
      ctx.stroke();ctx.globalAlpha=1;
    }
    function drawDots(){
      const small=shown.length>250, factor=clamp(Math.pow(camera.zoom,.46),.65,3);
      const order=shown.slice().sort((a,b)=>a.depth-b.depth);
      for(const n of order){
        n.hit=0;if(!n.visible)continue;
        const hub=n===n.g.hub,tech=n.type==='technology';
        const radius=(sources?(hub?10:n.type==='publisher'?6.6:4.8):small?(hub?6.1:tech?3.1:1.25):(hub?7.6:tech?6.7:4.4))*n.scale*factor;
        const r=clamp(radius*(w<680?.84:1),.72,15);
        n.hit=r;
        ctx.globalAlpha=small?clamp(.75+n.depth/size*.37,.36,1):1;
        if(sources&&(hub||n.type==='publisher')){
          ctx.strokeStyle=n.g.color+(hub?'a5':'8c');ctx.lineWidth=1;
          ctx.beginPath();ctx.arc(n.sx,n.sy,r+(hub?4:2),0,tau);ctx.stroke();
          if(hub){
            ctx.strokeStyle=n.g.color+'4a';
            ctx.beginPath();ctx.arc(n.sx,n.sy,r+8,0,tau);ctx.stroke();
          }
        }
        const diameter=r*3.1;
        ctx.drawImage(r>3.4?n.g.large:n.g.small,n.sx-diameter/2,n.sy-diameter/2,diameter,diameter);
      }
      ctx.globalAlpha=1;
      for(const n of [hover,selected]){
        if(!n||!n.visible||(isolated&&!isolated.has(n)))continue;
        ctx.strokeStyle=n===selected?'#ffffff':n.g.color;ctx.lineWidth=1.2;
        ctx.beginPath();ctx.arc(n.sx,n.sy,n.hit+5,0,tau);ctx.stroke();
      }
    }
    function nameTag(n,text,dx,dy,priority=false){
      if(!n||!n.visible||!text)return;
      const tiny=w<680;
      ctx.font=(tiny?'500 11px':'500 13px')+' "Segoe UI", Arial, sans-serif';
      const title=text.length>34?text.slice(0,32)+'…':text;
      const tw=Math.ceil(ctx.measureText(title).width)+(tiny?17:21),th=tiny?23:27;
      const x=clamp(n.sx+dx-tw/2,6,w-tw-7),y=n.sy+dy-th/2;
      if(y<(tiny?147:101)||y>h-(tiny?115:68)-th||(!inspector.hidden&&!tiny&&x+tw>w-384))return;
      if(!priority&&bounds.some(b=>x<b.x+b.w+6&&x+tw+6>b.x&&y<b.y+b.h+4&&y+th+4>b.y))return;
      ctx.beginPath();ctx.moveTo(n.sx,n.sy);ctx.lineTo(x+tw/2,y+th/2);
      ctx.strokeStyle=n.g.color+'90';ctx.lineWidth=.8;ctx.stroke();
      ctx.beginPath();ctx.roundRect(x,y,tw,th,6);ctx.fillStyle='#08142bea';ctx.fill();
      ctx.strokeStyle=n.g.color+'85';ctx.stroke();
      ctx.fillStyle='#f2f7ff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,x+tw/2,y+th/2+.5);
      bounds.push({x,y,w:tw,h:th,n});
    }
    function annotate(){
      bounds=[];
      if(!labels)return;
      if(selected)nameTag(selected,selected.label,0,-32,true);
      if(sources&&camera.zoom>=1.65&&selected){
        for(const v of selected.neighbors)nameTag(v.node,v.node.label,0,v.node.sy>cy?24:-24);
      }
      const candidates=sources&&!isolated&&camera.zoom<1.65?hubs:isolated||!synthetic?shown:camera.zoom>2.2?shown.filter(n=>n.type==='technology'||n.type==='domain'):hubs;
      for(const n of candidates){
        if(n===selected||!n.visible||(sources&&bounds.some(b=>b.n===n)))continue;
        const hub=n===n.g.hub;
        const title=n.label, offset=hub&&(synthetic||sources)&&!isolated?clamp(unit*camera.zoom*122,26,88):26;
        const k=bounds.length;
        const vertical=n.sy>cy?1:-1;
        for(const [x,y] of [[0,vertical*offset],[0,-vertical*offset],[45,28],[-48,-25],[0,25]]){
          nameTag(n,title,x,y);
          if(bounds.length!==k)break;
        }
        if(bounds.length>28)break;
      }
    }
    function radarFrame(){
      const sidePanel=document.querySelector('#aw-panel:not([hidden])');
      const small=matchMedia('(max-width:800px)').matches;
      const canvasRect=canvas.getBoundingClientRect();
      const top=Math.max(74,$('.as-top').getBoundingClientRect().bottom-canvasRect.top+10);
      const bottom=small&&sidePanel
        ?Math.min(h-10,sidePanel.getBoundingClientRect().top-canvasRect.top-12)
        :h-(small?84:72);
      const extra=small?0:(!inspector.hidden&&w>710?Math.min(340,w*.32):0);
      cx=(w-extra)/2;cy=(top+Math.max(top+120,bottom))/2;
      const rad=Math.max(51,Math.min((w-extra-30)/2,(bottom-top-18)/2));
      const palette=window.ATLAS_RADAR.rings;
      const rings=c=>{ctx.beginPath();ctx.arc(cx,cy,c,0,tau);};
      ctx.clearRect(0,0,w,h);
      const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,rad*1.13);
      glow.addColorStop(0,'#274c6566');glow.addColorStop(1,'#0a142400');
      ctx.fillStyle=glow;ctx.fillRect(cx-rad*1.13,cy-rad*1.13,rad*2.26,rad*2.26);
      for(let j=palette.length-1;j>=0;j--){
        const s=palette[j]; rings(rad*s.end);
        ctx.fillStyle=s.color+(j===4?'15':'17');ctx.fill();
        ctx.strokeStyle=s.color+(j===4?'b0':'80');ctx.lineWidth=j===4?1.3:.9;
        if(j===4)ctx.setLineDash([4,4]);
        ctx.stroke();ctx.setLineDash([]);
      }
      ctx.lineWidth=1;
      const sectors=radar.out.sectors;
      for(const s of sectors){
        const a=s.angle+Math.PI/sectors.length;
        ctx.strokeStyle='#9ab1d249';ctx.beginPath();ctx.moveTo(cx,cy);
        ctx.lineTo(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad);ctx.stroke();
      }
      for(let i=0;i<96;i++){
        const a=i*tau/96, len=i%4===0?7:3;
        ctx.strokeStyle=i%4===0?'#b4cbef70':'#b4cbef40';
        ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*(rad+3),cy+Math.sin(a)*(rad+3));
        ctx.lineTo(cx+Math.cos(a)*(rad+3+len),cy+Math.sin(a)*(rad+3+len)); ctx.stroke();
      }
      ctx.font='600 '+(small?9:11)+'px "Cascadia Code", Consolas, monospace';
      ctx.textAlign='center';ctx.textBaseline='middle';
      for(let i=0;i<palette.length;i++){
        const s=palette[i], low=i?palette[i-1].end:0;
        const r=rad*(low+s.end)/2;
        ctx.fillStyle=s.color;
        const label=s.id.toUpperCase();
        ctx.strokeStyle='#071225';ctx.lineWidth=4;ctx.lineJoin='round';
        const angle=sectors.length?sectors[0].angle-Math.PI/sectors.length:-Math.PI/2;
        const lx=cx+r*Math.cos(angle),ly=cy+r*Math.sin(angle);
        ctx.strokeText(label,lx,ly);
        ctx.fillText(label,lx,ly);
      }
      const coords=radar.out.positions;
      const useLabels=labels&&!small&&coords.length<=18;
      bounds=[];
      for(const a of coords){
        const n=byId.get(a.id);
        n.sx=cx+a.x*rad;n.sy=cy+a.y*rad;n.visible=true;n.scale=1;n.depth=0;
        n.hit=coords.length>45?4.2:6;
      }
      const ids=new Set(coords.map(x=>x.id));
      if(selected&&ids.has(selected.id)){
        lines(selected.neighbors.filter(x=>ids.has(x.node.id)).map(x=>x.edge),selected.g.color,.58,1.1);
      }
      for(const a of coords){
        const n=byId.get(a.id),r=n.hit;
        ctx.drawImage(n.g.small,n.sx-r*1.8,n.sy-r*1.8,r*3.6,r*3.6);
        if(n===selected||n===hover){
          ctx.strokeStyle='#e5f4ff';ctx.lineWidth=1.2;
          ctx.beginPath();ctx.arc(n.sx,n.sy,r+4,0,tau);ctx.stroke();
        }
        if(useLabels)nameTag(n,n.label,0,22,n===selected);
      }
      if(!coords.length){
        ctx.font='500 13px Arial';ctx.fillStyle='#d4def2';
        ctx.fillText('No nodes match these filters',cx,cy+rad*.30);
      }
    }
    function setRadar(config){
      const active=!!config;
      if(!active&&!radar)return;
      if(active){
        const eligible=nodes.filter(n=>sources?n.type==='source':n.type==='technology');
        radar={config,out:window.ATLAS_RADAR.layout(eligible,graph.clusters,config)};
        if(spin)setSpin(false);
      }else radar=null;
      for(const sel of ['[data-as="spin"]','[data-as="plus"]','[data-as="minus"]'])$(sel).disabled=active;
      scene.classList.toggle('as-radar',active);
      canvas.dataset.projection=active?'radar':'spatial';
      canvas.dataset.visibleNodes=active?String(radar.out.positions.length):'';
      $('.as-title h1').textContent=active?'Technology radar':'Knowledge graph';
      $('.as-eyebrow').lastChild.textContent=(sources?'Source candidates':synthetic?'Synthetic dataset':'Curated snapshot')+(active?' · Radar':' · 3D');
      $('.as-zoom').textContent=active?'DISK':'100%';
      $('.as-desktop').textContent=active?'Click a node to inspect · Use panel filters':'Drag to orbit  /  Scroll to zoom  /  Click to inspect';
      $('.as-phone').textContent=active?'Tap a node to inspect':'Drag to orbit · Pinch to zoom · Tap a node';
      canvas.setAttribute('aria-label',active?'Technology radar. Use the Radar panel’s node list for keyboard selection.':'Interactive 3D graph. Use arrow keys to orbit, plus and minus to zoom, or search for a node.');
      hover=null;bounds=[];tip.hidden=true;count();request();
    }
    function draw(now){
      frame=0;if(!live||!w||!h)return;
      if(radar){radarFrame();return;}
      cameraFrame(now);sky();
      if(isolated)lines(links,'#8dbde6',.58,1.3);
      else {
        for(const g of groups.values())lines(g.edges,g.color,synthetic?.20:.62,synthetic?.65:1.1);
        lines(bridges,'#a1c6fa',synthetic?.25:.53,synthetic?.7:1.15);
      }
      if(selected&&!isolated)lines(selected.neighbors.map(x=>x.edge),selected.g.color,.93,1.4);
      drawDots();annotate();
      $('.as-zoom').textContent=Math.round(camera.zoom*100)+'%';
      if(tween||spin)request();
    }
    function showSet(set=null){
      isolated=set;
      shown=set?[...set]:nodes;
      links=set?edges.filter(e=>set.has(e.a)&&set.has(e.b)):edges;
      hover=null;tip.hidden=true;count();request();
    }
    function center(n,zoom){
      go({tx:n.x,ty:n.y,tz:n.z,dx:0,dy:0,zoom:clamp(zoom,.4,24)});
    }
    function focus(){
      if(!selected||radar){request();return;}
      const r=selected===selected.g.hub?205:122;
      center(selected,synthetic?clamp(size/r,2.5,8):2.1);
    }
    function setSpin(flag){
      spin=flag;scene.querySelector('[data-as="spin"]').setAttribute('aria-pressed',String(flag));request();
    }
    function reset(){
      selected=null;past=[];inspector.hidden=help.hidden=results.hidden=true;
      search.value='';if(!radar){showSet();setSpin(false);go(home);}else request();
    }
    function row(n,verb){
      return '<button data-node="'+n.i+'"><i class="as-dot" style="--c:'+n.g.color+'"></i><span class="as-result-copy"><small>'+esc(verb)+'</small>'+esc(n.label)+'</span>'+svg('arrow')+'</button>';
    }
    function inspect(n,record=true){
      if(!n)return;
      if(record&&selected&&selected!==n)past.push(selected);
      selected=n;tip.hidden=true;
      if(isolated)showSet(new Set([n,...n.neighbors.map(v=>v.node)]));
      const url=!n.synthetic&&/^https:\/\//i.test(n.url||'')?'<a href="'+esc(n.url)+'" target="_blank" rel="noopener noreferrer">Open source ↗</a>':'';
      inspector.innerHTML=tool('close','close','Close inspector','class="as-close"')+
        '<div class="as-section"><i class="as-dot" style="--c:'+n.g.color+'"></i>'+esc(n.type)+' · '+(sources?'Approval pending':n.synthetic?'Synthetic':'Curated demo')+'</div>'+
        '<h2>'+esc(n.label)+'</h2>'+(sources&&n.type!=='domain'?'<p class="as-meta">'+esc([n.publisher,n.kind,n.g.name].filter(Boolean).join(' · '))+'</p>':'')+'<p>'+esc(n.description)+'</p>'+url+
        '<div class="as-actions">'+(radar?'':('<button data-as="focus">'+svg('focus')+'Focus</button><button data-as="isolate">'+(isolated?'Show all':'Isolate')+'</button>'))+
        (past.length?tool('back','back','Back to previous node'):'')+((n.id.startsWith('source:')&&sources||n.id.startsWith('claim:'))?'<button data-as="draft-hdd">Draft hypothesis</button>':'')+'</div>'+
        '<div class="as-neighbors"><div class="as-section">'+fmt(n.neighbors.length)+' connections</div>'+
        n.neighbors.map(v=>row(v.node,(v.out?'→ ':'← ')+v.edge.label+' · '+v.node.type)).join('')+'</div>';
      inspector.scrollTop=0;inspector.hidden=false;help.hidden=results.hidden=true;search.value='';setSpin(false);
      focus();options.onNodeSelect?.(n.id);
    }
    function find(){
      const q=canon(search.value.trim());
      suggestions=nodes.filter(n=>q?n.searchable.includes(q):n.type==='domain')
        .sort((a,b)=>Number(canon(b.label)===q)-Number(canon(a.label)===q)||Number(canon(b.label).startsWith(q))-Number(canon(a.label).startsWith(q))).slice(0,12);
      results.innerHTML=suggestions.map(n=>row(n,n.type+' · '+n.g.name)).join('')||'<p>No matching nodes</p>';results.hidden=false;
    }
    function zoom(dir){
      if(radar)return;
      tween=null;camera.zoom=clamp(camera.zoom*dir,.4,24);request();
    }
    function pick(x,y){
      for(const b of bounds)if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return b.n;
      let hit=null,best=Infinity;
      for(const n of radar?radar.out.positions.map(v=>byId.get(v.id)):shown){
        if(!n.hit)continue;
        const d=Math.hypot(n.sx-x,n.sy-y);
        if(d>n.hit+7)continue;
        const score=d<=n.hit?-100-n.depth/size:d-n.hit;
        if(score<best){best=score;hit=n}
      }
      return hit;
    }
    const actions={
      'draft-hdd':()=>{if(selected)options.onRequestHypothesis?.(selected.id);},
      focus,reset,close:reset,plus:()=>zoom(1.35),minus:()=>zoom(1/1.35),
      spin:()=>setSpin(!spin),back:()=>inspect(past.pop(),false),
      labels:()=>{labels=!labels;$('[data-as="labels"]').setAttribute('aria-pressed',String(labels));request()},
      help:()=>{help.hidden=!help.hidden;if(!help.hidden)inspector.hidden=true;else inspector.hidden=!selected;request()},
      isolate:()=>{
        if(!selected||radar)return;
        if(isolated){showSet();inspect(selected,false);go(home)}
        else{showSet(new Set([selected,...selected.neighbors.map(v=>v.node)]));inspect(selected,false)}
      }
    };
    listen(scene,'click',e=>{
      const b=e.target.closest('button');
      if(!e.target.closest('.as-search-box'))results.hidden=true;
      if(!b)return;
      if(b.hasAttribute('data-node'))inspect(nodes[Number(b.dataset.node)]);
      else actions[b.dataset.as]?.();
    });
    $('#as-dataset').value=mode;
    listen($('#as-dataset'),'change',e=>options.onModeChange?.(e.target.value));
    listen(search,'input',find);listen(search,'focus',find);
    listen(search,'keydown',e=>{
      if(e.key==='Enter'){e.preventDefault();if(suggestions.length){search.blur();inspect(suggestions[0])}}
      if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus()}
    });
    listen(document,'keydown',e=>{
      if(!live||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.key==='Escape'){
        if(!results.hidden){results.hidden=true;search.blur()}
        else if(!help.hidden)actions.help();
        else reset();
        return;
      }
      if(e.target.matches('input,textarea,select'))return;
      if(e.key==='/'){e.preventDefault();search.focus();return}
      if(e.key==='Home'){reset();e.preventDefault();return}
      if(e.key==='+'||e.key==='='){zoom(1.25);return}
      if(e.key==='-'){zoom(.8);return}
      if(!radar&&e.target===canvas&&e.key.startsWith('Arrow')){
        e.preventDefault();tween=null;setSpin(false);
        camera.yaw+=e.key==='ArrowLeft'?-.11:e.key==='ArrowRight'?.11:0;
        camera.pitch=clamp(camera.pitch+(e.key==='ArrowDown'?.1:e.key==='ArrowUp'?-.1:0),-1.54,1.54);
        request();
      }
    });
    listen(canvas,'wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-160,160)*.0025))},{passive:false});
    const pointers=new Map();
    let moved=false;
    const pinch=()=>{const [a,b]=[...pointers.values()];return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
    const local=e=>{const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
    listen(canvas,'pointerdown',e=>{
      tween=null;setSpin(false);canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,local(e));moved=pointers.size>1;results.hidden=tip.hidden=true;hover=null;
    });
    listen(canvas,'pointermove',e=>{
      const {x,y}=local(e);
      const p=pointers.get(e.pointerId);
      if(!p){
        if(e.pointerType==='touch'||pointers.size||spin)return;
        const n=pick(x,y);if(n!==hover){hover=n;request()}
        canvas.style.cursor=n?'pointer':'grab';tip.hidden=!n;
        if(n){
          tip.innerHTML='<small>'+esc(n.type)+' · '+fmt(n.neighbors.length)+' links</small>'+esc(n.label);
          tip.style.left=clamp(x+15,5,w-tip.offsetWidth-5)+'px';tip.style.top=clamp(y+16,5,h-tip.offsetHeight-5)+'px';
        }
        return;
      }
      const dx=x-p.x,dy=y-p.y;
      if(!moved&&Math.hypot(dx,dy)<3)return;
      moved=true;
      if(radar)return;
      const before=pointers.size===2?pinch():0;
      pointers.set(e.pointerId,{x,y});
      if(before){zoom(pinch()/before);return}
      if(e.shiftKey){camera.dx+=dx;camera.dy+=dy}
      else{camera.yaw+=dx*.006;camera.pitch=clamp(camera.pitch-dy*.006,-1.54,1.54)}
      request();
    });
    listen(canvas,'pointerup',e=>{
      const {x,y}=local(e);pointers.delete(e.pointerId);
      if(!moved){const n=pick(x,y);if(n)inspect(n)}
    });
    listen(canvas,'pointercancel',e=>{pointers.delete(e.pointerId);moved=true});
    listen(canvas,'pointerleave',()=>{hover=null;tip.hidden=true;request()});
    const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(scene);
    count();resize();
    if(options.selectedId&&byId.has(options.selectedId))inspect(byId.get(options.selectedId));
    const destroy=()=>{live=false;abort.abort();resizeObserver.disconnect();cancelAnimationFrame(frame);scene.remove()};
    destroy.focus=id=>{if(!live||!byId.has(id))return false;inspect(byId.get(id));return true};
    destroy.setRadar=setRadar;
    return destroy;
  }
  window.ATLAS_SPACE={mount};
})();
