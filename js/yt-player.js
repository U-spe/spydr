/* ==========================================
   SPYDR YT PLAYER
   NO YOUTUBE EMBEDS
========================================== */

const $ = (id) =>
  document.getElementById(id);


/* ==========================================
   ELEMENTS
========================================== */

const searchInput =
  $("searchInput");

const searchButton =
  $("searchButton");

const clearSearchButton =
  $("clearSearchButton");


const resultsGrid =
  $("resultsGrid");

const resultsTitle =
  $("resultsTitle");

const resultsSubtitle =
  $("resultsSubtitle");


const loadingState =
  $("loadingState");

const errorState =
  $("errorState");

const errorMessage =
  $("errorMessage");


const emptyPlayer =
  $("emptyPlayer");

const selectedPlayer =
  $("selectedPlayer");

const selectedThumbnail =
  $("selectedThumbnail");

const playCurrentButton =
  $("playCurrentButton");


const currentTitle =
  $("currentTitle");

const currentChannel =
  $("currentChannel");

const currentDate =
  $("currentDate");

const currentVideoId =
  $("currentVideoId");

const playerStatus =
  $("playerStatus");


const copyButton =
  $("copyButton");

const openYoutubeButton =
  $("openYoutubeButton");


const mp4Player =
  $("mp4Player");

const videoElement =
  $("videoElement");

const mp4Title =
  $("mp4Title");

const mp4Channel =
  $("mp4Channel");

const closeMp4Button =
  $("closeMp4Button");


const converterStatus =
  $("converterStatus");

const converterStatusTitle =
  $("converterStatusTitle");

const converterStatusText =
  $("converterStatusText");


const historyButton =
  $("historyButton");

const historyPanel =
  $("historyPanel");

const historyList =
  $("historyList");

const closeHistoryButton =
  $("closeHistoryButton");

const clearHistoryButton =
  $("clearHistoryButton");

const overlay =
  $("overlay");


/* ==========================================
   STATE
========================================== */

let currentVideo =
  null;

let conversionController =
  null;


/* ==========================================
   SEARCH
========================================== */

async function searchYouTube() {

  const query =
    searchInput.value.trim();


  if (!query) {
    return;
  }


  hideError();

  setSearchLoading(
    true
  );


  resultsGrid.innerHTML =
    "";
  showMore(query, "");


  resultsTitle.textContent =
    `Results for "${query}"`;


  resultsSubtitle.textContent =
    "Searching YouTube...";


  try {

    const response =
      await fetch(
        `/api/youtube-search?q=${encodeURIComponent(query)}`,
        {
          headers: {
            Accept:
              "application/json"
          }
        }
      );


    const payload =
      await readJSON(
        response
      );


    if (!response.ok) {

      throw new Error(
        payload.error ||
        `Search failed (${response.status}).`
      );

    }


    const videos =
      Array.isArray(
        payload.results
      )
        ? payload.results
        : [];


    renderResults(
      videos
    );
    showMore(query, payload.next);


    resultsSubtitle.textContent =
      `${videos.length} ${
        videos.length === 1
          ? "video"
          : "videos"
      }`;

  } catch (error) {

    console.error(
      "Search error:",
      error
    );


    showError(
      error.message ||
      "Could not search YouTube."
    );


    resultsSubtitle.textContent =
      "Search unavailable.";

  } finally {

    setSearchLoading(
      false
    );

  }

}


/* ==========================================
   RESULTS
========================================== */

