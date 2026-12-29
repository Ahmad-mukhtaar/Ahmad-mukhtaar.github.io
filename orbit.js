"use strict";
(() => {
  const $=s=>document.querySelector(s);
  const tr=(en,fi)=>root.lang==="fi"?fi:en;
  const {sin,cos,atan2,asin,sqrt,PI}=Math, tau=2*PI, rad=PI/180;
  const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
  const spin=([x,y,z],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z];
  const tilt=([x,y,z],a)=>[x,y*cos(a)-z*sin(a),y*sin(a)+z*cos(a)];
  const scale=(v,s)=>v.map(x=>s*x);
  const add=(a,b)=>a.map((x,i)=>x+b[i]);
  function path(ctx,pts,color,width=1,fill=false){
    ctx.beginPath();
    for(const [x,y] of pts)ctx.lineTo(x,y);
    if(fill){ctx.fillStyle=color;ctx.fill();}
    else {ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  }
  // Orthographic model in body coordinates. The near faces stay visible
  // throughout the small attitude changes, so paint them back to front.
  function craft(c,x,y,size,angle,pitch){
    const yaw=.32+.14*sin(2*angle),cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
    function point(a,b,d){return [a*cy+d*sy,b*cp+(a*sy-d*cy)*sp];}
    c.save();c.translate(x,y);c.rotate(angle);c.scale(size/120,size/120);
    c.lineJoin="round";
    function plane(a,b,d,paint){
      c.save();c.transform(cy,sy*sp,0,cp,...point(a,b,d));paint();c.restore();
    }
    function gradient(x1,y1,x2,y2,colors){
      const g=c.createLinearGradient(x1,y1,x2,y2);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
      return g;
    }
    function rect(a,b,w,h,color){c.fillStyle=color;c.fillRect(a,b,w,h);}
    function plate(a,b,d,w,h,depth,paint){
      const at=(u,v,z)=>point(a+u,b+v,d+z);
      path(c,[at(0,0,-depth),at(0,h,-depth),at(0,h,0),at(0,0,0)],"#57636b",1,true);
      path(c,[at(0,h,-depth),at(w,h,-depth),at(w,h,0),at(0,h,0)],"#192535",1,true);
      plane(a,b,d,paint);
    }
    const foil=()=>gradient(0,0,24,16,["#805022","#ffe690","#be7226","#ffdb76","#94511e"]);
    const edge="#e6ebeb";
    // Twin split solar wings with a moving specular reflection.
    plane(0,0,-3,()=>{rect(-27,-9,54,4,"#596371");rect(-27,-9,54,1.3,edge);});
    for(const side of [-1,1]){
      const start=side===1?19:-57;
      for(let j=0;j<2;j++){
        const a=start+19.5*j;
        plate(a,-21,0,18.5,26,2,()=>{
          rect(0,0,18.5,26,gradient(0,0,18,26,[edge,"#8aabb9","#d4dfe2"]));
          const glint=65*sin(4*pitch)-a;
          rect(.85,.85,16.8,24.3,gradient(glint-33,0,glint+28,20,
            ["#101e38","#193866","#4b88ad","#193e75","#14243c"]));
          for(let k=1;k<4;k++)rect(1,k*6.4,16.5,.52,"#b5d5e0bb");
          rect(9,1,.6,24,"#cedcebca");
          rect(1,1,16.5,.45,"#e3f7ff");
        });
      }
      plane(side*16,-7,0,()=>rect(-1.6,-3,3.2,6,"#d39840"));
    }
    // Braced deployable array, with a separate metallic rim and module seams.
    for(const side of [-1,1]){
      const brace=[point(side*8,6,-5),point(side*28,22,-4)];
      path(c,brace,"#263442",2.5);path(c,brace,"#cfdae2",1.25);
    }
    plate(-36,18,2,72,13,3,()=>{
      rect(0,0,72,13,"#523a26");
      rect(0,0,72,1.2,"#fff1c8");
      for(let i=0;i<6;i++){
        const a=i*12+.6;
        rect(a,1.2,10.8,10.8,gradient(a,0,a+10,12,["#fff0ab","#d69a45","#986025"]));
        for(let j=1;j<5;j++)rect(a+.4,1.2+j*2.15,10,.35,"#79501c");
        rect(a+.3,1.2,.7,10,"#fff0bb");
      }
    });
    plate(-8,6,6,16,13,6,()=>{rect(0,0,16,13,"#59697b");rect(3,0,10,12,"#bac4c6");});
    plate(-13,-16,11,26,26,19,()=>{
      rect(0,0,26,26,foil());
      path(c,[[0,0],[9,4],[4,13],[0,20]],"#fff2c3ad",1,true);
      path(c,[[25,2],[18,18],[26,25]],"#7d441caa",1,true);
      for(const p of [1,23])rect(p,0,1.3,26,edge);
      for(const p of [2,21])rect(0,p,26,1,"#77512d");
    });
    plate(-8,-11,14,16,15,3,()=>{
      rect(0,0,16,15,gradient(0,0,14,15,["#fff","#8b9aa6","#eeeee4"]));
      rect(2,2,12,11,"#334655");
      for(let j=0;j<3;j++)rect(3,3+j*3,10,1,"#96a5ac");
    });
    c.restore();
  }
  // Illustrative passes over the three regional plates. The interactive
  // simulator below has its own clock and orbital elements.
  const plate=$(".planet img"), arc=$(".planet canvas").getContext("2d");
  const regions=[["europe","Europe","Eurooppa"],["asia","South Asia","Etelä-Aasia"],["america","North America","Pohjois-Amerikka"]];
  const assets=new URL(".",plate.src),flight=$("#flight");
  let region=0,pending=0,request=0,passVisible=false,passPaused=reduced.matches;
  let previousPlate;
  async function changeRegion(delta){
    const id=++request;
    pending=(pending+delta+regions.length)%regions.length;
    const target=pending;
    const [file,en,fi]=regions[target];
    const next=new Image();
    next.src=new URL(file+".webp",assets).href;
    try{await next.decode();}catch{if(id===request)pending=region;return;}
    if(id!==request)return;
    previousPlate?.remove();
    if(!reduced.matches&&!passPaused){
      const old=plate.cloneNode();
      old.alt="";
      old.loading="eager";
      plate.after(old);
      previousPlate=old;
      const fade=old.animate([{opacity:1},{opacity:0}],{duration:850,easing:"ease-in-out"});
      fade.onfinish=()=>old.remove();
    }
    region=target;
    plate.src=next.src;
    $("#location").textContent=tr(en,fi);
  }
  $("#west").onclick=()=>changeRegion(-1);
  $("#east").onclick=()=>changeRegion(1);

  // Orthographic projection of a tilted circle. Show the near-side pass
  // and a short stretch beyond each limb, then cut to the next region.
  const trackRadius=560, rise=68, limb=.41, duration=16;
  const span=PI+2*limb;
  const sprite=document.createElement("canvas");
  sprite.width=sprite.height=208;
  const model=sprite.getContext("2d");
  let elapsed=3.1;
  function drawPass(){
    const phase=elapsed/duration*span-limb;
    const x=-trackRadius*cos(phase),y=rise*sin(phase);
    const depth=sin(phase),bearing=atan2(rise*cos(phase),trackRadius*sin(phase));
    const alpha=clamp(Math.min(elapsed,duration-elapsed)/1.35,0,1);
    arc.clearRect(0,0,1100,1100);
    arc.save();
    arc.translate(550,550);
    arc.rotate(.61);
    function segment(a,b,stroke,width){
      arc.beginPath();
      arc.ellipse(0,0,trackRadius,rise,0,PI-a,PI-b,true);
      arc.strokeStyle=stroke;
      arc.lineWidth=width;
      arc.stroke();
    }
    segment(-limb,PI+limb,"#ffdd9b88",1.7);
    arc.globalAlpha=alpha;
    const tail=Math.max(-limb,phase-.75);
    const streak=arc.createLinearGradient(-trackRadius*cos(tail),rise*sin(tail),x,y);
    streak.addColorStop(0,"#ffcf8300");
    streak.addColorStop(1,"#ffdc95");
    segment(tail,phase,streak,3);
    const size=120+36*depth;
    const attitude=bearing*.48-.16;
    // Composite the shadow once for the whole craft, not for each panel.
    model.clearRect(0,0,208,208);
    craft(model,104,104,size,attitude,.54+.23*cos(phase));
    arc.shadowColor="#020a1f99";arc.shadowBlur=6;arc.shadowOffsetY=3;
    arc.drawImage(sprite,x-104,y-104);
    arc.restore();
  }
  function advancePass(dt){
    const before=elapsed;
    elapsed+=dt;
    if(before<duration-.45&&elapsed>=duration-.45)changeRegion(1);
    if(elapsed>=duration)elapsed-=duration;
    drawPass();
  }
  function pausePass(stop){
    passPaused=stop;
    if(stop){
      ++request;
      pending=region;
      previousPlate?.remove();
    }
    const label=stop?tr("Play satellite passes","Käynnistä ylilennot"):tr("Pause satellite passes","Keskeytä ylilennot");
    flight.title=label;
    flight.setAttribute("aria-label",label);
    flight.querySelector("path").setAttribute("d",stop?"M7 4l12 8-12 8Z":"M9 5v14M15 5v14");
    drawPass();
    schedule();
  }
  flight.onclick=()=>pausePass(!passPaused);

  const sat=$("#satellite"),mini=sat.querySelector("canvas").getContext("2d");
  const modal=$("#earth"),globe=$("#globe"),ctx=globe.getContext("2d");
  const baseURL=new URL(".",document.currentScript.src);
  let angle=.08,portraitVisible=true,orbitPaused=reduced.matches;
  function miniature(dt){
    if(!orbitPaused)angle+=dt*tau/30;
    const [x,y]=spin([241*cos(angle),153*sin(angle),0],-36*rad);
    sat.style.left=(50+x/4.4)+"%";sat.style.top=(50+y/5.3)+"%";
    const behind=!orbitPaused && sin(angle)<0 && !sat.matches(":focus-visible");
    sat.style.opacity=behind?clamp((Math.hypot(x/180,y/245)-.88)*6,0,1):1;
    sat.style.pointerEvents=Number(sat.style.opacity)<.25?"none":"auto";
    const width=mini.canvas.width;
    mini.clearRect(0,0,width,width);
    const depth=sin(angle);
    craft(mini,width/2,width/2,width*(.91+.045*depth),-.63+.14*depth,.51+.16*cos(angle));
  }
  // Keyboard focus keeps the craft visible without stopping its orbit.
  sat.onfocus=sat.onblur=()=>miniature(0);
  // A circular two-body orbit in an Earth-fixed frame. Distances in km, time in seconds.
  const radius=6371,altitude=550,inclination=97.6*rad,rotation=tau/86164;
  const meanMotion=sqrt(398600.4418/(radius+altitude)**3),period=tau/meanMotion;
  const position=t=>spin(tilt([cos(.69+meanMotion*t),sin(.69+meanMotion*t),0],inclination),.44-t*rotation);
  const coordinates=([x,y,z])=>[atan2(y,x),asin(clamp(z,-1,1))];
  let orbitStart=0,longitude=.33,latitude=.69,time=0,rate=120,tracking=true,radar=true,running=false;
  function project(p){
    const [x,y,z]=spin(p,-longitude);
    return [y,x*sin(latitude)-z*cos(latitude),x*cos(latitude)+z*sin(latitude)];
  }
  // Load the public-domain land geometry only when the globe is opened.
  let loaded=false;
  function loadLand(){
    if(loaded)return;
    const script=document.createElement("script");
    script.src=new URL("coast.js",baseURL).href;
    script.onload=()=>{loaded=true;buildSurface();render();};
    script.onerror=()=>{$("#hint").textContent=tr("Map unavailable. Reopen to retry.","Kartta ei latautunut. Avaa näkymä uudelleen.");};
    document.head.append(script);
  }
  const atlas=document.createElement("canvas"),surface=document.createElement("canvas");
  atlas.width=2048;atlas.height=1024;
  let raster=null,software=false;
  function buildSurface(){
    const c=atlas.getContext("2d");
    c.fillStyle="#15425b";c.fillRect(0,0,2048,1024);
    c.fillStyle="#8cae95";c.strokeStyle="#c6d9bb";c.lineWidth=1.2;
    for(const polygon of window.landPolygons){
      c.beginPath();
      for(const ring of polygon){
        ring.forEach(([lon,lat],i)=>c[i?"lineTo":"moveTo"]((lon+180)*2048/360,(90-lat)*1024/180));
        c.closePath();
      }
      c.fill("evenodd");c.stroke();
    }
    c.strokeStyle="#dbece642";c.lineWidth=1;
    for(let i=0;i<24;i++){
      const n=i*2048/24;c.beginPath();c.moveTo(n,0);c.lineTo(n,1024);c.moveTo(0,n);c.lineTo(2048,n);c.stroke();
    }
    raster=renderer(atlas);
  }
  function renderer(map){
    const gl=surface.getContext("webgl",{alpha:true,premultipliedAlpha:false});
    if(!gl)return cpu(map);
    const program=gl.createProgram();
    function attach(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);
    }
    attach(gl.VERTEX_SHADER,`attribute vec2 a; varying vec2 uv;
      void main(){uv=a;gl_Position=vec4(a,0.,1.);}`);
    attach(gl.FRAGMENT_SHADER,`precision highp float;
      varying vec2 uv; uniform sampler2D atlas; uniform vec3 view;
      void main(){
        float r=dot(uv,uv);if(r>1.) discard;
        float z=sqrt(max(0.,1.-r));
        float lat=asin(clamp(uv.y*cos(view.y)+z*sin(view.y),-1.,1.));
        float lon=atan(uv.x,z*cos(view.y)-uv.y*sin(view.y))+view.x;
        vec2 st=vec2(fract(0.5+lon/6.283185307),0.5-lat/3.141592654);
        vec3 base=texture2D(atlas,st).rgb;
        float light=cos(lat)*cos(lon-view.z);
        vec3 color=base*(0.23+0.55*smoothstep(-0.15,0.18,light)+0.29*max(0.,light));
        color+=vec3(.18,.42,.55)*pow(1.-z,3.);
        gl_FragColor=vec4(color,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return cpu(map);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(program,"a");
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map);
    gl.generateMipmap(gl.TEXTURE_2D);
    const view=gl.getUniformLocation(program,"view");
    return (n,sun)=>{
      if(surface.width!==n||surface.height!==n){surface.width=n;surface.height=n;gl.viewport(0,0,n,n);}
      gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform3f(view,longitude,latitude,sun);
      gl.drawArrays(gl.TRIANGLES,0,3);return surface;
    };
  }
  // Orthographic software fallback for browsers without WebGL.
  function cpu(map){
    software=true;
    const tile=document.createElement("canvas"),n=360;
    tile.width=tile.height=n;
    const c=tile.getContext("2d"),out=c.createImageData(n,n);
    const data=map.getContext("2d").getImageData(0,0,2048,1024).data;
    const samples=[];
    for(let i=0;i<n*n;i++){
      const x=2*(i%n+.5)/n-1,y=1-2*(Math.floor(i/n)+.5)/n;
      if(x*x+y*y<1)samples.push([i*4,x,y,sqrt(1-x*x-y*y)]);
    }
    return (_,sun)=>{
      const a=cos(latitude),b=sin(latitude);
      for(const [k,x,y,z] of samples){
        const lon=atan2(x,z*a-y*b)+longitude,lat=asin(clamp(y*a+z*b,-1,1));
        const j=4*((Math.floor(1024+lon*2048/tau)&2047)+2048*clamp(Math.floor(512-lat*1024/PI),0,1023));
        const light=.23+.8*clamp(.5+2*cos(lat)*cos(lon-sun),0,1);
        for(let l=0;l<3;l++)out.data[k+l]=data[j+l]*light;
        out.data[k+3]=255;
      }
      c.putImageData(out,0,0);return tile;
    };
  }

  function render(){
    if(!modal.open)return;
    const dpr=Math.min(devicePixelRatio||1,2),w=globe.clientWidth,h=globe.clientHeight;
    if(!w||!h)return;
    if(globe.width!==Math.round(w*dpr)||globe.height!==Math.round(h*dpr)){
      globe.width=Math.round(w*dpr);globe.height=Math.round(h*dpr);
    }
    const p=position(time),[lon,lat]=coordinates(p);
    if(tracking){longitude=lon-.78;latitude=clamp(lat-.29,-1.47,1.47);}
    const r=Math.min(w,h)*.395;
    ctx.setTransform(dpr,0,0,dpr,w*dpr/2,h*dpr/2);
    ctx.clearRect(-w/2,-h/2,w,h);
    const halo=ctx.createRadialGradient(0,0,r*.98,0,0,r*1.14);
    halo.addColorStop(0,"#77d7fe66");halo.addColorStop(1,"#517ca000");
    ctx.fillStyle=halo;ctx.fillRect(-r*1.15,-r*1.15,r*2.3,r*2.3);
    if(raster)ctx.drawImage(raster(Math.min(1440,Math.ceil(2*r*dpr)),.95-time*rotation),-r,-r,2*r,2*r);
    else {ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fillStyle="#113649";ctx.fill();}
    const screen=v=>scale(project(v),r);
    const visible=([x,y,z])=>z>=0||x*x+y*y>r*r;
    function trace(get,color,width){
      let prev=null;ctx.beginPath();
      for(let i=-180;i<=180;i++){
        const a=screen(get(i));
        if(visible(a)){
          if(prev)ctx.lineTo(a[0],a[1]);else ctx.moveTo(a[0],a[1]);
          prev=a;
        }else prev=null;
      }
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    const orbitalRadius=1+altitude/radius;
    trace(i=>scale(spin(position(time+i*period/360),rotation*i*period/360),orbitalRadius),"#b5dfef85",1);
    ctx.setLineDash([4,4]);
    trace(i=>position(time+i*period/360),"#ffca74",1.65);ctx.setLineDash([]);
    const satellite=screen(scale(p,orbitalRadius));
    if(radar){
      // A fading swath follows the same side-looking geometry in the rotating frame.
      const edge=(dt,a)=>{
        const normal=spin(tilt([0,0,1],inclination),.44-(time+dt)*rotation);
        return screen(add(scale(position(time+dt),cos(a)),scale(normal,sin(a))));
      };
      for(let j=40;j>0;j--){
        const start=-j*20, end=start+21;
        const strip=[edge(start,.04),edge(start,.11),edge(end,.11),edge(end,.04)];
        if(strip.every(v=>v[2]>0)){
          ctx.globalAlpha=.72*(1-j/41);
          path(ctx,strip,"#ffbe53",1,true);
          path(ctx,[strip[0],strip[3]],"#fff2ac",1);
        }
      }
      ctx.globalAlpha=1;
    }
    if(visible(satellite)){
      if(radar){
        const normal=spin(tilt([0,0,1],inclination),.44-time*rotation);
        const point=(dt,a)=>screen(add(scale(position(time+dt),cos(a)),scale(normal,sin(a))));
        const footprint=[point(-18,.04),point(18,.04),point(18,.11),point(-18,.11)];
        if(footprint.every(a=>a[2]>0)){
          path(ctx,[satellite,footprint[0],footprint[1],footprint[2],footprint[3]],"#fff2ab55",1,true);
          path(ctx,footprint,"#ffbf57",1,true);
          path(ctx,[footprint[0],satellite,footprint[2]],"#ffeab5",1);
        }
      }
      const future=screen(position(time+1)),now=screen(p);
      const bearing=atan2(future[1]-now[1],future[0]-now[0]);
      craft(ctx,satellite[0],satellite[1],clamp(r*.25,34,78),bearing+PI/2,.67);
    }
    $("#coords").textContent=(Math.abs(lat/rad)).toFixed(1)+"°"+(lat>=0?"N":"S")+"  "+Math.abs(lon/rad).toFixed(1)+"°"+(lon>=0?"E":"W");
    if(time>orbitStart+period)orbitStart=Math.floor(time/period)*period;
    $("#time").value=Math.round((time-orbitStart)/period*1000);
  }
  let frame=0,last=0;
  function tick(now){
    const dt=(now-last)/1000;
    if(dt>=(modal.open&&software?1/15:1/30)){
      last=now;
      if(modal.open){time+=rate*Math.min(.12,dt);render();}
      else {
        if(portraitVisible&&!orbitPaused)miniature(Math.min(.12,dt));
        if(passVisible&&!passPaused)advancePass(Math.min(.12,dt));
      }
    }
    frame=requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(frame);last=performance.now();
    const active=(portraitVisible&&!orbitPaused)||(passVisible&&!passPaused);
    if(!document.hidden&&(modal.open?running:active)){
      frame=requestAnimationFrame(tick);
    }
  }
  function play(value){
    running=value;
    $("#run").textContent=running?tr("Pause","Tauko"):tr("Play","Toista");
    schedule();
  }
  function follow(value){tracking=value;$("#follow").setAttribute("aria-pressed",String(value));}
  function openEarth(){
    if(modal.open)return;
    loadLand();modal.showModal();
    document.dispatchEvent(new Event("earthchange"));
    play(!reduced.matches);render();
  }
  sat.onclick=$("#explore").onclick=openEarth;
  $("#leave").onclick=()=>modal.close();
  modal.onclose=()=>{
    document.dispatchEvent(new Event("earthchange"));schedule();
  };
  $("#speed").title=tr("Change simulation speed","Vaihda nopeutta");
  $("#period").textContent=(period/60).toFixed(1)+" min";
  $("#run").onclick=()=>play(!running);
  $("#follow").onclick=()=>{follow(!tracking);render();};
  $("#radar").onclick=()=>{radar=!radar;$("#radar").setAttribute("aria-pressed",String(radar));render();};
  $("#speed").onclick=()=>{rate=rate===120?300:rate===300?1:120;$("#speed").textContent=rate+"×";};
  $("#time").oninput=e=>{
    play(false);time=orbitStart+Number(e.target.value)*period/1000;render();
  };
  let drag=null;
  function rotate(x,y){
    follow(false);longitude+=x;latitude=clamp(latitude+y,-PI/2,PI/2);render();
  }
  globe.onpointerdown=e=>{globe.setPointerCapture(e.pointerId);drag=e;};
  globe.onpointermove=e=>{
    if(!drag||drag.pointerId!==e.pointerId)return;
    const s=2.6/Math.min(globe.clientWidth,globe.clientHeight);
    rotate((drag.clientX-e.clientX)*s,(e.clientY-drag.clientY)*s);drag=e;
  };
  globe.onlostpointercapture=()=>{drag=null;};
  globe.onkeydown=e=>{
    const v={ArrowUp:[0,.12],ArrowDown:[0,-.12],ArrowLeft:[-.12,0],ArrowRight:[.12,0]}[e.key];
    if(v){e.preventDefault();rotate(...v);}
  };
  const orbitToggle=$("#orbit-toggle");
  function pauseOrbit(stop){
    orbitPaused=stop;
    const label=stop?tr("Resume orbit","Jatka kiertoa"):tr("Pause orbit","Keskeytä kierto");
    orbitToggle.title=label;
    orbitToggle.setAttribute("aria-label",label);
    orbitToggle.querySelector("path").setAttribute("d",stop?"M7 4l12 8-12 8Z":"M9 5v14M15 5v14");
    miniature(0);
    schedule();
  }
  orbitToggle.onclick=()=>pauseOrbit(!orbitPaused);
  reduced.addEventListener("change",()=>{
    if(reduced.matches)play(false);
    pauseOrbit(reduced.matches);
    if(reduced.matches)elapsed=3.1;
    pausePass(reduced.matches);
  });
  new IntersectionObserver(([entry])=>{
    passVisible=entry.isIntersecting;
    schedule();
  }).observe(arc.canvas);
  new ResizeObserver(render).observe(globe);
  new IntersectionObserver(([entry])=>{portraitVisible=entry.isIntersecting;schedule();}).observe($(".portrait"));
  document.addEventListener("visibilitychange",schedule);
  sat.hidden=$("#explore").hidden=orbitToggle.hidden=false;
  flight.hidden=false;
  pausePass(passPaused);
  pauseOrbit(orbitPaused);
})();
