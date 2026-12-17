(function generateAppleTouchIcon() {
  try {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 512, 512, 0);
    grad.addColorStop(0, "#f59e0b");
    grad.addColorStop(0.45, "#f43f5e");
    grad.addColorStop(1, "#4f46e5");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.roundRect(96, 96, 320, 320, 80);
    ctx.stroke();

    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(96, 186);
    ctx.lineTo(416, 186);
    ctx.moveTo(198, 96);
    ctx.lineTo(166, 186);
    ctx.moveTo(314, 96);
    ctx.lineTo(282, 186);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(222, 234);
    ctx.lineTo(332, 298);
    ctx.lineTo(222, 362);
    ctx.closePath();
    ctx.fill();

    const link = document.getElementById("appleTouchIcon");
    if (link) link.href = c.toDataURL("image/png");
  } catch (_) {}
})();

const SUPABASE_URL = "https://jushehtgpzxpyojlkzdl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp1c2hlaHRncHp4cHlvamxremRsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4MTgyOTEsImV4cCI6MjExMjM5NDI5MX0.J_f4lEtBcocftXOlECL3JJm8rGlPjrcxbzpzqzZ7XqU";
const BACKEND_URL = "https://insta-reel-ott-backend.onrender.com";
const DEFAULT_USER_ID = localStorage.getItem("reelflix_user_id") || "default-user";

const BASE_CATEGORIES = ["Bikini", "Romance", "General", "Saree"];
const CUSTOM_CAT_STORAGE_KEY = "reelflix_custom_categories";
const PROFILE_DP_STORAGE_KEY = "reelflix_profile_dp";
const FACE_CACHE_STORAGE_KEY = "reelgram_face_cache_v1";
const FACE_API_MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model";
const FACE_MATCH_THRESHOLD = 0.56;

const CATEGORY_COLOR_MAP = {
  bikini: "bg-pink-500/20 text-pink-200 border-pink-400/35",
  romance: "bg-rose-500/20 text-rose-200 border-rose-400/35",
  general: "bg-sky-500/20 text-sky-200 border-sky-400/35",
  saree: "bg-amber-500/20 text-amber-200 border-amber-400/35",
};

const EXTRA_CATEGORY_PALETTE = [
  "bg-violet-500/20 text-violet-200 border-violet-400/35",
  "bg-emerald-500/20 text-emerald-200 border-emerald-400/35",
  "bg-indigo-500/20 text-indigo-200 border-indigo-400/35",
  "bg-orange-500/20 text-orange-200 border-orange-400/35",
];

let activeTab = "home";
let addModalMode = "url";
let selectedCategory = "All";
let selectedCreator = "";
let allReels = [];
let activePlayerReelId = null;
let activePlayerIsPhoto = false;
let activeOptionsReelId = null;
let pendingDuplicatePayload = null;
let authMode = "login";
let currentSessionUser = null;

// 1-Tap Clipboard Link Detect State
let detectedClipboardUrl = "";
let dismissedClipboardUrl = "";

// Interactive Scene Scrubber State
let isModalScrubbing = false;
let modalPreviewSeeking = false;
let modalPendingSeekTime = null;

let isReelsScrubbing = false;
let activeReelsScrubIdx = null;
let reelsPreviewSeeking = false;
let reelsPendingSeekTime = null;

let reelsObserver = null;
let reelsMuted = false;

let reelsFeedFilter = {
  type: "all",
  value: "",
  label: "All",
  avatar: "",
  descriptor: null,
  reelIds: null,
  startReelId: null,
};
let knownSwipeFacesList = [];

let faceModelsLoaded = false;
let faceModelsPromise = null;
let activeFaceScanToken = 0;
let currentDetectedFaces = [];
let selectedFaceIndex = 0;
let faceCache = loadFaceCache();

// ==================== SMART MOBILE BACK-GESTURE STACK ====================
let navLayerStack = [];
let ignoreNextPopCount = 0;

function pushNavLayer(layer) {
  if (navLayerStack[navLayerStack.length - 1] === layer) return;
  navLayerStack.push(layer);
  try {
    history.pushState({ rgLayer: layer }, "");
  } catch (_) {}
}

function popNavLayerProgrammatically(layer) {
  const idx = navLayerStack.lastIndexOf(layer);
  if (idx !== -1) {
    navLayerStack.splice(idx, 1);
    ignoreNextPopCount += 1;
    try {
      history.back();
    } catch (_) {
      ignoreNextPopCount = Math.max(0, ignoreNextPopCount - 1);
    }
  }
}

window.addEventListener("popstate", () => {
  if (ignoreNextPopCount > 0) {
    ignoreNextPopCount -= 1;
    return;
  }
  const topLayer = navLayerStack.pop();
  if (!topLayer) return;

  if (topLayer === "options") {
    closePostOptions(true);
  } else if (topLayer === "add") {
    closeAddReelModal(true);
  } else if (topLayer === "auth") {
    closeAuthModal(true);
  } else if (topLayer === "player") {
    closePlayer(true);
  } else if (topLayer === "tab") {
    switchTab("home", true);
  }
});

const sbClient =
  window.supabase && SUPABASE_ANON_KEY
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

