document.addEventListener("DOMContentLoaded",()=>{
 const apps=[
  {id:"crosh",name:"Terminal",description:"Command line tools",icon:"ri-terminal-box-line",category:"system",url:"/members/apps/tools/crosh.html"},
  {id:"calc",name:"Calculator",description:"Quick calculations",icon:"ri-calculator-line",category:"tools",url:"/members/apps/tools/calc.html"},
  {id:"notes",name:"Notepad",description:"Notes and writing",icon:"ri-file-list-3-line",category:"tools",url:"/members/apps/tools/notes.html"},
  {id:"editor",name:"HTML Editor",description:"Edit and preview code",icon:"ri-code-s-slash-line",category:"tools",url:"/members/apps/tools/edit.html"},
  {id:"movies",name:"Movies",description:"Media library",icon:"ri-film-line",category:"media",url:"/members/apps/tools/movie.html"},
  {id:"yt",name:"YT Player",description:"Video player",icon:"ri-youtube-line",category:"media",url:"/members/apps/tools/yt-player.html"},
  {id:"ps5",name:"PS5 Emu",description:"Console interface",icon:"ri-gamepad-line",category:"system",url:"/members/apps/tools/play-ps5.emu.html"}
 ];
 const grid=document.getElementById("apps-grid"),search=document.getElementById("app-search"),empty=document.getElementById("no-results");
 const filters=[...document.querySelectorAll("#app-filters [data-filter]")];let active="all";
 function render(){
  if(!grid)return;
  const q=(search?.value||"").trim().toLowerCase();
  const visible=apps.filter(a=>(active==="all"||a.category===active)&&[a.name,a.description].join(" ").toLowerCase().includes(q));
  grid.replaceChildren();
  for(const app of visible){
   const tile=document.createElement("button");tile.type="button";tile.className="app-tile member-tool-tile";tile.title="Open "+app.name;
   const icon=document.createElement("span");icon.className="member-tool-icon";icon.innerHTML='<i class="'+app.icon+'" aria-hidden="true"></i>';
   const name=document.createElement("strong");name.className="member-tool-name";name.textContent=app.name;
   const desc=document.createElement("small");desc.className="member-tool-description";desc.textContent=app.description;
   tile.append(icon,name,desc);tile.addEventListener("click",()=>location.assign(app.url));grid.appendChild(tile);
  }
  empty?.classList.toggle("hidden",visible.length>0);
 }
 search?.addEventListener("input",render);
 filters.forEach(button=>button.addEventListener("click",()=>{active=button.dataset.filter||"all";filters.forEach(x=>x.classList.toggle("active",x===button));render();}));
 render();
});