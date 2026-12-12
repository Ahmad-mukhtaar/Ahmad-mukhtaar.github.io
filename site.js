"use strict";
(() => {
  const $ = selector => document.querySelector(selector);
  const fi = root.lang === "fi";
  const tr = (en,su) => fi ? su : en;
  const quotes = fi ? ["Ei oppi ojaan kaada.","Hiljaa hyvä tulee.","Hädässä ystävä tunnetaan."].map((text,i)=>({
    text,by:"Suomalainen sananlasku",url:i?"https://toimeentulo.blogspot.com/2015/04/tutuimmat-sananlaskut.html":"https://conlexis-23.it.helsinki.fi/kaataa/"
  })) : [
    {
      "text": "Knowledge without action is madness and action without knowledge is void.",
      "by": "Al-Ghazali · Letter to a Disciple",
      "url": "https://www.emaanlibrary.com/wp-content/uploads/2019/10/letter-to-a-disciple-english.pdf"
    },
    {
      "text": "The thirst for knowledge was innate in me from an early age.",
      "by": "Al-Ghazali · Deliverance from Error",
      "url": "https://www.ghazali.org/books/md/gz101.htm"
    },
    {
      "text": "Knowledge of self is the key to the knowledge of God.",
      "by": "Al-Ghazali · The Alchemy of Happiness",
      "url": "https://data.nur.nu/Kutub/English/Ghazali_Alchemy-of-Happiness.pdf#page=8"
    },
    {
      "text": "Imperfections are the mirror for the quality of perfection.",
      "by": "Rumi · Masnavi, I.3210",
      "url": "https://www.dar-al-masnavi.org/n-I-3157.html"
    },
    {
      "text": "Don’t stir it up, so that the water may become clear…",
      "by": "Rumi · Masnavi, IV.2481",
      "url": "https://www.dar-al-masnavi.org/n-IV-2460.html"
    },
    {
      "text": "Look within; within is the fountain of all good.",
      "by": "Marcus Aurelius · Meditations",
      "url": "https://www.gutenberg.org/files/2680/2680-h/2680-h.htm"
    },
    {
      "text": "Learning without thought is naught; thought without learning is dangerous.",
      "by": "Confucius · Analects, II.15",
      "url": "https://www.gutenberg.org/files/24055/24055-h/24055-h.htm"
    },
    {
      "text": "All men by nature desire to know.",
      "by": "Aristotle · Metaphysics, I.1",
      "url": "https://classics.mit.edu/Aristotle/metaphysics.1.i.html"
    },
    {
      "text": "The journey of a thousand li commenced with a single step.",
      "by": "Laozi · Tao Te Ching, 64",
      "url": "https://www.gutenberg.org/files/216/216-h/216-h.htm"
    },
    {
      "text": "While we are postponing, life speeds by.",
      "by": "Seneca · Letters, 1.2",
      "url": "https://en.wikisource.org/wiki/Moral_letters_to_Lucilius/Letter_1"
    }
  ];

  const canvas=$("canvas"), figure=$("#study"), dialog=$("dialog");
  const pause=$("#pause"), expand=$("#expand"), theme=$("#theme");
  function icon(button,label,path){
    button.title=label;
    button.setAttribute("aria-label",label);
    button.querySelector("path").setAttribute("d",path);
  }
  function updateTheme(){
    setTheme();
    if(root.dataset.theme==="dark"){
      icon(theme,tr("Light theme","Vaalea teema"),"M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2");
    }else{
      icon(theme,tr("Dark theme","Tumma teema"),"M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z");
    }
    draw();
  }
  theme.onclick=()=>{
    prefs.save("theme",root.dataset.theme==="dark"?"light":"dark");
    updateTheme();
  };
  darkSystem.addEventListener("change",updateTheme);
  let currentQuote=-1;
  function shuffle(){
    const skip=currentQuote<0?0:1;
    currentQuote=(currentQuote+skip+Math.floor(Math.random()*(quotes.length-skip))+quotes.length)%quotes.length;
    const {text,by,url}=quotes[currentQuote];
    $("blockquote p").textContent="“"+text+"”";
    $("blockquote a").textContent=by+" ↗";
    $("blockquote a").href=url;
    if(!paused)$("blockquote").animate([{opacity:.3},{opacity:1}],{duration:380});
  }
  $("#shuffle").onclick=shuffle;
  $("blockquote p").onclick=shuffle;
  function replay(){
    if(paused||reduced.matches)return;
    for(const node of [$(".intro"),$(".portrait")]){
      node.animate([{opacity:.2,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:650,easing:"ease-out"});
    }
  }
  $("#replay").onclick=replay;
  $(".brand").onclick=()=>{
    if(!paused&&!reduced.matches)$(".portrait > svg").animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:1400,easing:"ease-in-out"});
  };
  const date=new Date(),month=date.getMonth()+1,day=date.getDate();
  const symbol=month===3&&day===14?"π":month===1&&day===1?"✧":month===5&&day===1?"✦":month===12||month<=2?"·":"";
  if(symbol){
    for(let i=0;i<12;i++){
      const mark=document.createElement("i");
      mark.textContent=symbol;
      mark.style.left=((i%2?83:1)+i*13%16)+"%";
      mark.style.top=(i*41%86+4)+"%";
      mark.style.animationDelay=(-i*1.7)+"s";
      $("#season").append(mark);
    }
  }
  let index=0,paused=root.classList.contains("still"),progress=paused ? .72 : 0;
  let frame=0,last=0,dragging=false,visible=true;
  const count=studies.panels.length;
  const seek=$("#seek");
  function draw(){
    seek.value=Math.round(progress*1000);
    seek.setAttribute("aria-valuetext",Math.round(progress*100)+"%");
    studies.draw(canvas,index,progress);
  }
  seek.oninput=()=>{
    if(!paused)motion(true);
    progress=Number(seek.value)/1000;
    draw();
  };
  function select(i){
    index=(i+count)%count;
    if(!paused && !reduced.matches)canvas.animate([{opacity:.18},{opacity:1}],{duration:380});
    progress=paused ? .72 : 0;
    const panel=studies.panels[index];
    $("#number").textContent=String(index+1).padStart(2,"0");
    $("#name").textContent=panel[fi?1:0];
    canvas.setAttribute("aria-label",panel[fi?3:2]);
    draw();
  }
  function tick(now){
    if(!last)last=now;
    if(now-last>=32){
      progress+=Math.min(now-last,100)/16000;
      last=now;
      if(progress>=1)select(index+1);
      else draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function schedule(){
    cancelAnimationFrame(frame);
    last=0;
    if(!$("#earth").open&&!paused&&!document.hidden&&visible&&!dragging)frame=requestAnimationFrame(tick);
  }
  function motion(stop){
    paused=stop;
    root.classList.toggle("still",paused);
    $("#replay").hidden=paused;
    if(stop)icon(pause,tr("Play animation","Käynnistä animaatio"),"M7 4l12 8-12 8Z");
    else icon(pause,tr("Pause motion","Pysäytä liike"),"M9 5v14M15 5v14");
    schedule();
  }
  pause.onclick=()=>{motion(!paused);prefs.save("paused",String(paused));};
  reduced.addEventListener("change",()=>motion(reduced.matches||prefs.read("paused")==="true"));
  document.addEventListener("visibilitychange",schedule);
  document.addEventListener("earthchange",schedule);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(canvas);
  new ResizeObserver(draw).observe(canvas);
  $("#prev").onclick=()=>select(index-1);
  $("#next").onclick=()=>select(index+1);
  function scrub(event){
    const rect=canvas.getBoundingClientRect();
    progress=Math.max(0,Math.min(.999,(event.clientX-rect.left)/rect.width));draw();
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);dragging=true;schedule();scrub(e);
  };
  canvas.onpointermove=e=>{if(dragging)scrub(e);};
  canvas.onlostpointercapture=()=>{dragging=false;schedule();};
  function zoom(){
    if(dialog.open){dialog.close();return;}
    $("#slot").style.height=figure.offsetHeight+"px";
    dialog.append(figure);
    icon(expand,tr("Close","Sulje"),"M5 5l14 14M19 5L5 19");
    dialog.showModal();expand.focus();draw();
  }
  expand.onclick=zoom;
  dialog.onclose=()=>{
    $("#slot").append(figure);$("#slot").style.height="";
    icon(expand,tr("Expand animation","Suurenna animaatio"),"M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6");
    expand.focus({preventScroll:true});draw();
  };
  dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
  document.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;
    if(e.target===seek)return;
    if(figure.contains(e.target)&&e.key.toLowerCase()==="e")zoom();
    if(dialog.open||figure.contains(e.target)){
      if(e.key==="ArrowLeft")select(index-1);
      if(e.key==="ArrowRight")select(index+1);
    }
  });
  $(".portrait").onclick=e=>{if(e.detail===3&&!e.target.closest("button")){select(count-1);zoom();}};
  root.classList.add("ready");
  expand.setAttribute("aria-keyshortcuts","E");
  figure.hidden=false;
  select(0);updateTheme();motion(paused);shuffle();replay();
})();