function showToast(msg) {
  const el = document.getElementById("igToast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.add("hidden"), 2500);
}

// ==================== PHOTO DETECTION HELPERS ====================
function isPhotoItem(reel) {
  if (!reel) return false;
  const mediaType = String(reel.media_type || reel.mime_type || reel.type || "").toLowerCase();
  if (mediaType.includes("image") || mediaType === "photo") return true;

  const fileCandidate = String(reel.file_url || reel.media_url || reel.video_url || "")
    .toLowerCase()
    .split("?")[0];
  if (/\.(jpe?g|png|webp|gif|heic|avif)$/i.test(fileCandidate)) return true;

  return false;
}

function getOrCreateModalPhotoEl() {
  const video = document.getElementById("modalVideo");
  const container = video?.parentElement;
  if (!container) return null;

  let img = document.getElementById("modalPhotoImg");
  if (!img) {
    img = document.createElement("img");
    img.id = "modalPhotoImg";
    img.alt = "Photo post";
    img.className = "spatial-photo-img hidden";
    container.insertBefore(img, video);
  }
  return img;
}

function toggleSinglePhotoFit(imgId) {
  const img = document.getElementById(imgId);
  if (!img) return;
  if (img.classList.contains("object-cover")) {
    img.classList.remove("object-cover");
    img.classList.add("object-contain");
  } else {
    img.classList.remove("object-contain");
    img.classList.add("object-cover");
  }
}

// ==================== MODAL VIDEO / PHOTO CONTROLS ====================
function syncModalPlayOverlay() {
  const playBtn = document.getElementById("modalPlayBtn");
  if (!playBtn) return;
  if (activePlayerIsPhoto) {
    playBtn.classList.add("hidden");
    return;
  }
  const video = document.getElementById("modalVideo");
  if (!video) return;
  playBtn.classList.toggle("hidden", !video.paused);
}

function syncModalMuteIcon() {
  const video = document.getElementById("modalVideo");
  const svg = document.getElementById("modalMuteSvg");
  if (!video || !svg) return;
  svg.innerHTML = video.muted
    ? `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>`
    : `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>`;
}

function toggleModalVideoPlay() {
  if (activePlayerIsPhoto) {
    const img = document.getElementById("modalPhotoImg");
    if (img) img.classList.toggle("is-zoomed");
    return;
  }

  const video = document.getElementById("modalVideo");
  if (!video) return;
  if (video.paused) {
    video.play().catch(() => {
      video.muted = true;
      syncModalMuteIcon();
      video.play().catch(() => {});
    });
  } else {
    video.pause();
  }
  syncModalPlayOverlay();
}

function toggleModalVideoMute(event) {
  if (event) event.stopPropagation();
  if (activePlayerIsPhoto) return;
  const video = document.getElementById("modalVideo");
  if (!video) return;
  video.muted = !video.muted;
  syncModalMuteIcon();
}

function openModalFullscreen(event) {
  if (event) event.stopPropagation();
  if (activePlayerIsPhoto) {
    const img = document.getElementById("modalPhotoImg");
    if (!img) return;
    if (typeof img.requestFullscreen === "function") {
      img.requestFullscreen().catch(() => img.classList.toggle("is-zoomed"));
    } else {
      img.classList.toggle("is-zoomed");
    }
    return;
  }

  const video = document.getElementById("modalVideo");
  if (!video) return;
  if (typeof video.webkitEnterFullscreen === "function") {
    video.webkitEnterFullscreen();
  } else if (typeof video.requestFullscreen === "function") {
    video.requestFullscreen().catch(() => {});
  }
}

function ensureModalPreviewLoaded() {
  const video = document.getElementById("modalVideo");
  const previewVid = document.getElementById("modalScrubberPreviewVid");
  if (!video || !previewVid) return;
  const src = video.dataset.streamSrc || "";
  if (src && previewVid.dataset.loadedSrc !== src) {
    previewVid.dataset.loadedSrc = src;
    previewVid.src = src;
    previewVid.load();
  }
}

// ==================== INTERACTIVE SCENE SCRUBBER ENGINE ====================
function formatScrubTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? "0" : ""}${rem}`;
}

function queueVideoPreviewSeek(previewVid, targetTime, isModal) {
  if (!previewVid || !Number.isFinite(targetTime)) return;
  const maxDur = Number.isFinite(previewVid.duration) && previewVid.duration > 0 ? previewVid.duration : targetTime;
  const clamped = Math.max(0, Math.min(Math.max(0, maxDur - 0.05), targetTime));

  if (previewVid.readyState < 1) {
    if (isModal) modalPendingSeekTime = clamped;
    else reelsPendingSeekTime = clamped;
    return;
  }

  if (isModal) {
    if (modalPreviewSeeking) {
      modalPendingSeekTime = clamped;
      return;
    }
    modalPreviewSeeking = true;
    try {
      previewVid.currentTime = clamped;
    } catch (_) {
      modalPreviewSeeking = false;
    }
  } else {
    if (reelsPreviewSeeking) {
      reelsPendingSeekTime = clamped;
      return;
    }
    reelsPreviewSeeking = true;
    try {
      previewVid.currentTime = clamped;
    } catch (_) {
      reelsPreviewSeeking = false;
    }
  }
}

function initScrubberPreviewListeners() {
  const modalPrev = document.getElementById("modalScrubberPreviewVid");
  if (modalPrev && !modalPrev.dataset.seekBound) {
    modalPrev.dataset.seekBound = "1";
    modalPrev.addEventListener("loadedmetadata", () => {
      if (modalPendingSeekTime !== null) {
        const nextT = modalPendingSeekTime;
        modalPendingSeekTime = null;
        queueVideoPreviewSeek(modalPrev, nextT, true);
      }
    });
    modalPrev.addEventListener("seeked", () => {
      modalPreviewSeeking = false;
      if (modalPendingSeekTime !== null) {
        const nextT = modalPendingSeekTime;
        modalPendingSeekTime = null;
        queueVideoPreviewSeek(modalPrev, nextT, true);
      }
    });
    modalPrev.addEventListener("error", () => {
      modalPreviewSeeking = false;
      modalPendingSeekTime = null;
    });
  }

  const reelsPrev = document.getElementById("reelsScrubberPreviewVid");
  if (reelsPrev && !reelsPrev.dataset.seekBound) {
    reelsPrev.dataset.seekBound = "1";
    reelsPrev.addEventListener("loadedmetadata", () => {
      if (reelsPendingSeekTime !== null) {
        const nextT = reelsPendingSeekTime;
        reelsPendingSeekTime = null;
        queueVideoPreviewSeek(reelsPrev, nextT, false);
      }
    });
    reelsPrev.addEventListener("seeked", () => {
      reelsPreviewSeeking = false;
      if (reelsPendingSeekTime !== null) {
        const nextT = reelsPendingSeekTime;
        reelsPendingSeekTime = null;
        queueVideoPreviewSeek(reelsPrev, nextT, false);
      }
    });
    reelsPrev.addEventListener("error", () => {
      reelsPreviewSeeking = false;
      reelsPendingSeekTime = null;
    });
  }
}

function syncModalScrubberProgress() {
  if (isModalScrubbing || activePlayerIsPhoto) return;
  const video = document.getElementById("modalVideo");
  const fill = document.getElementById("modalScrubFill");
  const thumb = document.getElementById("modalScrubThumb");
  const curEl = document.getElementById("modalScrubCurTime");
  const durEl = document.getElementById("modalScrubDurTime");
  if (!video || !fill || !thumb) return;

  const dur = Number.isFinite(video.duration) ? video.duration : 0;
  const cur = Number.isFinite(video.currentTime) ? video.currentTime : 0;
  const pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;

  fill.style.width = `${pct}%`;
  thumb.style.left = `${pct}%`;
  if (curEl) curEl.textContent = formatScrubTime(cur);
  if (durEl) durEl.textContent = formatScrubTime(dur);
}

function setupModalSceneScrubber() {
  const track = document.getElementById("modalScrubTrack");
  if (!track || track.dataset.scrubBound) return;
  track.dataset.scrubBound = "1";
  initScrubberPreviewListeners();

  const updateFromClientX = (clientX, commitJump = false) => {
    if (activePlayerIsPhoto) return;
    const video = document.getElementById("modalVideo");
    const previewVid = document.getElementById("modalScrubberPreviewVid");
    const popup = document.getElementById("modalScrubberPopup");
    const timeBadge = document.getElementById("modalScrubberTimeBadge");
    const fill = document.getElementById("modalScrubFill");
    const thumb = document.getElementById("modalScrubThumb");
    const curEl = document.getElementById("modalScrubCurTime");
    if (!video) return;

    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    const pct = ratio * 100;
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const targetTime = dur * ratio;

    if (fill) fill.style.width = `${pct}%`;
    if (thumb) {
      thumb.style.left = `${pct}%`;
      thumb.style.transform = "translate(-50%, -50%) scale(1.28)";
    }
    if (curEl) curEl.textContent = formatScrubTime(targetTime);
    if (timeBadge) timeBadge.textContent = formatScrubTime(targetTime);

    if (popup && dur > 0) {
      popup.classList.remove("hidden");
      const clampedPct = Math.min(86, Math.max(14, pct));
      popup.style.left = `${clampedPct}%`;
      queueVideoPreviewSeek(previewVid, targetTime, true);
    }

    if (commitJump && dur > 0) {
      try {
        video.currentTime = targetTime;
      } catch (_) {}
    }
  };

  const endScrub = (clientX) => {
    if (!isModalScrubbing) return;
    updateFromClientX(clientX, true);
    isModalScrubbing = false;
    const popup = document.getElementById("modalScrubberPopup");
    const thumb = document.getElementById("modalScrubThumb");
    if (popup) popup.classList.add("hidden");
    if (thumb) thumb.style.transform = "translate(-50%, -50%) scale(1)";
  };

  track.addEventListener("touchstart", (e) => {
    if (activePlayerIsPhoto || !e.touches.length) return;
    e.stopPropagation();
    isModalScrubbing = true;
    ensureModalPreviewLoaded();
    updateFromClientX(e.touches[0].clientX, false);
  }, { passive: true });

  track.addEventListener("touchmove", (e) => {
    if (!isModalScrubbing || !e.touches.length) return;
    e.stopPropagation();
    updateFromClientX(e.touches[0].clientX, false);
  }, { passive: true });

  track.addEventListener("touchend", (e) => {
    if (!isModalScrubbing) return;
    e.stopPropagation();
    const x = e.changedTouches?.[0]?.clientX ?? 0;
    endScrub(x);
  }, { passive: true });

  track.addEventListener("touchcancel", () => {
    isModalScrubbing = false;
    document.getElementById("modalScrubberPopup")?.classList.add("hidden");
  }, { passive: true });

  track.addEventListener("mousedown", (e) => {
    if (activePlayerIsPhoto) return;
    e.preventDefault();
    e.stopPropagation();
    isModalScrubbing = true;
    ensureModalPreviewLoaded();
    updateFromClientX(e.clientX, false);

    const onMouseMove = (mv) => {
      if (isModalScrubbing) updateFromClientX(mv.clientX, false);
    };
    const onMouseUp = (up) => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      endScrub(up.clientX);
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  });
}

function handleReelsScrubStart(event, idx) {
  event.stopPropagation();
  initScrubberPreviewListeners();
  const video = document.getElementById(`reelSnapVid_${idx}`);
  const previewVid = document.getElementById("reelsScrubberPreviewVid");
  if (!video) return;

  isReelsScrubbing = true;
  activeReelsScrubIdx = idx;

  const streamSrc = video.currentSrc || video.dataset.src || "";
  if (previewVid && streamSrc && previewVid.dataset.activeSrc !== streamSrc) {
    previewVid.dataset.activeSrc = streamSrc;
    previewVid.src = streamSrc;
    previewVid.load();
  }

  const clientX = event.touches ? event.touches[0].clientX : event.clientX;
  updateReelsScrubPosition(clientX, idx, false);
}

function handleReelsScrubMove(event, idx) {
  if (!isReelsScrubbing || activeReelsScrubIdx !== idx) return;
  event.stopPropagation();
  const clientX = event.touches ? event.touches[0].clientX : event.clientX;
  updateReelsScrubPosition(clientX, idx, false);
}

function handleReelsScrubEnd(event, idx) {
  if (!isReelsScrubbing || activeReelsScrubIdx !== idx) return;
  event.stopPropagation();
  const clientX = event.changedTouches ? event.changedTouches[0].clientX : event.clientX;
  updateReelsScrubPosition(clientX, idx, true);

  isReelsScrubbing = false;
  activeReelsScrubIdx = null;
  document.getElementById("reelsScrubberPopup")?.classList.add("hidden");
  const barWrap = document.getElementById(`reelProgWrap_${idx}`);
  if (barWrap) barWrap.classList.remove("h-2");
}

function updateReelsScrubPosition(clientX, idx, commitJump = false) {
  const track = document.getElementById(`reelScrubTrack_${idx}`);
  const video = document.getElementById(`reelSnapVid_${idx}`);
  const bar = document.getElementById(`reelProgBar_${idx}`);
  const barWrap = document.getElementById(`reelProgWrap_${idx}`);
  const popup = document.getElementById("reelsScrubberPopup");
  const previewVid = document.getElementById("reelsScrubberPreviewVid");
  const timeBadge = document.getElementById("reelsScrubberTimeBadge");
  if (!track || !video) return;

  const rect = track.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
  const pct = ratio * 100;
  const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  const targetTime = dur * ratio;

  if (bar) bar.style.width = `${pct}%`;
  if (barWrap) barWrap.classList.add("h-2");
  if (timeBadge) {
    timeBadge.textContent = dur > 0
      ? `${formatScrubTime(targetTime)} / ${formatScrubTime(dur)}`
      : formatScrubTime(targetTime);
  }

  if (popup && dur > 0) {
    popup.classList.remove("hidden");
    const appRect = document.getElementById("tabReels").getBoundingClientRect();
    const relX = Math.min(appRect.width - 54, Math.max(54, clientX - appRect.left));
    popup.style.left = `${relX}px`;
    queueVideoPreviewSeek(previewVid, targetTime, false);
  }

  if (commitJump && dur > 0) {
    try {
      video.currentTime = targetTime;
    } catch (_) {}
  }
}

// ==================== 1-TAP CLIPBOARD LINK DETECT ====================
function extractSupportedMediaUrl(rawText) {
  const match = String(rawText || "").match(/https?:\/\/[^\s"'<>]+/i);
  if (!match) return "";
  const candidate = match[0].trim();
  if (/(instagram\.com|instagr\.am|youtube\.com|youtu\.be|tiktok\.com|vm\.tiktok\.com|facebook\.com|fb\.watch|fb\.com)/i.test(candidate)) {
    return candidate;
  }
  return "";
}

function formatShortUrlPreview(url) {
  return String(url || "").replace(/^https?:\/\/(www\.)?/i, "").split("?")[0];
}

function showModalClipboardBanner(url) {
  const banner = document.getElementById("clipboardDetectBanner");
  const preview = document.getElementById("clipboardDetectPreview");
  if (!banner || !preview) return;
  detectedClipboardUrl = url;
  preview.textContent = formatShortUrlPreview(url);
  banner.classList.remove("hidden");
  banner.classList.add("flex");
}

function hideModalClipboardBanner() {
  const banner = document.getElementById("clipboardDetectBanner");
  if (!banner) return;
  banner.classList.add("hidden");
  banner.classList.remove("flex");
}

function showFloatingClipboardPill(url) {
  const pill = document.getElementById("floatingClipboardPill");
  const preview = document.getElementById("floatingClipboardPreview");
  if (!pill || !preview) return;
  detectedClipboardUrl = url;
  preview.textContent = formatShortUrlPreview(url);
  pill.classList.remove("hidden");
  pill.classList.add("flex");
}

function hideFloatingClipboardPill() {
  const pill = document.getElementById("floatingClipboardPill");
  if (!pill) return;
  pill.classList.add("hidden");
  pill.classList.remove("flex");
}

function dismissFloatingClipboardLink() {
  if (detectedClipboardUrl) {
    dismissedClipboardUrl = detectedClipboardUrl;
  }
  hideFloatingClipboardPill();
}

function useFloatingClipboardLink() {
  const targetUrl = detectedClipboardUrl;
  if (!targetUrl) return;
  dismissedClipboardUrl = targetUrl;
  hideFloatingClipboardPill();
  setAddModalMode("url");
  const input = document.getElementById("reelUrlInput");
  if (input) input.value = targetUrl;
  openAddReelModal(true);
  hideModalClipboardBanner();
  const existingMatch = findDuplicateReel(targetUrl);
  if (existingMatch) {
    showToast(`Note: Already in ${existingMatch.category || "General"}`);
  }
}

function applyDetectedClipboardUrl() {
  if (!detectedClipboardUrl) return;
  const input = document.getElementById("reelUrlInput");
  if (input) {
    input.value = detectedClipboardUrl;
    input.focus();
  }
  dismissedClipboardUrl = detectedClipboardUrl;
  hideModalClipboardBanner();
  hideFloatingClipboardPill();
  clearDuplicateWarning();
  showToast("Link pasted!");
}

async function pasteFromClipboardManual() {
  if (!navigator.clipboard?.readText) {
    showToast("Clipboard access supported nahi hai");
    return;
  }
  try {
    const text = await navigator.clipboard.readText();
    const urlMatch = String(text || "").match(/https?:\/\/[^\s"'<>]+/i);
    const pastedUrl = urlMatch ? urlMatch[0].trim() : "";
    if (!pastedUrl) {
      showToast("Clipboard mein koi link nahi mila");
      return;
    }
    const input = document.getElementById("reelUrlInput");
    if (input) {
      input.value = pastedUrl;
      input.focus();
    }
    detectedClipboardUrl = pastedUrl;
    dismissedClipboardUrl = pastedUrl;
    hideModalClipboardBanner();
    hideFloatingClipboardPill();
    clearDuplicateWarning();
    showToast("Link pasted!");
  } catch (_) {
    showToast("Browser ne clipboard permission block ki hai");
  }
}

async function checkClipboardForMediaLink(context = "focus") {
  if (!navigator.clipboard?.readText || document.hidden) return;
  try {
    const text = await navigator.clipboard.readText();
    const mediaUrl = extractSupportedMediaUrl(text);
    if (!mediaUrl) return;

    if (context === "modal") {
      const currentVal = (document.getElementById("reelUrlInput")?.value || "").trim();
      if (currentVal !== mediaUrl) {
        showModalClipboardBanner(mediaUrl);
      }
      return;
    }

    const addModalOpen = !document.getElementById("addReelModal")?.classList.contains("hidden");
    if (addModalOpen) {
      const currentVal = (document.getElementById("reelUrlInput")?.value || "").trim();
      if (currentVal !== mediaUrl) {
        showModalClipboardBanner(mediaUrl);
      }
      return;
    }

    if (mediaUrl === dismissedClipboardUrl || findDuplicateReel(mediaUrl)) {
      return;
    }
    showFloatingClipboardPill(mediaUrl);
  } catch (_) {}
}

// ==================== AI FACE RECOGNITION ENGINE ====================
function loadFaceCache() {
  try {
    const parsed = JSON.parse(localStorage.getItem(FACE_CACHE_STORAGE_KEY) || "{}");
    return {
      reels: parsed && typeof parsed.reels === "object" && parsed.reels ? parsed.reels : {},
      namedPeople: Array.isArray(parsed.namedPeople) ? parsed.namedPeople : [],
    };
  } catch (_) {
    return { reels: {}, namedPeople: [] };
  }
}

function saveFaceCache() {
  try {
    localStorage.setItem(FACE_CACHE_STORAGE_KEY, JSON.stringify(faceCache));
  } catch (_) {
    const keys = Object.keys(faceCache.reels);
    if (keys.length > 60) {
      keys.slice(0, keys.length - 60).forEach((k) => delete faceCache.reels[k]);
      try {
        localStorage.setItem(FACE_CACHE_STORAGE_KEY, JSON.stringify(faceCache));
      } catch (__) {}
    }
  }
}

function faceDistance(descA, descB) {
  if (!descA || !descB || descA.length !== descB.length) return 999;
  let sum = 0;
  for (let i = 0; i < descA.length; i++) {
    const diff = descA[i] - descB[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

function getSavedNameForDescriptor(descriptor) {
  let bestName = "";
  let bestDist = FACE_MATCH_THRESHOLD;
  for (const person of faceCache.namedPeople) {
    const d = faceDistance(descriptor, person.descriptor);
    if (d < bestDist) {
      bestDist = d;
      bestName = person.name;
    }
  }
  return bestName;
}

function getMatchingReelsForDescriptor(targetDescriptor) {
  if (!targetDescriptor) return [];
  const matches = [];
  for (const reel of allReels) {
    const entry = faceCache.reels[String(reel.id)];
    if (!entry || !Array.isArray(entry.faces) || !entry.faces.length) continue;
    let bestDist = 999;
    for (const f of entry.faces) {
      const d = faceDistance(targetDescriptor, f.descriptor);
      if (d < bestDist) bestDist = d;
    }
    if (bestDist < FACE_MATCH_THRESHOLD) {
      matches.push({ reel, distance: bestDist });
    }
  }
  matches.sort((a, b) => a.distance - b.distance);
  return matches.map((m) => m.reel);
}

function buildUniqueKnownFacesList() {
  const clusters = [];
  for (const reel of allReels) {
    const entry = faceCache.reels[String(reel.id)];
    if (!entry || !Array.isArray(entry.faces)) continue;
    for (const f of entry.faces) {
      if (!f.descriptor) continue;
      let found = null;
      for (const c of clusters) {
        if (faceDistance(f.descriptor, c.descriptor) < FACE_MATCH_THRESHOLD) {
          found = c;
          break;
        }
      }
      if (found) {
        if (!found.reelIdSet.has(String(reel.id))) {
          found.reelIdSet.add(String(reel.id));
          found.reels.push(reel);
        }
        if (!found.avatar && f.avatar) found.avatar = f.avatar;
      } else {
        clusters.push({
          descriptor: f.descriptor,
          avatar: f.avatar || "",
          reelIdSet: new Set([String(reel.id)]),
          reels: [reel],
        });
      }
    }
  }
  clusters.sort((a, b) => b.reels.length - a.reels.length);
  knownSwipeFacesList = clusters.map((c, idx) => ({
    descriptor: c.descriptor,
    avatar: c.avatar,
    label: getSavedNameForDescriptor(c.descriptor) || `Face ${idx + 1}`,
    reels: c.reels,
  }));
  return knownSwipeFacesList;
}

function promptNameForActiveFace(faceIdx) {
  const faceObj = currentDetectedFaces[faceIdx];
  if (!faceObj) return;
  const existingName = getSavedNameForDescriptor(faceObj.descriptor);
  const inputName = window.prompt("Is person ka naam rakhein:", existingName || "");
  if (inputName === null) return;
  const cleanName = inputName.trim().slice(0, 28);

  let updated = false;
  for (const person of faceCache.namedPeople) {
    if (faceDistance(faceObj.descriptor, person.descriptor) < FACE_MATCH_THRESHOLD) {
      person.name = cleanName;
      updated = true;
      break;
    }
  }
  if (!updated && cleanName) {
    faceCache.namedPeople.push({
      name: cleanName,
      descriptor: faceObj.descriptor,
    });
  }
  faceCache.namedPeople = faceCache.namedPeople.filter((p) => p.name);
  saveFaceCache();
  renderDetectedFacesStrip();
  renderFaceMatchedReelsGrid();
  if (activeTab === "home") renderHomeFeed();
  showToast(cleanName ? `Saved as "${cleanName}"` : "Name cleared");
}

async function ensureFaceApiReady() {
  if (faceModelsLoaded) return true;
  if (faceModelsPromise) return faceModelsPromise;

  faceModelsPromise = (async () => {
    for (let i = 0; i < 40; i++) {
      if (window.faceapi) break;
      await new Promise((r) => setTimeout(r, 200));
    }
    if (!window.faceapi) return false;

    await Promise.all([
      window.faceapi.nets.tinyFaceDetector.loadFromUri(FACE_API_MODEL_URL),
      window.faceapi.nets.faceLandmark68TinyNet.loadFromUri(FACE_API_MODEL_URL),
      window.faceapi.nets.faceRecognitionNet.loadFromUri(FACE_API_MODEL_URL),
    ]);
    faceModelsLoaded = true;
    return true;
  })().catch(() => false);

  return faceModelsPromise;
}

function loadCorsImage(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = setTimeout(() => resolve(null), 8000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

function cropFaceCircleAvatar(img, box) {
  try {
    const padX = box.width * 0.28;
    const padY = box.height * 0.32;
    const sx = Math.max(0, box.x - padX);
    const sy = Math.max(0, box.y - padY);
    const sw = Math.min(img.naturalWidth - sx, box.width + padX * 2);
    const sh = Math.min(img.naturalHeight - sy, box.height + padY * 2);

    const size = 96;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    const side = Math.min(sw, sh);
    const cx = sx + (sw - side) / 2;
    const cy = sy + (sh - side) / 2;
    ctx.drawImage(img, cx, cy, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch (_) {
    return "";
  }
}

async function extractFacesForReel(reel) {
  if (!reel || !reel.id) return [];
  const reelKey = String(reel.id);
  const thumbUrl = String(reel.thumbnail_url || "").trim();

  const cached = faceCache.reels[reelKey];
  if (cached && cached.thumb === thumbUrl && Array.isArray(cached.faces)) {
    return cached.faces;
  }

  if (!thumbUrl) {
    faceCache.reels[reelKey] = { thumb: "", faces: [] };
    return [];
  }

  const ready = await ensureFaceApiReady();
  if (!ready) return [];

  const img = await loadCorsImage(thumbUrl);
  if (!img || !img.naturalWidth) {
    faceCache.reels[reelKey] = { thumb: thumbUrl, faces: [] };
    saveFaceCache();
    return [];
  }

  try {
    const detections = await window.faceapi
      .detectAllFaces(
        img,
        new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.42 })
      )
      .withFaceLandmarks(true)
      .withFaceDescriptors();

    detections.sort((a, b) => (b.detection.box.width * b.detection.box.height) - (a.detection.box.width * a.detection.box.height));

    const faces = detections.slice(0, 4).map((det) => {
      const box = det.detection.box;
      const roundedDesc = Array.from(det.descriptor).map((v) => Math.round(v * 10000) / 10000);
      return {
        descriptor: roundedDesc,
        avatar: cropFaceCircleAvatar(img, box),
      };
    });

    faceCache.reels[reelKey] = { thumb: thumbUrl, faces };
    saveFaceCache();
    return faces;
  } catch (_) {
    faceCache.reels[reelKey] = { thumb: thumbUrl, faces: [] };
    saveFaceCache();
    return [];
  }
}

function selectDetectedFace(idx) {
  selectedFaceIndex = idx;
  renderDetectedFacesStrip();
  renderFaceMatchedReelsGrid();
}

function renderDetectedFacesStrip() {
  const strip = document.getElementById("detectedFacesStrip");
  const swipeBtn = document.getElementById("swipeFaceReelsBtn");
  if (!strip) return;

  if (!currentDetectedFaces.length) {
    strip.classList.add("hidden");
    strip.innerHTML = "";
    if (swipeBtn) {
      swipeBtn.classList.add("hidden");
      swipeBtn.classList.remove("flex");
    }
    return;
  }

  if (swipeBtn) {
    const activeFace = currentDetectedFaces[selectedFaceIndex];
    const totalForFace = 1 + (activeFace?.matches?.length || 0);
    swipeBtn.innerHTML = `<span>▶</span><span>Swipe Face (${totalForFace})</span>`;
    swipeBtn.classList.remove("hidden");
    swipeBtn.classList.add("flex");
  }

  strip.classList.remove("hidden");
  strip.innerHTML = currentDetectedFaces
    .map((faceObj, idx) => {
      const isSelected = idx === selectedFaceIndex;
      const savedName = getSavedNameForDescriptor(faceObj.descriptor);
      const label = savedName || `Person ${idx + 1}`;
      const count = faceObj.matches ? faceObj.matches.length : 0;

      return `
        <div class="flex shrink-0 flex-col items-center gap-1">
          <button
            type="button"
            onclick="selectDetectedFace(${idx})"
            class="relative flex flex-col items-center cursor-pointer active:scale-95 transition"
          >
            <div class="${isSelected ? "spatial-ring shadow-md shadow-rose-500/30" : "bg-white/20"} h-[52px] w-[52px] rounded-full p-[2px] transition">
              <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-[#12131c] bg-white/10">
                ${
                  faceObj.avatar
                    ? `<img src="${escapeAttr(faceObj.avatar)}" alt="${escapeAttr(label)}" class="h-full w-full object-cover" />`
                    : `<span class="text-xs font-bold text-white">P${idx + 1}</span>`
                }
              </div>
            </div>
            <span class="absolute -bottom-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/25 ${isSelected ? "bg-rose-500 text-white" : "bg-[#1e2030] text-white"} px-1 text-[9px] font-extrabold shadow">
              ${count}
            </span>
          </button>

          <button
            type="button"
            onclick="promptNameForActiveFace(${idx})"
            title="Tap to name this person"
            class="max-w-[74px] truncate rounded-full px-2 py-0.5 text-[10px] ${isSelected ? "border border-white/25 bg-white/15 font-bold text-white" : "font-medium text-white/55"} hover:border-rose-400 cursor-pointer"
          >
            ${escapeHtml(label)}
          </button>
        </div>
      `;
    })
    .join("");
}

function buildMatchedGridTile(reel, matchPct = null) {
  const thumb = reel.thumbnail_url || "";
  const title = reel.ai_title || "Reel";
  const creator = (reel.ig_username || "").replace(/^@/, "");
  const isPhoto = isPhotoItem(reel);
  return `
    <button
      type="button"
      onclick="openPlayer('${escapeAttr(reel.id)}')"
      class="group relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-white/15 bg-white/5 cursor-pointer shadow-md"
    >
      ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />` : ""}
      <div class="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/80 to-transparent"></div>
      ${
        matchPct !== null
          ? `<span class="absolute left-1.5 top-1.5 rounded-full bg-rose-500/90 px-1.5 py-0.5 text-[9px] font-extrabold text-white backdrop-blur-md">${matchPct}%</span>`
          : `<span class="absolute right-1.5 top-1.5 rounded-full border border-white/20 bg-black/50 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">${isPhoto ? "▣" : "▶"}</span>`
      }
      ${
        creator
          ? `<span class="absolute bottom-1.5 left-1.5 right-1.5 truncate text-left text-[9px] font-semibold text-white/95">@${escapeHtml(creator)}</span>`
          : ""
      }
    </button>
  `;
}

function renderFaceMatchedReelsGrid() {
  const listEl = document.getElementById("similarReelsList");
  const titleEl = document.getElementById("faceSectionTitle");
  if (!listEl) return;

  const currentReel = allReels.find((r) => String(r.id) === String(activePlayerReelId));
  if (!currentReel) return;

  const activeFace = currentDetectedFaces[selectedFaceIndex];
  if (activeFace) {
    const savedName = getSavedNameForDescriptor(activeFace.descriptor);
    titleEl.textContent = savedName
      ? `More of ${savedName} (${activeFace.matches.length})`
      : `Matching Face (${activeFace.matches.length})`;

    if (activeFace.matches.length > 0) {
      listEl.innerHTML = activeFace.matches
        .map((m) => buildMatchedGridTile(m.reel, m.matchPct))
        .join("");
      return;
    }
  }

  if (!currentDetectedFaces.length) {
    titleEl.textContent = "Similar Reels";
  }
  const currentCat = (currentReel.category || "General").toLowerCase();
  const fallback = allReels
    .filter((r) => String(r.id) !== String(currentReel.id))
    .sort((a, b) => Number((b.category || "").toLowerCase() === currentCat) - Number((a.category || "").toLowerCase() === currentCat))
    .slice(0, 6);

  listEl.innerHTML = fallback.length
    ? fallback.map((r) => buildMatchedGridTile(r, null)).join("")
    : `<div class="col-span-3 py-4 text-center text-[11px] text-white/45">Abhi is face ki aur posts saved nahi hain.</div>`;
}

async function runApplePhotosFaceSuggestions(currentReel) {
  const token = ++activeFaceScanToken;
  const badgeEl = document.getElementById("faceScanBadge");
  const titleEl = document.getElementById("faceSectionTitle");

  currentDetectedFaces = [];
  selectedFaceIndex = 0;
  renderDetectedFacesStrip();

  if (badgeEl) {
    badgeEl.textContent = "Detecting face...";
    badgeEl.classList.remove("hidden");
  }

  const primaryFaces = await extractFacesForReel(currentReel);
  if (token !== activeFaceScanToken) return;

  if (!primaryFaces.length) {
    if (badgeEl) badgeEl.classList.add("hidden");
    titleEl.textContent = "Similar Reels";
    renderFaceMatchedReelsGrid();
    return;
  }

  currentDetectedFaces = primaryFaces.map((f) => ({
    descriptor: f.descriptor,
    avatar: f.avatar,
    matches: [],
  }));

  renderDetectedFacesStrip();
  renderFaceMatchedReelsGrid();

  const otherReels = allReels.filter((r) => String(r.id) !== String(currentReel.id));
  let scanned = 0;

  for (const candidate of otherReels) {
    if (token !== activeFaceScanToken) return;
    scanned += 1;

    if (badgeEl) {
      badgeEl.textContent = `Scanning ${scanned}/${otherReels.length}`;
    }

    const candFaces = await extractFacesForReel(candidate);
    if (token !== activeFaceScanToken) return;

    let anyMatchUpdated = false;
    for (const pFace of currentDetectedFaces) {
      let bestDist = 999;
      for (const cFace of candFaces) {
        const dist = faceDistance(pFace.descriptor, cFace.descriptor);
        if (dist < bestDist) bestDist = dist;
      }

      if (bestDist < FACE_MATCH_THRESHOLD) {
        const pct = Math.min(99, Math.max(70, Math.round((1 - bestDist / 1.1) * 100)));
        pFace.matches.push({ reel: candidate, distance: bestDist, matchPct: pct });
        pFace.matches.sort((a, b) => a.distance - b.distance);
        anyMatchUpdated = true;
      }
    }

    if (anyMatchUpdated) {
      renderDetectedFacesStrip();
      renderFaceMatchedReelsGrid();
    }

    await new Promise((r) => setTimeout(r, 15));
  }

  if (token === activeFaceScanToken && badgeEl) {
    badgeEl.classList.add("hidden");
    renderDetectedFacesStrip();
    renderFaceMatchedReelsGrid();
    if (activeTab === "home") renderHomeFeed();
  }
}

// ==================== CATEGORY & FACE FULL-SCREEN SWIPE CONTROLLERS ====================
function openCategorySwipeMode(categoryName, startReelId = null) {
  const cat = String(categoryName || "").trim();
  if (!cat || cat.toLowerCase() === "all") {
    reelsFeedFilter = {
      type: "all",
      value: "",
      label: "All",
      avatar: "",
      descriptor: null,
      reelIds: null,
      startReelId,
    };
  } else {
    reelsFeedFilter = {
      type: "category",
      value: cat,
      label: cat,
      avatar: "",
      descriptor: null,
      reelIds: null,
      startReelId,
    };
  }
  if (activeTab === "reels") {
    renderReelsTab();
  } else {
    switchTab("reels");
  }
}

function openCreatorSwipeMode(creatorHandle, startReelId = null) {
  const handle = String(creatorHandle || "").trim();
  if (!handle) return;
  reelsFeedFilter = {
    type: "creator",
    value: handle,
    label: handle.replace(/^@/, ""),
    avatar: "",
    descriptor: null,
    reelIds: null,
    startReelId,
  };
  if (activeTab === "reels") {
    renderReelsTab();
  } else {
    switchTab("reels");
  }
}

function openFaceSwipeMode(faceIdx = selectedFaceIndex) {
  const activeFace = currentDetectedFaces[faceIdx];
  const currentReel = allReels.find((r) => String(r.id) === String(activePlayerReelId));
  if (!activeFace) return;

  const matchedList = [];
  const seenIds = new Set();
  if (currentReel) {
    matchedList.push(currentReel);
    seenIds.add(String(currentReel.id));
  }
  for (const m of activeFace.matches || []) {
    if (m.reel && !seenIds.has(String(m.reel.id))) {
      matchedList.push(m.reel);
      seenIds.add(String(m.reel.id));
    }
  }

  const savedName = getSavedNameForDescriptor(activeFace.descriptor);
  const label = savedName || `Person ${faceIdx + 1}`;

  reelsFeedFilter = {
    type: "face",
    value: label,
    label,
    avatar: activeFace.avatar || "",
    descriptor: activeFace.descriptor,
    reelIds: matchedList.map((r) => String(r.id)),
    startReelId: currentReel ? String(currentReel.id) : null,
  };

  closePlayer(false);
  switchTab("reels");
}

function openKnownFaceSwipeByIndex(knownIdx) {
  const faceItem = knownSwipeFacesList[knownIdx];
  if (!faceItem) return;
  const freshMatches = getMatchingReelsForDescriptor(faceItem.descriptor);
  const targetReels = freshMatches.length ? freshMatches : faceItem.reels;

  reelsFeedFilter = {
    type: "face",
    value: faceItem.label,
    label: faceItem.label,
    avatar: faceItem.avatar || "",
    descriptor: faceItem.descriptor,
    reelIds: targetReels.map((r) => String(r.id)),
    startReelId: null,
  };
  if (activeTab === "reels") {
    renderReelsTab();
  } else {
    switchTab("reels");
  }
}

function resetReelsSwipeFilter() {
  reelsFeedFilter = {
    type: "all",
    value: "",
    label: "All",
    avatar: "",
    descriptor: null,
    reelIds: null,
    startReelId: null,
  };
  renderReelsTab();
}

function swipeCategoryFromModal() {
  const reel = allReels.find((r) => String(r.id) === String(activePlayerReelId));
  if (!reel) return;
  const cat = reel.category || "General";
  const rId = String(reel.id);
  closePlayer(false);
  openCategorySwipeMode(cat, rId);
}

function openReelsTabFromDock() {
  if (selectedCategory && selectedCategory.toLowerCase() !== "all") {
    openCategorySwipeMode(selectedCategory);
    return;
  }
  if (selectedCreator) {
    openCreatorSwipeMode(selectedCreator);
    return;
  }
  switchTab("reels");
}

function getFilteredReelsForSwipe() {
  if (reelsFeedFilter.type === "category" && reelsFeedFilter.value) {
    return allReels.filter(
      (r) => (r.category || "General").trim().toLowerCase() === reelsFeedFilter.value.toLowerCase()
    );
  }
  if (reelsFeedFilter.type === "creator" && reelsFeedFilter.value) {
    return allReels.filter(
      (r) => (r.ig_username || "@reelgram_creator").trim().toLowerCase() === reelsFeedFilter.value.toLowerCase()
    );
  }
  if (reelsFeedFilter.type === "face" && Array.isArray(reelsFeedFilter.reelIds)) {
    const idSet = new Set(reelsFeedFilter.reelIds.map(String));
    return allReels.filter((r) => idSet.has(String(r.id)));
  }
  return allReels;
}

function renderReelsQuickFilterStrip() {
  const strip = document.getElementById("reelsQuickFilterStrip");
  const modeBadge = document.getElementById("reelsActiveModeBadge");
  const resetBtn = document.getElementById("reelsResetFilterBtn");
  if (!strip) return;

  const filteredCount = getFilteredReelsForSwipe().length;
  const isFiltered = reelsFeedFilter.type !== "all";

  if (modeBadge) {
    if (reelsFeedFilter.type === "face") {
      modeBadge.textContent = `Face: ${reelsFeedFilter.label} (${filteredCount})`;
    } else if (reelsFeedFilter.type === "category") {
      modeBadge.textContent = `${reelsFeedFilter.label} (${filteredCount})`;
    } else if (reelsFeedFilter.type === "creator") {
      modeBadge.textContent = `@${reelsFeedFilter.label} (${filteredCount})`;
    } else {
      modeBadge.textContent = `All Reels (${filteredCount})`;
    }
  }

  if (resetBtn) {
    resetBtn.classList.toggle("hidden", !isFiltered);
  }

  const knownFaces = buildUniqueKnownFacesList();
  const faceChipsHtml = knownFaces
    .slice(0, 12)
    .map((faceItem, idx) => {
      const isFaceActive =
        reelsFeedFilter.type === "face" &&
        reelsFeedFilter.descriptor &&
        faceDistance(reelsFeedFilter.descriptor, faceItem.descriptor) < FACE_MATCH_THRESHOLD;

      return `
        <button
          type="button"
          onclick="openKnownFaceSwipeByIndex(${idx})"
          class="flex shrink-0 items-center gap-1.5 rounded-full border ${
            isFaceActive
              ? "border-rose-400 bg-rose-600/90 text-white shadow-md"
              : "border-white/25 bg-black/45 text-white/90 hover:bg-white/20"
          } py-0.5 pl-0.5 pr-2.5 text-[11px] font-semibold backdrop-blur-md transition cursor-pointer"
        >
          <span class="flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-white/50 bg-neutral-700 text-[9px] font-bold">
            ${
              faceItem.avatar
                ? `<img src="${escapeAttr(faceItem.avatar)}" alt="${escapeAttr(faceItem.label)}" class="h-full w-full object-cover" />`
                : "F"
            }
          </span>
          <span class="max-w-[76px] truncate">${escapeHtml(faceItem.label)}</span>
        </button>
      `;
    })
    .join("");

  const cats = getAllCategories();
  const catChipsHtml = cats
    .map((cat) => {
      const isAll = cat === "All";
      const isActive =
        (isAll && reelsFeedFilter.type === "all") ||
        (reelsFeedFilter.type === "category" &&
          reelsFeedFilter.value.toLowerCase() === cat.toLowerCase());

      return `
        <button
          type="button"
          onclick="openCategorySwipeMode('${escapeAttr(cat)}')"
          class="shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold backdrop-blur-md transition cursor-pointer ${
            isActive
              ? "border-white bg-white text-neutral-900 shadow"
              : "border-white/25 bg-black/45 text-white/90 hover:bg-white/20"
          }"
        >
          ${escapeHtml(cat)}
        </button>
      `;
    })
    .join("");

  strip.innerHTML = `${faceChipsHtml}${catChipsHtml}`;
}

// ==================== PROFILE DP PHOTO ====================
function getProfileDpUrl() {
  const saved = localStorage.getItem(PROFILE_DP_STORAGE_KEY);
  if (saved) return saved;
  const latestWithThumb = allReels.find((r) => r.thumbnail_url);
  return latestWithThumb ? latestWithThumb.thumbnail_url : "";
}

function syncProfileDpUi() {
  const dpUrl = getProfileDpUrl();
  const email = currentSessionUser?.email || "";
  const letter = (email ? email[0] : "G").toUpperCase();

  const bigImg = document.getElementById("profileAvatarImg");
  const bigLetter = document.getElementById("profileAvatarLetter");
  const navImg = document.getElementById("navIconProfileImg");
  const navFallback = document.getElementById("navIconProfileFallback");

  if (bigLetter) bigLetter.textContent = letter;
  if (navFallback) navFallback.textContent = letter;

  if (dpUrl) {
    if (bigImg) { bigImg.src = dpUrl; bigImg.classList.remove("hidden"); }
    if (bigLetter) bigLetter.classList.add("hidden");
    if (navImg) { navImg.src = dpUrl; navImg.classList.remove("hidden"); }
    if (navFallback) navFallback.classList.add("hidden");
  } else {
    if (bigImg) bigImg.classList.add("hidden");
    if (bigLetter) bigLetter.classList.remove("hidden");
    if (navImg) navImg.classList.add("hidden");
    if (navFallback) navFallback.classList.remove("hidden");
  }
}

function triggerProfileDpUpload() {
  const input = document.getElementById("profileDpInput");
  if (input) { input.value = ""; input.click(); }
}

function handleProfileDpUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      try {
        localStorage.setItem(PROFILE_DP_STORAGE_KEY, canvas.toDataURL("image/jpeg", 0.85));
        syncProfileDpUi();
        showToast("Profile DP updated!");
      } catch (_) {
        showToast("Photo save karne mein error aaya");
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// ==================== FULL-SCREEN REELS & PHOTO AUTOPLAY FEED ====================
function pauseAllReelsTabVideos() {
  document.querySelectorAll("#reelsSnapContainer video").forEach((v) => {
    try { v.pause(); } catch (_) {}
  });
}

function updateAllReelsMuteIcons() {
  document.querySelectorAll("#reelsSnapContainer video").forEach((v) => {
    v.muted = reelsMuted;
  });
  document.querySelectorAll(".reel-mute-svg").forEach((svg) => {
    svg.innerHTML = reelsMuted
      ? `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>`
      : `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>`;
  });
}

function toggleReelsMute(event = null) {
  if (event) event.stopPropagation();
  reelsMuted = !reelsMuted;
  updateAllReelsMuteIcons();
}

function toggleSingleReelPlay(videoId, overlayId) {
  const video = document.getElementById(videoId);
  const overlay = document.getElementById(overlayId);
  if (!video) return;
  if (video.paused) {
    video.muted = reelsMuted;
    video.play().catch(() => {});
    if (overlay) overlay.classList.add("opacity-0", "pointer-events-none");
  } else {
    video.pause();
    if (overlay) overlay.classList.remove("opacity-0", "pointer-events-none");
  }
}

function updateReelProgress(video, barId) {
  if (isReelsScrubbing) return;
  const bar = document.getElementById(barId);
  if (!bar || !video.duration) return;
  const pct = Math.min(100, Math.max(0, (video.currentTime / video.duration) * 100));
  bar.style.width = `${pct}%`;
}

function setupReelsObserver() {
  if (reelsObserver) reelsObserver.disconnect();
  const rootEl = document.getElementById("reelsSnapContainer");
  if (!rootEl) return;

  reelsObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target.querySelector("video");
        const overlay = entry.target.querySelector(".reel-center-controls");
        if (!video) return;

        if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
          if (!video.dataset.loaded) {
            video.src = video.dataset.src;
            video.dataset.loaded = "1";
            video.load();
          }
          video.muted = reelsMuted;
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => {
              reelsMuted = true;
              video.muted = true;
              updateAllReelsMuteIcons();
              video.play().catch(() => {});
            });
          }
          if (overlay) overlay.classList.add("opacity-0", "pointer-events-none");
        } else {
          video.pause();
        }
      });
    },
    { root: rootEl, threshold: [0.2, 0.65] }
  );

  rootEl.querySelectorAll(".reel-snap-slide").forEach((slide) => {
    reelsObserver.observe(slide);
  });
}