function renderResults(
  videos,
  append = false
) {

  if (!append) {
    resultsGrid.innerHTML = "";
  }


  if (!videos.length && !append) {

    resultsGrid.innerHTML = `
      <div class="error-state">

        <i class="ri-search-eye-line"></i>

        <strong>
          No results
        </strong>

        <span>
          Try another search.
        </span>

      </div>
    `;

    return;

  }


  for (const video of videos) {

    if (!video?.id) {
      continue;
    }


    const card =
      document.createElement(
        "article"
      );


    card.className =
      "result-card";


    card.dataset.videoId =
      video.id;


    card.tabIndex =
      0;


    card.innerHTML = `

      <img
        src="${escapeHTML(video.thumbnail || "")}"
        alt=""
        loading="lazy"
      >

      <div class="result-content">

        <div class="result-title">
          ${escapeHTML(
            video.title ||
            "Untitled video"
          )}
        </div>

        <div class="result-channel">
          ${escapeHTML(
            video.channel ||
            "Unknown channel"
          )}
        </div>

        <div class="result-date">
          ${escapeHTML(
            formatDate(
              video.publishedAt
            )
          )}
        </div>

      </div>
    `;


    const select = () => {

      selectVideo(
        video
      );

    };


    card.addEventListener(
      "click",
      select
    );


    card.addEventListener(
      "keydown",
      (event) => {

        if (
          event.key === "Enter" ||
          event.key === " "
        ) {

          event.preventDefault();

          select();

        }

      }
    );


    resultsGrid.appendChild(
      card
    );

  }

}


/* ==========================================
   SELECT VIDEO
========================================== */

function selectVideo(
  video
) {

  stopVideo();


  currentVideo =
    video;


  emptyPlayer.classList.add(
    "hidden"
  );


  mp4Player.classList.add(
    "hidden"
  );


  selectedPlayer.classList.remove(
    "hidden"
  );


  selectedThumbnail.src =
    video.thumbnail || "";


  currentTitle.textContent =
    video.title ||
    "Untitled video";


  currentChannel.textContent =
    video.channel ||
    "Unknown channel";


  currentDate.textContent =
    formatDate(
      video.publishedAt
    );


  currentVideoId.textContent =
    video.id;


  playerStatus.textContent =
    "ready";


  document
    .querySelectorAll(
      ".result-card"
    )
    .forEach(
      (card) => {

        card.classList.toggle(
          "active",
          card.dataset.videoId ===
          video.id
        );

      }
    );


  saveHistory(
    video
  );

}


/* ==========================================
   PLAY CURRENT VIDEO
========================================== */

playCurrentButton.addEventListener(
  "click",
  prepareCurrentVideo
);


async function prepareCurrentVideo() {

  if (!currentVideo?.id) {
    return;
  }


  if (conversionController) {

    conversionController.abort();

  }


  conversionController =
    new AbortController();

  const controller = conversionController;
  const video = currentVideo;


  playCurrentButton.disabled =
    true;


  playerStatus.textContent =
    "preparing";


  showConverterStatus(
    "Your video is downloading",
    "Please wait..."
  );


  try {

    const saved = await videoStore("readonly", store => store.get(video.id)).catch(() => null);
    if (controller.signal.aborted) return;
    if (saved) {
      playMP4(URL.createObjectURL(saved.blob), saved.title, saved.channel);
      playerStatus.textContent = "saved";
      hideConverterStatus();
      return;
    }


    const response =
      await fetch(
        `/api/youtube-video?vid=${encodeURIComponent(
          currentVideo.id
        )}`,
        {
          method:
            "GET",

          headers: {
            Accept: "application/json",
            "X-Spydr-Key": getPasscode()
          },

          signal: controller.signal
        }
      );


    const payload =
      await readJSON(
        response
      );

    if (response.status === 401) {
      localStorage.removeItem("spydrKey");
    }



    if (
      !response.ok ||
      !payload.status
    ) {

      throw new Error(
        payload.error ||
        `Video preparation failed (${response.status}).`
      );

    }


    if (!payload.url) {

      throw new Error(
        "Media server did not return a video URL."
      );

    }


    showConverterStatus("Your video is downloading", "Almost there, saving to your browser...");
    const media = await fetch(payload.url, { signal: controller.signal });
    if (!media.ok) throw new Error("Could not load the MP4.");
    const record = {
      id: video.id,
      blob: await readWithProgress(media),
      title: payload.title || video.title,
      channel: payload.uploader || video.channel,
      saved: Date.now()
    };
    if (controller.signal.aborted) return;
    await saveVideo(record).catch(error => console.warn("Not saved:", error));
    if (controller.signal.aborted) return;
    playMP4(URL.createObjectURL(record.blob), record.title, record.channel);


    playerStatus.textContent =
      payload.cached
        ? "cached"
        : "playing";


    hideConverterStatus();

  } catch (error) {

    if (
      error.name ===
      "AbortError"
    ) {
      return;
    }


    console.error(
      "Video preparation error:",
      error
    );

    hideConverterStatus();
    playEmbed(currentVideo);

  } finally {

    if (conversionController === controller) {
      playCurrentButton.disabled = false;
      conversionController = null;
    }

  }

}


