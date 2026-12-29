"use strict";
// Draw in a fixed coordinate system, independent of pixel density.
const studies = (() => {
  const {sin,cos,PI,exp,sqrt,round} = Math;
  const tau = 2*PI;
  const list = (n,fn) => Array.from({length:n},(_,i)=>fn(i));
  let seed = 314159;
  const random = () => (seed = seed*16807%2147483647)/2147483647;
  const normal = () => sqrt(-2*Math.log(random()))*cos(tau*random());
  const gaussian = x => exp(-x*x/2);
  const clamp = x => Math.max(0,Math.min(1,x));
  const dots = list(500,()=>[random(),random()]);
  const scatter = list(48,()=>[random()*350+35,normal()*13]);
  const avgX = scatter.reduce((s,[x])=>s+x,0)/scatter.length;
  const avgY = scatter.reduce((s,[,y])=>s+y,0)/scatter.length;
  const slope = scatter.reduce((s,[x,y])=>s+(x-avgX)*(y-avgY),0)/
    scatter.reduce((s,[x])=>s+(x-avgX)**2,0);
  const walks = list(9,()=>{
    let y=65;
    return list(200,i=>[i*2+10,y+=normal()*1.8]);
  });
  const samples = list(800,()=>normal());
  const means = [1,2,4,8,16,32].map(n=>list(1200,()=>
    list(n,random).reduce((a,b)=>a+b)/n));
  // Fourth order Runge-Kutta integration of the Lorenz equations.
  function flow([x,y,z]) { return [10*(y-x),x*(28-z)-y,x*y-8*z/3]; }
  const step = (a,b,h)=>a.map((v,i)=>v+h*b[i]);
  let state=[1,1,1];
  const attractor=list(12100,()=>{
    const a=flow(state),b=flow(step(state,a,.005)),c=flow(step(state,b,.005)),d=flow(step(state,c,.01));
    state=state.map((x,i)=>x+.01*(a[i]+2*b[i]+2*c[i]+d[i])/6);
    return state;
  }).slice(100);
  let ctx,ink,gold,line,rotation;
  function stroke(points,color=ink,width=1,opacity=1) {
    ctx.beginPath();
    for(const [x,y] of points) ctx.lineTo(x,y);
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=opacity;ctx.stroke();
    ctx.globalAlpha=1;
  }
  function dot(x,y,r=2,color=ink,filled=true) {
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    ctx.lineWidth=.9;ctx.strokeStyle=color;ctx.fillStyle=color;
    if(filled)ctx.fill();else ctx.stroke();
  }
  function label(text,x,y) {
    ctx.fillStyle=ink;ctx.font="italic 16px Georgia, serif";ctx.fillText(text,x,y);
  }
  function curve(fn,color=ink,width=1.6) {
    stroke(list(201,i=>[10+i*2,fn(10+i*2)]),color,width);
  }
  function histogram(data,map) {
    const bins=Array(40).fill(0);
    data.forEach(v=>{const i=Math.floor(map(v));if(i>=0&&i<40)bins[i]++;});
    const scale=93/Math.max(...bins,1);
    bins.forEach((v,i)=>{
      ctx.fillStyle=ink;ctx.globalAlpha=.46;
      ctx.fillRect(10+i*10,114-v*scale,8,v*scale);
    });
    ctx.globalAlpha=1;
    stroke([[10,115],[410,115]],line);
  }
  // One synthetic river delta, shared by the optical and radar renderings.
  // Stylized scattering and speckle, independent of the mathematical samples.
  let pair;
  function landscape(){
    const width=840,height=260;
    const plates=[0,1].map(()=>{
      const sheet=document.createElement("canvas");
      sheet.width=width;sheet.height=height;
      const pen=sheet.getContext("2d");
      return {sheet,pen,pixels:pen.createImageData(width,height)};
    });
    let state=4312;
    const noise=()=> (state=state*16807%2147483647)/2147483647;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const u=x*.89+y*.45,v=y*.89-x*.45;
      const river=y-129-63*sin(x*.016)-15*sin(x*.039);
      const water=Math.abs(river)<15+6*sin(x*.03)||Math.abs(river+88*sin(x*.009))<5||x<55+24*cos(y*.027);
      const town=!water&&((x-470)**2+(y-107)**2<7200||(x-211)**2+(y-205)**2<3800);
      const road=Math.abs(v%42)<2||Math.abs(u%53)<2;
      const parcel=sin(Math.floor(u/53)*91+Math.floor(v/42)*23);
      const grain=noise()*23;
      const optical=water?[41,81,91]:road?[185,169,131]:town?[161,152,134]:
        [106+parcel*33,126+parcel*18,77+parcel*12];
      const intensity=water?13:road?49:town?172:85+parcel*24;
      const echo=clamp(intensity*sqrt(-Math.log(noise()))/255)*255;
      const at=(y*width+x)*4;
      for(let k=0;k<3;k++){
        plates[0].pixels.data[at+k]=optical[k]+grain;
        plates[1].pixels.data[at+k]=echo;
      }
      for(const plate of plates)plate.pixels.data[at+3]=255;
    }
    for(const plate of plates)plate.pen.putImageData(plate.pixels,0,0);
    return plates.map(p=>p.sheet);
  }
  const panels=[
    ["Fourier series","Fourier-sarja","Rotating vectors trace a partial sum of a square wave.","Pyörivät vektorit piirtävät kanttiaallon osasumman.",t=>{
      const phase=t*tau*3;
      let x=74,y=65;
      const wave=a=>[1,3,5,7,9].reduce((s,n)=>s-40*sin(n*a)/n,65);
      for(const n of [1,3,5,7,9]){
        const r=40/n;
        dot(x,y,r,ink,false);
        const point=[x+r*cos(n*phase),y-r*sin(n*phase)];
        stroke([[x,y],point],gold,1.3);
        dot(x,y,1.8,gold);[x,y]=point;
      }
      stroke([[155,65],[410,65]],line);
      stroke([[x,y],[155,y]],gold);
      stroke(list(256,i=>[155+i,wave(phase-i*.046)]),ink,1.7);
      dot(155,y,3.2,gold);
    }],
    ["Bayesian updating","Bayes-päättely","A normal prior narrows as observations arrive.","Normaalijakautunut priori tarkentuu havaintojen myötä.",t=>{
      const n=t*16,mu=(210+278*n)/(1+n),sd=76/sqrt(1+n);
      stroke([[10,116],[410,116]],line);
      curve(x=>116-24*gaussian((x-210)/76),gold,1.3);
      curve(x=>116-24*sqrt(1+n)*gaussian((x-mu)/sd));
      label("p(θ | x) ∝ p(x | θ) p(θ)",16,35);
    }],
    ["Normal distribution","Normaalijakauma","Standard normal samples fill a histogram.","Normaalijakauman otokset muodostavat histogrammin.",t=>{
      histogram(samples.slice(0,30+Math.floor(t*770)),v=>20+6*v);
      curve(x=>114-93*gaussian((x-210)/60),gold);
    }],
    ["Linear regression","Lineaarinen regressio","A fitted line minimizes squared residuals.","Suora minimoi jäännösten neliösumman.",t=>{
      const move=clamp(1-t*1.35)**2;
      const fit=x=>65-.18*(x-210)+avgY+(slope+.34*move)*(x-avgX);
      for(const [x,v] of scatter){
        const y=65-.18*(x-210)+v;
        stroke([[x,y],[x,fit(x)]],gold,.85,.66);dot(x,y,2.2);
      }
      curve(fit,gold,1.9);
    }],
    ["Central limit theorem","Keskeinen raja-arvolause","Means of uniform samples cluster around one half.","Tasajakauman otoskeskiarvot keskittyvät arvon 0,5 ympärille.",t=>{
      const i=Math.min(5,Math.floor(t*6)),n=2**i;
      histogram(means[i],v=>40*v);
      curve(x=>114-93*gaussian((x-210)*sqrt(12*n)/400),gold);
      label("n = "+n,15,18);
    }],
    ["Gradient descent","Gradienttilasku","Steps down a quadratic surface approach its minimum.","Askeleet lähestyvät neliöfunktion minimiä.",t=>{
      const f=x=>112-.0025*(x-210)**2;
      curve(f);
      const points=list(17,i=>{const x=210-192*.73**i;return [x,f(x)];});
      const k=t*15,i=Math.floor(k);
      const x=points[i][0]+(points[i+1][0]-points[i][0])*(k-i);
      for(const [a,b] of points.slice(0,i+1))dot(a,b,2,gold);
      dot(x,f(x),4,gold);
    }],
    ["Monte Carlo","Monte Carlo","Random points inside a circle estimate pi.","Ympyrän sisään osuvien pisteiden osuus antaa piin likiarvon.",t=>{
      const n=20+Math.floor(t*480);
      let count=0;
      ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.strokeRect(52,9,112,112);
      dot(108,65,56,gold,false);
      for(const [x,y] of dots.slice(0,n)){
        const hit=(x-.5)**2+(y-.5)**2<=.25;
        if(hit)count++;
        dot(52+x*112,9+y*112,1.25,hit?ink:gold);
      }
      label("π ≈ 4 × "+count+" / "+n,210,56);
      label("≈ "+(4*count/n).toFixed(4),210,83);
    }],
    ["Neural network","Neuroverkko","Signals pass between successive layers.","Signaalit etenevät kerroksesta toiseen.",t=>{
      const layers=[3,5,5,2].map((n,i)=>list(n,j=>[42+112*i,65+(j-(n-1)/2)*25]));
      layers.forEach((nodes,i)=>{
        for(const a of nodes)for(const b of layers[i+1]||[]){
          stroke([a,b],ink,.85,.32);
          const u=t*9%3-i;
          if(u>=0&&u<1)dot(a[0]+112*u,a[1]+(b[1]-a[1])*u,1.85,gold);
        }
      });
      layers.flat().forEach(([x,y])=>dot(x,y,4));
    }],
    ["Brownian motion","Brownin liike","Independent random paths over time.","Riippumattomat satunnaispolut ajan funktiona.",t=>{
      walks.forEach((walk,i)=>stroke(walk.slice(0,8+round(192*t)),i===0?gold:ink,1.1,i===0?1:.55));
    }],
    ["Principal components","Pääkomponentit","The directions of maximum and minimum variance.","Suurimman ja pienimmän vaihtelun suunnat.",t=>{
      // Compute the covariance in screen coordinates.
      let xx=0,xy=0,yy=0;
      for(const [a,b] of scatter){
        const x=a-avgX,y=b-avgY-.18*x;
        xx+=x*x;xy+=x*y;yy+=y*y;dot(210+x,65+y,2.3);
      }
      const theta=.5*Math.atan2(2*xy,xx-yy)+.46*clamp(1-t*1.3)**2;
      for(const [angle,r] of [[theta,181],[theta+PI/2,52]]){
        stroke([-1,1].map(s=>[210+s*r*cos(angle),65+s*r*sin(angle)]),gold,1.65);
      }
    }],
    ["Solar rotation","Auringon pyöriminen","Illustrative sunspots rotate faster near the equator.","Havainnollistavat auringonpilkut kiertävät nopeammin päiväntasaajalla.",t=>{
      const r=59;
      ctx.save();ctx.translate(210,65);
      const g=ctx.createRadialGradient(0,0,0,0,0,r);
      g.addColorStop(0,"#ffe5ac");g.addColorStop(.85,"#e8ae58");g.addColorStop(1,"#b86e30");
      dot(0,0,r,g);
      for(const lat of [-.6,-.3,0,.3,.6]){
        const a=r*cos(lat);
        stroke([[-a,r*sin(lat)],[a,r*sin(lat)]],"#95522f",.7,.35);
      }
      for(const [lat,phase] of [[-.27,0],[.5,2],[-.44,4],[.21,5],[.07,1.3]]){
        const lon=phase+tau*t*(1-.18*sin(lat)**2);
        if(cos(lon)<=0)continue;
        ctx.save();ctx.translate(r*cos(lat)*sin(lon),r*sin(lat));ctx.scale(cos(lon),1);
        dot(0,0,4,"#ae6930");dot(0,0,2.4,"#59391f");dot(5,2,1.4,"#744128");
        ctx.restore();
      }
      ctx.restore();
    }],
    ["Lorenz attractor","Lorenzin attraktori","A rotating projection of the Lorenz system.","Lorenzin systeemin kierrettävä projektio.",t=>{
      // Rotate the viewing direction about z without changing the trajectory.
      const end=4000+Math.floor(t*(attractor.length-4000));
      const a=rotation*PI/180, ca=cos(a),sa=sin(a);
      function trace(start,color,width,opacity){
        ctx.beginPath();
        for(let i=start;i<end;i++){
          const [x,y,z]=attractor[i];
          ctx.lineTo(210+3.1*(x*ca+y*sa),124-z*2.42);
        }
        ctx.lineWidth=width;ctx.strokeStyle=color;ctx.globalAlpha=opacity;ctx.stroke();ctx.globalAlpha=1;
      }
      trace(0,document.documentElement.dataset.theme==="dark"?"#ffa579":"#d74216",.42,.65);
      trace(end-140,ink,1.3,1);
      const [x,y,z]=attractor[end-1];
      dot(210+3.1*(x*ca+y*sa),124-z*2.42,2.4,ink);
    }]
  ];
  return {
    panels,
    landscapePair(){return pair || (pair=landscape());},
    draw(canvas,index,t,angle=0) {
      rotation=angle;
      const ratio=Math.min(3,devicePixelRatio||1);
      const w=round(canvas.clientWidth*ratio);
      if(!w)return;
      if(canvas.width!==w){canvas.width=w;canvas.height=round(w*13/42);}
      ctx=canvas.getContext("2d");
      ctx.setTransform(w/420,0,0,canvas.height/130,0,0);
      ctx.clearRect(0,0,420,130);
      const style=getComputedStyle(document.documentElement);
      [ink,gold,line]=["--accent","--gold","--line"].map(key=>style.getPropertyValue(key).trim());
      panels[index][4](clamp(t));
    }
  };
})();