function renderReelsTab() {
  const container = document.getElementById("reelsSnapContainer");
  const empty = document.getElementById("reelsEmptyState");
  if (!container) return;

  pauseAllReelsTabVideos();
  renderReelsQuickFilterStrip();

  const filteredReels = getFilteredReelsForSwipe();

  if (!filteredReels.length) {
    container.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");
  container.innerHTML = filteredReels
    .map((reel, idx) => {
      const id = reel.id;
      const creator = (reel.ig_username || "@reelgram_creator").replace(/^@/, "").trim();
      const rawTitle = (reel.ai_title || "Untitled Reel").trim();
      const title =
        creator && rawTitle.toLowerCase().startsWith(creator.toLowerCase())
          ? rawTitle.slice(creator.length).replace(/^[\s—–\-:|]+/, "").trim() || rawTitle
          : rawTitle;
      const fullCreator = reel.ig_username || "@reelgram_creator";
      const initial = (creator[0] || "R").toUpperCase();
      const category = reel.category || "General";
      const thumb = reel.thumbnail_url || "";
      const streamUrl = `${BACKEND_URL}/api/reels/${encodeURIComponent(id)}/stream`;
      const isPhoto = isPhotoItem(reel);
      const vidId = `reelSnapVid_${idx}`;
      const imgId = `reelSnapImg_${idx}`;
      const ovlId = `reelCenterOvl_${idx}`;
      const barId = `reelProgBar_${idx}`;
      const wrapId = `reelProgWrap_${idx}`;
      const trackId = `reelScrubTrack_${idx}`;
      const photoSrc = thumb || reel.file_url || streamUrl;

      const mediaMarkup = isPhoto
        ? `
          <img
            id="${imgId}"
            src="${escapeAttr(photoSrc)}"
            alt="${escapeAttr(title)}"
            loading="lazy"
            onerror="if(!this.dataset.tried){this.dataset.tried='1';this.src='${escapeAttr(streamUrl)}';}"
            onclick="toggleSinglePhotoFit('${imgId}')"
            class="reel-photo-slide-img object-contain cursor-pointer"
          />
          <span class="spatial-photo-badge absolute top-[92px] right-3.5 z-10">Photo</span>
        `
        : `
          <video
            id="${vidId}"
            data-src="${escapeAttr(streamUrl)}"
            poster="${escapeAttr(thumb)}"
            loop
            playsinline
            webkit-playsinline
            preload="none"
            ontimeupdate="updateReelProgress(this, '${barId}')"
            onclick="toggleSingleReelPlay('${vidId}', '${ovlId}')"
            class="h-full w-full object-cover cursor-pointer"
          ></video>

          <div
            id="${ovlId}"
            class="reel-center-controls pointer-events-none opacity-0 absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 transition-opacity duration-200"
          >
            <button
              type="button"
              onclick="toggleReelsMute(event)"
              class="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-xl shadow-lg active:scale-90 transition cursor-pointer"
              title="Toggle Sound"
            >
              <svg class="reel-mute-svg h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></svg>
            </button>

            <button
              type="button"
              onclick="toggleSingleReelPlay('${vidId}', '${ovlId}')"
              class="pointer-events-auto spatial-play-orb flex h-14 w-14 items-center justify-center rounded-full text-white active:scale-90 transition cursor-pointer"
              title="Play / Pause"
            >
              <svg class="h-6 w-6 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            </button>
          </div>
        `;

      const scrubberMarkup = isPhoto
        ? ""
        : `
          <div
            id="${trackId}"
            style="touch-action: none;"
            ontouchstart="handleReelsScrubStart(event, ${idx})"
            ontouchmove="handleReelsScrubMove(event, ${idx})"
            ontouchend="handleReelsScrubEnd(event, ${idx})"
            onmousedown="handleReelsScrubStart(event, ${idx})"
            onmousemove="handleReelsScrubMove(event, ${idx})"
            onmouseup="handleReelsScrubEnd(event, ${idx})"
            class="absolute bottom-[72px] left-4 right-4 z-20 flex h-6 cursor-pointer items-center"
          >
            <div id="${wrapId}" class="h-[3px] w-full overflow-hidden rounded-full bg-white/30 transition-all">
              <div id="${barId}" class="h-full w-0 rounded-full bg-white"></div>
            </div>
          </div>
        `;

      return `
        <div data-reel-id="${escapeAttr(id)}" class="reel-snap-slide relative flex h-full w-full snap-start snap-always items-center justify-center overflow-hidden bg-black">
          ${mediaMarkup}

          <div class="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/90 via-black/35 to-transparent"></div>

          <div class="absolute bottom-[98px] left-4 right-16 z-10 space-y-2 text-white">
            <div class="flex items-center gap-2">
              <button
                type="button"
                onclick="selectCreatorFilter('${escapeAttr(fullCreator)}', event)"
                class="spatial-ring h-8 w-8 shrink-0 rounded-full p-[1.5px] cursor-pointer"
              >
                <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-black bg-neutral-800 text-xs font-bold">
                  ${
                    thumb
                      ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(creator)}" class="h-full w-full object-cover" />`
                      : escapeHtml(initial)
                  }
                </div>
              </button>
              <button
                type="button"
                onclick="selectCreatorFilter('${escapeAttr(fullCreator)}', event)"
                class="truncate text-[13px] font-bold text-white drop-shadow hover:underline cursor-pointer"
              >
                ${escapeHtml(creator)}
              </button>
              <button
                type="button"
                onclick="openCategorySwipeMode('${escapeAttr(category)}')"
                class="rounded-full border border-white/40 bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md hover:bg-white/25 transition cursor-pointer"
              >
                ${escapeHtml(category)}
              </button>
            </div>

            <p class="line-clamp-2 text-[12.5px] leading-snug text-white/90 drop-shadow">
              ${escapeHtml(title)}
            </p>
          </div>

          <div class="absolute bottom-[100px] right-3.5 z-10 flex flex-col items-center gap-2.5">
            <button
              type="button"
              onclick="openPlayer('${escapeAttr(id)}')"
              title="People / Similar Faces"
              class="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur-xl hover:bg-black/60 active:scale-90 transition cursor-pointer"
            >
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </button>

            <button
              type="button"
              onclick="openPostOptions('${escapeAttr(id)}', event)"
              title="Update Category / Delete"
              class="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur-xl hover:bg-black/60 active:scale-90 transition cursor-pointer"
            >
              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="5" cy="12" r="1.8"></circle>
                <circle cx="12" cy="12" r="1.8"></circle>
                <circle cx="19" cy="12" r="1.8"></circle>
              </svg>
            </button>
          </div>

          ${scrubberMarkup}
        </div>
      `;
    })
    .join("");

  updateAllReelsMuteIcons();
  setupReelsObserver();

  if (reelsFeedFilter.startReelId) {
    const targetSlide = container.querySelector(
      `[data-reel-id="${CSS.escape(String(reelsFeedFilter.startReelId))}"]`
    );
    reelsFeedFilter.startReelId = null;
    if (targetSlide) {
      targetSlide.scrollIntoView({ behavior: "instant" });
    }
  } else {
    container.scrollTop = 0;
  }
}

// ==================== TAB NAVIGATION ====================
function switchTab(tab, fromPopState = false) {
  const valid = ["home", "search", "reels", "profile"].includes(tab) ? tab : "home";
  if (activeTab === "reels" && valid !== "reels") {
    pauseAllReelsTabVideos();
    document.getElementById("reelsScrubberPopup")?.classList.add("hidden");
  }

  if (!fromPopState) {
    if (valid !== "home") {
      pushNavLayer("tab");
    } else if (navLayerStack.includes("tab")) {
      popNavLayerProgrammatically("tab");
    }
  }

  activeTab = valid;

  const isReels = valid === "reels";
  document.getElementById("mainTopHeader").classList.toggle("hidden", isReels);
  document.getElementById("tabHome").classList.toggle("hidden", valid !== "home");
  document.getElementById("tabSearch").classList.toggle("hidden", valid !== "search");
  document.getElementById("tabReels").classList.toggle("hidden", !isReels);
  document.getElementById("tabProfile").classList.toggle("hidden", valid !== "profile");

  ["home", "reels", "search", "profile"].forEach((t) => {
    const btn = document.getElementById(`navBtn${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (!btn) return;
    btn.classList.remove("bg-white/20", "text-white", "text-white/60");
    if (t === valid) {
      btn.classList.add("bg-white/20", "text-white");
    } else {
      btn.classList.add("text-white/60");
    }
  });

  const homeIcon = document.getElementById("navIconHome");
  const searchIcon = document.getElementById("navIconSearch");
  const reelsIcon = document.getElementById("navIconReels");
  const profileIcon = document.getElementById("navIconProfile");

  homeIcon.setAttribute("fill", valid === "home" ? "currentColor" : "none");
  homeIcon.setAttribute("stroke", "currentColor");
  homeIcon.setAttribute("stroke-width", valid === "home" ? "0" : "1.9");

  searchIcon.setAttribute("stroke-width", valid === "search" ? "2.5" : "1.9");
  reelsIcon.setAttribute("stroke-width", isReels ? "2.3" : "1.9");

  profileIcon.className =
    valid === "profile"
      ? "flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-white bg-white/15"
      : "flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-transparent bg-white/15";

  if (valid === "home") renderHomeFeed();
  if (valid === "search") {
    renderExploreGrid();
    setTimeout(() => document.getElementById("searchInput")?.focus(), 50);
  }
  if (valid === "reels") renderReelsTab();
  if (valid === "profile") renderProfileTab();

  if (!isReels) window.scrollTo({ top: 0, behavior: "smooth" });
}

function goHomeAndReset() {
  selectedCategory = "All";
  selectedCreator = "";
  renderStoryCategories();
  updateHomeCategorySwipeBanner();
  updateCreatorBanner();
  switchTab("home");
}

// ==================== POST OPTIONS BOTTOM SHEET (•••) ====================
function openPostOptions(reelId, event = null) {
  if (event) event.stopPropagation();
  const reel = allReels.find((r) => String(r.id) === String(reelId));
  if (!reel) return;

  activeOptionsReelId = reel.id;
  document.getElementById("optionsReelTitle").textContent = reel.ai_title || "Untitled Reel";

  const select = document.getElementById("optionsCategorySelect");
  const options = [...BASE_CATEGORIES, ...getExtraCategories()];
  const currentCat = reel.category || "General";
  if (!options.some((c) => c.toLowerCase() === currentCat.toLowerCase())) {
    options.unshift(currentCat);
  }

  select.innerHTML =
    options.map((c) => `<option value="${escapeAttr(c)}" class="bg-[#1b1d29] text-white">${escapeHtml(c)}</option>`).join("") +
    `<option value="__NEW__" class="bg-[#1b1d29] text-white">+ New Category</option>`;
  select.value = options.find((c) => c.toLowerCase() === currentCat.toLowerCase()) || "General";
  handleOptionsCategoryChange();

  const igLink = document.getElementById("optionsIgLink");
  if (reel.source_url) {
    igLink.href = reel.source_url;
    igLink.classList.remove("hidden");
  } else {
    igLink.classList.add("hidden");
  }

  const statusEl = document.getElementById("optionsStatusMsg");
  statusEl.classList.add("hidden");
  statusEl.textContent = "";

  const modal = document.getElementById("postOptionsModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  pushNavLayer("options");
}

function closePostOptions(fromPopState = false) {
  if (!fromPopState) popNavLayerProgrammatically("options");
  activeOptionsReelId = null;
  const modal = document.getElementById("postOptionsModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function handleOptionsCategoryChange() {
  const select = document.getElementById("optionsCategorySelect");
  const box = document.getElementById("optionsCustomCatBox");
  const input = document.getElementById("optionsCustomCatInput");
  if (select.value === "__NEW__") {
    box.classList.remove("hidden");
    input.focus();
  } else {
    box.classList.add("hidden");
    input.value = "";
  }
}

async function saveOptionsCategory() {
  if (!activeOptionsReelId) return;
  const select = document.getElementById("optionsCategorySelect");
  const customInput = document.getElementById("optionsCustomCatInput");
  const saveBtn = document.getElementById("optionsSaveCatBtn");
  const statusEl = document.getElementById("optionsStatusMsg");

  let finalCat = select.value;
  if (finalCat === "__NEW__") {
    finalCat = formatCategoryLabel(customInput.value);
    if (!finalCat) {
      statusEl.className = "text-xs font-medium text-red-400";
      statusEl.textContent = "Nayi category ka naam likhein.";
      statusEl.classList.remove("hidden");
      return;
    }
    saveCustomCategory(finalCat);
  }

  saveBtn.disabled = true;
  saveBtn.textContent = "Saving...";
  statusEl.className = "text-xs font-medium text-amber-300";
  statusEl.textContent = "Updating category...";
  statusEl.classList.remove("hidden");

  try {
    const userId = await getCurrentUserId();
    let updatedCat = finalCat;

    const resp = await fetch(`${BACKEND_URL}/api/reels/${encodeURIComponent(activeOptionsReelId)}/category`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: finalCat, user_id: userId }),
    });

    if (resp.ok) {
      const data = await resp.json();
      updatedCat = data.category || finalCat;
    } else if (resp.status === 404 && sbClient) {
      const { data: sbData, error: sbErr } = await sbClient
        .from("user_reels")
        .update({ category: finalCat })
        .eq("id", activeOptionsReelId)
        .select();
      if (sbErr) throw sbErr;
      updatedCat = sbData?.[0]?.category || finalCat;
    } else {
      throw new Error("Category update failed");
    }

    allReels = allReels.map((r) =>
      String(r.id) === String(activeOptionsReelId) ? { ...r, category: updatedCat } : r
    );

    if (String(activePlayerReelId) === String(activeOptionsReelId)) {
      applyModalCategoryPillStyle(updatedCat);
    }

    renderStoryCategories();
    updateHomeCategorySwipeBanner();
    renderExploreCategoryPills();
    renderHomeFeed();
    renderExploreGrid();
    renderProfileTab();
    if (activeTab === "reels") renderReelsTab();
    closePostOptions(false);
    showToast(`Category updated to ${updatedCat}`);
  } catch (err) {
    statusEl.className = "text-xs font-medium text-red-400";
    statusEl.textContent = err.message;
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = "Update";
  }
}