/* ==========================================
   MP4 PLAYER
========================================== */

function playMP4(
  src,
  title,
  channel
) {

  if (!src.startsWith("blob:") && !isHTTPURL(src)) {

    throw new Error(
      "Invalid media URL returned."
    );

  }


  emptyPlayer.classList.add(
    "hidden"
  );


  selectedPlayer.classList.add(
    "hidden"
  );


  mp4Player.classList.remove(
    "hidden"
  );


  mp4Title.textContent =
    title ||
    "Video";


  mp4Channel.textContent =
    channel ||
    "Spydr video player";


  videoElement.src =
    src;


  videoElement.load();


  videoElement
    .play()
    .catch(
      () => {}
    );

}


// Videos are kept in IndexedDB: localStorage only holds a few MB of text.
const MAX_SAVED = 10;

function videoStore(mode, action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("spydr-videos", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("videos", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction("videos", mode);
      const request = action(transaction.objectStore("videos"));
      transaction.oncomplete = () => { db.close(); resolve(request.result); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
    };
  });
}


async function saveVideo(record) {
  const all = await videoStore("readonly", store => store.getAll());
  const old = all.sort((a, b) => b.saved - a.saved).slice(MAX_SAVED - 1);
  for (const item of old) {
    await videoStore("readwrite", store => store.delete(item.id));
  }
  await videoStore("readwrite", store => store.put(record));
}


async function readWithProgress(response) {
  const total = Number(response.headers.get("Content-Length"));
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (total) {
      converterStatusText.textContent = `Please wait... ${Math.min(100, Math.round(received / total * 100))}% saved`;
    }
  }
  return new Blob(chunks, { type: "video/mp4" });
}


function getPasscode() {
  let key = localStorage.getItem("spydrKey");
  if (!key) {
    key = (prompt("Download passcode (cancel to use the YouTube player)") || "").trim();
    if (key) localStorage.setItem("spydrKey", key);
  }
  return key;
}


function showMore(query, token) {
  document.getElementById("moreResults")?.remove();
  if (!token) return;
  const button = document.createElement("button");
  button.id = "moreResults";
  button.type = "button";
  button.textContent = "Load more";
  button.style.cssText = "display:block;margin:20px auto;padding:10px 24px;cursor:pointer";
  button.onclick = async () => {
    button.disabled = true;
    try {
      const response = await fetch(`/api/youtube-search?q=${encodeURIComponent(query)}&page=${encodeURIComponent(token)}`);
      const payload = await readJSON(response);
      if (!response.ok) throw new Error(payload.error || "Search failed.");
      if (!button.isConnected) return;
      renderResults(payload.results, true);
      showMore(query, payload.next);
    } catch (error) {
      showError(error.message);
      button.disabled = false;
    }
  };
  resultsGrid.after(button);
}


function playEmbed(video) {

  if (!/^[\w-]{11}$/.test(video?.id || "")) return;

  stopVideo();
  emptyPlayer.classList.add("hidden");
  selectedPlayer.classList.add("hidden");
  mp4Player.classList.remove("hidden");
  mp4Title.textContent = video.title || "Video";
  mp4Channel.textContent = video.channel || "";
  playerStatus.textContent = "youtube";

  const frame = document.createElement("iframe");
  frame.id = "ytEmbed";
  frame.src = `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1`;
  frame.title = video.title || "YouTube video";
  frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.style.cssText = "width:100%;aspect-ratio:16/9;border:0";
  videoElement.style.display = "none";
  videoElement.after(frame);

}


