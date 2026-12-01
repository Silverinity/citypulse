(() => {
  const canvas = document.getElementById("city-map");
  const ctx = canvas.getContext("2d");
  const chart = document.getElementById("activity-chart");
  const chartCtx = chart.getContext("2d");
  const state = {
    population: 68, weather: "clear", layer: "traffic", labels: true,
    transit: true, parks: true, roadworks: false, running: true,
    speed: 1, time: 8.7, zoom: 1, offsetX: 0, offsetY: 0,
    traffic: 82, transitUsage: 64, activity: 71, emissions: 38,
    event: null, eventUntil: 0, lastUpdate: 0, lastFeed: 0,
    history: [28,32,39,45,57,65,72,78,74,69,65,61,57,54,49,44,40,36,32,29,25,22,19,17],
    vehicles: [], rain: [], dragging: false, labelsVisible: true
  };
  const buildings = [];
  const parks = [];
  const roads = [];
  const palette = ["#9aab96","#aeb8a1","#879c8b","#b5ad91","#84978d","#c0b79b"];
  const rand = (min,max) => Math.random()*(max-min)+min;
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));

  function buildCity(){
    buildings.length=0;parks.length=0;roads.length=0;
    const cols=12, rows=9, cellW=96, cellH=76, startX=-500,startY=-330;
    for(let c=0;c<=cols;c++) roads.push({x:startX+c*cellW,y:startY,w:13,h:rows*cellH+20,vertical:true});
    for(let r=0;r<=rows;r++) roads.push({x:startX,y:startY+r*cellH,w:cols*cellW+13,h:13,vertical:false});
    for(let c=0;c<cols;c++) for(let r=0;r<rows;r++){
      const x=startX+c*cellW+19,y=startY+r*cellH+19;
      if((c===2&&r===2)||(c===8&&r===5)||(c===5&&r===7)){
        parks.push({x,y,w:cellW-27,h:cellH-27,trees:Math.floor(rand(4,8))});continue;
      }
      const count=Math.floor(rand(2,5));
      for(let i=0;i<count;i++){
        const w=rand(17,34),h=rand(13,25);
        buildings.push({x:x+rand(0,cellW-32),y:y+rand(0,cellH-30),w,h,tone:palette[Math.floor(rand(0,palette.length))],height:rand(2,8)});
      }
    }
  }
  function resize(){
    const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);draw();
    const cr=chart.getBoundingClientRect();chart.width=Math.max(1,Math.round(cr.width*dpr));chart.height=Math.max(1,Math.round(cr.height*dpr));chartCtx.setTransform(dpr,0,0,dpr,0,0);drawChart();
  }
  function worldTransform(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    ctx.translate(w/2+state.offsetX,h/2+state.offsetY);ctx.scale(state.zoom,state.zoom);
  }
  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle="#34463a";ctx.fillRect(0,0,w,h);
    ctx.save();worldTransform();
    ctx.fillStyle="#34463a";ctx.fillRect(-1200,-1000,2400,2000);
    // subtle land texture
    for(let i=0;i<180;i++){const x=((i*137)%2100)-1050,y=((i*83)%1700)-850;ctx.fillStyle=i%3?"#3b4d40":"#405344";ctx.fillRect(x,y,rand(1,4),rand(1,4));}
    // parks sit below the road grid
    if(state.parks)parks.forEach(p=>drawPark(p));
    buildings.forEach(b=>drawBuilding(b));
    roads.forEach(r=>drawRoad(r));
    drawRoadMarkings();
    if(state.roadworks)drawRoadworks();
    if(state.transit)drawTransit();
    if(state.layer==="density")drawDensity();
    drawVehicles();
    drawEvent();
    if(state.weather==="rain")drawRain();
    if(state.labels)drawLabels();
    ctx.restore();
    // vignette and map edge
    const grad=ctx.createRadialGradient(w/2,h/2,Math.min(w,h)*.18,w/2,h/2,Math.max(w,h)*.75);
    grad.addColorStop(0,"#101b1300");grad.addColorStop(1,"#101b1338");ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  }
  function drawPark(p){
    ctx.fillStyle="#405c43";ctx.fillRect(p.x,p.y,p.w,p.h);
    ctx.strokeStyle="#65835d";ctx.lineWidth=1;ctx.strokeRect(p.x+.5,p.y+.5,p.w-1,p.h-1);
    ctx.strokeStyle="#9aa982";ctx.globalAlpha=.5;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x+5,p.y+p.h*.55);ctx.lineTo(p.x+p.w-5,p.y+p.h*.45);ctx.stroke();ctx.globalAlpha=1;
    for(let i=0;i<p.trees;i++){const x=p.x+rand(7,p.w-7),y=p.y+rand(7,p.h-7);ctx.fillStyle="#294a35";ctx.beginPath();ctx.arc(x,y,rand(3,6),0,Math.PI*2);ctx.fill();ctx.fillStyle="#65875a";ctx.beginPath();ctx.arc(x-1,y-1,rand(2,4),0,Math.PI*2);ctx.fill();}
  }
  function drawBuilding(b){
    ctx.fillStyle="#28372e";ctx.fillRect(b.x+3,b.y+4,b.w,b.h);
    ctx.fillStyle=b.tone;ctx.globalAlpha=.78;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.globalAlpha=1;
    ctx.fillStyle="#d2d1b3";ctx.globalAlpha=.28;
    for(let x=b.x+4;x<b.x+b.w-2;x+=8)for(let y=b.y+4;y<b.y+b.h-2;y+=7)ctx.fillRect(x,y,2,2);
    ctx.globalAlpha=1;ctx.fillStyle="#e0d7b4";ctx.globalAlpha=.2;ctx.fillRect(b.x,b.y,b.w,2);ctx.globalAlpha=1;
  }
  function drawRoad(r){
    ctx.fillStyle="#27352e";ctx.fillRect(r.x,r.y,r.w,r.h);
    ctx.fillStyle="#526056";ctx.globalAlpha=.65;
    if(r.vertical){ctx.fillRect(r.x,r.y,2,r.h);ctx.fillRect(r.x+r.w-2,r.y,2,r.h);}
    else{ctx.fillRect(r.x,r.y,r.w,2);ctx.fillRect(r.x,r.y+r.h-2,r.w,2);}
    ctx.globalAlpha=1;
  }
  function drawRoadMarkings(){
    ctx.strokeStyle="#85917e";ctx.globalAlpha=.35;ctx.lineWidth=1;ctx.setLineDash([5,8]);
    roads.forEach(r=>{ctx.beginPath();if(r.vertical){ctx.moveTo(r.x+r.w/2,r.y);ctx.lineTo(r.x+r.w/2,r.y+r.h);}else{ctx.moveTo(r.x,r.y+r.h/2);ctx.lineTo(r.x+r.w,r.y+r.h/2);}ctx.stroke();});
    ctx.setLineDash([]);ctx.globalAlpha=1;
  }
  function drawRoadworks(){
    const x= -20,y=-40;ctx.fillStyle="#d6b36f";ctx.fillRect(x,y,12,12);ctx.strokeStyle="#463a27";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+2,y+2);ctx.lineTo(x+10,y+10);ctx.moveTo(x+10,y+2);ctx.lineTo(x+2,y+10);ctx.stroke();
    ctx.fillStyle="#e0b46a";ctx.fillRect(70,110,12,12);
  }
  function drawTransit(){
    ctx.strokeStyle="#88b8c8";ctx.lineWidth=2.2;ctx.globalAlpha=.8;ctx.setLineDash([7,5]);
    ctx.beginPath();ctx.moveTo(-480,-40);ctx.lineTo(480,-40);ctx.moveTo(100,-330);ctx.lineTo(100,350);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
    ctx.fillStyle="#a5d1db";[[-480,-40],[480,-40],[100,-330],[100,350]].forEach(p=>{ctx.beginPath();ctx.arc(p[0],p[1],4,0,Math.PI*2);ctx.fill();});
    if(state.layer==="transit"){
      ctx.fillStyle="#d3edf0";for(let i=0;i<5;i++){const x=-380+i*180;ctx.beginPath();ctx.arc(x,-40,6,0,Math.PI*2);ctx.fill();}
    }
  }
  function drawDensity(){
    ctx.globalAlpha=.2;
    for(let i=0;i<12;i++)for(let j=0;j<9;j++){const v=(Math.sin(i*2.1+j*1.6)+1)/2;ctx.fillStyle=v>.65?"#d18a63":v>.35?"#d7c17d":"#83ad83";ctx.fillRect(-500+i*96,-330+j*76,80,60);}
    ctx.globalAlpha=1;
  }
  function initVehicles(){
    state.vehicles=[];
    for(let i=0;i<45;i++){const vertical=Math.random()>.5;state.vehicles.push({vertical,lane:Math.floor(rand(0,vertical?13:10)),pos:rand(-480,480),speed:rand(.16,.42),color:["#d6b77b","#a9c5b2","#9bb8c4","#d0d0b8"][Math.floor(rand(0,4))],size:rand(3,4.5)});}
  }
  function drawVehicles(){
    if(state.layer==="density")return;
    state.vehicles.forEach(v=>{
      const roadX=-500+v.lane*96+6.5,roadY=-330+v.lane*76+6.5;
      const x=v.vertical?roadX:v.pos,y=v.vertical?v.pos:roadY;
      ctx.fillStyle="#1d2921";ctx.fillRect(x-3,y-2,7,5);
      ctx.fillStyle=v.color;ctx.fillRect(x-2,y-1,5,3);
      if(state.layer==="traffic"&&Math.random()<.008){ctx.fillStyle="#f2d89d";ctx.fillRect(x,y,2,2);}
    });
  }
  function drawEvent(){
    if(!state.event)return;
    let x=0,y=0,color="#e1b979",label="";
    if(state.event==="match"){x=300;y=-120;label="STADIUM EVENT";}
    if(state.event==="incident"){x=-20;y=-40;label="ROAD INCIDENT";color="#e28c72";}
    if(state.event==="market"){x=-300;y=180;label="STREET MARKET";color="#a8c995";}
    ctx.strokeStyle=color;ctx.globalAlpha=.75;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,16+Math.sin(state.time*4)*3,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.15;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    ctx.fillStyle="#e7eee8";ctx.font="8px 'DM Mono'";ctx.fillText(label,x+20,y+3);
  }
  function drawRain(){
    ctx.strokeStyle="#b3c9ce";ctx.globalAlpha=.25;ctx.lineWidth=1;
    for(let i=0;i<65;i++){const x=(i*67+state.time*85)%canvas.clientWidth,y=(i*39+state.time*150)%canvas.clientHeight;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3,y+8);ctx.stroke();}
    ctx.globalAlpha=1;
  }
  function drawLabels(){
    ctx.fillStyle="#e1e9de";ctx.font="10px 'DM Mono'";ctx.globalAlpha=.75;
    ctx.fillText("RIVERSIDE PARK",-345,200);ctx.fillText("CENTRAL STATION",105,-55);ctx.fillText("OLD TOWN",-160,-190);ctx.fillText("EAST QUARTER",300,75);ctx.fillText("NORTHBRIDGE ARENA",280,-160);
    ctx.globalAlpha=1;
  }
  function drawChart(){
    const w=chart.clientWidth,h=chart.clientHeight;if(!w||!h)return;
    chartCtx.clearRect(0,0,w,h);
    const values=state.history,pad=4,min=0,max=100;
    chartCtx.strokeStyle="#2b3930";chartCtx.lineWidth=1;
    for(let i=1;i<=3;i++){const y=pad+(h-pad*2)*i/4;chartCtx.beginPath();chartCtx.moveTo(0,y);chartCtx.lineTo(w,y);chartCtx.stroke();}
    const pts=values.map((v,i)=>({x:i/(values.length-1)*w,y:h-pad-(v-min)/(max-min)*(h-pad*2)}));
    const fill=chartCtx.createLinearGradient(0,0,0,h);fill.addColorStop(0,"#9fbe8c44");fill.addColorStop(1,"#9fbe8c00");
    chartCtx.beginPath();pts.forEach((p,i)=>i?chartCtx.lineTo(p.x,p.y):chartCtx.moveTo(p.x,p.y));chartCtx.lineTo(w,h);chartCtx.lineTo(0,h);chartCtx.closePath();chartCtx.fillStyle=fill;chartCtx.fill();
    chartCtx.beginPath();pts.forEach((p,i)=>i?chartCtx.lineTo(p.x,p.y):chartCtx.moveTo(p.x,p.y));chartCtx.strokeStyle="#a9c994";chartCtx.lineWidth=2;chartCtx.stroke();
    const p=pts[pts.length-1];chartCtx.fillStyle="#d8e8cb";chartCtx.beginPath();chartCtx.arc(p.x,p.y,3,0,Math.PI*2);chartCtx.fill();
  }
  function metrics(){
    const eventBoost=state.event==="match"?13:state.event==="market"?8:state.event==="incident"?-7:0;
    const weatherPenalty=state.weather==="rain"?8:state.weather==="heat"?4:0;
    const transitBoost=state.transit?10:0,parkBoost=state.parks?5:0;
    state.activity=clamp(Math.round(state.population*.68+eventBoost+parkBoost),10,99);
    state.traffic=clamp(Math.round(100-(state.population*.28)-weatherPenalty-(state.roadworks?17:0)+(state.event==="incident"?-22:0)+(state.transit?8:0)),8,98);
    state.transitUsage=clamp(Math.round(38+state.population*.22+transitBoost+(state.weather==="rain"?8:0)),5,99);
    state.emissions=clamp(Math.round(66-state.transitUsage*.38+(state.roadworks?12:0)+(state.weather==="heat"?7:0)-(state.parks?8:0)),8,95);
    setMetric("traffic-score","traffic-bar",state.traffic);
    setMetric("transit-score","transit-bar",state.transitUsage);
    setMetric("activity-score","activity-bar",state.activity);
    setMetric("emissions-score","emissions-bar",state.emissions);
    document.getElementById("activity-trend").textContent=eventBoost>0?"↑ activity rising":"— steady";
    document.getElementById("emissions-trend").textContent=state.emissions<45?"↓ cleaner air":"↑ emissions rising";
  }
  function setMetric(valueId,barId,value){document.getElementById(valueId).textContent=value;document.getElementById(barId).style.width=value+"%";}
  function addFeed(title,place,color="green"){
    const list=document.getElementById("feed-list"),item=document.createElement("div");item.className="feed-item";
    const marker=document.createElement("span");marker.className="feed-marker "+color;
    const copy=document.createElement("div"),b=document.createElement("b"),small=document.createElement("small");
    b.textContent=title;small.textContent=place+" · just now";copy.append(b,small);item.append(marker,copy);list.prepend(item);
    while(list.children.length>4)list.lastElementChild.remove();
    document.getElementById("feed-count").textContent=String(list.children.length).padStart(2,"0")+" UPDATES";
  }
  function announce(message){const el=document.getElementById("map-toast");el.textContent=message;el.classList.add("show");clearTimeout(announce.timer);announce.timer=setTimeout(()=>el.classList.remove("show"),2200);}
  function triggerEvent(type){
    state.event=type;state.eventUntil=state.time+1.6;
    const messages={match:["Stadium event started","Crowds moving toward Northbridge Arena","amber"],incident:["Road incident reported","Traffic slowing near Central Station","amber"],market:["Street market opened","Footfall rising around Riverside","green"]};
    const m=messages[type];document.getElementById("event-message").textContent=m[0]+". "+m[1]+".";
    addFeed(m[0],m[1],m[2]);announce(m[0]);document.getElementById("scenario-name").textContent=type==="match"?"Stadium night":type==="incident"?"Road disruption":"Market day";
    metrics();draw();
  }
  function updateClock(){const hour=Math.floor(state.time)%24,minute=Math.floor((state.time%1)*60);document.getElementById("clock").textContent=String(hour).padStart(2,"0")+":"+String(minute).padStart(2,"0");}
  function tick(dt){
    if(!state.running)return;
    state.time+=dt*.035*state.speed;
    if(state.event&&state.time>state.eventUntil){state.event=null;document.getElementById("event-message").textContent="Event cleared. The city is returning to normal.";document.getElementById("scenario-name").textContent="Weekday morning";}
    state.vehicles.forEach(v=>{v.pos+=v.speed*state.speed*(state.weather==="rain"?.7:1)*(state.event==="incident"?.55:1);if(v.pos>510)v.pos=-510;});
    if(state.time-state.lastUpdate>.45){state.lastUpdate=state.time;metrics();state.history.push(clamp(state.activity+rand(-9,9),10,98));if(state.history.length>24)state.history.shift();drawChart();updateClock();}
    if(state.time-state.lastFeed>1.2){state.lastFeed=state.time;const notes=[["Bus 04 passed Central Station","Central loop","blue"],["Traffic flow holding steady","East junction","amber"],["Pedestrian activity increasing","Market square","green"],["Park footfall above average","Riverside park","green"]];if(Math.random()<.24){const n=notes[Math.floor(rand(0,notes.length))];addFeed(n[0],n[1],n[2]);}}
  }
  let previous=0;
  function frame(now){const dt=Math.min((now-previous)/1000,.05);previous=now;tick(dt);draw();requestAnimationFrame(frame);}
  document.getElementById("population").addEventListener("input",e=>{state.population=+e.target.value;document.getElementById("population-value").textContent=state.population+"%";e.target.style.background="linear-gradient(to right,#a7c996 0%,#a7c996 "+((state.population-10)/90*100)+"%,#39463e "+((state.population-10)/90*100)+"%,#39463e 100%)";metrics();draw();});
  document.querySelectorAll(".weather-option").forEach(btn=>btn.addEventListener("click",()=>{state.weather=btn.dataset.weather;document.querySelectorAll(".weather-option").forEach(b=>{b.classList.toggle("active",b===btn);b.setAttribute("aria-pressed",b===btn?"true":"false");});document.getElementById("weather-label").textContent={clear:"Clear skies",rain:"Light rain",heat:"Heatwave"}[state.weather];metrics();draw();addFeed("Weather changed to "+state.weather,"City-wide","blue");}));
  document.querySelectorAll(".toggle").forEach(btn=>btn.addEventListener("click",()=>{const key=btn.dataset.system;state[key]=!state[key];btn.classList.toggle("active",state[key]);btn.setAttribute("aria-checked",String(state[key]));metrics();draw();}));
  document.querySelectorAll(".event-button").forEach(btn=>btn.addEventListener("click",()=>triggerEvent(btn.dataset.event)));
  document.querySelectorAll(".layer-button").forEach(btn=>btn.addEventListener("click",()=>{state.layer=btn.dataset.layer;document.querySelectorAll(".layer-button").forEach(b=>{b.classList.toggle("active",b===btn);b.setAttribute("aria-pressed",b===btn?"true":"false");});draw();}));
  document.getElementById("labels-btn").addEventListener("click",e=>{state.labels=!state.labels;e.currentTarget.setAttribute("aria-pressed",String(state.labels));draw();});
  document.getElementById("reset-btn").addEventListener("click",()=>{state.population=68;state.weather="clear";state.layer="traffic";state.transit=true;state.parks=true;state.roadworks=false;state.event=null;state.time=8.7;state.zoom=1;state.offsetX=0;state.offsetY=0;state.labels=true;document.getElementById("population").value=68;document.getElementById("population-value").textContent="68%";document.querySelectorAll(".weather-option").forEach(b=>{b.classList.toggle("active",b.dataset.weather==="clear");b.setAttribute("aria-pressed",String(b.dataset.weather==="clear"));});document.getElementById("weather-label").textContent="Clear skies";document.querySelectorAll(".toggle").forEach(b=>{const on=b.dataset.system==="transit"||b.dataset.system==="parks";state[b.dataset.system]=on;b.classList.toggle("active",on);b.setAttribute("aria-checked",String(on));});document.querySelectorAll(".layer-button").forEach(b=>{b.classList.toggle("active",b.dataset.layer==="traffic");b.setAttribute("aria-pressed",String(b.dataset.layer==="traffic"));});document.getElementById("event-message").textContent="No active events. The city is running normally.";document.getElementById("scenario-name").textContent="Weekday morning";metrics();announce("Simulation reset");draw();});
  canvas.addEventListener("pointerdown",e=>{state.dragging=true;state.dragX=e.clientX;state.dragY=e.clientY;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{if(!state.dragging)return;state.offsetX+=e.clientX-state.dragX;state.offsetY+=e.clientY-state.dragY;state.dragX=e.clientX;state.dragY=e.clientY;draw();});
  canvas.addEventListener("pointerup",()=>state.dragging=false);canvas.addEventListener("pointercancel",()=>state.dragging=false);
  canvas.addEventListener("wheel",e=>{e.preventDefault();state.zoom=clamp(state.zoom*(e.deltaY<0?1.08:.92),.65,1.8);draw();},{passive:false});
  window.addEventListener("resize",resize);
  buildCity();initVehicles();metrics();resize();updateClock();requestAnimationFrame(frame);
})();