async function confirmDeleteFromOptions() {
  if (!activeOptionsReelId) return;
  const targetId = activeOptionsReelId;
  const btn = document.getElementById("optionsDeleteBtn");
  btn.disabled = true;
  btn.textContent = "Deleting...";
  try {
    await deleteReel(targetId);
    closePostOptions(false);
  } finally {
    btn.disabled = false;
    btn.textContent = "Delete Reel";
  }
}

// ==================== ADD REEL / PHOTO MODAL ====================
function setAddModalMode(mode) {
  addModalMode = mode === "upload" ? "upload" : "url";
  const isUrl = addModalMode === "url";
  const isUpload = addModalMode === "upload";

  document.getElementById("urlInputGroup").classList.toggle("hidden", !isUrl);
  document.getElementById("fileUploadGroup").classList.toggle("hidden", !isUpload);

  document.getElementById("reelUrlInput").required = isUrl;
  document.getElementById("reelFileInput").required = isUpload;

  const activeCls = "rounded-xl bg-white/20 py-2 text-xs font-bold text-white transition cursor-pointer";
  const inactiveCls = "rounded-xl py-2 text-xs font-semibold text-white/55 hover:text-white transition cursor-pointer";

  document.getElementById("addModeUrlBtn").className = isUrl ? activeCls : inactiveCls;
  document.getElementById("addModeFileBtn").className = isUpload ? activeCls : inactiveCls;

  document.getElementById("submitReelBtn").textContent = isUpload ? "Upload & Save" : "Save Reel";
  clearDuplicateWarning();
}

