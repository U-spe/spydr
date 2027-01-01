/* Spydr game path resolver. Must load before lessons.js. */
(() => {
  "use strict";
  const DEFAULT_R2_BASE = "https://cy.1.mjevents.org";
  const absolute = value => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value);
  const base = () => String(window.SPYDR_R2_BASE || DEFAULT_R2_BASE).replace(/\/+$/, "");
  function resolveAssetPath(value) {
    if (value == null || value === "") return "";
    const path = String(value).trim();
    if (!path || absolute(path) || /^(?:data|blob):/i.test(path)) return path;
    const rooted = path.startsWith("/") ? path : "/" + path;
    if (/^\/(?:html|covers)\//i.test(rooted)) return base() + rooted;
    return new URL(rooted, window.location.origin).href;
  }
  function resolveSourcePath(value) {
    if (value == null || value === "") throw new TypeError("Game source path is empty.");
    const path = String(value).trim();
    return absolute(path) ? path : new URL(path, window.location.origin + "/").href;
  }
  function resolveGamePath(value) {
    if (value == null || value === "") return "";
    const path = String(value).trim();
    return absolute(path) ? path : resolveAssetPath(path);
  }
  window.SpydrGamePaths = Object.freeze({ resolveAssetPath, resolveSourcePath, resolveGamePath });
  console.info("[spydr games] game-paths.js ready");
})();