function stopVideo() {

  conversionController?.abort();
  hideConverterStatus();
  if (videoElement.src.startsWith("blob:")) URL.revokeObjectURL(videoElement.src);
  document.getElementById("ytEmbed")?.remove();
  videoElement.style.display = "";


  videoElement.pause();


  videoElement.removeAttribute(
    "src"
  );


  videoElement.load();

}


/* ==========================================
   BACK FROM MP4
========================================== */

closeMp4Button.addEventListener(
  "click",
  () => {

    stopVideo();


    mp4Player.classList.add(
      "hidden"
    );


    if (currentVideo) {

      selectedPlayer.classList.remove(
        "hidden"
      );

    } else {

      emptyPlayer.classList.remove(
        "hidden"
      );

    }

  }
);


/* ==========================================
   COPY LINK
========================================== */

copyButton.addEventListener(
  "click",
  async () => {

    if (!currentVideo) {
      return;
    }


    const url =
      getYoutubeURL(
        currentVideo.id
      );


    try {

      await navigator
        .clipboard
        .writeText(
          url
        );


      const original =
        copyButton.innerHTML;


      copyButton.innerHTML = `
        <i class="ri-check-line"></i>
        Copied
      `;


      setTimeout(
        () => {

          copyButton.innerHTML =
            original;

        },
        1200
      );

    } catch {

      window.prompt(
        "Copy URL:",
        url
      );

    }

  }
);


/* ==========================================
   OPEN YOUTUBE PAGE
========================================== */

openYoutubeButton.addEventListener(
  "click",
  () => {

    if (!currentVideo) {
      return;
    }


    window.open(
      getYoutubeURL(
        currentVideo.id
      ),
      "_blank",
      "noopener,noreferrer"
    );

  }
);


/* ==========================================
   HISTORY
========================================== */

function getHistory() {

  try {

    return JSON.parse(
      localStorage.getItem(
        "spydr_yt_history"
      )
    ) || [];

  } catch {

    return [];

  }

}


function saveHistory(
  video
) {

  let history =
    getHistory();


  history =
    history.filter(
      (item) =>
        item.id !==
        video.id
    );


  history.unshift(
    video
  );


  history =
    history.slice(
      0,
      25
    );


  localStorage.setItem(
    "spydr_yt_history",
    JSON.stringify(
      history
    )
  );

}


function renderHistory() {

  const history =
    getHistory();


  historyList.innerHTML =
    "";


  if (!history.length) {

    historyList.innerHTML = `
      <div class="error-state">

        <i class="ri-history-line"></i>

        <strong>
          No history
        </strong>

      </div>
    `;

    return;

  }


  for (
    const video
    of history
  ) {

    const item =
      document.createElement(
        "div"
      );


    item.className =
      "library-item";


    item.innerHTML = `

      <img
        src="${escapeHTML(video.thumbnail || "")}"
        alt=""
      >

      <div class="library-item-info">

        <div class="library-item-title">
          ${escapeHTML(
            video.title ||
            "Untitled video"
          )}
        </div>

        <div class="library-item-sub">
          ${escapeHTML(
            video.channel ||
            "Unknown channel"
          )}
        </div>

      </div>

      <i class="ri-play-line"></i>
    `;


    item.addEventListener(
      "click",
      () => {

        selectVideo(
          video
        );


        closePanels();

      }
    );


    historyList.appendChild(
      item
    );

  }

}


/* ==========================================
   HISTORY PANEL
========================================== */

historyButton.addEventListener(
  "click",
  () => {

    renderHistory();


    historyPanel.classList.add(
      "open"
    );


    overlay.classList.remove(
      "hidden"
    );

  }
);


closeHistoryButton.addEventListener(
  "click",
  closePanels
);


overlay.addEventListener(
  "click",
  closePanels
);


clearHistoryButton.addEventListener(
  "click",
  () => {

    localStorage.removeItem(
      "spydr_yt_history"
    );


    renderHistory();

  }
);


