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

  const canvas=$("#study canvas"), figure=$("#study"), dialog=$("dialog");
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
  const facts=[
    [tr("Venus finishes a lap around the Sun before it finishes one spin on its axis. A lap takes 225 Earth days, a spin 243.","Venus ehtii kiertää Auringon ennen kuin se pyörähtää akselinsa ympäri. Kierros kestää 225 Maan vuorokautta ja pyörähdys 243."),"venus/venus-facts/"],
    [tr("The Sun’s equator wins the race. It turns once in about 25 days, while the poles take about 36.","Auringon päiväntasaaja pyörähtää ympäri noin 25 vuorokaudessa. Navoilla siihen kuluu noin 36 vuorokautta."),"sun/facts/"],
    [tr("The Moon moves about 3.8 cm away from Earth each year. Your fingernails grow at about the same speed.","Kuu loittonee Maasta noin 3,8 cm vuodessa eli suunnilleen yhtä nopeasti kuin kyntesi kasvavat."),"solar-system/moon/10-things-what-we-learn-about-earth-by-studying-the-moon/"],
    [tr("A radar satellite can map the ground on a cloudy night. It sends its own pulses and listens for echoes.","Tutkasatelliitti voi kartoittaa maanpintaa pilvisenä yönä. Se lähettää omia pulsseja ja mittaa niiden kaikuja."),"https://earthdata.nasa.gov/s3fs-public/2024-06/D-109532_SWOT_UserHandbook_20240502.pdf#page=124"],
    [tr("Uranus spins almost on its side. As it circles the Sun, each pole takes a turn facing the Sun.","Uranus pyörii lähes kyljellään. Kierroksen aikana sen navat osoittavat vuorotellen kohti Aurinkoa."),"uranus/"]
  ].map(([text,url])=>({text,by:tr("Source · NASA","Lähde · NASA"),url:url.startsWith("https")?url:"https://science.nasa.gov/"+url}));
  const stats=[
    ["50.7%",tr("With 23 people in a room, the odds of a shared birthday are already better than a coin flip.","Jo 23 hengen ryhmässä on todennäköisempää, että ainakin kahdella on sama syntymäpäivä kuin että kaikilla on eri syntymäpäivät."),tr("Assume 365 equally likely birthdays and independent draws. Subtract the chance of all different birthdays from one.","Oletetaan 365 yhtä todennäköistä syntymäpäivää ja riippumattomat valinnat. Vähennä yhdestä todennäköisyys, että kaikilla on eri syntymäpäivät.")+" 1 − (365 × 364 × … × 343) / 365²³ ≈ 0.5073."],
    ["66.5%",tr("Roll a fair die six times. That’s your chance of seeing at least one six.","Kun heität reilua noppaa kuusi kertaa, saat tällä todennäköisyydellä ainakin yhden kuutosen."),tr("The chance of missing six on every roll is (5/6)⁶.","Todennäköisyys, ettei yksikään heitto anna kuutosta, on (5/6)⁶.")+" 1 − (5/6)⁶ ≈ 0.6651."],
    ["1 / 1,024",tr("Ten heads in a row have exactly the same probability as any other particular sequence of ten fair coin flips.","Kymmenen kruunaa peräkkäin on yhtä todennäköinen tulos kuin mikä tahansa muu ennalta valittu kymmenen heiton sarja reilulla kolikolla."),tr("Each flip has two equally likely outcomes.","Jokaisella heitolla on kaksi yhtä todennäköistä tulosta.")+" (1/2)¹⁰ = 1/1024."],
    ["24.6%",tr("Toss a fair coin ten times. Even though you expect five heads, you’ll get exactly five only about one time in four.","Kun heität reilua kolikkoa kymmenen kertaa, kruunien odotusarvo on viisi. Tasan viisi kruunaa tulee vain noin joka neljännellä yrityksellä."),tr("There are 252 ways to place five heads among ten flips.","Viisi kruunaa voidaan sijoittaa kymmeneen heittoon 252 tavalla.")+" 10! / (5! × 5! × 2¹⁰) ≈ 0.2461."],
    ["4×",tr("Want to halve the standard error of a sample mean? You need four times as many independent observations from the same distribution.","Haluatko puolittaa otoskeskiarvon keskivirheen? Tarvitset nelinkertaisen määrän riippumattomia havaintoja samasta jakaumasta."),"SE = σ / √n.   σ / √(4n) = (σ / √n) / 2."],
    ["8.07 × 10⁶⁷",tr("That’s how many orders a deck of 52 distinct cards can have.","Näin moneen järjestykseen 52 erilaista pelikorttia voidaan asettaa."),tr("The first position has 52 choices, the next 51, and so on.","Ensimmäiselle paikalle on 52 vaihtoehtoa, toiselle 51 ja niin edelleen.")+" 52! = 52 × 51 × … × 1."]
  ].map(([value,text,math])=>({value:fi?value.replace("1,024","1 024").replace(".",",").replace("%"," %"):value,text,math}));
  const collections={sayings:quotes,facts,stats};
  const seen={sayings:-1,facts:-1,stats:-1};
  let category=Object.hasOwn(collections,location.hash.slice(1))?location.hash.slice(1):"sayings";
  function shuffle(){
    const items=collections[category];
    const current=seen[category];
    const index=current<0?Math.floor(Math.random()*items.length):(current+1+Math.floor(Math.random()*(items.length-1)))%items.length;
    seen[category]=index;
    const {value,text,by,url,math}=items[index];
    const entry=$("#entry"),source=$("#entry a");
    entry.dataset.kind=category;
    $("#entry p").textContent=category==="sayings"?"“"+text+"”":text;
    $("#metric").textContent=value||"";
    source.hidden=!url;
    if(url){source.href=url;source.textContent=by+" ";source.append($(".links svg").cloneNode(true));}
    $("#math").hidden=!math;
    $("#math").open=false;
    $("#math p").textContent=math||"";
    if(!reduced.matches)entry.animate([{opacity:.3},{opacity:1}],{duration:380});
  }
  function choose(kind){
    category=kind;
    for(const id of Object.keys(collections))$("#"+id).setAttribute("aria-pressed",String(id===kind));
    const label=kind==="facts"?tr("Another fact","Uusi tieto"):kind==="stats"?tr("Another statistic","Uusi luku"):tr("Another quote","Uusi sitaatti");
    $("#shuffle").title=label;
    $("#shuffle").setAttribute("aria-label",label);
    shuffle();
  }
  for(const id of Object.keys(collections))$("#"+id).onclick=()=>choose(id);
  window.addEventListener("hashchange",()=>{
    const kind=location.hash.slice(1);
    if(Object.hasOwn(collections,kind)&&category!==kind)choose(kind);
  });
  $("#shuffle").onclick=shuffle;
  $("#entry p").onclick=shuffle;
  function replay(){
    if(reduced.matches)return;
    for(const node of [$(".intro"),$(".portrait")]){
      node.animate([{opacity:.2,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:650,easing:"ease-out"});
    }
    $(".portrait > svg").animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:1400,easing:"ease-in-out"});
  }
  $("#replay").onclick=replay;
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
  const picker=$("#choose-study"),angle=$("#angle");
  studies.panels.forEach((p,i)=>picker.add(new Option(p[fi?1:0],String(i))));
  picker.onchange=()=>select(Number(picker.value));

  angle.oninput=()=>{
    $("#rotation output").value=angle.value+"°";
    draw();
  };
  function draw(){
    seek.value=Math.round(progress*1000);
    seek.setAttribute("aria-valuetext",Math.round(progress*100)+"%");
    studies.draw(canvas,index,progress,Number(angle.value));
  }
  for(const slider of [seek,angle]){
    slider.onpointerdown=e=>{
      slider.setPointerCapture(e.pointerId);
      dragging=true;
      schedule();
    };
    slider.onlostpointercapture=()=>{dragging=false;schedule();};
  }
  seek.oninput=()=>{
    // Seeking changes the playhead without changing the user's playback choice.
    progress=Number(seek.value)/1000;
    draw();
  };
  function select(i){
    index=(i+count)%count;
    if(!paused && !reduced.matches)canvas.animate([{opacity:.18},{opacity:1}],{duration:380});
    progress=paused ? .72 : 0;
    const panel=studies.panels[index];
    picker.value=String(index);
    $("#rotation").hidden=panel[0]!=="Lorenz attractor";
    $("#number").textContent=tr("Study ","Tutkielma ")+String(index+1).padStart(2,"0")+" / "+count;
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
    $("#replay").hidden=reduced.matches;
    if(stop)icon(pause,tr("Play animation","Käynnistä animaatio"),"M7 4l12 8-12 8Z");
    else icon(pause,tr("Pause animation","Keskeytä animaatio"),"M9 5v14M15 5v14");
    schedule();
  }
  pause.onclick=()=>motion(!paused);
  reduced.addEventListener("change",()=>motion(reduced.matches));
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
    if(e.target.matches("input,select"))return;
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
  function showLorenz(){
    select(count-1);
    $("#slot").scrollIntoView();
  }
  window.addEventListener("hashchange",()=>{if(location.hash==="#lorenz")showLorenz();});
  if(location.hash==="#lorenz")showLorenz();else select(0);
  updateTheme();motion(paused);choose(category);replay();
})();
