(() => {
  "use strict";
  const body=document.body;
  const params=new URLSearchParams(location.search);
  const embedded=params.get("embed")==="1";
  body.classList.add(embedded?"member-app-embedded":"member-app-page");
  if(!document.querySelector('link[data-member-polish]')){
    const link=document.createElement("link");
    link.rel="stylesheet";
    link.href="/members/apps/css/member-polish.css";
    link.dataset.memberPolish="true";
    document.head.append(link);
  }
  if(!document.querySelector('link[data-member-icons]')){
    const icons=document.createElement("link");
    icons.rel="stylesheet";
    icons.href="https://cdn.jsdelivr.net/npm/remixicon/fonts/remixicon.css";
    icons.dataset.memberIcons="true";
    document.head.append(icons);
  }
  if(!document.querySelector('link[data-member-fonts]')){
    const fonts=document.createElement("link");
    fonts.rel="stylesheet";
    fonts.href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap";
    fonts.dataset.memberFonts="true";
    document.head.append(fonts);
  }
  const href=location.pathname+location.search;
  const appId=body.dataset.memberApp||"app";
  const titles={games:"Games",apps:"Apps",browser:"Browser",ai:"AI",chat:"Community Chat",tool:document.title};
  const title=body.dataset.memberTitle||titles[appId]||document.title||"App";
  const iconMap={"Games":"ri-gamepad-line","Apps":"ri-apps-2-line","Browser":"ri-global-line","AI":"ri-sparkling-2-line","Chat":"ri-message-3-line","Calculator":"ri-calculator-line","Notepad":"ri-sticky-note-line","HTML Editor":"ri-code-s-slash-line","Movies":"ri-film-line","YT Player":"ri-play-circle-line","Terminal":"ri-terminal-box-line","PS5 Emu":"ri-gamepad-line"};
  try{
    const key="spydr_members_recent_apps";
    const recent=JSON.parse(localStorage.getItem(key)||"[]");
    const item={title,href:location.pathname,openedAt:new Date().toISOString(),icon:iconMap[title]||"ri-apps-2-line"};
    const next=[item,...(Array.isArray(recent)?recent:[]).filter(x=>x&&x.href!==item.href)].slice(0,8);
    localStorage.setItem(key,JSON.stringify(next));
  }catch{}
  if(!embedded&&!document.querySelector(".member-app-bar")){
    const bar=document.createElement("header");
    bar.className="member-app-bar";
    const back=document.createElement("a");
    back.className="member-app-home";
    back.href="/members/";
    back.innerHTML='<i class="ri-layout-grid-line" aria-hidden="true"></i><span>Workspace</span>';
    const label=document.createElement("strong");
    label.className="member-app-title";
    label.textContent=title;
    const command=document.createElement("button");
    command.type="button";
    command.id="member-command-open";
    command.className="member-command-open";
    command.innerHTML='<i class="ri-command-line" aria-hidden="true"></i><span>Quick find</span><kbd>⌘ K</kbd>';
    const regular=document.createElement("a");
    regular.className="member-app-regular";
    regular.href=(body.dataset.regularHref||"/").startsWith("/")&&!body.dataset.regularHref?.startsWith("//")?body.dataset.regularHref:"/";
    regular.innerHTML='<i class="ri-external-link-line" aria-hidden="true"></i><span>Classic Spydr</span>';
    bar.append(back,label,command,regular);
    body.prepend(bar);
  }
  if(!document.querySelector('script[data-member-command]')){
    const script=document.createElement("script");
    script.src="/members/js/member-command.js";
    script.defer=true;
    script.dataset.memberCommand="true";
    document.body.append(script);
  }
})();