function closePanels() {

  historyPanel.classList.remove(
    "open"
  );


  overlay.classList.add(
    "hidden"
  );

}


/* ==========================================
   SEARCH EVENTS
========================================== */

searchButton.addEventListener(
  "click",
  searchYouTube
);


searchInput.addEventListener(
  "keydown",
  (event) => {

    if (
      event.key === "Enter"
    ) {

      searchYouTube();

    }

  }
);


searchInput.addEventListener(
  "input",
  () => {

    clearSearchButton.classList.toggle(
      "hidden",
      !searchInput.value
    );

  }
);


clearSearchButton.addEventListener(
  "click",
  () => {

    searchInput.value =
      "";


    clearSearchButton.classList.add(
      "hidden"
    );


    searchInput.focus();

  }
);


/* ==========================================
   ESCAPE
========================================== */

document.addEventListener(
  "keydown",
  (event) => {

    if (
      event.key === "Escape"
    ) {

      closePanels();

    }

  }
);


/* ==========================================
   STATUS
========================================== */

let waitTimer = null;

function showConverterStatus(
  title,
  text
) {

  converterStatus.classList.remove("hidden");
  converterStatusTitle.textContent = title;
  converterStatusText.textContent = text;

  if (waitTimer) return;

  const spinner = document.createElement("div");
  spinner.id = "waitSpinner";
  spinner.setAttribute("aria-hidden", "true");
  spinner.style.cssText = "width:42px;height:42px;margin:12px auto;border-radius:50%;border:4px solid rgba(128,128,128,.3);border-top-color:currentColor";
  spinner.animate(
    [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
    { duration: 900, iterations: Infinity }
  );

  const clock = document.createElement("div");
  clock.id = "waitClock";
  clock.style.textAlign = "center";

  converterStatus.prepend(spinner);
  converterStatus.append(clock);

  const start = Date.now();
  const tick = () => {
    const seconds = Math.floor((Date.now() - start) / 1000);
    clock.textContent = `Time so far: ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };
  tick();
  waitTimer = setInterval(tick, 1000);

}


function hideConverterStatus() {

  converterStatus.classList.add("hidden");
  clearInterval(waitTimer);
  waitTimer = null;
  document.getElementById("waitSpinner")?.remove();
  document.getElementById("waitClock")?.remove();

}


/* ==========================================
   SEARCH UI
========================================== */

function setSearchLoading(
  active
) {

  loadingState.classList.toggle(
    "hidden",
    !active
  );


  searchButton.disabled =
    active;

}


function hideError() {

  errorState.classList.add(
    "hidden"
  );

}


function showError(
  message
) {

  errorMessage.textContent =
    message;


  errorState.classList.remove(
    "hidden"
  );

}


/* ==========================================
   HELPERS
========================================== */

function getYoutubeURL(
  videoId
) {

  return (
    "https://www.youtube.com/watch?v=" +
    encodeURIComponent(
      videoId
    )
  );

}


async function readJSON(
  response
) {

  const text =
    await response.text();


  if (!text) {
    return {};
  }


  try {

    return JSON.parse(
      text
    );

  } catch {

    throw new Error(
      `Server returned invalid JSON (${response.status}).`
    );

  }

}


function isHTTPURL(
  value
) {

  try {

    const parsed =
      new URL(
        value
      );


    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:"
    );

  } catch {

    return false;

  }

}


function formatDate(
  value
) {

  if (!value) {
    return "";
  }


  try {

    return new Date(
      value
    ).toLocaleDateString(
      undefined,
      {
        month:
          "short",

        day:
          "numeric",

        year:
          "numeric"
      }
    );

  } catch {

    return value;

  }

}


function escapeHTML(
  value = ""
) {

  return String(
    value
  )
    .replaceAll(
      "&",
      "&amp;"
    )
    .replaceAll(
      "<",
      "&lt;"
    )
    .replaceAll(
      ">",
      "&gt;"
    )
    .replaceAll(
      '"',
      "&quot;"
    )
    .replaceAll(
      "'",
      "&#039;"
    );

}
