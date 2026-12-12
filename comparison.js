"use strict";
(() => {
  const box=document.getElementById("comparison");
  const slider=document.getElementById("divider");
  const play=document.getElementById("sweep");
  const startLabel=play.textContent;
  const fi=document.documentElement.lang==="fi";
  let frame=0,previous=0,direction=1,position=50,initialized=false;
  function show(value){
    position=Math.max(0,Math.min(100,value));
    box.style.setProperty("--cut",position+"%");
    slider.value=Math.round(position);
    slider.setAttribute("aria-valuetext",slider.value+"% "+(fi?"optinen":"optical")+", "+(100-slider.value)+"% SAR");
  }
  function stop(){
    cancelAnimationFrame(frame);
    frame=previous=0;
    play.textContent=startLabel;
  }
  function advance(now){
    const elapsed=previous ? Math.min(80,now-previous) : 0;
    previous=now;
    show(position+direction*elapsed/65);
    if(position===100||position===0)direction=position===100?-1:1;
    frame=requestAnimationFrame(advance);
  }
  function prepare(){
    if(initialized)return;
    const plates=studies.landscapePair();
    ["optical","radar-image"].forEach((id,i)=>{
      document.getElementById(id).getContext("2d").drawImage(plates[i],0,0);
    });
    initialized=true;
    show(position);
  }
  new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting)prepare();
    else stop();
  },{rootMargin:"150px"}).observe(box);
  play.onclick=()=>{
    if(frame){stop();return;}
    prepare();
    play.textContent=fi?"Pysäytä":"Pause scan";
    frame=requestAnimationFrame(advance);
  };
  slider.addEventListener("pointerdown",stop);
  slider.oninput=()=>{stop();show(Number(slider.value));};
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
  reduced.addEventListener("change",()=>{if(reduced.matches)stop();});
})();