function openAddReelModal(skipClipboardAutoDetect = false) {
  hideFloatingClipboardPill();
  hideModalClipboardBanner();

  const modal = document.getElementById("addReelModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  pushNavLayer("add");

  if (addModalMode === "url") {
    if (!skipClipboardAutoDetect) {
      checkClipboardForMediaLink("modal");
    }
    setTimeout(() => document.getElementById("reelUrlInput")?.focus(), 40);
  }
}

function closeAddReelModal(fromPopState = false) {
  if (!fromPopState) popNavLayerProgrammatically("add");
  hideModalClipboardBanner();
  const modal = document.getElementById("addReelModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

// ==================== AUTH ====================
function syncAuthUi(user) {
  currentSessionUser = user || null;
  renderProfileTab();
}

function openAuthModal(mode = "login") {
  authMode = mode;
  document.getElementById("authModalTitle").textContent = mode === "signup" ? "Create Reelgram Account" : "Login to Reelgram";
  document.getElementById("authSubmitBtn").textContent = mode === "signup" ? "Sign Up" : "Login";
  document.getElementById("authSwitchHint").textContent = mode === "signup" ? "Pehle se account hai?" : "Naya account banana hai?";
  document.getElementById("authSwitchBtn").textContent = mode === "signup" ? "Login" : "Sign Up";
  const modal = document.getElementById("authModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  pushNavLayer("auth");
}

function closeAuthModal(fromPopState = false) {
  if (!fromPopState) popNavLayerProgrammatically("auth");
  const modal = document.getElementById("authModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

function toggleAuthMode() {
  openAuthModal(authMode === "login" ? "signup" : "login");
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const email = document.getElementById("authEmailInput").value.trim();
  const password = document.getElementById("authPasswordInput").value;
  const msg = document.getElementById("authStatusMsg");
  if (!sbClient) return;
  msg.classList.remove("hidden");
  msg.textContent = "Please wait...";
  try {
    const res = authMode === "signup"
      ? await sbClient.auth.signUp({ email, password })
      : await sbClient.auth.signInWithPassword({ email, password });
    if (res.error) throw res.error;
    syncAuthUi(res.data?.user || null);
    closeAuthModal(false);
    showToast("Logged in!");
    await fetchReels();
  } catch (err) {
    msg.textContent = err.message || "Auth failed";
  }
}

async function handleLogout() {
  if (sbClient) await sbClient.auth.signOut();
  syncAuthUi(null);
  closePlayer(false);
  showToast("Logged out");
  await fetchReels();
}

// ==================== CATEGORIES & DYNAMIC ISLAND STRIP ====================
function getCategoryBadgeClass(category) {
  const key = String(category || "General").trim().toLowerCase();
  if (CATEGORY_COLOR_MAP[key]) return CATEGORY_COLOR_MAP[key];
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return EXTRA_CATEGORY_PALETTE[hash % EXTRA_CATEGORY_PALETTE.length];
}

function applyModalCategoryPillStyle(category) {
  const pillEl = document.getElementById("modalCategoryPill");
  if (!pillEl) return;
  pillEl.textContent = `${category || "General"} ▶`;
  pillEl.className = `rounded-full border px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${getCategoryBadgeClass(category)}`;
}

function formatCategoryLabel(raw) {
  const cleaned = String(raw || "").trim().replace(/\s+/g, " ");
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : "";
}

function loadSavedCustomCategories() {
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_CAT_STORAGE_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter(Boolean) : [];
  } catch (_) { return []; }
}

function saveCustomCategory(catName) {
  const formatted = formatCategoryLabel(catName);
  if (!formatted) return;
  const existing = loadSavedCustomCategories();
  if (!BASE_CATEGORIES.some((c) => c.toLowerCase() === formatted.toLowerCase()) && !existing.some((c) => c.toLowerCase() === formatted.toLowerCase())) {
    existing.push(formatted);
    localStorage.setItem(CUSTOM_CAT_STORAGE_KEY, JSON.stringify(existing));
  }
  syncCategorySelectOptions(formatted);
}

function getExtraCategories() {
  const customSaved = loadSavedCustomCategories();
  const fromReels = allReels.map((r) => (r.category || "").trim()).filter((c) => c && !BASE_CATEGORIES.some((b) => b.toLowerCase() === c.toLowerCase()));
  const seen = new Set(BASE_CATEGORIES.map((b) => b.toLowerCase()));
  const extra = [];
  for (const cat of [...customSaved, ...fromReels]) {
    if (!seen.has(cat.toLowerCase())) { seen.add(cat.toLowerCase()); extra.push(cat); }
  }
  return extra;
}

function getAllCategories() {
  return ["All", ...BASE_CATEGORIES, ...getExtraCategories()];
}

function syncCategorySelectOptions(selectedValue = null) {
  const select = document.getElementById("reelCategorySelect");
  const currentVal = selectedValue || select.value;
  const options = [...BASE_CATEGORIES, ...getExtraCategories()];
  select.innerHTML = options.map((c) => `<option value="${escapeAttr(c)}" class="bg-[#1b1d29] text-white">${escapeHtml(c)}</option>`).join("") + `<option value="__NEW__" class="bg-[#1b1d29] text-white">+ New Category</option>`;
  select.value = Array.from(select.options).some((o) => o.value === currentVal) ? currentVal : "General";
  handleCategorySelectChange();
}

function handleCategorySelectChange() {
  const select = document.getElementById("reelCategorySelect");
  const box = document.getElementById("customCategoryBox");
  const input = document.getElementById("customCategoryInput");
  if (select.value === "__NEW__") { box.classList.remove("hidden"); input.required = true; }
  else { box.classList.add("hidden"); input.required = false; input.value = ""; }
}

function updateHomeCategorySwipeBanner() {
  const banner = document.getElementById("homeCategorySwipeBanner");
  const titleEl = document.getElementById("homeCategorySwipeTitle");
  const countEl = document.getElementById("homeCategorySwipeCount");
  if (!banner) return;

  if (!selectedCategory || selectedCategory.toLowerCase() === "all") {
    banner.classList.add("hidden");
    banner.classList.remove("flex");
    return;
  }

  const matchingCount = allReels.filter(
    (r) => (r.category || "General").trim().toLowerCase() === selectedCategory.toLowerCase()
  ).length;

  titleEl.textContent = `${selectedCategory} Collection`;
  countEl.textContent = `${matchingCount} ${matchingCount === 1 ? "Post" : "Posts"}`;
  banner.classList.remove("hidden");
  banner.classList.add("flex");
}

function selectCategory(cat) {
  selectedCategory = cat;
  renderStoryCategories();
  updateHomeCategorySwipeBanner();
  renderExploreCategoryPills();
  renderHomeFeed();
  renderExploreGrid();
}

function renderStoryCategories() {
  const strip = document.getElementById("storyCategoryStrip");
  if (!strip) return;
  const cats = getAllCategories();
  const catPills = cats
    .map((cat) => {
      const active = selectedCategory.toLowerCase() === cat.toLowerCase();
      return `
        <button
          type="button"
          onclick="selectCategory('${escapeAttr(cat)}')"
          class="shrink-0 rounded-full px-3 py-1 text-[11.5px] transition cursor-pointer ${
            active
              ? "border border-white/35 bg-gradient-to-r from-rose-500/35 to-indigo-500/35 font-bold text-white shadow-[0_2px_10px_rgba(244,63,94,0.28)]"
              : "font-medium text-white/65 hover:text-white"
          }"
        >
          ${escapeHtml(cat)}
        </button>
      `;
    })
    .join("");

  const knownFaces = buildUniqueKnownFacesList();
  const miniFaceAvatars = knownFaces
    .slice(0, 4)
    .map(
      (f, idx) => `
        <button
          type="button"
          onclick="openKnownFaceSwipeByIndex(${idx})"
          title="Swipe ${escapeAttr(f.label)}"
          class="spatial-ring h-6 w-6 shrink-0 rounded-full p-[1.5px] active:scale-90 transition cursor-pointer"
        >
          <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-neutral-900 text-[9px] font-bold text-white">
            ${
              f.avatar
                ? `<img src="${escapeAttr(f.avatar)}" alt="${escapeAttr(f.label)}" class="h-full w-full object-cover" />`
                : "F"
            }
          </div>
        </button>
      `
    )
    .join("");

  strip.innerHTML = `${catPills}${miniFaceAvatars ? `<div class="ml-1 flex shrink-0 items-center gap-1 pl-1.5 border-l border-white/15">${miniFaceAvatars}</div>` : ""}`;
}

function renderExploreCategoryPills() {
  const el = document.getElementById("exploreCategoryPills");
  if (!el) return;
  el.innerHTML = getAllCategories()
    .map((cat) => {
      const active = selectedCategory.toLowerCase() === cat.toLowerCase();
      return `<button type="button" onclick="selectCategory('${escapeAttr(cat)}')" class="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${active ? "border-white/35 bg-white text-neutral-950 shadow-sm" : "border-white/12 bg-white/8 text-white/70 hover:bg-white/15"}">${escapeHtml(cat)}</button>`;
    })
    .join("");
}

// ==================== CREATOR FILTER (3-COLUMN PROFILE GRID) ====================
function selectCreatorFilter(creatorHandle, event = null) {
  if (event) event.stopPropagation();
  selectedCreator = String(creatorHandle || "").trim();
  updateCreatorBanner();
  switchTab("home");
}

function clearCreatorFilter() {
  selectedCreator = "";
  updateCreatorBanner();
  renderHomeFeed();
}

function updateCreatorBanner() {
  const bar = document.getElementById("activeCreatorBanner");
  const text = document.getElementById("activeCreatorText");
  if (selectedCreator) {
    const creatorReels = allReels.filter(
      (r) => (r.ig_username || "@reelgram_creator").trim().toLowerCase() === selectedCreator.toLowerCase()
    );
    const cleanName = selectedCreator.replace(/^@/, "");
    text.textContent = `${cleanName} • ${creatorReels.length} Posts`;
    bar.classList.remove("hidden");
    bar.classList.add("flex");
  } else {
    bar.classList.add("hidden");
    bar.classList.remove("flex");
  }
}

function filterByCreatorFromModal() {
  const reel = allReels.find((r) => String(r.id) === String(activePlayerReelId));
  closePlayer(false);
  selectCreatorFilter(reel?.ig_username || "@reelgram_creator");
}

// ==================== FETCH & RENDER (SPATIAL BENTO MEMORIES + PEOPLE + RECENT) ====================
async function getCurrentUserId() {
  if (currentSessionUser?.id) return currentSessionUser.id;
  return DEFAULT_USER_ID;
}

async function fetchReels() {
  const feed = document.getElementById("homeReelsFeed");
  feed.innerHTML = `<div class="py-16 text-center text-xs font-medium text-white/45">Syncing Spatial Vault...</div>`;
  try {
    if (sbClient) {
      const { data, error } = await sbClient.from("user_reels").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      allReels = data || [];
    }
    syncCategorySelectOptions();
    renderStoryCategories();
    updateHomeCategorySwipeBanner();
    renderExploreCategoryPills();
    updateCreatorBanner();
    renderHomeFeed();
    renderExploreGrid();
    renderProfileTab();
    syncProfileDpUi();
    if (activeTab === "reels") renderReelsTab();
  } catch (err) {
    feed.innerHTML = `<div class="p-6 text-center text-xs text-red-400">Error: ${escapeHtml(err.message)}</div>`;
  }
}

function buildBentoMemoryCard(reel, isTallHero = false) {
  const id = reel.id;
  const title = reel.ai_title || "Untitled Reel";
  const creator = reel.ig_username || "@reelgram_creator";
  const cleanUser = creator.replace(/^@/, "");
  const category = reel.category || "General";
  const thumb = reel.thumbnail_url || "";
  const isPhoto = isPhotoItem(reel);

  return `
    <div
      onclick="openPlayer('${escapeAttr(id)}')"
      class="group relative ${isTallHero ? "row-span-2 min-h-[268px]" : "aspect-[4/3.5]"} w-full cursor-pointer overflow-hidden rounded-[22px] border border-white/18 bg-gradient-to-br from-indigo-900/60 via-rose-900/40 to-neutral-900 shadow-[0_12px_30px_rgba(0,0,0,0.5)]"
    >
      ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" class="h-full w-full object-cover transition duration-500 group-hover:scale-105" />` : ""}
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/25"></div>

      ${isPhoto ? `<span class="spatial-photo-badge absolute top-2 left-2 z-10">Photo</span>` : ""}

      <button
        type="button"
        onclick="openPostOptions('${escapeAttr(id)}', event)"
        title="Options"
        class="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white/90 backdrop-blur-md hover:bg-black/70 cursor-pointer"
      >
        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5" cy="12" r="1.8"></circle>
          <circle cx="12" cy="12" r="1.8"></circle>
          <circle cx="19" cy="12" r="1.8"></circle>
        </svg>
      </button>

      ${
        isPhoto
          ? ""
          : `
            <span class="spatial-play-orb pointer-events-none absolute top-1/2 left-1/2 flex ${isTallHero ? "h-11 w-11" : "h-9 w-9"} -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white transition duration-300 group-hover:scale-110">
              <svg class="${isTallHero ? "h-4 w-4" : "h-3.5 w-3.5"} translate-x-0.5" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3"></polygon>
              </svg>
            </span>
          `
      }

      <div class="absolute inset-x-2.5 bottom-2.5 z-10 space-y-1">
        ${
          isTallHero
            ? `<div class="truncate text-xs font-bold text-white drop-shadow">@${escapeHtml(cleanUser)}</div>`
            : ""
        }
        <button
          type="button"
          onclick="event.stopPropagation(); openCategorySwipeMode('${escapeAttr(category)}', '${escapeAttr(id)}')"
          class="inline-flex max-w-full items-center gap-1 truncate rounded-full border border-white/20 bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold text-white/95 backdrop-blur-md hover:bg-white/20 cursor-pointer"
        >
          <span class="truncate">${escapeHtml(category)} • @${escapeHtml(cleanUser)}</span>
        </button>
      </div>
    </div>
  `;
}

function buildPeopleAndFacesSection() {
  const knownFaces = buildUniqueKnownFacesList();
  if (!knownFaces.length) return "";

  const bubblesHtml = knownFaces
    .slice(0, 14)
    .map((faceItem, idx) => {
      const count = faceItem.reels ? faceItem.reels.length : 1;
      return `
        <button
          type="button"
          onclick="openKnownFaceSwipeByIndex(${idx})"
          class="flex shrink-0 flex-col items-center gap-1.5 active:scale-95 transition cursor-pointer"
        >
          <div class="relative">
            <div class="spatial-ring h-[62px] w-[62px] rounded-full p-[2px] shadow-[0_8px_20px_rgba(0,0,0,0.5)]">
              <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-[#0e1018] bg-white/10">
                ${
                  faceItem.avatar
                    ? `<img src="${escapeAttr(faceItem.avatar)}" alt="${escapeAttr(faceItem.label)}" class="h-full w-full object-cover" />`
                    : `<span class="text-xs font-bold text-white">F${idx + 1}</span>`
                }
              </div>
            </div>
            <span class="absolute -bottom-0.5 -right-0.5 rounded-full border border-white/20 bg-[#1c1e2c]/95 px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow">
              +${count}
            </span>
          </div>
          <span class="max-w-[66px] truncate text-[11px] font-semibold text-white/85">
            ${escapeHtml(faceItem.label)}
          </span>
        </button>
      `;
    })
    .join("");

  return `
    <section class="space-y-2.5">
      <div class="flex items-center justify-between px-0.5">
        <h3 class="text-[14px] font-bold tracking-tight text-white">People & Faces</h3>
        <span class="text-[11px] font-medium text-white/45">Tap to Swipe</span>
      </div>
      <div class="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">
        ${bubblesHtml}
      </div>
    </section>
  `;
}

function buildSpatialFeedCard(reel) {
  const id = reel.id;
  const creator = reel.ig_username || "@reelgram_creator";
  const cleanUser = creator.replace(/^@/, "").trim();
  const rawTitle = (reel.ai_title || "Untitled Reel").trim();
  const title =
    cleanUser && rawTitle.toLowerCase().startsWith(cleanUser.toLowerCase())
      ? rawTitle.slice(cleanUser.length).replace(/^[\s—–\-:|]+/, "").trim() || rawTitle
      : rawTitle;
  const initial = (cleanUser[0] || "R").toUpperCase();
  const category = reel.category || "General";
  const thumb = reel.thumbnail_url || "";
  const badgeClass = getCategoryBadgeClass(category);
  const isPhoto = isPhotoItem(reel);

  return `
    <article class="spatial-glass overflow-hidden rounded-[24px]">
      <div class="flex items-center justify-between px-3.5 py-2.5">
        <div class="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onclick="selectCreatorFilter('${escapeAttr(creator)}', event)"
            class="spatial-ring h-8 w-8 shrink-0 rounded-full p-[1.5px] cursor-pointer"
          >
            <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-[#12131c] bg-white/10 text-xs font-bold text-white">
              ${
                thumb
                  ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(cleanUser)}" loading="lazy" class="h-full w-full object-cover" />`
                  : escapeHtml(initial)
              }
            </div>
          </button>
          <button
            type="button"
            onclick="selectCreatorFilter('${escapeAttr(creator)}', event)"
            class="truncate text-left text-[13px] font-bold text-white hover:underline cursor-pointer"
          >
            ${escapeHtml(cleanUser)}
          </button>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onclick="openCategorySwipeMode('${escapeAttr(category)}', '${escapeAttr(id)}')"
            title="Swipe ${escapeAttr(category)} Full-Screen"
            class="rounded-full border px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${badgeClass}"
          >
            ${escapeHtml(category)} ▶
          </button>
          <button
            type="button"
            onclick="openPostOptions('${escapeAttr(id)}', event)"
            title="Update Category / Delete"
            class="flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:bg-white/15 hover:text-white transition cursor-pointer"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="5" cy="12" r="1.7"></circle>
              <circle cx="12" cy="12" r="1.7"></circle>
              <circle cx="19" cy="12" r="1.7"></circle>
            </svg>
          </button>
        </div>
      </div>

      <div class="px-2.5">
        <div
          onclick="openPlayer('${escapeAttr(id)}')"
          class="group relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-[18px] border border-white/15 bg-gradient-to-tr from-indigo-900 via-rose-900/50 to-neutral-900 shadow-inner"
        >
          ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />` : ""}
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent"></div>
          ${
            isPhoto
              ? `<span class="spatial-photo-badge absolute bottom-3 right-3">Photo</span>`
              : `
                <span class="spatial-play-orb absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full text-xs text-white transition group-hover:scale-110">
                  ▶
                </span>
              `
          }
        </div>
      </div>

      <div class="px-3.5 py-3">
        <p class="line-clamp-2 text-[12.5px] leading-snug text-white/80">
          <span class="font-bold text-white mr-1.5">${escapeHtml(cleanUser)}</span>
          ${escapeHtml(title)}
        </p>
      </div>
    </article>
  `;
}

function renderHomeFeed() {
  const feed = document.getElementById("homeReelsFeed");
  const empty = document.getElementById("homeEmptyState");

  const filtered = allReels.filter((reel) => {
    const cat = (reel.category || "General").trim();
    const creator = (reel.ig_username || "@reelgram_creator").trim();
    return (
      (selectedCategory === "All" || cat.toLowerCase() === selectedCategory.toLowerCase()) &&
      (!selectedCreator || creator.toLowerCase() === selectedCreator.toLowerCase())
    );
  });

  if (!filtered.length) {
    feed.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");

  if (selectedCreator) {
    feed.className = "grid grid-cols-3 gap-1.5 p-3";
    feed.innerHTML = filtered.map(buildGridTile).join("");
    return;
  }

  feed.className = "space-y-4 px-3.5 pt-3";

  const bentoReels = filtered.slice(0, 3);
  let bentoSectionHtml = "";
  if (bentoReels.length >= 3) {
    bentoSectionHtml = `
      <section class="space-y-2.5">
        <div class="flex items-center justify-between px-0.5">
          <h2 class="text-[15px] font-bold tracking-tight text-white">Featured Memories</h2>
          <span class="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">
            ${filtered.length} Posts
          </span>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          ${buildBentoMemoryCard(bentoReels[0], true)}
          <div class="flex flex-col gap-2.5">
            ${buildBentoMemoryCard(bentoReels[1], false)}
            ${buildBentoMemoryCard(bentoReels[2], false)}
          </div>
        </div>
      </section>
    `;
  } else {
    bentoSectionHtml = `
      <section class="space-y-2.5">
        <div class="flex items-center justify-between px-0.5">
          <h2 class="text-[15px] font-bold tracking-tight text-white">Featured Memories</h2>
          <span class="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">
            ${filtered.length} Posts
          </span>
        </div>
        <div class="grid grid-cols-${bentoReels.length === 1 ? "1" : "2"} gap-2.5">
          ${bentoReels.map((r) => buildBentoMemoryCard(r, false)).join("")}
        </div>
      </section>
    `;
  }

  const peopleSectionHtml = buildPeopleAndFacesSection();

  const remainingReels = filtered.slice(3);
  const recentlySavedHtml = remainingReels.length
    ? `
      <section class="space-y-3">
        <div class="flex items-center justify-between px-0.5">
          <h3 class="text-[14px] font-bold tracking-tight text-white">Recently Saved</h3>
          <span class="text-[11px] text-white/45">${remainingReels.length} more</span>
        </div>
        <div class="space-y-3.5">
          ${remainingReels.map(buildSpatialFeedCard).join("")}
        </div>
      </section>
    `
    : "";

  feed.innerHTML = `${bentoSectionHtml}${peopleSectionHtml}${recentlySavedHtml}`;
}

function buildGridTile(reel) {
  const thumb = reel.thumbnail_url || "";
  const title = reel.ai_title || "Post";
  const isPhoto = isPhotoItem(reel);
  return `
    <button
      type="button"
      onclick="openPlayer('${escapeAttr(reel.id)}')"
      class="group relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-white/15 bg-white/5 cursor-pointer shadow-md"
    >
      ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />` : ""}
      <span class="absolute right-1.5 top-1.5 rounded-full border border-white/20 bg-black/50 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">${isPhoto ? "▣" : "▶"}</span>
    </button>
  `;
}

function renderExploreGrid() {
  const grid = document.getElementById("exploreGrid");
  const empty = document.getElementById("exploreEmptyState");
  const query = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();

  const filtered = allReels.filter((reel) => {
    const cat = (reel.category || "General").trim();
    const creator = (reel.ig_username || "").toLowerCase();
    const title = (reel.ai_title || "").toLowerCase();
    return (
      (selectedCategory === "All" || cat.toLowerCase() === selectedCategory.toLowerCase()) &&
      (!query || title.includes(query) || creator.includes(query))
    );
  });

  if (!filtered.length) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");
  grid.innerHTML = filtered.map(buildGridTile).join("");
}

function renderProfileTab() {
  const catsCount = getAllCategories().filter((c) => c !== "All").length;
  document.getElementById("profilePostsCount").textContent = String(allReels.length);
  document.getElementById("profileCatsCount").textContent = String(catsCount);

  const email = currentSessionUser?.email || "";
  document.getElementById("profileDisplayName").textContent = email ? email.split("@")[0] : "Guest Workspace";
  document.getElementById("profileEmailText").textContent = email || "Not signed in (default workspace)";

  document.getElementById("profileLoginBtn").classList.toggle("hidden", Boolean(currentSessionUser));
  document.getElementById("profileLogoutBtn").classList.toggle("hidden", !currentSessionUser);

  syncProfileDpUi();
  document.getElementById("profileReelsGrid").innerHTML = allReels.map(buildGridTile).join("");
}

// ==================== DUPLICATE & ADD REEL / PHOTO / UPLOAD ====================
function extractShortcode(rawUrl) {
  const m = String(rawUrl || "").match(/instagram\.com\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
  return m ? m[1].toLowerCase() : "";
}

function extractYoutubeVideoId(rawUrl) {
  const m = String(rawUrl || "").match(
    /(?:youtube\.com\/shorts\/|youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : "";
}

function extractTiktokVideoId(rawUrl) {
  const m = String(rawUrl || "").match(/tiktok\.com\/(?:@[^/]*\/)?(?:video|photo)\/(\d+)/i);
  return m ? m[1] : "";
}

function normalizeUrlComparable(rawUrl) {
  return String(rawUrl || "").trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, "").split("?")[0].replace(/\/+$/, "");
}

function findDuplicateReel(url) {
  const targetNorm = normalizeUrlComparable(url);
  const targetCode = extractShortcode(url);
  const targetYt = extractYoutubeVideoId(url);
  const targetTt = extractTiktokVideoId(url);
  return allReels.find((r) => {
    const src = String(r.source_url || r.reel_url || r.url || "");
    if (!src) return false;
    return (
      (targetNorm && normalizeUrlComparable(src) === targetNorm) ||
      (targetCode && extractShortcode(src) === targetCode) ||
      (targetYt && extractYoutubeVideoId(src) === targetYt) ||
      (targetTt && extractTiktokVideoId(src) === targetTt)
    );
  }) || null;
}

function clearDuplicateWarning() {
  pendingDuplicatePayload = null;
  document.getElementById("duplicateWarningBox")?.classList.add("hidden");
}

async function submitReelPayload({ url, customTitle, chosenCategory }) {
  const btn = document.getElementById("submitReelBtn");
  const feedback = document.getElementById("formFeedback");
  clearDuplicateWarning();
  btn.disabled = true;
  btn.textContent = "Saving...";
  feedback.textContent = "Save ho raha hai...";

  try {
    const resp = await fetch(`${BACKEND_URL}/api/reels/process`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, user_id: await getCurrentUserId(), title: customTitle, category: chosenCategory }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail?.message || data.detail || "Failed");

    document.getElementById("reelUrlInput").value = "";
    document.getElementById("reelTitleInput").value = "";
    feedback.textContent = "";
    dismissedClipboardUrl = url;
    closeAddReelModal(false);
    showToast(`Saved in ${chosenCategory}!`);
    await fetchReels();
    switchTab("home");
  } catch (err) {
    feedback.textContent = `Error: ${err.message}`;
  } finally {
    btn.disabled = false;
    btn.textContent = "Save Reel";
  }
}

async function handleAddReel(event) {
  event.preventDefault();
  const customTitle = document.getElementById("reelTitleInput").value.trim() || null;
  let chosenCategory = document.getElementById("reelCategorySelect").value;
  if (chosenCategory === "__NEW__") {
    chosenCategory = formatCategoryLabel(document.getElementById("customCategoryInput").value);
    if (!chosenCategory) return;
    saveCustomCategory(chosenCategory);
  }

  if (addModalMode === "upload") {
    const fileInput = document.getElementById("reelFileInput");
    const file = fileInput.files?.[0];
    if (!file) return;

    const btn = document.getElementById("submitReelBtn");
    const feedback = document.getElementById("formFeedback");
    btn.disabled = true;
    btn.textContent = "Uploading...";
    feedback.textContent = "File upload ho rahi hai...";

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("user_id", await getCurrentUserId());
      formData.append("category", chosenCategory);
      if (customTitle) formData.append("title", customTitle);
      const creator = (document.getElementById("reelCreatorInput").value || "").trim();
      if (creator) formData.append("creator", creator);

      const resp = await fetch(`${BACKEND_URL}/api/reels/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.detail || "Upload failed");

      fileInput.value = "";
      document.getElementById("reelTitleInput").value = "";
      document.getElementById("reelCreatorInput").value = "";
      feedback.textContent = "";
      closeAddReelModal(false);
      showToast(`Uploaded in ${chosenCategory}!`);
      await fetchReels();
      switchTab("home");
    } catch (err) {
      feedback.textContent = `Error: ${err.message}`;
    } finally {
      btn.disabled = false;
      btn.textContent = "Upload & Save";
    }
    return;
  }

  const url = document.getElementById("reelUrlInput").value.trim();
  const existingMatch = findDuplicateReel(url);
  if (existingMatch) {
    pendingDuplicatePayload = { url, customTitle, chosenCategory };
    document.getElementById("duplicateWarningText").textContent = `Already saved in ${existingMatch.category || "General"}.`;
    document.getElementById("duplicateWarningBox").classList.remove("hidden");
    return;
  }
  await submitReelPayload({ url, customTitle, chosenCategory });
}

async function confirmAddDuplicateReel() {
  if (pendingDuplicatePayload) await submitReelPayload({ ...pendingDuplicatePayload });
}

// ==================== PLAYER MODAL & SWIPE-RIGHT TO CLOSE ====================
function setupPlayerSwipeClose() {
  const card = document.getElementById("playerModalCard");
  if (!card || card.dataset.swipeBound) return;
  card.dataset.swipeBound = "1";

  let startX = 0;
  let startY = 0;
  let tracking = false;

  card.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    if (e.target.closest("#detectedFacesStrip") || e.target.closest("#modalScrubTrack")) {
      tracking = false;
      return;
    }
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    tracking = true;
  }, { passive: true });

  card.addEventListener("touchend", (e) => {
    if (!tracking || !e.changedTouches.length) return;
    tracking = false;
    const dx = e.changedTouches[0].clientX - startX;
    const dy = Math.abs(e.changedTouches[0].clientY - startY);
    if (dx > 85 && dy < 60) {
      closePlayer(false);
    }
  }, { passive: true });
}

