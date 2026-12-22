/* SPYDR -> BEDROCK INTRO POPUP */
(() => {
  "use strict";

  const DISMISSED_KEY = "spydr-bedrock-choice-seen-v1";
  const BEDROCK_URL = "https://classlink.webcreationstudios.org";

  function init() {
    if (localStorage.getItem(DISMISSED_KEY) === "true") return Promise.resolve("already-seen");

    return new Promise(resolve => {
      const overlay = document.createElement("div");
      overlay.id = "spydr-bedrock-overlay";
      overlay.innerHTML = `
        <section class="spydr-bedrock-card" role="dialog" aria-modal="true" aria-labelledby="spydr-bedrock-title" aria-describedby="spydr-bedrock-description">
          <div class="spydr-bedrock-accent"></div>
          <div class="spydr-bedrock-content">
            <span class="spydr-bedrock-eyebrow">A NEW CHAPTER</span>
            <h2 id="spydr-bedrock-title">meet bedrock.</h2>
            <p id="spydr-bedrock-description">spydr has reached a big milestone. the 1,000+ game catalog is complete, and the focus has shifted to perfecting the apps and building the next experience.</p>
            <p class="spydr-bedrock-note">that work is happening on bedrock now. you can check it out or keep using spydr.</p>
            <div class="spydr-bedrock-actions">
              <button class="spydr-bedrock-go" type="button">go to bedrock <span aria-hidden="true">↗</span></button>
              <button class="spydr-bedrock-stay" type="button">stay on spydr</button>
            </div>
          </div>
        </section>`;
      const style = document.createElement("style");
      style.textContent = `
        #spydr-bedrock-overlay{position:fixed;inset:0;z-index:100001;display:grid;place-items:center;padding:22px;background:rgba(0,0,0,.8);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font-family:inherit}
        .spydr-bedrock-card{width:min(100%,480px);overflow:hidden;color:#ededed;background:#0b0b0c;border:1px solid #303033;border-radius:19px;box-shadow:0 28px 100px #000b;animation:spydr-bedrock-in .25s cubic-bezier(.16,1,.3,1) both}
        .spydr-bedrock-accent{height:3px;background:linear-gradient(90deg,#3f5efb,#8b5cf6)}
        .spydr-bedrock-content{padding:30px}
        .spydr-bedrock-eyebrow{color:#a5a5ad;font:800 10px "JetBrains Mono",monospace;letter-spacing:2.4px}
        .spydr-bedrock-content h2{margin:15px 0 12px;font-size:clamp(29px,6vw,37px);line-height:1.1;letter-spacing:-1.5px}
        .spydr-bedrock-content p{margin:0;color:#b4b4bd;font-size:14px;line-height:1.75}
        .spydr-bedrock-content .spydr-bedrock-note{margin-top:10px;color:#85858f;font-size:12px}
        .spydr-bedrock-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:25px}
        .spydr-bedrock-actions button{min-height:48px;padding:12px 15px;border-radius:11px;font:700 12px "Space Grotesk",sans-serif;cursor:pointer;transition:transform .16s,border-color .16s,background .16s}
        .spydr-bedrock-actions button:hover{transform:translateY(-2px)}
        .spydr-bedrock-actions button:focus-visible{outline:2px solid #aaaaff;outline-offset:3px}
        .spydr-bedrock-go{color:#fff;background:linear-gradient(110deg,#3f5efb,#7655dc);border:1px solid #7666ef}
        .spydr-bedrock-go:hover{background:linear-gradient(110deg,#526fff,#8969ed)}
        .spydr-bedrock-stay{color:#e5e5e9;background:#151518;border:1px solid #38383f}
        .spydr-bedrock-stay:hover{background:#202026;border-color:#666674}
        @keyframes spydr-bedrock-in{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
        @media(max-width:440px){.spydr-bedrock-content{padding:23px}.spydr-bedrock-actions{grid-template-columns:1fr}}
        @media(prefers-reduced-motion:reduce){.spydr-bedrock-card,.spydr-bedrock-actions button{animation:none;transition:none}}
      `;
      document.head.appendChild(style);
      document.body.appendChild(overlay);

      const finish = choice => {
        localStorage.setItem(DISMISSED_KEY, "true");
        overlay.remove();
        style.remove();
        resolve(choice);
      };

      overlay.querySelector(".spydr-bedrock-go").addEventListener("click", () => {
        localStorage.setItem(DISMISSED_KEY, "true");
        window.location.assign(BEDROCK_URL);
      });
      overlay.querySelector(".spydr-bedrock-stay").addEventListener("click", () => finish("stay"));
      overlay.querySelector(".spydr-bedrock-go").focus();
    });
  }

  window.SpydrBedrockRedirect = { init };
})();