function openPlayer(reelId) {
  const reel = allReels.find((r) => String(r.id) === String(reelId));
  if (!reel) return;
  activePlayerReelId = reel.id;
  activePlayerIsPhoto = isPhotoItem(reel);

  if (activeTab === "reels") {
    pauseAllReelsTabVideos();
    document.getElementById("reelsScrubberPopup")?.classList.add("hidden");
  }

  const creator = (reel.ig_username || "@reelgram_creator").replace(/^@/, "").trim();
  const rawTitle = (reel.ai_title || "Untitled Reel").trim();
  const cleanTitle =
    creator && rawTitle.toLowerCase().startsWith(creator.toLowerCase())
      ? rawTitle.slice(creator.length).replace(/^[\s—–\-:|]+/, "").trim() || rawTitle
      : rawTitle;

  document.getElementById("modalTitle").textContent = cleanTitle;
  document.getElementById("modalCreatorBtn").textContent = creator;
  document.getElementById("modalCaptionUser").textContent = creator;

  const modalImg = document.getElementById("modalAvatarImg");
  const modalInit = document.getElementById("modalAvatarInitial");
  modalInit.textContent = (creator[0] || "R").toUpperCase();
  if (reel.thumbnail_url) {
    modalImg.src = reel.thumbnail_url;
    modalImg.classList.remove("hidden");
    modalInit.classList.add("hidden");
  } else {
    modalImg.classList.add("hidden");
    modalInit.classList.remove("hidden");
  }

  applyModalCategoryPillStyle(reel.category || "General");

  const streamUrl = `${BACKEND_URL}/api/reels/${encodeURIComponent(reel.id)}/stream`;
  const video = document.getElementById("modalVideo");
  const photoImg = getOrCreateModalPhotoEl();
  const muteBtn = document.getElementById("modalMuteBtn");
  const scrubBar = document.getElementById("modalScrubTrack")?.closest(".border-b");

  // Reset preview video (lazy load only on scrub drag)
  const previewVid = document.getElementById("modalScrubberPreviewVid");
  if (previewVid) {
    modalPreviewSeeking = false;
    modalPendingSeekTime = null;
    previewVid.pause();
    previewVid.removeAttribute("src");
    previewVid.dataset.loadedSrc = "";
    previewVid.load();
  }

  if (activePlayerIsPhoto) {
    // Photo Post View
    video.pause();
    video.removeAttribute("src");
    video.removeAttribute("poster");
    video.dataset.streamSrc = "";
    video.load();
    video.classList.add("hidden");

    if (muteBtn) muteBtn.classList.add("hidden");
    if (scrubBar) scrubBar.classList.add("hidden");

    if (photoImg) {
      photoImg.dataset.triedStream = "";
      photoImg.classList.remove("hidden", "is-zoomed");
      photoImg.onerror = () => {
        if (!photoImg.dataset.triedStream) {
          photoImg.dataset.triedStream = "1";
          photoImg.src = streamUrl;
        }
      };
      photoImg.src = reel.thumbnail_url || reel.file_url || streamUrl;
    }
    syncModalPlayOverlay();
  } else {
    // Video Reel View
    if (photoImg) {
      photoImg.classList.add("hidden");
      photoImg.classList.remove("is-zoomed");
      photoImg.removeAttribute("src");
    }
    video.classList.remove("hidden");
    if (muteBtn) muteBtn.classList.remove("hidden");
    if (scrubBar) scrubBar.classList.remove("hidden");

    video.poster = reel.thumbnail_url || "";
    video.dataset.streamSrc = streamUrl;
    video.muted = false;
    video.src = streamUrl;
    video.load();
    syncModalMuteIcon();

    video.play().catch(() => {
      syncModalPlayOverlay();
    });

    document.getElementById("modalScrubFill").style.width = "0%";
    document.getElementById("modalScrubThumb").style.left = "0%";
    document.getElementById("modalScrubCurTime").textContent = "0:00";
    document.getElementById("modalScrubDurTime").textContent = "0:00";
  }

  const modal = document.getElementById("playerModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.getElementById("modalScrollBody").scrollTop = 0;

  pushNavLayer("player");
  runApplePhotosFaceSuggestions(reel);
}

function closePlayer(fromPopState = false) {
  if (!fromPopState) popNavLayerProgrammatically("player");
  activeFaceScanToken += 1;
  isModalScrubbing = false;
  activePlayerIsPhoto = false;
  document.getElementById("modalScrubberPopup")?.classList.add("hidden");

  const video = document.getElementById("modalVideo");
  video.pause();
  video.removeAttribute("src");
  video.removeAttribute("poster");
  video.dataset.streamSrc = "";
  video.classList.remove("hidden");
  video.load();
  syncModalPlayOverlay();

  const photoImg = document.getElementById("modalPhotoImg");
  if (photoImg) {
    photoImg.classList.add("hidden");
    photoImg.classList.remove("is-zoomed");
    photoImg.removeAttribute("src");
  }

  const scrubBar = document.getElementById("modalScrubTrack")?.closest(".border-b");
  if (scrubBar) scrubBar.classList.remove("hidden");
  document.getElementById("modalMuteBtn")?.classList.remove("hidden");

  const previewVid = document.getElementById("modalScrubberPreviewVid");
  if (previewVid) {
    previewVid.pause();
    previewVid.removeAttribute("src");
    previewVid.dataset.loadedSrc = "";
    previewVid.load();
  }

  activePlayerReelId = null;
  const modal = document.getElementById("playerModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
}

async function deleteReel(reelId) {
  try {
    const resp = await fetch(`${BACKEND_URL}/api/reels/${encodeURIComponent(reelId)}?user_id=${encodeURIComponent(await getCurrentUserId())}`, { method: "DELETE" });
    if (!resp.ok) throw new Error("Delete failed");
    delete faceCache.reels[String(reelId)];
    saveFaceCache();
    if (String(activePlayerReelId) === String(reelId)) closePlayer(false);
    showToast("Deleted");
    await fetchReels();
  } catch (err) {
    alert(err.message);
  }
}

// ==================== BACKUP ====================
function exportJsonBackup() {
  const payload = { app: "Reelgram", exported_at: new Date().toISOString(), custom_categories: loadSavedCustomCategories(), reels: allReels };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reelgram-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Exported ${allReels.length} items`);
}

function triggerJsonImport() {
  const input = document.getElementById("importJsonInput");
  if (input) { input.value = ""; input.click(); }
}

async function handleJsonImportFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const importedReels = Array.isArray(parsed.reels) ? parsed.reels : Array.isArray(parsed) ? parsed : [];
    const byId = new Map(allReels.map((r) => [String(r.id), r]));
    for (const item of importedReels) if (item?.id != null && !byId.has(String(item.id))) byId.set(String(item.id), item);
    allReels = Array.from(byId.values());
    renderStoryCategories();
    updateHomeCategorySwipeBanner();
    renderHomeFeed();
    renderExploreGrid();
    renderProfileTab();
    syncProfileDpUi();
    if (activeTab === "reels") renderReelsTab();
    showToast(`Imported ${importedReels.length} items`);
  } catch (err) {
    showToast(`Import error: ${err.message}`);
  }
}

function escapeHtml(str) {
  return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, "&#39;");
}

async function initApp() {
  try {
    history.replaceState({ rgBase: true }, "");
  } catch (_) {}

  setupPlayerSwipeClose();
  setupModalSceneScrubber();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }

  switchTab("home", true);
  syncProfileDpUi();

  setTimeout(() => { ensureFaceApiReady(); }, 1200);

  const params = new URLSearchParams(window.location.search);
  const rawShared = [params.get("add_url"), params.get("url"), params.get("text"), params.get("title")]
    .filter(Boolean)
    .join(" ");
  const urlMatch = rawShared.match(/https?:\/\/[^\s"'<>]+/i);
  const sharedUrl = urlMatch ? urlMatch[0].trim() : "";

  if (sharedUrl) {
    setAddModalMode("url");
    document.getElementById("reelUrlInput").value = sharedUrl;
    openAddReelModal(true);
    history.replaceState({ rgBase: true }, "", window.location.pathname);
  }

  if (sbClient?.auth) {
    const { data } = await sbClient.auth.getSession();
    syncAuthUi(data?.session?.user || null);
  }
  await fetchReels();

  if (!sharedUrl) {
    checkClipboardForMediaLink("focus");
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      checkClipboardForMediaLink("focus");
    }
  });
  window.addEventListener("focus", () => {
    checkClipboardForMediaLink("focus");
  });
}

initApp();
