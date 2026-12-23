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
const IS_LOCAL_HOST =
  ["localhost", "127.0.0.1"].includes(window.location.hostname) ||
  /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|100\.)/.test(window.location.hostname);
const BACKEND_URL = IS_LOCAL_HOST ? window.location.origin : "https://reelgram.dpdns.org";
const DEFAULT_USER_ID = localStorage.getItem("reelflix_user_id") || "default-user";

const IS_IOS =
  /iP(ad|hone|od)/i.test(navigator.userAgent || "") ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const BASE_CATEGORIES = ["Bikini", "Romance", "General", "Saree"];
const ADULT_CATEGORY = "Adult";
const ADULT_FULL_CATEGORY = "18+ Adult Full";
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
  adult: "bg-red-500/25 text-red-200 border-red-400/45",
  "18+ adult full": "bg-rose-600/30 text-rose-100 border-rose-400/55",
};

const EXTRA_CATEGORY_PALETTE = [
  "bg-violet-500/20 text-violet-200 border-violet-400/35",
  "bg-emerald-500/20 text-emerald-200 border-emerald-400/35",
  "bg-indigo-500/20 text-indigo-200 border-indigo-400/35",
  "bg-orange-500/20 text-orange-200 border-orange-400/35",
];

let activeTab = "home"; // "home" | "search" | "reels" | "adult" | "profile"
let profileSubTab = "posts"; // "posts" | "adult"
let profileAdultMode = "full"; // "full" | "reels"
let addModalMode = "url";
let selectedCategory = "All";
let selectedMediaType = "all"; // "all" | "video" | "photo"
let selectedCreator = "";
let allReels = [];
let activePlayerReelId = null;
let activePlayerIsPhoto = false;
let activePlayerIsAdult = false;
let activePlayerIsAdultFull = false;
let activeOptionsReelId = null;
let pendingDuplicatePayload = null;
let authMode = "login";
let currentSessionUser = null;
let lastAutoAdultUrl = "";

let detectedClipboardUrl = "";
let dismissedClipboardUrl = "";

let isModalScrubbing = false;
let modalPreviewSeeking = false;
let modalPendingSeekTime = null;
let modalPreviewThrottleTimer = null;
let modalPreviewPendingThrottleTime = null;
let modalLastPreviewSeekAt = 0;
let modalPreviewWatchdogTimer = null;
let modalPreviewWarmTimer = null;
let modalScrubRafId = 0;
let modalSeekTargetTime = null;
let modalSeekResetTimer = null;
let modalLoaderTimer = null;

let isReelsScrubbing = false;
let activeReelsScrubIdx = null;
let reelsPreviewSeeking = false;
let reelsPendingSeekTime = null;
let reelsPreviewWatchdogTimer = null;
let reelsPreviewThrottleTimer = null;
let reelsPreviewPendingThrottleTime = null;
let reelsLastPreviewSeekAt = 0;

// Direct Single-Active-Slide Video Engine (Zero Background Pre-Buffering)
let currentRenderedSwipeReels = [];
let activeReelSlideIdx = -1;
let reelsObserver = null;
let reelsScrollTimer = null;
let reelsMuted = IS_IOS;

let reelsFeedFilter = {
  scope: "normal", // "normal" | "adult"
  type: "all", // "all" | "category" | "creator" | "face"
  value: "",
  label: "All",
  mediaType: "all",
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

// ==================== MOBILE BACK-GESTURE STACK ====================
let navLayerStack = [];
let ignoreNextPopCount = 0;

function pushNavLayer(layer) {
  if (navLayerStack[navLayerStack.length - 1] === layer) return;
  navLayerStack.push(layer);
  try { history.pushState({ rgLayer: layer }, ""); } catch (_) {}
}

function popNavLayerProgrammatically(layer) {
  const idx = navLayerStack.lastIndexOf(layer);
  if (idx !== -1) {
    navLayerStack.splice(idx, 1);
    ignoreNextPopCount += 1;
    try { history.back(); } catch (_) { ignoreNextPopCount = Math.max(0, ignoreNextPopCount - 1); }
  }
}

window.addEventListener("popstate", () => {
  if (ignoreNextPopCount > 0) {
    ignoreNextPopCount -= 1;
    return;
  }
  const topLayer = navLayerStack.pop();
  if (!topLayer) return;
  if (topLayer === "options") closePostOptions(true);
  else if (topLayer === "add") closeAddReelModal(true);
  else if (topLayer === "auth") closeAuthModal(true);
  else if (topLayer === "player") closePlayer(true);
  else if (topLayer === "tab") switchTab("home", true);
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
  window.__toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
}

function isSwipeTabActive() {
  return activeTab === "reels" || activeTab === "adult";
}

// ==================== 18+ ADULT & PORNHUB ISOLATION HELPERS ====================
function isPornhubUrl(rawUrl) {
  return /(?:pornhub(?:premium)?\.(?:com|org|net))/i.test(String(rawUrl || ""));
}

function isAdultFullCategoryName(cat) {
  const clean = String(cat || "").trim().toLowerCase().replace(/\s+/g, " ");
  return clean === "18+ adult full" || clean === "adult full" || clean === "18+ full";
}

function isAdultCategoryName(cat) {
  const clean = String(cat || "").trim().toLowerCase();
  return /^(adult|18\+|nsfw)\b/i.test(clean) || isAdultFullCategoryName(clean);
}

function isAdultFullItem(reel) {
  if (!reel) return false;
  return isAdultFullCategoryName(reel.category);
}

function isAdultItem(reel) {
  if (!reel) return false;
  if (isAdultCategoryName(reel.category)) return true;
  const src = String(reel.source_url || reel.reel_url || reel.url || "");
  return isPornhubUrl(src);
}

function isAdultReelItem(reel) {
  return isAdultItem(reel) && !isAdultFullItem(reel);
}

function getNormalReels() {
  return allReels.filter((r) => !isAdultItem(r));
}

function getAdultFullReels() {
  return allReels.filter((r) => isAdultFullItem(r));
}

function getAdultReelItems() {
  return allReels.filter((r) => isAdultReelItem(r));
}

function getAdultReels() {
  return allReels.filter((r) => isAdultItem(r));
}

function getScopedPool(isAdultScope, fullOnly = false) {
  if (!isAdultScope) return getNormalReels();
  return fullOnly ? getAdultFullReels() : getAdultReelItems();
}

// ==================== PHOTO / VIDEO & THUMBNAIL FALLBACK HELPERS ====================
function isPhotoItem(reel) {
  if (!reel) return false;
  const mediaType = String(reel.media_type || reel.mime_type || reel.type || "").toLowerCase();
  if (mediaType.includes("image") || mediaType === "photo") return true;
  const candidate = String(reel.file_url || reel.media_url || reel.video_url || "")
    .toLowerCase()
    .split("?")[0];
  return /\.(jpe?g|png|webp|gif|heic|avif)$/i.test(candidate);
}

function getStreamUrl(reelId, cacheBust = 0) {
  const base = `${BACKEND_URL}/api/reels/${encodeURIComponent(reelId)}/stream`;
  return cacheBust ? `${base}?r=${cacheBust}` : base;
}

function getMediaThumbUrl(reel) {
  const thumb = String(reel?.thumbnail_url || "").trim();
  if (thumb) return thumb;
  if (isPhotoItem(reel)) {
    const alt = String(reel?.file_url || reel?.video_url || "").trim();
    if (alt) return alt;
    if (reel?.id != null) return getStreamUrl(reel.id);
  }
  return "";
}

function getPhotoFallbackUrl(reel) {
  if (!isPhotoItem(reel) || reel?.id == null) return "";
  return getStreamUrl(reel.id);
}

function handleImgFallback(imgEl, fallbackUrl) {
  if (!imgEl) return;
  const curSrc = imgEl.getAttribute("src") || "";
  if (fallbackUrl && imgEl.dataset.fbTried !== "1" && curSrc !== fallbackUrl) {
    imgEl.dataset.fbTried = "1";
    imgEl.src = fallbackUrl;
    return;
  }
  imgEl.classList.add("hidden");
}

function getCleanTitle(reel) {
  const creator = (reel?.ig_username || "@reelgram_creator").replace(/^@/, "").trim();
  const rawTitle = (reel?.ai_title || "Untitled Post").trim();
  if (creator && rawTitle.toLowerCase().startsWith(creator.toLowerCase())) {
    const stripped = rawTitle.slice(creator.length).replace(/^[\s—–\-:|]+/, "").trim();
    if (stripped) return stripped;
  }
  return rawTitle;
}

function normalizeMediaType(raw) {
  const v = String(raw || "").trim().toLowerCase();
  if (v === "reel" || v === "reels" || v === "video" || v === "videos") return "video";
  if (v === "photo" || v === "photos" || v === "image" || v === "images" || v === "pic" || v === "pics") return "photo";
  return "all";
}

function matchesMediaType(reel, type = selectedMediaType) {
  if (type === "photo") return isPhotoItem(reel);
  if (type === "video") return !isPhotoItem(reel);
  return true;
}

// Show loader only if real buffering exceeds 350ms (prevents flicker on fast local Wi-Fi)
function setModalVideoLoading(show = false) {
  const loader = document.getElementById("modalVideoLoader");
  clearTimeout(modalLoaderTimer);
  if (!loader) return;
  if (!show || activePlayerIsPhoto) {
    loader.classList.add("hidden");
    return;
  }
  modalLoaderTimer = setTimeout(() => {
    const video = document.getElementById("modalVideo");
    if (!activePlayerReelId || activePlayerIsPhoto || !video || video.dataset.closing === "1") return;
    if (video.readyState < 3 || video.seeking) {
      loader.classList.remove("hidden");
    }
  }, 350);
}

function setSlideVideoError(idx, show, msg = "") {
  if (idx < 0) return;
  const errEl = document.getElementById(`reelErrOvl_${idx}`);
  if (!errEl) return;
  if (msg) {
    const msgEl = errEl.querySelector(".reel-err-msg");
    if (msgEl) msgEl.textContent = msg;
  }
  errEl.classList.toggle("hidden", !show);
  errEl.classList.toggle("flex", show);
}

// ==================== DIRECT SINGLE-SLIDE VIDEO ENGINE ====================
function getSlideVideo(idx) {
  return document.getElementById(`reelSnapVid_${idx}`);
}

function teardownVideoEl(v) {
  if (!v) return;
  v.dataset.unmounting = "1";
  try { v.pause(); } catch (_) {}
  v.removeAttribute("src");
  try { v.load(); } catch (_) {}
  v.remove();
}

function unmountSlideVideo(idx) {
  const v = getSlideVideo(idx);
  if (v) teardownVideoEl(v);
}

function attemptPlaySlideVideo(v, idx) {
  if (!v || v.dataset.unmounting === "1" || activeReelSlideIdx !== idx || !isSwipeTabActive()) return;
  const ovl = document.getElementById(`reelCenterOvl_${idx}`);

  v.muted = reelsMuted;
  v.defaultMuted = reelsMuted;
  if (reelsMuted) v.setAttribute("muted", "");
  else v.removeAttribute("muted");

  const playPromise = v.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch((err) => {
      if (v.dataset.unmounting === "1" || activeReelSlideIdx !== idx || !isSwipeTabActive()) return;
      if (err && err.name === "AbortError") return;

      if (!v.muted) {
        reelsMuted = true;
        v.muted = true;
        v.defaultMuted = true;
        v.setAttribute("muted", "");
        updateAllReelsMuteIcons();
        const mutedRetry = v.play();
        if (mutedRetry && typeof mutedRetry.catch === "function") {
          mutedRetry.catch(() => {
            if (activeReelSlideIdx !== idx) return;
            ovl?.classList.remove("opacity-0", "pointer-events-none");
          });
        }
      } else {
        ovl?.classList.remove("opacity-0", "pointer-events-none");
      }
    });
  }
}

function mountActiveSlideVideo(idx) {
  const reel = currentRenderedSwipeReels[idx];
  if (!reel || isPhotoItem(reel)) return null;

  const container = document.getElementById("reelsSnapContainer");
  const slide = container?.querySelector(`.reel-snap-slide[data-slide-idx="${idx}"]`);
  const slot = slide?.querySelector(".reel-video-slot");
  if (!slide || !slot) return null;

  let v = getSlideVideo(idx);
  if (v && v.dataset.unmounting !== "1") {
    setSlideVideoError(idx, false);
    document.getElementById(`reelCenterOvl_${idx}`)?.classList.add("opacity-0", "pointer-events-none");
    attemptPlaySlideVideo(v, idx);
    return v;
  }

  v = document.createElement("video");
  v.id = `reelSnapVid_${idx}`;
  v.setAttribute("playsinline", "");
  v.setAttribute("webkit-playsinline", "");
  v.setAttribute("loop", "");
  v.setAttribute("preload", "auto");
  if (reelsMuted) v.setAttribute("muted", "");
  v.playsInline = true;
  v.loop = true;
  v.preload = "auto";
  v.muted = reelsMuted;
  v.defaultMuted = reelsMuted;
  v.controls = false;
  v.poster = getMediaThumbUrl(reel) || "";
  v.dataset.reelId = String(reel.id);
  v.dataset.retried = "0";
  v.className = "absolute inset-0 h-full w-full object-cover cursor-pointer";
  v.style.backgroundColor = "transparent";

  v.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleSingleReelPlay(idx);
  });

  v.addEventListener("playing", () => {
    if (v.dataset.unmounting === "1") return;
    if (activeReelSlideIdx === idx) {
      setSlideVideoError(idx, false);
      document.getElementById(`reelCenterOvl_${idx}`)?.classList.add("opacity-0", "pointer-events-none");
    } else {
      try { v.pause(); } catch (_) {}
    }
  });

  v.addEventListener("timeupdate", () => {
    if (v.dataset.unmounting === "1" || activeReelSlideIdx !== idx) return;
    updateReelProgress(v, `reelProgBar_${idx}`);
  });

  v.addEventListener("error", () => {
    if (v.dataset.unmounting === "1" || !v.getAttribute("src") || !isSwipeTabActive()) return;
    if (activeReelSlideIdx !== idx) return;

    if (v.dataset.retried !== "1") {
      v.dataset.retried = "1";
      setTimeout(() => {
        if (v.dataset.unmounting === "1" || activeReelSlideIdx !== idx || !isSwipeTabActive()) return;
        v.src = getStreamUrl(reel.id, Date.now());
        v.load();
        attemptPlaySlideVideo(v, idx);
      }, 500);
      return;
    }

    document.getElementById(`reelCenterOvl_${idx}`)?.classList.add("opacity-0", "pointer-events-none");
    setSlideVideoError(idx, true, "Video play nahi hui — Retry dabayein");
  });

  v.src = getStreamUrl(reel.id);
  slot.appendChild(v);

  setSlideVideoError(idx, false);
  attemptPlaySlideVideo(v, idx);
  return v;
}

function activateReelSlide(idx, forceReload = false) {
  const container = document.getElementById("reelsSnapContainer");
  if (!container || idx < 0 || idx >= currentRenderedSwipeReels.length) return;
  const reel = currentRenderedSwipeReels[idx];
  if (!reel) return;

  activeReelSlideIdx = idx;

  // Unmount ALL other slides immediately — zero background downloading, 100% bandwidth for active video
  container.querySelectorAll(".reel-snap-slide").forEach((s) => {
    const sIdx = Number(s.dataset.slideIdx ?? -1);
    const isActive = sIdx === idx;
    s.dataset.active = isActive ? "1" : "0";
    if (!isActive && sIdx >= 0) {
      unmountSlideVideo(sIdx);
      setSlideVideoError(sIdx, false);
    }
  });

  if (isPhotoItem(reel)) return;

  if (forceReload) {
    unmountSlideVideo(idx);
    const bar = document.getElementById(`reelProgBar_${idx}`);
    if (bar) bar.style.width = "0%";
  }

  mountActiveSlideVideo(idx);
}

function retryReelSlide(event, idx) {
  if (event) event.stopPropagation();
  activateReelSlide(idx, true);
}

function syncActiveSlideFromScroll() {
  const container = document.getElementById("reelsSnapContainer");
  if (!container || !currentRenderedSwipeReels.length || !isSwipeTabActive()) return;
  const h = container.clientHeight || window.innerHeight || 1;
  const bestIdx = Math.max(
    0,
    Math.min(currentRenderedSwipeReels.length - 1, Math.round(container.scrollTop / h))
  );
  if (bestIdx !== activeReelSlideIdx) {
    activateReelSlide(bestIdx, false);
  }
}

// ==================== ALL / REELS / PHOTOS FILTER BAR ====================
function syncMediaFilterUi() {
  const map = {
    all: document.getElementById("mediaFilterBtnAll"),
    video: document.getElementById("mediaFilterBtnReels"),
    photo: document.getElementById("mediaFilterBtnPhotos"),
  };
  Object.entries(map).forEach(([key, btn]) => {
    if (!btn) return;
    const isActive = selectedMediaType === key;
    btn.classList.toggle("media-filter-active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
}

function setMediaTypeFilter(rawType) {
  selectedMediaType = normalizeMediaType(rawType);
  syncMediaFilterUi();
  updateHomeCategorySwipeBanner();
  renderHomeFeed();
  renderExploreGrid();
}

window.setMediaTypeFilter = setMediaTypeFilter;
window.setMediaFilter = setMediaTypeFilter;
window.selectMediaFilter = setMediaTypeFilter;
window.filterMediaType = setMediaTypeFilter;

function toggleSinglePhotoFit(imgId) {
  const img = document.getElementById(imgId);
  if (!img) return;
  const isCover = img.classList.contains("object-cover");
  img.classList.toggle("object-cover", !isCover);
  img.classList.toggle("object-contain", isCover);
}

// ==================== MODAL VIDEO / PHOTO CONTROLS ====================
const MODAL_PLAYBACK_RATES = [1, 1.25, 1.5, 2, 0.75];

function stopModalScrubRaf() {
  if (modalScrubRafId) {
    cancelAnimationFrame(modalScrubRafId);
    modalScrubRafId = 0;
  }
}

function startModalScrubRaf() {
  stopModalScrubRaf();
  const tick = () => {
    const video = document.getElementById("modalVideo");
    if (!activePlayerReelId || activePlayerIsPhoto || !video || video.paused || video.ended || video.dataset.closing === "1") {
      modalScrubRafId = 0;
      return;
    }
    if (!isModalScrubbing && modalSeekTargetTime === null) {
      syncModalScrubberProgress();
    }
    modalScrubRafId = requestAnimationFrame(tick);
  };
  modalScrubRafId = requestAnimationFrame(tick);
}

function syncModalSpeedLabel() {
  const video = document.getElementById("modalVideo");
  const btn = document.getElementById("modalSpeedBtn");
  if (!video || !btn) return;
  const rate = Number(video.playbackRate) || 1;
  btn.textContent = `${Number.isInteger(rate) ? rate : Number(rate.toFixed(2))}x`;
}

function syncModalPlayOverlay() {
  const playBtn = document.getElementById("modalPlayBtn");
  const barIcon = document.getElementById("modalBarPlayIcon");
  const modalBackdrop = document.getElementById("playerModal");
  if (activePlayerIsPhoto) {
    if (playBtn) playBtn.classList.add("hidden");
    stopModalScrubRaf();
    return;
  }
  const video = document.getElementById("modalVideo");
  if (!video) return;
  const isPaused = Boolean(video.paused || video.ended);
  if (playBtn) playBtn.classList.toggle("hidden", !isPaused);
  if (barIcon) {
    barIcon.innerHTML = isPaused
      ? `<polygon points="6 4 20 12 6 20 6 4"></polygon>`
      : `<rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect>`;
  }
  // Drop expensive backdrop-filter blur during active video decoding to stop frame lag
  if (modalBackdrop) {
    modalBackdrop.style.backdropFilter = isPaused ? "" : "none";
    modalBackdrop.style.webkitBackdropFilter = isPaused ? "" : "none";
  }
  if (isPaused) stopModalScrubRaf();
  else startModalScrubRaf();
}

function syncModalVideoLayout() {
  const stage = document.getElementById("modalMediaStage");
  const popup = document.getElementById("modalScrubberPopup");
  const previewFrame = document.getElementById("modalScrubberPreviewFrame");
  const video = document.getElementById("modalVideo");
  if (!stage) return;

  const hasDims = video && video.videoWidth > 0 && video.videoHeight > 0;
  const isLandscape = hasDims
    ? video.videoWidth > video.videoHeight
    : Boolean(activePlayerIsAdultFull && !activePlayerIsPhoto);

  stage.classList.toggle("aspect-video", isLandscape);
  stage.classList.toggle("aspect-[9/16]", !isLandscape);

  if (popup) {
    popup.classList.toggle("w-[152px]", isLandscape);
    popup.classList.toggle("w-[92px]", !isLandscape);
  }
  if (previewFrame) {
    previewFrame.classList.toggle("aspect-video", isLandscape);
    previewFrame.classList.toggle("aspect-[9/16]", !isLandscape);
  }
}

function showModalSeekFeedback(label) {
  const badge = document.getElementById("modalSeekFeedback");
  if (!badge) return;
  badge.textContent = label;
  badge.classList.remove("hidden");
  clearTimeout(window.__modalSeekFbTimer);
  window.__modalSeekFbTimer = setTimeout(() => badge.classList.add("hidden"), 650);
}

function syncModalAllControls() {
  syncModalPlayOverlay();
  syncModalMuteIcon();
  syncModalSpeedLabel();
  syncModalScrubberProgress();
}

function setupModalVideoSync() {
  const video = document.getElementById("modalVideo");
  if (!video || video.dataset.rgSyncBound === "1") return;
  video.dataset.rgSyncBound = "1";
  video.style.transform = "translateZ(0)";
  video.style.willChange = "transform";

  video.addEventListener("play", () => syncModalPlayOverlay());
  video.addEventListener("playing", () => {
    setModalVideoLoading(false);
    syncModalPlayOverlay();
    syncModalScrubberProgress();
  });
  video.addEventListener("pause", () => {
    setModalVideoLoading(false);
    syncModalPlayOverlay();
    syncModalScrubberProgress();
  });
  video.addEventListener("ended", () => {
    setModalVideoLoading(false);
    modalSeekTargetTime = null;
    syncModalPlayOverlay();
    syncModalScrubberProgress();
  });
  video.addEventListener("loadedmetadata", () => {
    syncModalVideoLayout();
    syncModalAllControls();
  });
  video.addEventListener("durationchange", () => syncModalScrubberProgress());
  video.addEventListener("seeking", () => {
    setModalVideoLoading(true);
    syncModalScrubberProgress();
  });
  video.addEventListener("seeked", () => {
    modalSeekTargetTime = null;
    clearTimeout(modalSeekResetTimer);
    setModalVideoLoading(false);
    syncModalScrubberProgress();
  });
  video.addEventListener("waiting", () => setModalVideoLoading(true));
  video.addEventListener("canplay", () => {
    setModalVideoLoading(false);
    scheduleModalPreviewWarmup();
  });
  video.addEventListener("canplaythrough", () => {
    setModalVideoLoading(false);
    scheduleModalPreviewWarmup();
  });
  video.addEventListener("volumechange", () => syncModalMuteIcon());
  video.addEventListener("ratechange", () => syncModalSpeedLabel());
  video.addEventListener("webkitendfullscreen", () => syncModalAllControls());
  document.addEventListener("fullscreenchange", () => {
    if (activePlayerReelId) syncModalAllControls();
  });
}

function seekModalVideoBy(deltaSec, event = null) {
  if (event) event.stopPropagation();
  if (activePlayerIsPhoto) return;
  const video = document.getElementById("modalVideo");
  if (!video) return;

  const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : null;
  const baseCur = modalSeekTargetTime !== null
    ? modalSeekTargetTime
    : (Number.isFinite(video.currentTime) ? video.currentTime : 0);
  const nextTime = dur !== null
    ? Math.max(0, Math.min(dur, baseCur + deltaSec))
    : Math.max(0, baseCur + deltaSec);

  modalSeekTargetTime = nextTime;
  clearTimeout(modalSeekResetTimer);
  modalSeekResetTimer = setTimeout(() => { modalSeekTargetTime = null; }, 1200);

  // Update scrubber UI immediately so control bar stays locked to tap
  syncModalScrubberProgress(nextTime);
  try {
    if (typeof video.fastSeek === "function" && Math.abs(deltaSec) >= 10 && dur && dur > 180) {
      video.currentTime = nextTime;
    } else {
      video.currentTime = nextTime;
    }
  } catch (_) {}
  showModalSeekFeedback(deltaSec > 0 ? `+${deltaSec}s ⏭` : `⏮ ${deltaSec}s`);
}

function cycleModalPlaybackRate(event = null) {
  if (event) event.stopPropagation();
  if (activePlayerIsPhoto) return;
  const video = document.getElementById("modalVideo");
  if (!video) return;
  const curIdx = MODAL_PLAYBACK_RATES.findIndex((r) => Math.abs(r - (video.playbackRate || 1)) < 0.05);
  const nextRate = MODAL_PLAYBACK_RATES[(curIdx + 1) % MODAL_PLAYBACK_RATES.length];
  video.playbackRate = nextRate;
  syncModalSpeedLabel();
  showModalSeekFeedback(`Speed ${nextRate}x`);
}

function syncModalMuteIcon() {
  const video = document.getElementById("modalVideo");
  const svg = document.getElementById("modalMuteSvg");
  if (!video || !svg) return;
  const mutedNow = Boolean(video.muted || video.volume === 0);
  svg.innerHTML = mutedNow
    ? `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>`
    : `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>`;
}

function toggleModalVideoPlay() {
  if (activePlayerIsPhoto) {
    document.getElementById("modalPhotoImg")?.classList.toggle("is-zoomed");
    return;
  }
  const video = document.getElementById("modalVideo");
  if (!video) return;
  if (video.paused || video.ended) {
    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise.then(() => syncModalPlayOverlay()).catch(() => {
        video.muted = true;
        video.defaultMuted = true;
        video.setAttribute("muted", "");
        syncModalMuteIcon();
        video.play().then(() => syncModalPlayOverlay()).catch(() => syncModalPlayOverlay());
      });
    }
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
  video.defaultMuted = video.muted;
  if (!video.muted && video.volume === 0) video.volume = 1;
  if (video.muted) video.setAttribute("muted", "");
  else video.removeAttribute("muted");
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
  if (typeof video.webkitEnterFullscreen === "function") video.webkitEnterFullscreen();
  else if (typeof video.requestFullscreen === "function") video.requestFullscreen().catch(() => {});
}

function cancelModalPreviewWarmup() {
  clearTimeout(modalPreviewWarmTimer);
  modalPreviewWarmTimer = null;
}

function scheduleModalPreviewWarmup() {
  if (activePlayerIsPhoto || !activePlayerReelId) return;
  const video = document.getElementById("modalVideo");
  const previewVid = document.getElementById("modalScrubberPreviewVid");
  if (!video || !previewVid || video.dataset.closing === "1") return;
  const src = video.dataset.streamSrc || "";
  if (!src || previewVid.dataset.loadedSrc === src || modalPreviewWarmTimer) return;
  // Wait 450ms after main video is ready so metadata warmup never competes with playback startup
  modalPreviewWarmTimer = setTimeout(() => {
    modalPreviewWarmTimer = null;
    if (!activePlayerReelId || activePlayerIsPhoto || video.dataset.closing === "1") return;
    ensureModalPreviewLoaded();
  }, 450);
}

function ensureModalPreviewLoaded() {
  cancelModalPreviewWarmup();
  const video = document.getElementById("modalVideo");
  const previewVid = document.getElementById("modalScrubberPreviewVid");
  if (!video || !previewVid) return;
  const src = video.dataset.streamSrc || "";
  // CRITICAL: Never set poster on preview video — browsers keep painting poster over seeked paused frames!
  previewVid.removeAttribute("poster");
  previewVid.muted = true;
  previewVid.defaultMuted = true;
  previewVid.playsInline = true;
  if (src && previewVid.dataset.loadedSrc !== src) {
    modalPreviewSeeking = false;
    clearTimeout(modalPreviewWatchdogTimer);
    previewVid.preload = "metadata";
    previewVid.dataset.loadedSrc = src;
    previewVid.src = src;
    try { previewVid.load(); } catch (_) {}
  }
}

function unloadPreviewVideo(previewVid, attrName) {
  if (!previewVid) return;
  clearTimeout(modalPreviewThrottleTimer);
  modalPreviewThrottleTimer = null;
  modalPreviewPendingThrottleTime = null;
  clearTimeout(modalPreviewWatchdogTimer);
  clearTimeout(reelsPreviewThrottleTimer);
  reelsPreviewThrottleTimer = null;
  reelsPreviewPendingThrottleTime = null;
  clearTimeout(reelsPreviewWatchdogTimer);
  try { previewVid.pause(); } catch (_) {}
  previewVid.removeAttribute("poster");
  previewVid.removeAttribute("src");
  previewVid.dataset[attrName] = "";
  previewVid.style.opacity = "1";
  try { previewVid.load(); } catch (_) {}
}

// ==================== INTERACTIVE SCENE SCRUBBER ENGINE ====================
function formatScrubTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function queueVideoPreviewSeek(previewVid, targetTime, isModal) {
  if (!previewVid || !Number.isFinite(targetTime)) return;
  const maxDur = Number.isFinite(previewVid.duration) && previewVid.duration > 0 ? previewVid.duration : targetTime;
  // Minimum 0.02s forces iOS/Chrome to decode & paint a real frame even at start of bar
  const minStart = maxDur > 0.5 ? 0.02 : 0;
  const clamped = Math.max(minStart, Math.min(Math.max(minStart, maxDur - 0.05), targetTime));

  if (previewVid.readyState < 1) {
    if (isModal) modalPendingSeekTime = clamped;
    else reelsPendingSeekTime = clamped;
    return;
  }

  // Skip redundant seek if preview is already sitting on this exact frame (avoids dropped seeked event)
  const isSeekingNow = isModal ? modalPreviewSeeking : reelsPreviewSeeking;
  if (!isSeekingNow && previewVid.readyState >= 2 && Math.abs((previewVid.currentTime || 0) - clamped) < 0.04) {
    previewVid.style.opacity = "1";
    return;
  }

  if (isModal) {
    if (modalPreviewSeeking) {
      modalPendingSeekTime = clamped;
      return;
    }
    modalPreviewSeeking = true;
    previewVid.style.opacity = "0.78";
    clearTimeout(modalPreviewWatchdogTimer);
    modalPreviewWatchdogTimer = setTimeout(() => {
      modalPreviewSeeking = false;
      previewVid.style.opacity = "1";
      if (modalPendingSeekTime !== null) {
        const nextT = modalPendingSeekTime;
        modalPendingSeekTime = null;
        queueVideoPreviewSeek(previewVid, nextT, true);
      }
    }, 950);
    try {
      previewVid.currentTime = clamped;
    } catch (_) {
      modalPreviewSeeking = false;
      clearTimeout(modalPreviewWatchdogTimer);
      previewVid.style.opacity = "1";
    }
  } else {
    if (reelsPreviewSeeking) {
      reelsPendingSeekTime = clamped;
      return;
    }
    reelsPreviewSeeking = true;
    previewVid.style.opacity = "0.78";
    clearTimeout(reelsPreviewWatchdogTimer);
    reelsPreviewWatchdogTimer = setTimeout(() => {
      reelsPreviewSeeking = false;
      previewVid.style.opacity = "1";
      if (reelsPendingSeekTime !== null) {
        const nextT = reelsPendingSeekTime;
        reelsPendingSeekTime = null;
        queueVideoPreviewSeek(previewVid, nextT, false);
      }
    }, 950);
    try {
      previewVid.currentTime = clamped;
    } catch (_) {
      reelsPreviewSeeking = false;
      clearTimeout(reelsPreviewWatchdogTimer);
      previewVid.style.opacity = "1";
    }
  }
}

function initScrubberPreviewListeners() {
  [
    ["modalScrubberPreviewVid", true],
    ["reelsScrubberPreviewVid", false],
  ].forEach(([id, isModal]) => {
    const pv = document.getElementById(id);
    if (!pv || pv.dataset.seekBound) return;
    pv.dataset.seekBound = "1";
    pv.removeAttribute("poster");
    const flushPending = () => {
      if (isModal) {
        if (modalPendingSeekTime !== null) {
          const t = modalPendingSeekTime;
          modalPendingSeekTime = null;
          queueVideoPreviewSeek(pv, t, true);
        }
      } else if (reelsPendingSeekTime !== null) {
        const t = reelsPendingSeekTime;
        reelsPendingSeekTime = null;
        queueVideoPreviewSeek(pv, t, false);
      }
    };
    pv.addEventListener("loadedmetadata", flushPending);
    pv.addEventListener("loadeddata", () => {
      pv.style.opacity = "1";
      flushPending();
    });
    pv.addEventListener("seeked", () => {
      if (isModal) {
        modalPreviewSeeking = false;
        clearTimeout(modalPreviewWatchdogTimer);
      } else {
        reelsPreviewSeeking = false;
        clearTimeout(reelsPreviewWatchdogTimer);
      }
      pv.style.opacity = "1";
      flushPending();
    });
    pv.addEventListener("error", () => {
      pv.style.opacity = "1";
      if (isModal) {
        modalPreviewSeeking = false;
        modalPendingSeekTime = null;
        clearTimeout(modalPreviewWatchdogTimer);
      } else {
        reelsPreviewSeeking = false;
        reelsPendingSeekTime = null;
        clearTimeout(reelsPreviewWatchdogTimer);
      }
    });
  });
}

function syncModalScrubberProgress(overrideCur = null) {
  if (isModalScrubbing && overrideCur === null) return;
  if (activePlayerIsPhoto) return;
  const video = document.getElementById("modalVideo");
  const fill = document.getElementById("modalScrubFill");
  const thumb = document.getElementById("modalScrubThumb");
  const curEl = document.getElementById("modalScrubCurTime");
  const durEl = document.getElementById("modalScrubDurTime");
  if (!video || !fill || !thumb) return;
  const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  const rawCur = overrideCur !== null
    ? overrideCur
    : (modalSeekTargetTime !== null ? modalSeekTargetTime : (Number.isFinite(video.currentTime) ? video.currentTime : 0));
  const cur = dur > 0 ? Math.min(dur, Math.max(0, rawCur)) : Math.max(0, rawCur);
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

  // Leading + trailing throttle (80ms) so preview image updates LIVE while sliding across timeline
  const requestThrottledPreviewSeek = (previewVid, targetTime) => {
    if (!previewVid || !Number.isFinite(targetTime)) return;
    ensureModalPreviewLoaded();
    modalPreviewPendingThrottleTime = targetTime;
    const now = Date.now();
    const elapsed = now - modalLastPreviewSeekAt;

    if (elapsed >= 80 && !modalPreviewThrottleTimer) {
      modalLastPreviewSeekAt = now;
      const runTime = modalPreviewPendingThrottleTime;
      modalPreviewPendingThrottleTime = null;
      queueVideoPreviewSeek(previewVid, runTime, true);
      return;
    }

    if (!modalPreviewThrottleTimer) {
      const waitMs = Math.max(20, 80 - elapsed);
      modalPreviewThrottleTimer = setTimeout(() => {
        modalPreviewThrottleTimer = null;
        if (modalPreviewPendingThrottleTime === null) return;
        modalLastPreviewSeekAt = Date.now();
        const runTime = modalPreviewPendingThrottleTime;
        modalPreviewPendingThrottleTime = null;
        queueVideoPreviewSeek(previewVid, runTime, true);
      }, waitMs);
    }
  };

  const positionPopup = (popup, clientX, targetTime) => {
    const timeBadge = document.getElementById("modalScrubberTimeBadge");
    const previewVid = document.getElementById("modalScrubberPreviewVid");
    if (timeBadge) timeBadge.textContent = formatScrubTime(targetTime);
    if (!popup) return;
    // Unhide BEFORE measuring so offsetWidth & parentElement rect are exact (no jump on first frame)
    popup.classList.remove("hidden");
    const parentEl = popup.offsetParent || popup.parentElement || track;
    const parentRect = parentEl.getBoundingClientRect();
    const popupW = popup.offsetWidth || (activePlayerIsAdultFull ? 152 : 92);
    const halfW = popupW / 2 + 4;
    const rawX = clientX - parentRect.left;
    const clampedPx = Math.min(Math.max(halfW, rawX), Math.max(halfW, parentRect.width - halfW));
    popup.style.left = `${clampedPx}px`;
    requestThrottledPreviewSeek(previewVid, targetTime);
  };

  const updateFromClientX = (clientX, commitJump = false, hoverOnly = false) => {
    if (activePlayerIsPhoto) return;
    const video = document.getElementById("modalVideo");
    const popup = document.getElementById("modalScrubberPopup");
    const fill = document.getElementById("modalScrubFill");
    const thumb = document.getElementById("modalScrubThumb");
    const curEl = document.getElementById("modalScrubCurTime");
    if (!video) return;

    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    const pct = ratio * 100;
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
    const targetTime = dur * ratio;

    if (!hoverOnly) {
      if (fill) fill.style.width = `${pct}%`;
      if (thumb) {
        thumb.style.left = `${pct}%`;
        thumb.style.transform = "translate(-50%, -50%) scale(1.28)";
      }
      if (curEl) curEl.textContent = formatScrubTime(targetTime);
    }
    if (!commitJump && dur > 0) {
      positionPopup(popup, clientX, targetTime);
    }
    if (commitJump && dur > 0) {
      modalSeekTargetTime = targetTime;
      clearTimeout(modalSeekResetTimer);
      modalSeekResetTimer = setTimeout(() => { modalSeekTargetTime = null; }, 1200);
      try { video.currentTime = targetTime; } catch (_) {}
      syncModalScrubberProgress(targetTime);
    }
  };

  const endScrub = (clientX) => {
    if (!isModalScrubbing) return;
    clearTimeout(modalPreviewThrottleTimer);
    modalPreviewThrottleTimer = null;
    modalPreviewPendingThrottleTime = null;
    updateFromClientX(clientX, true, false);
    isModalScrubbing = false;
    document.getElementById("modalScrubberPopup")?.classList.add("hidden");
    const thumb = document.getElementById("modalScrubThumb");
    if (thumb) thumb.style.transform = "translate(-50%, -50%) scale(1)";
  };

  track.addEventListener("touchstart", (e) => {
    if (activePlayerIsPhoto || !e.touches.length) return;
    e.stopPropagation();
    isModalScrubbing = true;
    ensureModalPreviewLoaded();
    updateFromClientX(e.touches[0].clientX, false, false);
  }, { passive: true });
  track.addEventListener("touchmove", (e) => {
    if (!isModalScrubbing || !e.touches.length) return;
    e.stopPropagation();
    updateFromClientX(e.touches[0].clientX, false, false);
  }, { passive: true });
  track.addEventListener("touchend", (e) => {
    if (!isModalScrubbing) return;
    e.stopPropagation();
    endScrub(e.changedTouches?.[0]?.clientX ?? 0);
  }, { passive: true });
  track.addEventListener("touchcancel", () => {
    isModalScrubbing = false;
    clearTimeout(modalPreviewThrottleTimer);
    modalPreviewThrottleTimer = null;
    modalPreviewPendingThrottleTime = null;
    document.getElementById("modalScrubberPopup")?.classList.add("hidden");
  }, { passive: true });

  // Desktop hover preview along timeline bar (live leading+trailing throttle)
  track.addEventListener("mouseenter", (e) => {
    if (activePlayerIsPhoto || isModalScrubbing) return;
    ensureModalPreviewLoaded();
    updateFromClientX(e.clientX, false, true);
  });
  track.addEventListener("mousemove", (e) => {
    if (activePlayerIsPhoto || isModalScrubbing) return;
    updateFromClientX(e.clientX, false, true);
  });
  track.addEventListener("mouseleave", () => {
    if (isModalScrubbing) return;
    clearTimeout(modalPreviewThrottleTimer);
    modalPreviewThrottleTimer = null;
    modalPreviewPendingThrottleTime = null;
    document.getElementById("modalScrubberPopup")?.classList.add("hidden");
  });

  track.addEventListener("mousedown", (e) => {
    if (activePlayerIsPhoto) return;
    e.preventDefault();
    e.stopPropagation();
    isModalScrubbing = true;
    ensureModalPreviewLoaded();
    updateFromClientX(e.clientX, false, false);
    const onMove = (mv) => { if (isModalScrubbing) updateFromClientX(mv.clientX, false, false); };
    const onUp = (up) => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      endScrub(up.clientX);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  });

  // Keyboard shortcuts when Player Modal is open (PC)
  if (!window.__rgModalKeyBound) {
    window.__rgModalKeyBound = true;
    window.addEventListener("keydown", (e) => {
      if (!activePlayerReelId || activePlayerIsPhoto) return;
      const modal = document.getElementById("playerModal");
      if (!modal || modal.classList.contains("hidden")) return;
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        seekModalVideoBy(-10);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seekModalVideoBy(10);
      } else if (e.key === " ") {
        e.preventDefault();
        toggleModalVideoPlay();
      }
    });
  }
}

function requestThrottledReelsPreviewSeek(previewVid, targetTime) {
  if (!previewVid || !Number.isFinite(targetTime)) return;
  reelsPreviewPendingThrottleTime = targetTime;
  const now = Date.now();
  const elapsed = now - reelsLastPreviewSeekAt;

  if (elapsed >= 80 && !reelsPreviewThrottleTimer) {
    reelsLastPreviewSeekAt = now;
    const runTime = reelsPreviewPendingThrottleTime;
    reelsPreviewPendingThrottleTime = null;
    queueVideoPreviewSeek(previewVid, runTime, false);
    return;
  }

  if (!reelsPreviewThrottleTimer) {
    const waitMs = Math.max(20, 80 - elapsed);
    reelsPreviewThrottleTimer = setTimeout(() => {
      reelsPreviewThrottleTimer = null;
      if (reelsPreviewPendingThrottleTime === null) return;
      reelsLastPreviewSeekAt = Date.now();
      const runTime = reelsPreviewPendingThrottleTime;
      reelsPreviewPendingThrottleTime = null;
      queueVideoPreviewSeek(previewVid, runTime, false);
    }, waitMs);
  }
}

function handleReelsScrubStart(event, idx) {
  event.stopPropagation();
  const video = getSlideVideo(idx);
  if (!video || !video.getAttribute("src")) return;
  initScrubberPreviewListeners();
  const previewVid = document.getElementById("reelsScrubberPreviewVid");

  isReelsScrubbing = true;
  activeReelsScrubIdx = idx;
  const streamSrc = video.currentSrc || video.src || "";
  if (previewVid && streamSrc && previewVid.dataset.activeSrc !== streamSrc) {
    previewVid.removeAttribute("poster");
    previewVid.preload = "metadata";
    previewVid.dataset.activeSrc = streamSrc;
    previewVid.src = streamSrc;
    try { previewVid.load(); } catch (_) {}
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
  clearTimeout(reelsPreviewThrottleTimer);
  reelsPreviewThrottleTimer = null;
  reelsPreviewPendingThrottleTime = null;
  const clientX = event.changedTouches?.[0]?.clientX ?? event.clientX;
  if (typeof clientX === "number" && !Number.isNaN(clientX)) {
    updateReelsScrubPosition(clientX, idx, true);
  }
  isReelsScrubbing = false;
  activeReelsScrubIdx = null;
  reelsPreviewSeeking = false;
  reelsPendingSeekTime = null;
  clearTimeout(reelsPreviewWatchdogTimer);
  document.getElementById("reelsScrubberPopup")?.classList.add("hidden");
  document.getElementById(`reelProgWrap_${idx}`)?.classList.remove("h-2");
}

function updateReelsScrubPosition(clientX, idx, commitJump = false) {
  const track = document.getElementById(`reelScrubTrack_${idx}`);
  const video = getSlideVideo(idx);
  const bar = document.getElementById(`reelProgBar_${idx}`);
  const barWrap = document.getElementById(`reelProgWrap_${idx}`);
  const popup = document.getElementById("reelsScrubberPopup");
  const previewVid = document.getElementById("reelsScrubberPreviewVid");
  const timeBadge = document.getElementById("reelsScrubberTimeBadge");
  if (!track || !video) return;

  const rect = track.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
  const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
  const targetTime = dur * ratio;

  if (bar) bar.style.width = `${ratio * 100}%`;
  if (barWrap) barWrap.classList.add("h-2");
  if (timeBadge) {
    timeBadge.textContent = dur > 0 ? `${formatScrubTime(targetTime)} / ${formatScrubTime(dur)}` : formatScrubTime(targetTime);
  }
  if (!commitJump && popup && dur > 0) {
    popup.classList.remove("hidden");
    const appRect = document.getElementById("tabReels").getBoundingClientRect();
    const halfW = (popup.offsetWidth || 88) / 2 + 6;
    const rawX = clientX - appRect.left;
    popup.style.left = `${Math.min(appRect.width - halfW, Math.max(halfW, rawX))}px`;
    requestThrottledReelsPreviewSeek(previewVid, targetTime);
  }
  if (commitJump && dur > 0) {
    try { video.currentTime = targetTime; } catch (_) {}
  }
}

// ==================== 1-TAP CLIPBOARD LINK DETECT ====================
function extractSupportedMediaUrl(rawText) {
  const match = String(rawText || "").match(/https?:\/\/[^\s"'<>]+/i);
  if (!match) return "";
  const candidate = match[0].trim();
  return /(instagram\.com|instagr\.am|youtube\.com|youtu\.be|tiktok\.com|vm\.tiktok\.com|facebook\.com|fb\.watch|fb\.com|pornhub\.(?:com|org|net)|pornhubpremium\.com)/i.test(candidate)
    ? candidate
    : "";
}

function formatShortUrlPreview(url) {
  return String(url || "").replace(/^https?:\/\/(www\.)?/i, "").split("?")[0];
}

function autoSelectAdultIfPornhub(url) {
  const select = document.getElementById("reelCategorySelect");
  if (!select) return;
  if (isPornhubUrl(url)) {
    if (isAdultFullCategoryName(select.value)) return;
    syncCategorySelectOptions(ADULT_CATEGORY);
    if (lastAutoAdultUrl !== url) {
      lastAutoAdultUrl = url;
      showToast("Pornhub link → Category set to Adult (18+)");
    }
  }
}

function handleAddUrlInput() {
  clearDuplicateWarning();
  const val = (document.getElementById("reelUrlInput")?.value || "").trim();
  autoSelectAdultIfPornhub(val);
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
  if (detectedClipboardUrl) dismissedClipboardUrl = detectedClipboardUrl;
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
  autoSelectAdultIfPornhub(targetUrl);
  hideModalClipboardBanner();
  const existingMatch = findDuplicateReel(targetUrl);
  if (existingMatch) showToast(`Note: Already in ${existingMatch.category || "General"}`);
}

function applyDetectedClipboardUrl() {
  if (!detectedClipboardUrl) return;
  const input = document.getElementById("reelUrlInput");
  if (input) { input.value = detectedClipboardUrl; input.focus(); }
  autoSelectAdultIfPornhub(detectedClipboardUrl);
  dismissedClipboardUrl = detectedClipboardUrl;
  hideModalClipboardBanner();
  hideFloatingClipboardPill();
  clearDuplicateWarning();
  showToast("Link pasted!");
}

async function pasteFromClipboardManual() {
  if (!navigator.clipboard?.readText) return showToast("Clipboard access supported nahi hai");
  try {
    const text = await navigator.clipboard.readText();
    const urlMatch = String(text || "").match(/https?:\/\/[^\s"'<>]+/i);
    const pastedUrl = urlMatch ? urlMatch[0].trim() : "";
    if (!pastedUrl) return showToast("Clipboard mein koi link nahi mila");
    const input = document.getElementById("reelUrlInput");
    if (input) { input.value = pastedUrl; input.focus(); }
    autoSelectAdultIfPornhub(pastedUrl);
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
    const mediaUrl = extractSupportedMediaUrl(await navigator.clipboard.readText());
    if (!mediaUrl) return;
    const addModalOpen = !document.getElementById("addReelModal")?.classList.contains("hidden");
    if (context === "modal" || addModalOpen) {
      const currentVal = (document.getElementById("reelUrlInput")?.value || "").trim();
      if (currentVal !== mediaUrl) showModalClipboardBanner(mediaUrl);
      return;
    }
    if (rgJobState.active) return;
    if (mediaUrl === dismissedClipboardUrl || findDuplicateReel(mediaUrl)) return;
    showFloatingClipboardPill(mediaUrl);
  } catch (_) {}
}

// ==================== AI FACE RECOGNITION ENGINE (SCOPED) ====================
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
      try { localStorage.setItem(FACE_CACHE_STORAGE_KEY, JSON.stringify(faceCache)); } catch (__) {}
    }
  }
}

function faceDistance(descA, descB) {
  if (!descA || !descB || descA.length !== descB.length) return 999;
  let sum = 0;
  for (let i = 0; i < descA.length; i++) {
    const d = descA[i] - descB[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

function getSavedNameForDescriptor(descriptor) {
  let bestName = "";
  let bestDist = FACE_MATCH_THRESHOLD;
  for (const p of faceCache.namedPeople) {
    const d = faceDistance(descriptor, p.descriptor);
    if (d < bestDist) { bestDist = d; bestName = p.name; }
  }
  return bestName;
}

function getMatchingReelsForDescriptor(targetDescriptor, isAdultScope = false) {
  if (!targetDescriptor) return [];
  const pool = getScopedPool(isAdultScope);
  const matches = [];
  for (const reel of pool) {
    const entry = faceCache.reels[String(reel.id)];
    if (!entry || !Array.isArray(entry.faces) || !entry.faces.length) continue;
    let bestDist = 999;
    for (const f of entry.faces) {
      const d = faceDistance(targetDescriptor, f.descriptor);
      if (d < bestDist) bestDist = d;
    }
    if (bestDist < FACE_MATCH_THRESHOLD) matches.push({ reel, distance: bestDist });
  }
  matches.sort((a, b) => a.distance - b.distance);
  return matches.map((m) => m.reel);
}

function buildUniqueKnownFacesList(pool = null) {
  const sourcePool = Array.isArray(pool) ? pool : getNormalReels();
  const clusters = [];
  for (const reel of sourcePool) {
    const entry = faceCache.reels[String(reel.id)];
    if (!entry || !Array.isArray(entry.faces)) continue;
    for (const f of entry.faces) {
      if (!f.descriptor) continue;
      let found = clusters.find((c) => faceDistance(f.descriptor, c.descriptor) < FACE_MATCH_THRESHOLD);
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
    isAdultScope: sourcePool.length > 0 && sourcePool.every((r) => isAdultItem(r)),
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
  for (const p of faceCache.namedPeople) {
    if (faceDistance(faceObj.descriptor, p.descriptor) < FACE_MATCH_THRESHOLD) {
      p.name = cleanName;
      updated = true;
      break;
    }
  }
  if (!updated && cleanName) faceCache.namedPeople.push({ name: cleanName, descriptor: faceObj.descriptor });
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
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); resolve(null); };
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
    const side = Math.min(sw, sh);
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 96;
    canvas.getContext("2d").drawImage(img, sx + (sw - side) / 2, sy + (sh - side) / 2, side, side, 0, 0, 96, 96);
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch (_) {
    return "";
  }
}

async function extractFacesForReel(reel) {
  if (!reel || !reel.id) return [];
  const reelKey = String(reel.id);
  const thumbUrl = getMediaThumbUrl(reel);
  const cached = faceCache.reels[reelKey];
  if (cached && cached.thumb === thumbUrl && Array.isArray(cached.faces)) return cached.faces;
  if (!thumbUrl) {
    faceCache.reels[reelKey] = { thumb: "", faces: [] };
    return [];
  }
  if (!(await ensureFaceApiReady())) return [];
  const img = await loadCorsImage(thumbUrl);
  if (!img || !img.naturalWidth) {
    faceCache.reels[reelKey] = { thumb: thumbUrl, faces: [] };
    saveFaceCache();
    return [];
  }
  try {
    const detections = await window.faceapi
      .detectAllFaces(img, new window.faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.42 }))
      .withFaceLandmarks(true)
      .withFaceDescriptors();
    detections.sort((a, b) => b.detection.box.width * b.detection.box.height - a.detection.box.width * a.detection.box.height);
    const faces = detections.slice(0, 4).map((det) => ({
      descriptor: Array.from(det.descriptor).map((v) => Math.round(v * 10000) / 10000),
      avatar: cropFaceCircleAvatar(img, det.detection.box),
    }));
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
    if (swipeBtn) { swipeBtn.classList.add("hidden"); swipeBtn.classList.remove("flex"); }
    return;
  }
  if (swipeBtn) {
    const total = 1 + (currentDetectedFaces[selectedFaceIndex]?.matches?.length || 0);
    swipeBtn.innerHTML = `<span>▶</span><span>Swipe Face (${total})</span>`;
    swipeBtn.classList.remove("hidden");
    swipeBtn.classList.add("flex");
  }
  strip.classList.remove("hidden");
  strip.innerHTML = currentDetectedFaces
    .map((faceObj, idx) => {
      const active = idx === selectedFaceIndex;
      const label = getSavedNameForDescriptor(faceObj.descriptor) || `Person ${idx + 1}`;
      const count = faceObj.matches?.length || 0;
      return `
        <div class="flex shrink-0 flex-col items-center gap-1">
          <button type="button" onclick="selectDetectedFace(${idx})" class="relative flex flex-col items-center cursor-pointer active:scale-95 transition">
            <div class="${active ? "spatial-ring shadow-md shadow-rose-500/30" : "bg-white/20"} h-[52px] w-[52px] rounded-full p-[2px] transition">
              <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-[#12131c] bg-white/10">
                ${faceObj.avatar ? `<img src="${escapeAttr(faceObj.avatar)}" alt="${escapeAttr(label)}" class="h-full w-full object-cover" />` : `<span class="text-xs font-bold text-white">P${idx + 1}</span>`}
              </div>
            </div>
            <span class="absolute -bottom-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/25 ${active ? "bg-rose-500 text-white" : "bg-[#1e2030] text-white"} px-1 text-[9px] font-extrabold shadow">${count}</span>
          </button>
          <button type="button" onclick="promptNameForActiveFace(${idx})" title="Tap to name this person" class="max-w-[74px] truncate rounded-full px-2 py-0.5 text-[10px] ${active ? "border border-white/25 bg-white/15 font-bold text-white" : "font-medium text-white/55"} hover:border-rose-400 cursor-pointer">${escapeHtml(label)}</button>
        </div>`;
    })
    .join("");
}

function buildMatchedGridTile(reel, matchPct = null) {
  const thumb = getMediaThumbUrl(reel);
  const fallback = getPhotoFallbackUrl(reel);
  const title = getCleanTitle(reel);
  const creator = (reel.ig_username || "").replace(/^@/, "");
  const isPhoto = isPhotoItem(reel);
  const isAdult = isAdultItem(reel);
  return `
    <button type="button" onclick="openPlayer('${escapeAttr(reel.id)}')" class="group relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-white/15 bg-white/5 cursor-pointer shadow-md">
      ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" onerror="handleImgFallback(this, '${escapeAttr(fallback)}')" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />` : ""}
      <div class="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/80 to-transparent"></div>
      ${matchPct !== null
        ? `<span class="absolute left-1.5 top-1.5 rounded-full bg-rose-500/90 px-1.5 py-0.5 text-[9px] font-extrabold text-white backdrop-blur-md">${matchPct}%</span>`
        : isAdult
          ? `<span class="spatial-adult-badge absolute left-1.5 top-1.5">18+</span>`
          : `<span class="absolute right-1.5 top-1.5 rounded-full border border-white/20 bg-black/50 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">${isPhoto ? "▣" : "▶"}</span>`}
      ${creator ? `<span class="absolute bottom-1.5 left-1.5 right-1.5 truncate text-left text-[9px] font-semibold text-white/95">@${escapeHtml(creator)}</span>` : ""}
    </button>`;
}

function renderFaceMatchedReelsGrid() {
  const listEl = document.getElementById("similarReelsList");
  const titleEl = document.getElementById("faceSectionTitle");
  if (!listEl) return;
  const currentReel = allReels.find((r) => String(r.id) === String(activePlayerReelId));
  if (!currentReel) return;

  const isAdultScope = isAdultItem(currentReel);
  const isAdultFullScope = isAdultFullItem(currentReel);
  const scopedPool = getScopedPool(isAdultScope, isAdultFullScope);

  const activeFace = currentDetectedFaces[selectedFaceIndex];
  if (activeFace) {
    const savedName = getSavedNameForDescriptor(activeFace.descriptor);
    titleEl.textContent = savedName
      ? `More of ${savedName} (${activeFace.matches.length})`
      : `Matching Face (${activeFace.matches.length})`;
    if (activeFace.matches.length > 0) {
      listEl.innerHTML = activeFace.matches.map((m) => buildMatchedGridTile(m.reel, m.matchPct)).join("");
      return;
    }
  }
  if (!currentDetectedFaces.length) {
    titleEl.textContent = isAdultFullScope
      ? "More in 18+ Adult Full"
      : (isAdultScope ? "More in 18+ Vault" : "Similar Posts");
  }
  const currentCat = (currentReel.category || "General").toLowerCase();
  const fallback = scopedPool
    .filter((r) => String(r.id) !== String(currentReel.id))
    .sort((a, b) => Number((b.category || "").toLowerCase() === currentCat) - Number((a.category || "").toLowerCase() === currentCat))
    .slice(0, 6);
  listEl.innerHTML = fallback.length
    ? fallback.map((r) => buildMatchedGridTile(r, null)).join("")
    : `<div class="col-span-3 py-4 text-center text-[11px] text-white/45">${isAdultFullScope ? "18+ Adult Full mein aur videos nahi hain." : (isAdultScope ? "18+ Vault mein aur videos nahi hain." : "Abhi is face ki aur posts saved nahi hain.")}</div>`;
}

function renderCachedFaceSuggestionsOnly(currentReel) {
  const badgeEl = document.getElementById("faceScanBadge");
  const isAdultScope = isAdultItem(currentReel);
  const isAdultFullScope = isAdultFullItem(currentReel);
  currentDetectedFaces = [];
  selectedFaceIndex = 0;

  const cachedEntry = faceCache.reels[String(currentReel.id)];
  const cachedFaces = Array.isArray(cachedEntry?.faces) ? cachedEntry.faces : [];
  if (cachedFaces.length) {
    const otherReels = getScopedPool(isAdultScope, isAdultFullScope).filter((r) => String(r.id) !== String(currentReel.id));
    currentDetectedFaces = cachedFaces.map((f) => {
      const matches = [];
      for (const cand of otherReels) {
        const cEntry = faceCache.reels[String(cand.id)];
        if (!cEntry || !Array.isArray(cEntry.faces) || !cEntry.faces.length) continue;
        let bestDist = 999;
        for (const cf of cEntry.faces) {
          const d = faceDistance(f.descriptor, cf.descriptor);
          if (d < bestDist) bestDist = d;
        }
        if (bestDist < FACE_MATCH_THRESHOLD) {
          matches.push({
            reel: cand,
            distance: bestDist,
            matchPct: Math.min(99, Math.max(70, Math.round((1 - bestDist / 1.1) * 100))),
          });
        }
      }
      matches.sort((a, b) => a.distance - b.distance);
      return { descriptor: f.descriptor, avatar: f.avatar, matches };
    });
  }

  renderDetectedFacesStrip();
  renderFaceMatchedReelsGrid();

  // Make Face Scan on-demand while playing videos so TensorFlow never causes video lag
  if (badgeEl) {
    badgeEl.textContent = "Scan Faces";
    badgeEl.classList.remove("hidden");
    badgeEl.style.cursor = "pointer";
    badgeEl.onclick = (e) => {
      e.stopPropagation();
      const target = allReels.find((r) => String(r.id) === String(activePlayerReelId));
      if (target) runApplePhotosFaceSuggestions(target, true);
    };
  }
}

async function runApplePhotosFaceSuggestions(currentReel, manualTrigger = false) {
  // For videos opened automatically, use zero-CPU cached matches only so playback never lags (even offline)
  if (!manualTrigger && !isPhotoItem(currentReel)) {
    renderCachedFaceSuggestionsOnly(currentReel);
    return;
  }

  const token = ++activeFaceScanToken;
  const badgeEl = document.getElementById("faceScanBadge");
  const titleEl = document.getElementById("faceSectionTitle");
  const isAdultScope = isAdultItem(currentReel);
  const isAdultFullScope = isAdultFullItem(currentReel);
  currentDetectedFaces = [];
  selectedFaceIndex = 0;
  renderDetectedFacesStrip();
  if (badgeEl) {
    badgeEl.onclick = null;
    badgeEl.style.cursor = "default";
    badgeEl.textContent = "Detecting face...";
    badgeEl.classList.remove("hidden");
  }

  const primaryFaces = await extractFacesForReel(currentReel);
  if (token !== activeFaceScanToken) return;
  if (!primaryFaces.length) {
    if (badgeEl) badgeEl.classList.add("hidden");
    titleEl.textContent = isAdultFullScope ? "More in 18+ Adult Full" : (isAdultScope ? "More in 18+ Vault" : "Similar Posts");
    renderFaceMatchedReelsGrid();
    return;
  }

  currentDetectedFaces = primaryFaces.map((f) => ({ descriptor: f.descriptor, avatar: f.avatar, matches: [] }));
  renderDetectedFacesStrip();
  renderFaceMatchedReelsGrid();

  const otherReels = getScopedPool(isAdultScope, isAdultFullScope).filter((r) => String(r.id) !== String(currentReel.id));
  let scanned = 0;
  for (const candidate of otherReels) {
    if (token !== activeFaceScanToken) return;
    scanned += 1;
    if (badgeEl) badgeEl.textContent = `Scanning ${scanned}/${otherReels.length}`;
    const candFaces = await extractFacesForReel(candidate);
    if (token !== activeFaceScanToken) return;
    let updated = false;
    for (const pFace of currentDetectedFaces) {
      let bestDist = 999;
      for (const cFace of candFaces) {
        const d = faceDistance(pFace.descriptor, cFace.descriptor);
        if (d < bestDist) bestDist = d;
      }
      if (bestDist < FACE_MATCH_THRESHOLD) {
        pFace.matches.push({
          reel: candidate,
          distance: bestDist,
          matchPct: Math.min(99, Math.max(70, Math.round((1 - bestDist / 1.1) * 100))),
        });
        pFace.matches.sort((a, b) => a.distance - b.distance);
        updated = true;
      }
    }
    if (updated) { renderDetectedFacesStrip(); renderFaceMatchedReelsGrid(); }
    await new Promise((r) => setTimeout(r, 40));
  }
  if (token === activeFaceScanToken && badgeEl) {
    badgeEl.classList.add("hidden");
    renderDetectedFacesStrip();
    renderFaceMatchedReelsGrid();
    if (activeTab === "home") renderHomeFeed();
  }
}

// ==================== FULL-SCREEN SWIPE CONTROLLERS (NORMAL & 18+ VAULT) ====================
function openCategorySwipeMode(categoryName, startReelId = null, mediaType = "all") {
  const cat = String(categoryName || "").trim();
  const isAdult = isAdultCategoryName(cat);
  const normMedia = normalizeMediaType(mediaType);

  if (isAdult) {
    reelsFeedFilter = {
      scope: "adult",
      type: "all",
      value: ADULT_CATEGORY,
      label: "18+ Adult",
      mediaType: "all",
      avatar: "",
      descriptor: null,
      reelIds: null,
      startReelId,
    };
    if (activeTab === "adult") renderReelsTab();
    else switchTab("adult");
    return;
  }

  reelsFeedFilter = !cat || cat.toLowerCase() === "all"
    ? { scope: "normal", type: "all", value: "", label: "All", mediaType: normMedia, avatar: "", descriptor: null, reelIds: null, startReelId }
    : { scope: "normal", type: "category", value: cat, label: cat, mediaType: normMedia, avatar: "", descriptor: null, reelIds: null, startReelId };
  if (activeTab === "reels") renderReelsTab();
  else switchTab("reels");
}

function openCreatorSwipeMode(creatorHandle, startReelId = null, scope = "normal") {
  const handle = String(creatorHandle || "").trim();
  if (!handle) return;
  const targetScope = scope === "adult" ? "adult" : "normal";
  reelsFeedFilter = {
    scope: targetScope,
    type: "creator",
    value: handle,
    label: handle.replace(/^@/, ""),
    mediaType: "all",
    avatar: "",
    descriptor: null,
    reelIds: null,
    startReelId,
  };
  const targetTab = targetScope === "adult" ? "adult" : "reels";
  if (activeTab === targetTab) renderReelsTab();
  else switchTab(targetTab);
}

function openFaceSwipeMode(faceIdx = selectedFaceIndex) {
  const activeFace = currentDetectedFaces[faceIdx];
  const currentReel = allReels.find((r) => String(r.id) === String(activePlayerReelId));
  if (!activeFace) return;
  const isAdultScope = currentReel ? isAdultItem(currentReel) : activePlayerIsAdult;
  const matchedList = [];
  const seen = new Set();
  if (currentReel) { matchedList.push(currentReel); seen.add(String(currentReel.id)); }
  for (const m of activeFace.matches || []) {
    if (m.reel && !seen.has(String(m.reel.id))) { matchedList.push(m.reel); seen.add(String(m.reel.id)); }
  }
  const label = getSavedNameForDescriptor(activeFace.descriptor) || `Person ${faceIdx + 1}`;
  const targetScope = isAdultScope ? "adult" : "normal";
  reelsFeedFilter = {
    scope: targetScope,
    type: "face",
    value: label,
    label,
    mediaType: "all",
    avatar: activeFace.avatar || "",
    descriptor: activeFace.descriptor,
    reelIds: matchedList.map((r) => String(r.id)),
    startReelId: currentReel ? String(currentReel.id) : null,
  };
  closePlayer(false);
  switchTab(targetScope === "adult" ? "adult" : "reels");
}

function openKnownFaceSwipeByIndex(knownIdx) {
  const faceItem = knownSwipeFacesList[knownIdx];
  if (!faceItem) return;
  const isAdultScope = Boolean(faceItem.isAdultScope) || activeTab === "adult";
  const freshMatches = getMatchingReelsForDescriptor(faceItem.descriptor, isAdultScope);
  const target = freshMatches.length ? freshMatches : faceItem.reels;
  const targetScope = isAdultScope ? "adult" : "normal";
  reelsFeedFilter = {
    scope: targetScope,
    type: "face",
    value: faceItem.label,
    label: faceItem.label,
    mediaType: "all",
    avatar: faceItem.avatar || "",
    descriptor: faceItem.descriptor,
    reelIds: target.map((r) => String(r.id)),
    startReelId: null,
  };
  const targetTab = targetScope === "adult" ? "adult" : "reels";
  if (activeTab === targetTab) renderReelsTab();
  else switchTab(targetTab);
}

function resetReelsSwipeFilter() {
  const keepAdult = activeTab === "adult" || reelsFeedFilter.scope === "adult";
  reelsFeedFilter = {
    scope: keepAdult ? "adult" : "normal",
    type: "all",
    value: "",
    label: keepAdult ? "18+ Adult" : "All",
    mediaType: "all",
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
  const rId = String(reel.id);
  const isAdultFull = isAdultFullItem(reel);
  const isAdult = isAdultItem(reel);
  closePlayer(false);
  if (isAdultFull) {
    profileSubTab = "adult";
    profileAdultMode = "full";
    switchTab("profile");
  } else if (isAdult) {
    reelsFeedFilter = {
      scope: "adult",
      type: "all",
      value: ADULT_CATEGORY,
      label: "18+ Adult",
      mediaType: "all",
      avatar: "",
      descriptor: null,
      reelIds: null,
      startReelId: rId,
    };
    switchTab("adult");
  } else {
    openCategorySwipeMode(reel.category || "General", rId, "all");
  }
}

function openReelsTabFromDock() {
  if (selectedCategory && selectedCategory.toLowerCase() !== "all") {
    openCategorySwipeMode(selectedCategory, null, selectedMediaType);
    return;
  }
  if (selectedCreator) {
    openCreatorSwipeMode(selectedCreator, null, "normal");
    return;
  }
  reelsFeedFilter = {
    scope: "normal",
    type: "all",
    value: "",
    label: "All",
    mediaType: selectedMediaType,
    avatar: "",
    descriptor: null,
    reelIds: null,
    startReelId: null,
  };
  switchTab("reels");
}

function openAdultTabFromDock(startReelId = null) {
  reelsFeedFilter = {
    scope: "adult",
    type: "all",
    value: ADULT_CATEGORY,
    label: "18+ Adult",
    mediaType: "all",
    avatar: "",
    descriptor: null,
    reelIds: null,
    startReelId,
  };
  if (activeTab === "adult") renderReelsTab();
  else switchTab("adult");
}

function getFilteredReelsForSwipe() {
  const isAdultScope = reelsFeedFilter.scope === "adult" || activeTab === "adult";
  let list = getScopedPool(isAdultScope);

  if (reelsFeedFilter.type === "category" && reelsFeedFilter.value && !isAdultScope) {
    list = list.filter((r) => (r.category || "General").trim().toLowerCase() === reelsFeedFilter.value.toLowerCase());
  } else if (reelsFeedFilter.type === "creator" && reelsFeedFilter.value) {
    list = list.filter((r) => (r.ig_username || "@reelgram_creator").trim().toLowerCase() === reelsFeedFilter.value.toLowerCase());
  } else if (reelsFeedFilter.type === "face" && Array.isArray(reelsFeedFilter.reelIds)) {
    const idSet = new Set(reelsFeedFilter.reelIds.map(String));
    list = list.filter((r) => idSet.has(String(r.id)));
  }
  if (!isAdultScope && reelsFeedFilter.mediaType && reelsFeedFilter.mediaType !== "all") {
    list = list.filter((r) => matchesMediaType(r, reelsFeedFilter.mediaType));
  }
  return list;
}

function renderReelsQuickFilterStrip() {
  const strip = document.getElementById("reelsQuickFilterStrip");
  const modeBadge = document.getElementById("reelsActiveModeBadge");
  const resetBtn = document.getElementById("reelsResetFilterBtn");
  if (!strip) return;

  const isAdultScope = reelsFeedFilter.scope === "adult" || activeTab === "adult";
  const scopedPool = getScopedPool(isAdultScope);
  const filteredCount = getFilteredReelsForSwipe().length;
  const mediaSuffix = !isAdultScope
    ? (reelsFeedFilter.mediaType === "photo" ? " • Photos" : reelsFeedFilter.mediaType === "video" ? " • Reels" : "")
    : "";
  const isFiltered = reelsFeedFilter.type !== "all" || (!isAdultScope && reelsFeedFilter.mediaType !== "all");

  if (modeBadge) {
    if (isAdultScope) {
      if (reelsFeedFilter.type === "face") modeBadge.textContent = `18+ • ${reelsFeedFilter.label} (${filteredCount})`;
      else if (reelsFeedFilter.type === "creator") modeBadge.textContent = `18+ • @${reelsFeedFilter.label} (${filteredCount})`;
      else modeBadge.textContent = `18+ Adult (${filteredCount})`;
      modeBadge.style.borderColor = "rgba(248,113,113,0.45)";
      modeBadge.style.color = "#fecaca";
    } else {
      if (reelsFeedFilter.type === "face") modeBadge.textContent = `Face: ${reelsFeedFilter.label} (${filteredCount})`;
      else if (reelsFeedFilter.type === "category") modeBadge.textContent = `${reelsFeedFilter.label}${mediaSuffix} (${filteredCount})`;
      else if (reelsFeedFilter.type === "creator") modeBadge.textContent = `@${reelsFeedFilter.label} (${filteredCount})`;
      else modeBadge.textContent = `All${mediaSuffix} (${filteredCount})`;
      modeBadge.style.borderColor = "";
      modeBadge.style.color = "";
    }
  }
  if (resetBtn) {
    resetBtn.classList.toggle("hidden", !isFiltered);
    resetBtn.textContent = isAdultScope ? "✕ All 18+" : "✕ All";
  }

  const knownFaces = buildUniqueKnownFacesList(scopedPool);
  const faceChipsHtml = knownFaces.slice(0, 10).map((faceItem, idx) => {
    const active = reelsFeedFilter.type === "face" && reelsFeedFilter.descriptor && faceDistance(reelsFeedFilter.descriptor, faceItem.descriptor) < FACE_MATCH_THRESHOLD;
    return `
      <button type="button" onclick="openKnownFaceSwipeByIndex(${idx})" class="flex shrink-0 items-center gap-1.5 rounded-full border ${active ? "border-rose-400 bg-rose-600/90 text-white shadow-md" : "border-white/25 bg-black/45 text-white/90 hover:bg-white/20"} py-0.5 pl-0.5 pr-2.5 text-[11px] font-semibold backdrop-blur-md transition cursor-pointer">
        <span class="flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-white/50 bg-neutral-700 text-[9px] font-bold">
          ${faceItem.avatar ? `<img src="${escapeAttr(faceItem.avatar)}" alt="${escapeAttr(faceItem.label)}" class="h-full w-full object-cover" />` : "F"}
        </span>
        <span class="max-w-[76px] truncate">${escapeHtml(faceItem.label)}</span>
      </button>`;
  }).join("");

  if (isAdultScope) {
    const creatorCounts = new Map();
    scopedPool.forEach((r) => {
      const h = (r.ig_username || "@pornhub").trim();
      creatorCounts.set(h, (creatorCounts.get(h) || 0) + 1);
    });
    const topCreators = Array.from(creatorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    const allChipActive = reelsFeedFilter.type === "all";
    const allChip = `<button type="button" onclick="resetReelsSwipeFilter()" class="shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold backdrop-blur-md transition cursor-pointer ${allChipActive ? "border-red-300 bg-red-600 text-white shadow" : "border-red-400/35 bg-black/45 text-red-200 hover:bg-red-500/25"}">All 18+ (${scopedPool.length})</button>`;
    const creatorChips = topCreators.map(([handle, count]) => {
      const clean = handle.replace(/^@/, "");
      const active = reelsFeedFilter.type === "creator" && reelsFeedFilter.value.toLowerCase() === handle.toLowerCase();
      return `<button type="button" onclick="openCreatorSwipeMode('${escapeAttr(handle)}', null, 'adult')" class="shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold backdrop-blur-md transition cursor-pointer ${active ? "border-white bg-white text-neutral-900 shadow" : "border-white/25 bg-black/45 text-white/90 hover:bg-white/20"}">@${escapeHtml(clean)} (${count})</button>`;
    }).join("");

    strip.innerHTML = `${allChip}${faceChipsHtml}${creatorChips}`;
    return;
  }

  const catChipsHtml = getNormalCategories().map((cat) => {
    const active = (cat === "All" && reelsFeedFilter.type === "all") || (reelsFeedFilter.type === "category" && reelsFeedFilter.value.toLowerCase() === cat.toLowerCase());
    return `<button type="button" onclick="openCategorySwipeMode('${escapeAttr(cat)}')" class="shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold backdrop-blur-md transition cursor-pointer ${active ? "border-white bg-white text-neutral-900 shadow" : "border-white/25 bg-black/45 text-white/90 hover:bg-white/20"}">${escapeHtml(cat)}</button>`;
  }).join("");

  strip.innerHTML = `${faceChipsHtml}${catChipsHtml}`;
}

// ==================== PROFILE DP PHOTO (NORMAL POSTS ONLY) ====================
function getProfileDpUrl() {
  const saved = localStorage.getItem(PROFILE_DP_STORAGE_KEY);
  if (saved) return saved;
  const first = getNormalReels().find((r) => getMediaThumbUrl(r));
  return first ? getMediaThumbUrl(first) : "";
}

function syncProfileDpUi() {
  const dpUrl = getProfileDpUrl();
  const letter = (currentSessionUser?.email ? currentSessionUser.email[0] : "G").toUpperCase();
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
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      canvas.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 256, 256);
      try {
        localStorage.setItem(PROFILE_DP_STORAGE_KEY, canvas.toDataURL("image/jpeg", 0.85));
        syncProfileDpUi();
        showToast("Profile DP updated!");
      } catch (_) { showToast("Photo save karne mein error aaya"); }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

// ==================== FULL-SCREEN FEED CONTROLS ====================
function pauseAllReelsTabVideos(releaseAll = false) {
  clearTimeout(reelsScrollTimer);
  const vids = document.querySelectorAll("#reelsSnapContainer video");
  vids.forEach((v) => {
    if (releaseAll) teardownVideoEl(v);
    else { try { v.pause(); } catch (_) {} }
  });
  unloadPreviewVideo(document.getElementById("reelsScrubberPreviewVid"), "activeSrc");
}

function updateAllReelsMuteIcons() {
  const activeVid = activeReelSlideIdx >= 0 ? getSlideVideo(activeReelSlideIdx) : null;
  if (activeVid) {
    activeVid.muted = reelsMuted;
    activeVid.defaultMuted = reelsMuted;
    if (reelsMuted) activeVid.setAttribute("muted", "");
    else activeVid.removeAttribute("muted");
  }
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
  const activeVid = activeReelSlideIdx >= 0 ? getSlideVideo(activeReelSlideIdx) : null;
  if (!reelsMuted && activeVid && activeVid.paused) {
    activeVid.play().catch(() => {});
  }
}

function toggleSingleReelPlay(idx) {
  const reel = currentRenderedSwipeReels[idx];
  if (!reel || isPhotoItem(reel)) return;
  const ovl = document.getElementById(`reelCenterOvl_${idx}`);
  const v = getSlideVideo(idx);

  if (activeReelSlideIdx !== idx || !v || !v.getAttribute("src")) {
    activateReelSlide(idx, true);
    return;
  }

  if (v.paused) {
    setSlideVideoError(idx, false);
    ovl?.classList.add("opacity-0", "pointer-events-none");
    attemptPlaySlideVideo(v, idx);
  } else {
    v.pause();
    ovl?.classList.remove("opacity-0", "pointer-events-none");
  }
}

function updateReelProgress(video, barId) {
  if (isReelsScrubbing) return;
  const bar = document.getElementById(barId);
  if (!bar || !video.duration) return;
  bar.style.width = `${Math.min(100, Math.max(0, (video.currentTime / video.duration) * 100))}%`;
}

function setupReelsObserver() {
  if (reelsObserver) reelsObserver.disconnect();
  const rootEl = document.getElementById("reelsSnapContainer");
  if (!rootEl) return;

  reelsObserver = new IntersectionObserver(
    (entries) => {
      let bestEntry = null;
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
          if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
            bestEntry = entry;
          }
        }
      }
      if (bestEntry) {
        const idx = Number(bestEntry.target.dataset.slideIdx ?? -1);
        if (idx >= 0 && idx !== activeReelSlideIdx) {
          activateReelSlide(idx, false);
        }
      }
    },
    { root: rootEl, threshold: [0.65, 0.85] }
  );

  rootEl.querySelectorAll(".reel-snap-slide").forEach((s) => reelsObserver.observe(s));

  if (!rootEl.dataset.scrollBound) {
    rootEl.dataset.scrollBound = "1";
    rootEl.addEventListener(
      "scroll",
      () => {
        clearTimeout(reelsScrollTimer);
        reelsScrollTimer = setTimeout(() => syncActiveSlideFromScroll(), 110);
      },
      { passive: true }
    );
    rootEl.addEventListener("scrollend", () => {
      clearTimeout(reelsScrollTimer);
      syncActiveSlideFromScroll();
    });
  }
}

function renderReelsTab() {
  const container = document.getElementById("reelsSnapContainer");
  const empty = document.getElementById("reelsEmptyState");
  const emptyText = document.getElementById("reelsEmptyText");
  const emptyBtn = document.getElementById("reelsEmptyActionBtn");
  if (!container) return;

  pauseAllReelsTabVideos(true);
  renderReelsQuickFilterStrip();
  const isAdultScope = reelsFeedFilter.scope === "adult" || activeTab === "adult";
  const filteredReels = getFilteredReelsForSwipe();
  currentRenderedSwipeReels = filteredReels;
  activeReelSlideIdx = -1;

  if (!filteredReels.length) {
    container.innerHTML = "";
    if (isAdultScope) {
      if (reelsFeedFilter.type !== "all") {
        if (emptyText) emptyText.textContent = "Is 18+ filter mein koi video nahi mili.";
        if (emptyBtn) { emptyBtn.textContent = "Show All 18+"; emptyBtn.onclick = () => resetReelsSwipeFilter(); }
      } else {
        if (emptyText) emptyText.textContent = "Abhi 18+ Adult Vault khali hai. Pornhub ya Adult link add karein.";
        if (emptyBtn) { emptyBtn.textContent = "+ Add 18+ Video"; emptyBtn.onclick = () => openAddReelModal(false, true); }
      }
    } else {
      if (emptyText) emptyText.textContent = "Is filter mein koi post nahi hai.";
      if (emptyBtn) { emptyBtn.textContent = "Show All Posts"; emptyBtn.onclick = () => resetReelsSwipeFilter(); }
    }
    empty.classList.remove("hidden");
    return;
  }

  empty.classList.add("hidden");
  container.innerHTML = filteredReels.map((reel, idx) => {
    const id = reel.id;
    const fullCreator = reel.ig_username || (isAdultScope ? "@pornhub" : "@reelgram_creator");
    const creator = fullCreator.replace(/^@/, "").trim();
    const title = getCleanTitle(reel);
    const initial = (creator[0] || "R").toUpperCase();
    const category = isAdultScope ? ADULT_CATEGORY : (reel.category || "General");
    const thumb = getMediaThumbUrl(reel);
    const photoFallback = getPhotoFallbackUrl(reel);
    const streamUrl = getStreamUrl(id);
    const isPhoto = isPhotoItem(reel);
    const imgId = `reelSnapImg_${idx}`;
    const ovlId = `reelCenterOvl_${idx}`;
    const barId = `reelProgBar_${idx}`;
    const wrapId = `reelProgWrap_${idx}`;
    const trackId = `reelScrubTrack_${idx}`;
    const creatorClickScope = isAdultScope ? "adult" : "normal";

    const mediaMarkup = isPhoto
      ? `
        <img id="${imgId}" src="${escapeAttr(thumb || streamUrl)}" alt="${escapeAttr(title)}" loading="lazy" onerror="handleImgFallback(this, '${escapeAttr(photoFallback)}')" onclick="toggleSinglePhotoFit('${imgId}')" class="reel-photo-slide-img object-contain cursor-pointer" />
        <span class="spatial-photo-badge absolute top-[92px] right-3.5 z-10">Photo</span>`
      : `
        ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" class="pointer-events-none absolute inset-0 h-full w-full object-cover" />` : `<div class="pointer-events-none absolute inset-0 bg-neutral-950"></div>`}
        <div class="reel-video-slot absolute inset-0 cursor-pointer" onclick="toggleSingleReelPlay(${idx})"></div>
        <div id="reelErrOvl_${idx}" class="hidden absolute inset-0 z-20 flex-col items-center justify-center gap-2.5 bg-black/70 px-6 text-center backdrop-blur-sm">
          <p class="reel-err-msg text-xs font-semibold text-white/90">Video play nahi hui</p>
          <div class="flex items-center gap-2">
            <button type="button" onclick="retryReelSlide(event, ${idx})" class="rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-neutral-950 active:scale-95 transition cursor-pointer">↻ Retry</button>
            <button type="button" onclick="event.stopPropagation(); openPlayer('${escapeAttr(id)}')" class="rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-[11px] font-bold text-white active:scale-95 transition cursor-pointer">Open Player</button>
          </div>
        </div>
        <div id="${ovlId}" class="reel-center-controls pointer-events-none opacity-0 absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 transition-opacity duration-200">
          <button type="button" onclick="toggleReelsMute(event)" class="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-xl shadow-lg active:scale-90 transition cursor-pointer" title="Toggle Sound">
            <svg class="reel-mute-svg h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></svg>
          </button>
          <button type="button" onclick="event.stopPropagation(); toggleSingleReelPlay(${idx})" class="pointer-events-auto spatial-play-orb flex h-14 w-14 items-center justify-center rounded-full text-white active:scale-90 transition cursor-pointer" title="Play / Pause">
            <svg class="h-6 w-6 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
          </button>
        </div>`;

    const scrubberMarkup = isPhoto
      ? ""
      : `
        <div id="${trackId}" style="touch-action: none;" ontouchstart="handleReelsScrubStart(event, ${idx})" ontouchmove="handleReelsScrubMove(event, ${idx})" ontouchend="handleReelsScrubEnd(event, ${idx})" ontouchcancel="handleReelsScrubEnd(event, ${idx})" onmousedown="handleReelsScrubStart(event, ${idx})" onmousemove="handleReelsScrubMove(event, ${idx})" onmouseup="handleReelsScrubEnd(event, ${idx})" class="absolute bottom-[72px] left-4 right-4 z-20 flex h-6 cursor-pointer items-center">
          <div id="${wrapId}" class="h-[3px] w-full overflow-hidden rounded-full bg-white/30 transition-all"><div id="${barId}" class="h-full w-0 rounded-full bg-white"></div></div>
        </div>`;

    return `
      <div data-reel-id="${escapeAttr(id)}" data-slide-idx="${idx}" data-active="0" class="reel-snap-slide relative flex h-full w-full snap-start snap-always items-center justify-center overflow-hidden bg-black">
        ${mediaMarkup}
        <div class="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/90 via-black/35 to-transparent"></div>
        <div class="absolute bottom-[98px] left-4 right-16 z-10 space-y-2 text-white">
          <div class="flex items-center gap-2">
            <button type="button" onclick="openCreatorSwipeMode('${escapeAttr(fullCreator)}', null, '${creatorClickScope}')" class="spatial-ring h-8 w-8 shrink-0 rounded-full p-[1.5px] cursor-pointer">
              <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border border-black bg-neutral-800 text-xs font-bold">
                ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(creator)}" onerror="handleImgFallback(this, '${escapeAttr(photoFallback)}')" class="h-full w-full object-cover" />` : escapeHtml(initial)}
              </div>
            </button>
            <button type="button" onclick="openCreatorSwipeMode('${escapeAttr(fullCreator)}', null, '${creatorClickScope}')" class="truncate text-[13px] font-bold text-white drop-shadow hover:underline cursor-pointer">${escapeHtml(creator)}</button>
            ${isAdultScope
              ? `<span class="spatial-adult-badge">18+</span>`
              : `<button type="button" onclick="openCategorySwipeMode('${escapeAttr(category)}')" class="rounded-full border border-white/40 bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md hover:bg-white/25 transition cursor-pointer">${escapeHtml(category)}</button>`}
          </div>
          <p class="line-clamp-2 text-[12.5px] leading-snug text-white/90 drop-shadow">${escapeHtml(title)}</p>
        </div>
        <div class="absolute bottom-[100px] right-3.5 z-10 flex flex-col items-center gap-2.5">
          <button type="button" onclick="openPlayer('${escapeAttr(id)}')" title="People / Details" class="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur-xl hover:bg-black/60 active:scale-90 transition cursor-pointer">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
          </button>
          <button type="button" onclick="openPostOptions('${escapeAttr(id)}', event)" title="Options" class="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/40 text-white backdrop-blur-xl hover:bg-black/60 active:scale-90 transition cursor-pointer">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"></circle><circle cx="12" cy="12" r="1.8"></circle><circle cx="19" cy="12" r="1.8"></circle></svg>
          </button>
        </div>
        ${scrubberMarkup}
      </div>`;
  }).join("");

  updateAllReelsMuteIcons();
  setupReelsObserver();

  let startIdx = 0;
  if (reelsFeedFilter.startReelId) {
    const foundIdx = filteredReels.findIndex((r) => String(r.id) === String(reelsFeedFilter.startReelId));
    if (foundIdx >= 0) startIdx = foundIdx;
    reelsFeedFilter.startReelId = null;
  }

  const targetSlide = container.querySelector(`.reel-snap-slide[data-slide-idx="${startIdx}"]`);
  if (startIdx > 0 && targetSlide) {
    targetSlide.scrollIntoView({ behavior: "instant" });
  } else {
    container.scrollTop = 0;
  }

  activateReelSlide(startIdx, false);
}

// ==================== TAB NAVIGATION ====================
function switchTab(tab, fromPopState = false) {
  const valid = ["home", "search", "reels", "adult", "profile"].includes(tab) ? tab : "home";
  const wasSwipe = isSwipeTabActive();
  const isSwipe = valid === "reels" || valid === "adult";

  if (wasSwipe && !isSwipe) {
    pauseAllReelsTabVideos(true);
    activeReelSlideIdx = -1;
    document.getElementById("reelsScrubberPopup")?.classList.add("hidden");
  }
  if (!fromPopState) {
    if (valid !== "home") pushNavLayer("tab");
    else if (navLayerStack.includes("tab")) popNavLayerProgrammatically("tab");
  }

  activeTab = valid;
  if (valid === "adult") reelsFeedFilter.scope = "adult";
  else if (valid === "reels") reelsFeedFilter.scope = "normal";

  document.getElementById("mainTopHeader").classList.toggle("hidden", isSwipe);
  document.getElementById("tabHome").classList.toggle("hidden", valid !== "home");
  document.getElementById("tabSearch").classList.toggle("hidden", valid !== "search");
  document.getElementById("tabReels").classList.toggle("hidden", !isSwipe);
  document.getElementById("tabProfile").classList.toggle("hidden", valid !== "profile");

  ["home", "reels", "search", "profile"].forEach((t) => {
    const btn = document.getElementById(`navBtn${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (!btn) return;
    btn.classList.remove("bg-white/20", "text-white", "text-white/60");
    btn.classList.add(t === valid ? "bg-white/20" : "text-white/60");
    if (t === valid) btn.classList.add("text-white");
  });

  const adultBtn = document.getElementById("navBtnAdult");
  const adultBadge = document.getElementById("navIconAdult");
  if (adultBtn) adultBtn.classList.toggle("adult-nav-active", valid === "adult");
  if (adultBadge) adultBadge.classList.toggle("is-active", valid === "adult");

  const homeIcon = document.getElementById("navIconHome");
  homeIcon.setAttribute("fill", valid === "home" ? "currentColor" : "none");
  homeIcon.setAttribute("stroke", "currentColor");
  homeIcon.setAttribute("stroke-width", valid === "home" ? "0" : "1.9");
  document.getElementById("navIconSearch").setAttribute("stroke-width", valid === "search" ? "2.5" : "1.9");
  document.getElementById("navIconReels").setAttribute("stroke-width", valid === "reels" ? "2.3" : "1.9");
  document.getElementById("navIconProfile").className = valid === "profile"
    ? "flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-white bg-white/15"
    : "flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-transparent bg-white/15";

  if (valid === "home") { syncMediaFilterUi(); renderHomeFeed(); }
  if (valid === "search") { renderExploreGrid(); setTimeout(() => document.getElementById("searchInput")?.focus(), 50); }
  if (isSwipe) renderReelsTab();
  if (valid === "profile") renderProfileTab();
  if (!isSwipe) window.scrollTo({ top: 0, behavior: "smooth" });
}

function switchProfileSubTab(subTab) {
  profileSubTab = subTab === "adult" ? "adult" : "posts";
  renderProfileTab();
}

function switchProfileAdultMode(mode) {
  profileAdultMode = mode === "reels" ? "reels" : "full";
  renderProfileTab();
}

function goHomeAndReset() {
  selectedCategory = "All";
  selectedMediaType = "all";
  selectedCreator = "";
  syncMediaFilterUi();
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
  document.getElementById("optionsReelTitle").textContent = getCleanTitle(reel);

  const select = document.getElementById("optionsCategorySelect");
  const options = getAllDropdownCategories();
  const currentCat = isAdultFullItem(reel)
    ? ADULT_FULL_CATEGORY
    : (isAdultItem(reel) ? ADULT_CATEGORY : (reel.category || "General"));
  if (!options.some((c) => c.toLowerCase() === currentCat.toLowerCase())) options.unshift(currentCat);
  select.innerHTML =
    options.map((c) => `<option value="${escapeAttr(c)}" class="bg-[#1b1d29] text-white">${escapeHtml(c === ADULT_CATEGORY ? "Adult (18+)" : c)}</option>`).join("") +
    `<option value="__NEW__" class="bg-[#1b1d29] text-white">+ New Category</option>`;
  select.value = options.find((c) => c.toLowerCase() === currentCat.toLowerCase()) || "General";
  handleOptionsCategoryChange();

  const igLink = document.getElementById("optionsIgLink");
  if (reel.source_url) { igLink.href = reel.source_url; igLink.classList.remove("hidden"); }
  else igLink.classList.add("hidden");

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
  if (select.value === "__NEW__") { box.classList.remove("hidden"); input.focus(); }
  else { box.classList.add("hidden"); input.value = ""; }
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
      const data = await resp.json().catch(() => ({}));
      updatedCat = data.category || finalCat;
    } else if (resp.status === 404 && sbClient) {
      const { data: sbData, error: sbErr } = await sbClient.from("user_reels").update({ category: finalCat }).eq("id", activeOptionsReelId).select();
      if (sbErr) throw sbErr;
      updatedCat = sbData?.[0]?.category || finalCat;
    } else {
      throw new Error("Category update failed");
    }

    allReels = allReels.map((r) => (String(r.id) === String(activeOptionsReelId) ? { ...r, category: updatedCat } : r));
    if (String(activePlayerReelId) === String(activeOptionsReelId)) {
      const updatedItem = allReels.find((r) => String(r.id) === String(activeOptionsReelId));
      activePlayerIsAdult = isAdultItem(updatedItem);
      activePlayerIsAdultFull = isAdultFullItem(updatedItem);
      applyModalCategoryPillStyle(
        activePlayerIsAdultFull ? ADULT_FULL_CATEGORY : (activePlayerIsAdult ? ADULT_CATEGORY : updatedCat)
      );
      const brandEl = document.getElementById("playerHeaderBrand");
      if (brandEl) {
        brandEl.textContent = activePlayerIsAdultFull
          ? "18+ Adult Full"
          : (activePlayerIsAdult ? "18+ Adult Vault" : "Reelgram");
        brandEl.style.color = activePlayerIsAdultFull ? "#fda4af" : (activePlayerIsAdult ? "#fecaca" : "#ffffff");
      }
      syncModalVideoLayout();
    }
    renderStoryCategories();
    updateHomeCategorySwipeBanner();
    renderExploreCategoryPills();
    renderHomeFeed();
    renderExploreGrid();
    renderProfileTab();
    if (isSwipeTabActive()) renderReelsTab();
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
  try { await deleteReel(targetId); closePostOptions(false); }
  finally { btn.disabled = false; btn.textContent = "Delete Post"; }
}

// ==================== ADD REEL / PHOTO MODAL ====================
function setAddModalMode(mode) {
  addModalMode = mode === "upload" ? "upload" : "url";
  const isUrl = addModalMode === "url";
  document.getElementById("urlInputGroup").classList.toggle("hidden", !isUrl);
  document.getElementById("fileUploadGroup").classList.toggle("hidden", isUrl);
  document.getElementById("reelUrlInput").required = isUrl;
  document.getElementById("reelFileInput").required = !isUrl;
  const activeCls = "rounded-xl bg-white/20 py-2 text-xs font-bold text-white transition cursor-pointer";
  const inactiveCls = "rounded-xl py-2 text-xs font-semibold text-white/55 hover:text-white transition cursor-pointer";
  document.getElementById("addModeUrlBtn").className = isUrl ? activeCls : inactiveCls;
  document.getElementById("addModeFileBtn").className = !isUrl ? activeCls : inactiveCls;
  const submitBtn = document.getElementById("submitReelBtn");
  if (submitBtn && !rgJobState.active) {
    submitBtn.textContent = isUrl ? "Save Post" : "Upload & Save";
  }
  clearDuplicateWarning();
}

function openAddReelModal(skipClipboardAutoDetect = false, forceAdult = false) {
  ensureProgressDom();
  hideFloatingClipboardPill();
  hideModalClipboardBanner();
  syncFloatingJobPillVisibility(false);

  if (activeTab === "profile" && profileSubTab === "adult" && profileAdultMode === "full" && !forceAdult) {
    syncCategorySelectOptions(ADULT_FULL_CATEGORY);
  } else if (forceAdult || activeTab === "adult" || (activeTab === "profile" && profileSubTab === "adult")) {
    syncCategorySelectOptions(ADULT_CATEGORY);
  } else {
    syncCategorySelectOptions();
  }

  const submitBtn = document.getElementById("submitReelBtn");
  const feedback = document.getElementById("formFeedback");
  if (!rgJobState.active) {
    resetProgressUI();
    if (feedback) feedback.textContent = "";
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = addModalMode === "upload" ? "Upload & Save" : "Save Post";
    }
  } else if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = rgJobState.kind === "upload" ? "Uploading..." : "Saving...";
  }

  const modal = document.getElementById("addReelModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  pushNavLayer("add");
  if (addModalMode === "url" && !rgJobState.active) {
    if (!skipClipboardAutoDetect) checkClipboardForMediaLink("modal");
    setTimeout(() => document.getElementById("reelUrlInput")?.focus(), 40);
  }
}

function closeAddReelModal(fromPopState = false) {
  if (!fromPopState) popNavLayerProgrammatically("add");
  hideModalClipboardBanner();
  const modal = document.getElementById("addReelModal");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  if (rgJobState.active) {
    syncFloatingJobPillVisibility(true);
  }
}

function openActiveJobModal() {
  openAddReelModal(true, rgJobState.savedToAdult);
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

// ==================== CATEGORIES ====================
function getCategoryBadgeClass(category) {
  const key = String(category || "General").trim().toLowerCase();
  if (isAdultFullCategoryName(key)) return CATEGORY_COLOR_MAP["18+ adult full"];
  if (isAdultCategoryName(key)) return CATEGORY_COLOR_MAP.adult;
  if (CATEGORY_COLOR_MAP[key]) return CATEGORY_COLOR_MAP[key];
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return EXTRA_CATEGORY_PALETTE[hash % EXTRA_CATEGORY_PALETTE.length];
}

function applyModalCategoryPillStyle(category) {
  const pillEl = document.getElementById("modalCategoryPill");
  if (!pillEl) return;
  const isAdultFull = isAdultFullCategoryName(category);
  const isAdult = isAdultCategoryName(category);
  pillEl.textContent = isAdultFull ? "18+ Adult Full" : (isAdult ? "18+ Adult ▶" : `${category || "General"} ▶`);
  pillEl.title = isAdultFull ? "Go to 18+ Full tab" : "Tap to swipe full-screen";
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
  if (!formatted || isAdultCategoryName(formatted)) return;
  const existing = loadSavedCustomCategories();
  if (!BASE_CATEGORIES.some((c) => c.toLowerCase() === formatted.toLowerCase()) && !existing.some((c) => c.toLowerCase() === formatted.toLowerCase())) {
    existing.push(formatted);
    localStorage.setItem(CUSTOM_CAT_STORAGE_KEY, JSON.stringify(existing));
  }
  syncCategorySelectOptions(formatted);
}

function getExtraCategories() {
  const seen = new Set(BASE_CATEGORIES.map((b) => b.toLowerCase()));
  const extra = [];
  const fromNormalReels = getNormalReels().map((r) => (r.category || "").trim()).filter(Boolean);
  for (const cat of [...loadSavedCustomCategories(), ...fromNormalReels]) {
    if (isAdultCategoryName(cat)) continue;
    if (!seen.has(cat.toLowerCase())) { seen.add(cat.toLowerCase()); extra.push(cat); }
  }
  return extra;
}

function getNormalCategories() {
  return ["All", ...BASE_CATEGORIES, ...getExtraCategories()];
}

function getAllDropdownCategories() {
  return [...BASE_CATEGORIES, ...getExtraCategories(), ADULT_CATEGORY, ADULT_FULL_CATEGORY];
}

function syncCategorySelectOptions(selectedValue = null) {
  const select = document.getElementById("reelCategorySelect");
  if (!select) return;
  const currentVal = selectedValue || select.value;
  const options = getAllDropdownCategories();
  select.innerHTML =
    options.map((c) => `<option value="${escapeAttr(c)}" class="bg-[#1b1d29] text-white">${escapeHtml(c === ADULT_CATEGORY ? "Adult (18+)" : c)}</option>`).join("") +
    `<option value="__NEW__" class="bg-[#1b1d29] text-white">+ New Category</option>`;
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
  if (!selectedCategory || selectedCategory.toLowerCase() === "all" || isAdultCategoryName(selectedCategory)) {
    banner.classList.add("hidden");
    banner.classList.remove("flex");
    return;
  }
  const matchingCount = getNormalReels().filter(
    (r) => (r.category || "General").trim().toLowerCase() === selectedCategory.toLowerCase() && matchesMediaType(r)
  ).length;
  const mediaLabel = selectedMediaType === "photo" ? "Photos" : selectedMediaType === "video" ? "Reels" : "Collection";
  titleEl.textContent = `${selectedCategory} ${mediaLabel}`;
  countEl.textContent = `${matchingCount} ${matchingCount === 1 ? "Post" : "Posts"}`;
  banner.classList.remove("hidden");
  banner.classList.add("flex");
}

function selectCategory(cat) {
  if (isAdultCategoryName(cat)) {
    openAdultTabFromDock();
    return;
  }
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
  const catPills = getNormalCategories().map((cat) => {
    const active = selectedCategory.toLowerCase() === cat.toLowerCase();
    return `<button type="button" onclick="selectCategory('${escapeAttr(cat)}')" class="shrink-0 rounded-full px-3 py-1 text-[11.5px] transition cursor-pointer ${active ? "border border-white/35 bg-gradient-to-r from-rose-500/35 to-indigo-500/35 font-bold text-white shadow-[0_2px_10px_rgba(244,63,94,0.28)]" : "font-medium text-white/65 hover:text-white"}">${escapeHtml(cat)}</button>`;
  }).join("");

  const miniFaceAvatars = buildUniqueKnownFacesList(getNormalReels()).slice(0, 4).map((f, idx) => `
    <button type="button" onclick="openKnownFaceSwipeByIndex(${idx})" title="Swipe ${escapeAttr(f.label)}" class="spatial-ring h-6 w-6 shrink-0 rounded-full p-[1.5px] active:scale-90 transition cursor-pointer">
      <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-neutral-900 text-[9px] font-bold text-white">
        ${f.avatar ? `<img src="${escapeAttr(f.avatar)}" alt="${escapeAttr(f.label)}" class="h-full w-full object-cover" />` : "F"}
      </div>
    </button>`).join("");

  strip.innerHTML = `${catPills}${miniFaceAvatars ? `<div class="ml-1 flex shrink-0 items-center gap-1 pl-1.5 border-l border-white/15">${miniFaceAvatars}</div>` : ""}`;
}

function renderExploreCategoryPills() {
  const el = document.getElementById("exploreCategoryPills");
  if (!el) return;
  el.innerHTML = getNormalCategories().map((cat) => {
    const active = selectedCategory.toLowerCase() === cat.toLowerCase();
    return `<button type="button" onclick="selectCategory('${escapeAttr(cat)}')" class="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${active ? "border-white/35 bg-white text-neutral-950 shadow-sm" : "border-white/12 bg-white/8 text-white/70 hover:bg-white/15"}">${escapeHtml(cat)}</button>`;
  }).join("");
}

// ==================== CREATOR FILTER ====================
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
    const count = getNormalReels().filter((r) => (r.ig_username || "@reelgram_creator").trim().toLowerCase() === selectedCreator.toLowerCase() && matchesMediaType(r)).length;
    text.textContent = `${selectedCreator.replace(/^@/, "")} • ${count} Posts`;
    bar.classList.remove("hidden");
    bar.classList.add("flex");
  } else {
    bar.classList.add("hidden");
    bar.classList.remove("flex");
  }
}

function filterByCreatorFromModal() {
  const reel = allReels.find((r) => String(r.id) === String(activePlayerReelId));
  const isAdult = reel ? isAdultItem(reel) : activePlayerIsAdult;
  const handle = reel?.ig_username || (isAdult ? "@pornhub" : "@reelgram_creator");
  closePlayer(false);
  if (isAdult) openCreatorSwipeMode(handle, null, "adult");
  else selectCreatorFilter(handle);
}

// ==================== FETCH & RENDER FEEDS ====================
async function getCurrentUserId() {
  return currentSessionUser?.id || DEFAULT_USER_ID;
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
    syncMediaFilterUi();
    renderStoryCategories();
    updateHomeCategorySwipeBanner();
    renderExploreCategoryPills();
    updateCreatorBanner();
    renderHomeFeed();
    renderExploreGrid();
    renderProfileTab();
    syncProfileDpUi();
    if (isSwipeTabActive()) renderReelsTab();
  } catch (err) {
    feed.innerHTML = `<div class="p-6 text-center text-xs text-red-400">Error: ${escapeHtml(err.message)}</div>`;
  }
}

function buildBentoMemoryCard(reel, isTallHero = false) {
  const id = reel.id;
  const title = getCleanTitle(reel);
  const cleanUser = (reel.ig_username || "@reelgram_creator").replace(/^@/, "");
  const category = reel.category || "General";
  const thumb = getMediaThumbUrl(reel);
  const fallback = getPhotoFallbackUrl(reel);
  const isPhoto = isPhotoItem(reel);

  return `
    <div onclick="openPlayer('${escapeAttr(id)}')" class="group relative ${isTallHero ? "row-span-2 min-h-[268px]" : "aspect-[4/3.5]"} w-full cursor-pointer overflow-hidden rounded-[22px] border border-white/18 bg-gradient-to-br from-indigo-900/60 via-rose-900/40 to-neutral-900 shadow-[0_12px_30px_rgba(0,0,0,0.5)]">
      ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" onerror="handleImgFallback(this, '${escapeAttr(fallback)}')" class="h-full w-full object-cover transition duration-500 group-hover:scale-105" />` : ""}
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/25"></div>
      ${isPhoto ? `<span class="spatial-photo-badge absolute top-2 left-2 z-10">Photo</span>` : ""}
      <button type="button" onclick="openPostOptions('${escapeAttr(id)}', event)" title="Options" class="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white/90 backdrop-blur-md hover:bg-black/70 cursor-pointer">
        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"></circle><circle cx="12" cy="12" r="1.8"></circle><circle cx="19" cy="12" r="1.8"></circle></svg>
      </button>
      ${isPhoto ? "" : `
        <span class="spatial-play-orb pointer-events-none absolute top-1/2 left-1/2 flex ${isTallHero ? "h-11 w-11" : "h-9 w-9"} -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white transition duration-300 group-hover:scale-110">
          <svg class="${isTallHero ? "h-4 w-4" : "h-3.5 w-3.5"} translate-x-0.5" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
        </span>`}
      <div class="absolute inset-x-2.5 bottom-2.5 z-10 space-y-1">
        ${isTallHero ? `<div class="truncate text-xs font-bold text-white drop-shadow">@${escapeHtml(cleanUser)}</div>` : ""}
        <button type="button" onclick="event.stopPropagation(); openCategorySwipeMode('${escapeAttr(category)}', '${escapeAttr(id)}')" class="inline-flex max-w-full items-center gap-1 truncate rounded-full border border-white/20 bg-black/45 px-2.5 py-0.5 text-[10px] font-semibold text-white/95 backdrop-blur-md hover:bg-white/20 cursor-pointer">
          <span class="truncate">${escapeHtml(category)} • @${escapeHtml(cleanUser)}</span>
        </button>
      </div>
    </div>`;
}

function buildPeopleAndFacesSection() {
  const knownFaces = buildUniqueKnownFacesList(getNormalReels());
  if (!knownFaces.length) return "";
  const bubblesHtml = knownFaces.slice(0, 14).map((faceItem, idx) => `
    <button type="button" onclick="openKnownFaceSwipeByIndex(${idx})" class="flex shrink-0 flex-col items-center gap-1.5 active:scale-95 transition cursor-pointer">
      <div class="relative">
        <div class="spatial-ring h-[62px] w-[62px] rounded-full p-[2px] shadow-[0_8px_20px_rgba(0,0,0,0.5)]">
          <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-[#0e1018] bg-white/10">
            ${faceItem.avatar ? `<img src="${escapeAttr(faceItem.avatar)}" alt="${escapeAttr(faceItem.label)}" class="h-full w-full object-cover" />` : `<span class="text-xs font-bold text-white">F${idx + 1}</span>`}
          </div>
        </div>
        <span class="absolute -bottom-0.5 -right-0.5 rounded-full border border-white/20 bg-[#1c1e2c]/95 px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow">+${faceItem.reels?.length || 1}</span>
      </div>
      <span class="max-w-[66px] truncate text-[11px] font-semibold text-white/85">${escapeHtml(faceItem.label)}</span>
    </button>`).join("");

  return `
    <section class="space-y-2.5">
      <div class="flex items-center justify-between px-0.5">
        <h3 class="text-[14px] font-bold tracking-tight text-white">People & Faces</h3>
        <span class="text-[11px] font-medium text-white/45">Tap to Swipe</span>
      </div>
      <div class="flex items-center gap-3 overflow-x-auto pb-1 no-scrollbar">${bubblesHtml}</div>
    </section>`;
}

function buildSpatialFeedCard(reel) {
  const id = reel.id;
  const creator = reel.ig_username || "@reelgram_creator";
  const cleanUser = creator.replace(/^@/, "").trim();
  const title = getCleanTitle(reel);
  const initial = (cleanUser[0] || "R").toUpperCase();
  const category = reel.category || "General";
  const thumb = getMediaThumbUrl(reel);
  const fallback = getPhotoFallbackUrl(reel);
  const badgeClass = getCategoryBadgeClass(category);
  const isPhoto = isPhotoItem(reel);

  return `
    <article class="spatial-glass overflow-hidden rounded-[24px]">
      <div class="flex items-center justify-between px-3.5 py-2.5">
        <div class="flex items-center gap-2.5 min-w-0">
          <button type="button" onclick="selectCreatorFilter('${escapeAttr(creator)}', event)" class="spatial-ring h-8 w-8 shrink-0 rounded-full p-[1.5px] cursor-pointer">
            <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-[#12131c] bg-white/10 text-xs font-bold text-white">
              ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(cleanUser)}" loading="lazy" onerror="handleImgFallback(this, '${escapeAttr(fallback)}')" class="h-full w-full object-cover" />` : escapeHtml(initial)}
            </div>
          </button>
          <button type="button" onclick="selectCreatorFilter('${escapeAttr(creator)}', event)" class="truncate text-left text-[13px] font-bold text-white hover:underline cursor-pointer">${escapeHtml(cleanUser)}</button>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="openCategorySwipeMode('${escapeAttr(category)}', '${escapeAttr(id)}')" class="rounded-full border px-2.5 py-0.5 text-[10px] font-bold cursor-pointer ${badgeClass}">${escapeHtml(category)} ▶</button>
          <button type="button" onclick="openPostOptions('${escapeAttr(id)}', event)" title="Options" class="flex h-8 w-8 items-center justify-center rounded-full text-white/60 hover:bg-white/15 hover:text-white transition cursor-pointer">
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"></circle><circle cx="12" cy="12" r="1.7"></circle><circle cx="19" cy="12" r="1.7"></circle></svg>
          </button>
        </div>
      </div>
      <div class="px-2.5">
        <div onclick="openPlayer('${escapeAttr(id)}')" class="group relative aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-[18px] border border-white/15 bg-gradient-to-tr from-indigo-900 via-rose-900/50 to-neutral-900 shadow-inner">
          ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" onerror="handleImgFallback(this, '${escapeAttr(fallback)}')" class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />` : ""}
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent"></div>
          ${isPhoto
            ? `<span class="spatial-photo-badge absolute bottom-3 right-3">Photo</span>`
            : `<span class="spatial-play-orb absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full text-xs text-white transition group-hover:scale-110">▶</span>`}
        </div>
      </div>
      <div class="px-3.5 py-3">
        <p class="line-clamp-2 text-[12.5px] leading-snug text-white/80"><span class="font-bold text-white mr-1.5">${escapeHtml(cleanUser)}</span>${escapeHtml(title)}</p>
      </div>
    </article>`;
}

function renderHomeFeed() {
  const feed = document.getElementById("homeReelsFeed");
  const empty = document.getElementById("homeEmptyState");

  const filtered = getNormalReels().filter((reel) => {
    const cat = (reel.category || "General").trim();
    const creator = (reel.ig_username || "@reelgram_creator").trim();
    return (
      (selectedCategory === "All" || cat.toLowerCase() === selectedCategory.toLowerCase()) &&
      (!selectedCreator || creator.toLowerCase() === selectedCreator.toLowerCase()) &&
      matchesMediaType(reel)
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
    feed.innerHTML = filtered.map((r) => buildGridTile(r, false)).join("");
    return;
  }

  feed.className = "space-y-4 px-3.5 pt-3";
  const countLabel = selectedMediaType === "photo" ? `${filtered.length} Photos` : selectedMediaType === "video" ? `${filtered.length} Reels` : `${filtered.length} Posts`;
  const bentoReels = filtered.slice(0, 3);
  const bentoHtml = bentoReels.length >= 3
    ? `
      <section class="space-y-2.5">
        <div class="flex items-center justify-between px-0.5">
          <h2 class="text-[15px] font-bold tracking-tight text-white">Featured Memories</h2>
          <span class="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">${countLabel}</span>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          ${buildBentoMemoryCard(bentoReels[0], true)}
          <div class="flex flex-col gap-2.5">
            ${buildBentoMemoryCard(bentoReels[1], false)}
            ${buildBentoMemoryCard(bentoReels[2], false)}
          </div>
        </div>
      </section>`
    : `
      <section class="space-y-2.5">
        <div class="flex items-center justify-between px-0.5">
          <h2 class="text-[15px] font-bold tracking-tight text-white">Featured Memories</h2>
          <span class="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-white/80">${countLabel}</span>
        </div>
        <div class="grid grid-cols-${bentoReels.length === 1 ? "1" : "2"} gap-2.5">
          ${bentoReels.map((r) => buildBentoMemoryCard(r, false)).join("")}
        </div>
      </section>`;

  const remaining = filtered.slice(3);
  const recentHtml = remaining.length
    ? `
      <section class="space-y-3">
        <div class="flex items-center justify-between px-0.5">
          <h3 class="text-[14px] font-bold tracking-tight text-white">Recently Saved</h3>
          <span class="text-[11px] text-white/45">${remaining.length} more</span>
        </div>
        <div class="space-y-3.5">${remaining.map(buildSpatialFeedCard).join("")}</div>
      </section>`
    : "";

  feed.innerHTML = `${bentoHtml}${buildPeopleAndFacesSection()}${recentHtml}`;
}

function buildGridTile(reel, isAdultGrid = false) {
  const thumb = getMediaThumbUrl(reel);
  const fallback = getPhotoFallbackUrl(reel);
  const title = getCleanTitle(reel);
  const isPhoto = isPhotoItem(reel);
  const clickFn = isAdultGrid
    ? `openAdultTabFromDock('${escapeAttr(reel.id)}')`
    : `openPlayer('${escapeAttr(reel.id)}')`;
  return `
    <button type="button" onclick="${clickFn}" class="group relative aspect-[3/4] w-full overflow-hidden rounded-2xl border ${isAdultGrid ? "border-red-400/25" : "border-white/15"} bg-white/5 cursor-pointer shadow-md">
      ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" onerror="handleImgFallback(this, '${escapeAttr(fallback)}')" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />` : ""}
      ${isAdultGrid ? `<span class="spatial-adult-badge absolute left-1.5 top-1.5">18+</span>` : ""}
      <span class="absolute right-1.5 top-1.5 rounded-full border border-white/20 bg-black/50 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">${isPhoto ? "▣" : "▶"}</span>
    </button>`;
}

function buildAdultFullTile(reel) {
  const thumb = getMediaThumbUrl(reel);
  const fallback = getPhotoFallbackUrl(reel);
  const title = getCleanTitle(reel);
  const creator = (reel.ig_username || "").replace(/^@/, "");
  const isPhoto = isPhotoItem(reel);
  return `
    <button type="button" onclick="openPlayer('${escapeAttr(reel.id)}')" class="group relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-rose-400/30 bg-white/5 text-left cursor-pointer shadow-md">
      ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" onerror="handleImgFallback(this, '${escapeAttr(fallback)}')" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />` : `<div class="h-full w-full bg-gradient-to-br from-rose-950/60 via-neutral-900 to-black"></div>`}
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/25"></div>
      <span class="spatial-adult-badge absolute left-1.5 top-1.5">FULL</span>
      <span class="absolute right-1.5 top-1.5 rounded-full border border-white/25 bg-black/55 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">${isPhoto ? "▣" : "▶"}</span>
      <div class="absolute inset-x-2 bottom-1.5 space-y-0.5">
        <div class="line-clamp-1 text-[11px] font-bold text-white drop-shadow">${escapeHtml(title)}</div>
        ${creator ? `<div class="truncate text-[9.5px] font-medium text-white/70">@${escapeHtml(creator)}</div>` : ""}
      </div>
    </button>`;
}

function renderExploreGrid() {
  const grid = document.getElementById("exploreGrid");
  const empty = document.getElementById("exploreEmptyState");
  const query = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  const filtered = getNormalReels().filter((reel) => {
    const cat = (reel.category || "General").trim();
    const creator = (reel.ig_username || "").toLowerCase();
    const title = (reel.ai_title || "").toLowerCase();
    return (
      (selectedCategory === "All" || cat.toLowerCase() === selectedCategory.toLowerCase()) &&
      matchesMediaType(reel) &&
      (!query || title.includes(query) || creator.includes(query))
    );
  });
  if (!filtered.length) { grid.innerHTML = ""; empty.classList.remove("hidden"); return; }
  empty.classList.add("hidden");
  grid.innerHTML = filtered.map((r) => buildGridTile(r, false)).join("");
}

function renderProfileTab() {
  const normalReels = getNormalReels();
  const adultFullReels = getAdultFullReels();
  const adultReelItems = getAdultReelItems();
  const adultTotalCount = adultFullReels.length + adultReelItems.length;
  const catsCount = getNormalCategories().filter((c) => c !== "All").length;

  document.getElementById("profilePostsCount").textContent = String(normalReels.length);
  const adultCountEl = document.getElementById("profileAdultCount");
  if (adultCountEl) adultCountEl.textContent = String(adultTotalCount);
  document.getElementById("profileCatsCount").textContent = String(catsCount);

  const email = currentSessionUser?.email || "";
  document.getElementById("profileDisplayName").textContent = email ? email.split("@")[0] : "Guest Workspace";
  document.getElementById("profileEmailText").textContent = email || "Not signed in (default workspace)";
  document.getElementById("profileLoginBtn").classList.toggle("hidden", Boolean(currentSessionUser));
  document.getElementById("profileLogoutBtn").classList.toggle("hidden", !currentSessionUser);

  const postsBtn = document.getElementById("profileTabBtnPosts");
  const adultBtn = document.getElementById("profileTabBtnAdult");
  if (postsBtn) postsBtn.classList.toggle("profile-subtab-active", profileSubTab === "posts");
  if (adultBtn) adultBtn.classList.toggle("profile-subtab-active", profileSubTab === "adult");

  const isAdultTab = profileSubTab === "adult";
  const isFullMode = isAdultTab && profileAdultMode === "full";
  const adultModeBar = document.getElementById("profileAdultModeBar");
  const btnFull = document.getElementById("profileAdultBtnFull");
  const btnReels = document.getElementById("profileAdultBtnReels");
  const fullCountEl = document.getElementById("profileAdultFullCount");
  const reelsCountEl = document.getElementById("profileAdultReelsCount");

  if (adultModeBar) adultModeBar.classList.toggle("hidden", !isAdultTab);
  if (fullCountEl) fullCountEl.textContent = String(adultFullReels.length);
  if (reelsCountEl) reelsCountEl.textContent = String(adultReelItems.length);

  const activeModeCls =
    "flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-red-500/80 to-rose-500/80 py-2 text-xs font-bold text-white shadow transition active:scale-[0.98] cursor-pointer";
  const inactiveModeCls =
    "flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-white/65 hover:text-white transition active:scale-[0.98] cursor-pointer";
  if (btnFull) btnFull.className = isFullMode ? activeModeCls : inactiveModeCls;
  if (btnReels) btnReels.className = !isFullMode ? activeModeCls : inactiveModeCls;
  if (fullCountEl) {
    fullCountEl.className = isFullMode
      ? "rounded-full bg-black/30 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums"
      : "rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums";
  }
  if (reelsCountEl) {
    reelsCountEl.className = !isFullMode
      ? "rounded-full bg-black/30 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums"
      : "rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums";
  }

  syncProfileDpUi();

  const targetList = isAdultTab ? (isFullMode ? adultFullReels : adultReelItems) : normalReels;
  const grid = document.getElementById("profileReelsGrid");
  const empty = document.getElementById("profileEmptyState");

  grid.className = isFullMode ? "grid grid-cols-2 gap-2 p-3" : "grid grid-cols-3 gap-1.5 p-3";

  if (!targetList.length) {
    grid.innerHTML = "";
    if (empty) {
      empty.textContent = isFullMode
        ? "Abhi 18+ Adult Full category mein koi video saved nahi hai."
        : (isAdultTab
            ? "Abhi 18+ Adult Reels section mein koi reel saved nahi hai."
            : "Abhi koi normal post saved nahi hai.");
      empty.classList.remove("hidden");
    }
    return;
  }

  empty?.classList.add("hidden");
  grid.innerHTML = isFullMode
    ? targetList.map((r) => buildAdultFullTile(r)).join("")
    : targetList.map((r) => buildGridTile(r, isAdultTab)).join("");
}

// ==================== DUPLICATE CHECK & ADD / UPLOAD ====================
function extractShortcode(rawUrl) {
  const m = String(rawUrl || "").match(/instagram\.com\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
  return m ? m[1].toLowerCase() : "";
}
function extractYoutubeVideoId(rawUrl) {
  const m = String(rawUrl || "").match(/(?:youtube\.com\/shorts\/|youtube\.com\/watch\?.*v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/i);
  return m ? m[1] : "";
}
function extractTiktokVideoId(rawUrl) {
  const m = String(rawUrl || "").match(/tiktok\.com\/(?:@[^/]*\/)?(?:video|photo)\/(\d+)/i);
  return m ? m[1] : "";
}
function extractPornhubKey(rawUrl) {
  const m = String(rawUrl || "").match(
    /pornhub(?:premium)?\.(?:com|org|net)\/(?:shorties\/|embed\/|(?:view_video\.php|video\/show)\?(?:.*&)?viewkey=)([A-Za-z0-9]+)/i
  );
  return m ? m[1].toLowerCase() : "";
}
function normalizeUrlComparable(rawUrl) {
  return String(rawUrl || "").trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, "").split("?")[0].replace(/\/+$/, "");
}

function findDuplicateReel(url) {
  const tNorm = normalizeUrlComparable(url);
  const tIg = extractShortcode(url);
  const tYt = extractYoutubeVideoId(url);
  const tTt = extractTiktokVideoId(url);
  const tPh = extractPornhubKey(url);
  return allReels.find((r) => {
    const src = String(r.source_url || r.reel_url || r.url || "");
    if (!src) return false;
    return (
      (tNorm && normalizeUrlComparable(src) === tNorm) ||
      (tIg && extractShortcode(src) === tIg) ||
      (tYt && extractYoutubeVideoId(src) === tYt) ||
      (tTt && extractTiktokVideoId(src) === tTt) ||
      (tPh && extractPornhubKey(src) === tPh)
    );
  }) || null;
}

function clearDuplicateWarning() {
  pendingDuplicatePayload = null;
  document.getElementById("duplicateWarningBox")?.classList.add("hidden");
}

// ==================== LIVE ASYNC JOB & PROGRESS BAR ENGINE ====================
const RG_ACTIVE_JOB_KEY = "rg_active_job_meta_v1";
const STAGE_LABELS = {
  queued: "Queued",
  downloading: "Downloading",
  optimizing: "Optimizing",
  thumbnail: "Thumbnail",
  uploading: "Telegram Upload",
  device_upload: "Uploading",
  saving: "Saving",
  done: "Done",
  error: "Error",
};

let rgJobState = {
  active: false,
  jobId: "",
  kind: "link",
  category: "General",
  savedToAdult: false,
  lastPct: 0,
};
let rgAutoCloseTimer = null;

function ensureProgressDom() {
  // No-op when index.html (v3.2) is deployed; injects fallback bar if an older index.html is still cached
  if (!document.getElementById("rgProgressWrap")) {
    const feedback = document.getElementById("formFeedback");
    if (feedback && feedback.parentNode) {
      const wrap = document.createElement("div");
      wrap.id = "rgProgressWrap";
      wrap.className = "rg-progress-wrap hidden";
      wrap.dataset.pct = "0";
      wrap.innerHTML =
        `<div class="rg-progress-head">` +
          `<span id="rgProgressText" class="rg-progress-label">Queue mein hai...</span>` +
          `<span id="rgProgressPct" class="rg-progress-pct">0%</span>` +
        `</div>` +
        `<div class="rg-progress-track">` +
          `<div id="rgProgressFill" class="rg-progress-fill"></div>` +
        `</div>` +
        `<div class="rg-progress-meta">` +
          `<span id="rgProgressStage" class="rg-progress-stage">Queued</span>` +
          `<span id="rgProgressMetaText" class="truncate text-right"></span>` +
        `</div>`;
      feedback.parentNode.insertBefore(wrap, feedback);
    }
  }

  if (!document.getElementById("rgFloatingJobPill")) {
    const clipPill = document.getElementById("floatingClipboardPill");
    if (clipPill && clipPill.parentNode) {
      const pill = document.createElement("div");
      pill.id = "rgFloatingJobPill";
      pill.setAttribute("role", "button");
      pill.setAttribute("tabindex", "0");
      pill.className =
        "safe-job-float spatial-island fixed left-1/2 z-40 hidden w-[calc(100%-32px)] max-w-[392px] -translate-x-1/2 flex-col gap-1.5 rounded-2xl px-3.5 py-2.5 text-white cursor-pointer active:scale-[0.99] transition";
      pill.onclick = () => openActiveJobModal();
      pill.innerHTML =
        `<div class="flex items-center justify-between gap-2">` +
          `<span id="rgFloatJobText" class="min-w-0 truncate text-[11.5px] font-bold text-white">Saving in background...</span>` +
          `<span id="rgFloatJobPct" class="shrink-0 text-[11px] font-extrabold tabular-nums text-rose-300">0%</span>` +
        `</div>` +
        `<div class="rg-progress-track">` +
          `<div id="rgFloatJobFill" class="rg-progress-fill"></div>` +
        `</div>` +
        `<div id="rgFloatJobMeta" class="truncate text-[10px] text-white/60">Tap to view details</div>`;
      clipPill.parentNode.insertBefore(pill, clipPill.nextSibling);
    }
  }
}

function isAddModalOpen() {
  const modal = document.getElementById("addReelModal");
  return Boolean(modal && !modal.classList.contains("hidden"));
}

function saveActiveJobMeta(meta) {
  try {
    if (meta) localStorage.setItem(RG_ACTIVE_JOB_KEY, JSON.stringify(meta));
    else localStorage.removeItem(RG_ACTIVE_JOB_KEY);
  } catch (_) {}
}

function loadActiveJobMeta() {
  try {
    const raw = localStorage.getItem(RG_ACTIVE_JOB_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.jobId ? parsed : null;
  } catch (_) {
    return null;
  }
}

function syncFloatingJobPillVisibility(forceShow = null) {
  const pill = document.getElementById("rgFloatingJobPill");
  if (!pill) return;
  const shouldShow = forceShow === null ? (rgJobState.active && !isAddModalOpen()) : Boolean(forceShow);
  pill.classList.toggle("hidden", !shouldShow);
  pill.classList.toggle("flex", shouldShow);
  if (shouldShow) hideFloatingClipboardPill();
}

function setProgressUI(pct, text, meta = "", stage = "", state = "") {
  ensureProgressDom();
  const wrap = document.getElementById("rgProgressWrap");
  const fill = document.getElementById("rgProgressFill");
  const label = document.getElementById("rgProgressText");
  const pctEl = document.getElementById("rgProgressPct");
  const stageEl = document.getElementById("rgProgressStage");
  const metaEl = document.getElementById("rgProgressMetaText");

  const fFill = document.getElementById("rgFloatJobFill");
  const fText = document.getElementById("rgFloatJobText");
  const fPct = document.getElementById("rgFloatJobPct");
  const fMeta = document.getElementById("rgFloatJobMeta");

  if (wrap) wrap.classList.remove("hidden");

  if (typeof pct === "number" && Number.isFinite(pct)) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const safePct = state === "done" || state === "error" ? clamped : Math.max(rgJobState.lastPct, clamped);
    rgJobState.lastPct = safePct;
    if (wrap) wrap.dataset.pct = String(safePct);
    if (fill) {
      fill.classList.remove("is-indeterminate");
      fill.style.width = `${safePct}%`;
    }
    if (pctEl) pctEl.textContent = `${safePct}%`;
    if (fFill) {
      fFill.classList.remove("is-indeterminate");
      fFill.style.width = `${safePct}%`;
    }
    if (fPct) fPct.textContent = `${safePct}%`;
  }

  if (text != null) {
    if (label) label.textContent = String(text);
    if (fText) fText.textContent = String(text);
  }

  if (stage && stageEl) {
    stageEl.textContent = STAGE_LABELS[stage] || String(stage);
    stageEl.classList.toggle("is-done", state === "done");
    stageEl.classList.toggle("is-error", state === "error");
  }

  if (meta != null) {
    if (metaEl) metaEl.textContent = String(meta);
    if (fMeta) fMeta.textContent = meta ? `${meta} • Tap to open` : "Tap to view details";
  }

  [fill, fFill].forEach((bar) => {
    if (!bar) return;
    bar.classList.toggle("is-done", state === "done");
    bar.classList.toggle("is-error", state === "error");
  });

  if (rgJobState.active && !isAddModalOpen()) {
    syncFloatingJobPillVisibility(true);
  }
}

function resetProgressUI() {
  clearTimeout(rgAutoCloseTimer);
  rgJobState.lastPct = 0;
  const wrap = document.getElementById("rgProgressWrap");
  const fill = document.getElementById("rgProgressFill");
  const label = document.getElementById("rgProgressText");
  const pctEl = document.getElementById("rgProgressPct");
  const stageEl = document.getElementById("rgProgressStage");
  const metaEl = document.getElementById("rgProgressMetaText");

  if (wrap) {
    wrap.classList.add("hidden");
    wrap.dataset.pct = "0";
  }
  if (fill) {
    fill.style.width = "0%";
    fill.classList.remove("is-done", "is-error", "is-indeterminate");
  }
  if (label) label.textContent = "Queue mein hai...";
  if (pctEl) pctEl.textContent = "0%";
  if (stageEl) {
    stageEl.textContent = "Queued";
    stageEl.classList.remove("is-done", "is-error");
  }
  if (metaEl) metaEl.textContent = "";
  syncFloatingJobPillVisibility(false);
}

function makeJobError(message) {
  const err = new Error(message || "Job failed");
  err.isJobError = true;
  return err;
}

function syncSubmitButtonForJob(isBusy, kind = "link") {
  const btn = document.getElementById("submitReelBtn");
  if (!btn) return;
  btn.disabled = Boolean(isBusy);
  if (isBusy) {
    btn.textContent = kind === "upload" ? "Uploading..." : "Saving...";
  } else {
    btn.textContent = addModalMode === "upload" ? "Upload & Save" : "Save Post";
  }
}

async function pollReelJob(jobId, opts = {}) {
  const mapPct = opts.mapPct || ((p) => p);
  const maxRetries = opts.maxRetries || 18;
  let missed = 0;

  while (true) {
    await new Promise((resolve) => setTimeout(resolve, document.hidden ? 2000 : 1000));
    try {
      const res = await fetch(`${BACKEND_URL}/api/reels/jobs/${encodeURIComponent(jobId)}`, {
        cache: "no-store",
      });

      if (res.status === 404) {
        throw makeJobError("Job expire ho gayi ya Termux server restart hua — feed refresh karke check karein.");
      }
      if (!res.ok) {
        const httpErr = new Error(`Status HTTP ${res.status}`);
        httpErr.isTransient = true;
        throw httpErr;
      }

      const data = await res.json();
      const job = data.job;
      if (!job) throw makeJobError("Invalid job response.");
      missed = 0;

      const metaParts = [];
      if (job.speed) metaParts.push(job.speed);
      if (job.eta) metaParts.push(`ETA ${job.eta}`);

      if (job.status === "done") {
        setProgressUI(100, job.message || "Saved successfully!", "", "done", "done");
        return job;
      }
      if (job.status === "error") {
        const msg = job.error || job.message || "Processing failed.";
        setProgressUI(100, msg, "", "error", "error");
        throw makeJobError(msg);
      }

      setProgressUI(
        mapPct(typeof job.progress === "number" ? job.progress : rgJobState.lastPct),
        job.message || "Processing...",
        metaParts.join(" • "),
        job.stage || "downloading",
        ""
      );
    } catch (err) {
      if (err && err.isJobError) throw err;
      // Don't burn retry budget while mobile tab is suspended in background
      if (document.hidden) continue;
      missed += 1;
      if (missed >= maxRetries) {
        const weakMsg = "Connection weak hai — video background mein save ho rahi hogi.";
        setProgressUI(null, weakMsg, "Thodi der mein Sync dabayein", "error", "error");
        throw makeJobError(weakMsg);
      }
      setProgressUI(null, "Network reconnect ho raha hai...", `Retry ${missed}/${maxRetries}`, "uploading", "");
    }
  }
}

function uploadFileWithProgress(formData, savedToAdult, fileSizeBytes = 0) {
  return new Promise((resolve, reject) => {
    setProgressUI(1, "Device se server par upload ho raha hai...", "", "device_upload", "");
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${BACKEND_URL}/api/reels/upload-async`);
    xhr.timeout = 15 * 60 * 1000;

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) {
        const ratio = e.loaded / e.total;
        const upPct = Math.max(1, Math.round(ratio * 45));
        const mbDone = (e.loaded / (1024 * 1024)).toFixed(1);
        const mbTot = (e.total / (1024 * 1024)).toFixed(1);
        setProgressUI(
          upPct,
          `Server upload ${Math.round(ratio * 100)}% (${mbDone} / ${mbTot} MB)`,
          "",
          "device_upload",
          ""
        );
      }
    };

    xhr.onload = async () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText || "{}"); } catch (_) {}

      if (xhr.status === 404 || xhr.status === 405) {
        const msg = "Backend update baaki hai — nayi main.py (3.2.0-async-progress) git pull karke start.sh chalayein.";
        setProgressUI(100, msg, "", "error", "error");
        return reject(makeJobError(msg));
      }
      if (xhr.status === 413) {
        const msg = "File limit se badi hai — Cloudflare ke free plan par direct upload aam taur par ~100 MB tak limited hai; badi video (2 GB tak) ke liye Link URL tab use karein.";
        setProgressUI(100, msg, "", "error", "error");
        return reject(makeJobError(msg));
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        const msg = data.detail?.message || data.detail || `Upload error (${xhr.status})`;
        setProgressUI(100, msg, "", "error", "error");
        return reject(makeJobError(msg));
      }

      const jobId = data.job_id;
      if (!jobId) {
        const msg = "Server ne job_id nahi diya.";
        setProgressUI(100, msg, "", "error", "error");
        return reject(makeJobError(msg));
      }

      rgJobState.jobId = String(jobId);
      saveActiveJobMeta({
        jobId: String(jobId),
        kind: "upload",
        category: rgJobState.category,
        savedToAdult,
      });

      try {
        const job = await pollReelJob(jobId, {
          mapPct: (p) => 45 + Math.round((p / 100) * 55),
        });
        resolve(job);
      } catch (err) {
        reject(err);
      }
    };

    xhr.onerror = () => {
      const msg =
        fileSizeBytes > 95 * 1024 * 1024
          ? "Upload block hua — Cloudflare ke free plan par direct upload aam taur par ~100 MB tak limited hai; Link URL se ~2 GB tak save kar sakte hain."
          : "Upload connection toot gaya — network check karke dubara try karein.";
      setProgressUI(100, msg, "", "error", "error");
      reject(makeJobError(msg));
    };

    xhr.ontimeout = () => {
      const msg = "Upload timeout ho gaya.";
      setProgressUI(100, msg, "", "error", "error");
      reject(makeJobError(msg));
    };

    xhr.send(formData);
  });
}

async function finishCompletedJob(job, { kind, finalCategory, savedToAdult, url = "" }) {
  const wasModalOpen = isAddModalOpen();
  const savedCount = Array.isArray(job?.items) ? job.items.length : 0;
  const feedback = document.getElementById("formFeedback");
  if (feedback) feedback.textContent = "";

  if (kind === "link") {
    const urlInput = document.getElementById("reelUrlInput");
    if (urlInput) urlInput.value = "";
    lastAutoAdultUrl = "";
    if (url) dismissedClipboardUrl = url;
  } else {
    const fileInput = document.getElementById("reelFileInput");
    const creatorInput = document.getElementById("reelCreatorInput");
    if (fileInput) fileInput.value = "";
    if (creatorInput) creatorInput.value = "";
  }
  const titleInput = document.getElementById("reelTitleInput");
  if (titleInput) titleInput.value = "";

  const savedToAdultFull = isAdultFullCategoryName(finalCategory);
  showToast(
    savedToAdultFull
      ? (kind === "upload" ? "Uploaded in 18+ Adult Full!" : "Saved in 18+ Adult Full!")
      : (savedToAdult
          ? (kind === "upload" ? "Uploaded in 18+ Adult Vault!" : "Saved in 18+ Adult Vault!")
          : (savedCount > 1
              ? `Saved ${savedCount} photos in ${finalCategory}!`
              : (kind === "upload" ? `Uploaded in ${finalCategory}!` : `Saved in ${finalCategory}!`)))
  );

  await fetchReels();

  clearTimeout(rgAutoCloseTimer);
  rgAutoCloseTimer = setTimeout(() => {
    if (isAddModalOpen()) closeAddReelModal(false);
    resetProgressUI();
    if (wasModalOpen) {
      if (savedToAdultFull) {
        profileSubTab = "adult";
        profileAdultMode = "full";
        switchTab("profile");
      } else if (savedToAdult) {
        openAdultTabFromDock(job?.reel?.id || null);
      } else {
        switchTab("home");
      }
    } else if (activeTab === "home") {
      renderHomeFeed();
    }
  }, 650);
}

async function submitReelPayload({ url, customTitle, chosenCategory }) {
  if (rgJobState.active) {
    showToast("Ek save/upload already chal raha hai...");
    return;
  }
  ensureProgressDom();
  const feedback = document.getElementById("formFeedback");
  const finalCategory = isPornhubUrl(url) && !isAdultCategoryName(chosenCategory) ? ADULT_CATEGORY : chosenCategory;
  const savedToAdult = isAdultCategoryName(finalCategory) || isPornhubUrl(url);

  try { document.activeElement?.blur?.(); } catch (_) {}
  clearDuplicateWarning();
  clearTimeout(rgAutoCloseTimer);

  rgJobState = {
    active: true,
    jobId: "",
    kind: "link",
    category: finalCategory,
    savedToAdult,
    lastPct: 0,
  };
  syncSubmitButtonForJob(true, "link");
  if (feedback) feedback.textContent = "";
  setProgressUI(
    2,
    savedToAdult ? "18+ Vault queue mein ja raha hai..." : "Queue mein daal rahe hain...",
    "",
    "queued",
    ""
  );

  try {
    const resp = await fetch(`${BACKEND_URL}/api/reels/process-async`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        user_id: await getCurrentUserId(),
        title: customTitle,
        category: finalCategory,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.status === 404 || resp.status === 405) {
      throw makeJobError("Backend update baaki hai — nayi main.py (3.2.0-async-progress) git pull karke start.sh chalayein.");
    }
    if (!resp.ok) {
      throw makeJobError(data.detail?.message || data.detail || `Failed (${resp.status})`);
    }

    const jobId = data.job_id;
    if (!jobId) throw makeJobError("Server ne job_id nahi diya.");

    rgJobState.jobId = String(jobId);
    saveActiveJobMeta({
      jobId: String(jobId),
      kind: "link",
      category: finalCategory,
      savedToAdult,
      url,
    });

    if (data.reused) {
      showToast("Yeh link already save ho raha hai — live progress dikh raha hai.");
    }

    const job = await pollReelJob(jobId);
    saveActiveJobMeta(null);
    rgJobState.active = false;
    rgJobState.jobId = "";
    syncSubmitButtonForJob(false, "link");
    syncFloatingJobPillVisibility(false);
    await finishCompletedJob(job, { kind: "link", finalCategory, savedToAdult, url });
  } catch (err) {
    saveActiveJobMeta(null);
    rgJobState.active = false;
    rgJobState.jobId = "";
    syncFloatingJobPillVisibility(false);
    const msg = err.message || "Save failed.";
    setProgressUI(100, msg, "", "error", "error");
    if (feedback) feedback.textContent = `Error: ${msg}`;
    if (!isAddModalOpen()) showToast(`Error: ${msg}`);
    syncSubmitButtonForJob(false, "link");
  }
}

async function handleAddReel(event) {
  event.preventDefault();
  if (rgJobState.active) {
    showToast("Pehle chal rahi video complete hone dein...");
    return;
  }

  const customTitle = document.getElementById("reelTitleInput").value.trim() || null;
  let chosenCategory = document.getElementById("reelCategorySelect").value;
  if (chosenCategory === "__NEW__") {
    chosenCategory = formatCategoryLabel(document.getElementById("customCategoryInput").value);
    if (!chosenCategory) {
      showToast("Nayi category ka naam likhein");
      return;
    }
    saveCustomCategory(chosenCategory);
  }

  if (addModalMode === "upload") {
    const fileInput = document.getElementById("reelFileInput");
    const file = fileInput.files?.[0];
    if (!file) return;
    ensureProgressDom();
    const savedToAdult = isAdultCategoryName(chosenCategory);
    const feedback = document.getElementById("formFeedback");

    try { document.activeElement?.blur?.(); } catch (_) {}
    clearTimeout(rgAutoCloseTimer);

    rgJobState = {
      active: true,
      jobId: "",
      kind: "upload",
      category: chosenCategory,
      savedToAdult,
      lastPct: 0,
    };
    syncSubmitButtonForJob(true, "upload");
    if (feedback) feedback.textContent = "";

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("user_id", await getCurrentUserId());
      fd.append("category", chosenCategory);
      if (customTitle) fd.append("title", customTitle);
      const creator = (document.getElementById("reelCreatorInput").value || "").trim();
      if (creator) fd.append("creator", creator);

      const job = await uploadFileWithProgress(fd, savedToAdult, file.size || 0);
      saveActiveJobMeta(null);
      rgJobState.active = false;
      rgJobState.jobId = "";
      syncSubmitButtonForJob(false, "upload");
      syncFloatingJobPillVisibility(false);
      await finishCompletedJob(job, { kind: "upload", finalCategory: chosenCategory, savedToAdult });
    } catch (err) {
      saveActiveJobMeta(null);
      rgJobState.active = false;
      rgJobState.jobId = "";
      syncFloatingJobPillVisibility(false);
      const msg = err.message || "Upload failed.";
      if (feedback) feedback.textContent = `Error: ${msg}`;
      if (!isAddModalOpen()) showToast(`Error: ${msg}`);
      syncSubmitButtonForJob(false, "upload");
    }
    return;
  }

  const url = document.getElementById("reelUrlInput").value.trim();
  const finalCategory = isPornhubUrl(url) && !isAdultCategoryName(chosenCategory) ? ADULT_CATEGORY : chosenCategory;
  const existingMatch = findDuplicateReel(url);
  if (existingMatch) {
    pendingDuplicatePayload = { url, customTitle, chosenCategory: finalCategory };
    const existingLabel = isAdultFullItem(existingMatch)
      ? "18+ Adult Full"
      : (isAdultItem(existingMatch) ? "18+ Adult" : (existingMatch.category || "General"));
    document.getElementById("duplicateWarningText").textContent = `Already saved in ${existingLabel}.`;
    document.getElementById("duplicateWarningBox").classList.remove("hidden");
    return;
  }
  await submitReelPayload({ url, customTitle, chosenCategory: finalCategory });
}

async function resumeActiveJobIfAny() {
  const saved = loadActiveJobMeta();
  if (!saved || !saved.jobId || rgJobState.active) return;
  ensureProgressDom();

  rgJobState = {
    active: true,
    jobId: String(saved.jobId),
    kind: saved.kind === "upload" ? "upload" : "link",
    category: saved.category || "General",
    savedToAdult: Boolean(saved.savedToAdult),
    lastPct: 5,
  };
  syncSubmitButtonForJob(true, rgJobState.kind);
  setProgressUI(5, "Background save track ho raha hai...", "", "downloading", "");
  syncFloatingJobPillVisibility(!isAddModalOpen());

  try {
    const mapPct = rgJobState.kind === "upload" ? (p) => 45 + Math.round((p / 100) * 55) : (p) => p;
    const job = await pollReelJob(rgJobState.jobId, { mapPct });
    saveActiveJobMeta(null);
    rgJobState.active = false;
    rgJobState.jobId = "";
    syncSubmitButtonForJob(false, rgJobState.kind);
    syncFloatingJobPillVisibility(false);
    await finishCompletedJob(job, {
      kind: rgJobState.kind,
      finalCategory: saved.category || "General",
      savedToAdult: Boolean(saved.savedToAdult),
      url: saved.url || "",
    });
  } catch (err) {
    saveActiveJobMeta(null);
    rgJobState.active = false;
    rgJobState.jobId = "";
    syncSubmitButtonForJob(false, rgJobState.kind);
    syncFloatingJobPillVisibility(false);
    resetProgressUI();
  }
}

async function confirmAddDuplicateReel() {
  if (pendingDuplicatePayload) await submitReelPayload({ ...pendingDuplicatePayload });
}

// ==================== PLAYER MODAL & SWIPE-RIGHT TO CLOSE ====================
function setupPlayerSwipeClose() {
  const card = document.getElementById("playerModalCard");
  if (!card || card.dataset.swipeBound) return;
  card.dataset.swipeBound = "1";
  let sx = 0, sy = 0, tracking = false;
  card.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || e.target.closest("#detectedFacesStrip") || e.target.closest("#modalScrubTrack")) {
      tracking = false; return;
    }
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    tracking = true;
  }, { passive: true });
  card.addEventListener("touchend", (e) => {
    if (!tracking || !e.changedTouches.length) return;
    tracking = false;
    if (e.changedTouches[0].clientX - sx > 85 && Math.abs(e.changedTouches[0].clientY - sy) < 60) closePlayer(false);
  }, { passive: true });
}

function openPlayer(reelId) {
  const reel = allReels.find((r) => String(r.id) === String(reelId));
  if (!reel) return;
  setupModalVideoSync();
  setupModalSceneScrubber();

  activePlayerReelId = reel.id;
  activePlayerIsPhoto = isPhotoItem(reel);
  activePlayerIsAdult = isAdultItem(reel);
  activePlayerIsAdultFull = isAdultFullItem(reel);
  modalSeekTargetTime = null;
  clearTimeout(modalSeekResetTimer);
  stopModalScrubRaf();
  cancelModalPreviewWarmup();

  if (isSwipeTabActive()) {
    pauseAllReelsTabVideos(true);
    document.getElementById("reelsScrubberPopup")?.classList.add("hidden");
  }

  const brandEl = document.getElementById("playerHeaderBrand");
  if (brandEl) {
    brandEl.textContent = activePlayerIsAdultFull
      ? "18+ Adult Full"
      : (activePlayerIsAdult ? "18+ Adult Vault" : "Reelgram");
    brandEl.style.color = activePlayerIsAdultFull ? "#fda4af" : (activePlayerIsAdult ? "#fecaca" : "#ffffff");
  }

  const creator = (reel.ig_username || (activePlayerIsAdult ? "@pornhub" : "@reelgram_creator")).replace(/^@/, "").trim();
  document.getElementById("modalTitle").textContent = getCleanTitle(reel);
  document.getElementById("modalCreatorBtn").textContent = creator;
  document.getElementById("modalCaptionUser").textContent = creator;

  const thumb = getMediaThumbUrl(reel);
  const photoFallback = getPhotoFallbackUrl(reel);
  const modalImg = document.getElementById("modalAvatarImg");
  const modalInit = document.getElementById("modalAvatarInitial");
  modalInit.textContent = (creator[0] || "R").toUpperCase();
  if (thumb) {
    modalImg.dataset.fbTried = "";
    modalImg.onerror = () => handleImgFallback(modalImg, photoFallback);
    modalImg.src = thumb;
    modalImg.classList.remove("hidden");
    modalInit.classList.add("hidden");
  } else {
    modalImg.classList.add("hidden");
    modalInit.classList.remove("hidden");
  }

  applyModalCategoryPillStyle(
    activePlayerIsAdultFull ? ADULT_FULL_CATEGORY : (activePlayerIsAdult ? ADULT_CATEGORY : (reel.category || "General"))
  );

  const streamUrl = getStreamUrl(reel.id);
  const video = document.getElementById("modalVideo");
  const photoImg = document.getElementById("modalPhotoImg");
  const muteBtn = document.getElementById("modalMuteBtn");
  const scrubBar = document.getElementById("modalScrubberBar");

  unloadPreviewVideo(document.getElementById("modalScrubberPreviewVid"), "loadedSrc");
  modalPreviewSeeking = false;
  modalPendingSeekTime = null;
  modalLastPreviewSeekAt = 0;
  setModalVideoLoading(false);

  if (activePlayerIsPhoto) {
    video.dataset.closing = "1";
    video.onerror = null;
    video.pause();
    video.removeAttribute("src");
    video.removeAttribute("poster");
    video.dataset.streamSrc = "";
    video.load();
    video.classList.add("hidden");
    muteBtn?.classList.add("hidden");
    scrubBar?.classList.add("hidden");
    if (photoImg) {
      photoImg.dataset.fbTried = "";
      photoImg.classList.remove("hidden", "is-zoomed");
      photoImg.onerror = () => handleImgFallback(photoImg, streamUrl);
      photoImg.src = thumb || streamUrl;
    }
    syncModalVideoLayout();
    syncModalPlayOverlay();
  } else {
    if (photoImg) { photoImg.classList.add("hidden"); photoImg.classList.remove("is-zoomed"); photoImg.removeAttribute("src"); }
    video.dataset.closing = "0";
    video.dataset.retried = "0";
    video.classList.remove("hidden");
    muteBtn?.classList.remove("hidden");
    scrubBar?.classList.remove("hidden");
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.preload = "auto";
    video.poster = thumb;
    video.dataset.streamSrc = streamUrl;
    video.muted = false;
    video.defaultMuted = false;
    video.removeAttribute("muted");
    video.playbackRate = 1;
    syncModalSpeedLabel();
    syncModalVideoLayout();

    video.onerror = () => {
      if (video.dataset.closing === "1" || !video.getAttribute("src") || !activePlayerReelId) return;
      if (video.dataset.retried !== "1") {
        video.dataset.retried = "1";
        setTimeout(() => {
          if (video.dataset.closing === "1" || !activePlayerReelId) return;
          video.src = getStreamUrl(reel.id, Date.now());
          video.play().catch(() => {});
        }, 500);
        return;
      }
      setModalVideoLoading(false);
      syncModalPlayOverlay();
      showToast("Video load nahi hui");
    };

    // Single src assignment (no redundant .load() call that cancels first Range request)
    video.src = streamUrl;
    syncModalMuteIcon();
    syncModalPlayOverlay();

    const p = video.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        syncModalAllControls();
      }).catch(() => {
        if (video.dataset.closing === "1") return;
        video.muted = true;
        video.defaultMuted = true;
        video.setAttribute("muted", "");
        syncModalMuteIcon();
        video.play().then(() => syncModalAllControls()).catch(() => syncModalPlayOverlay());
      });
    }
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
  runApplePhotosFaceSuggestions(reel, false);
}

function closePlayer(fromPopState = false) {
  if (!fromPopState) popNavLayerProgrammatically("player");
  activeFaceScanToken += 1;
  isModalScrubbing = false;
  modalSeekTargetTime = null;
  clearTimeout(modalSeekResetTimer);
  clearTimeout(modalPreviewThrottleTimer);
  modalPreviewThrottleTimer = null;
  modalPreviewPendingThrottleTime = null;
  clearTimeout(modalPreviewWatchdogTimer);
  cancelModalPreviewWarmup();
  stopModalScrubRaf();

  activePlayerIsPhoto = false;
  activePlayerIsAdult = false;
  activePlayerIsAdultFull = false;
  setModalVideoLoading(false);
  document.getElementById("modalScrubberPopup")?.classList.add("hidden");
  document.getElementById("modalSeekFeedback")?.classList.add("hidden");
  const speedBtn = document.getElementById("modalSpeedBtn");
  if (speedBtn) speedBtn.textContent = "1x";

  const video = document.getElementById("modalVideo");
  video.dataset.closing = "1";
  video.onerror = null;
  video.pause();
  video.playbackRate = 1;
  video.removeAttribute("src");
  video.removeAttribute("poster");
  video.dataset.streamSrc = "";
  video.classList.remove("hidden");
  video.load();
  syncModalPlayOverlay();

  const photoImg = document.getElementById("modalPhotoImg");
  if (photoImg) { photoImg.classList.add("hidden"); photoImg.classList.remove("is-zoomed"); photoImg.removeAttribute("src"); }
  document.getElementById("modalScrubberBar")?.classList.remove("hidden");
  document.getElementById("modalMuteBtn")?.classList.remove("hidden");

  unloadPreviewVideo(document.getElementById("modalScrubberPreviewVid"), "loadedSrc");

  activePlayerReelId = null;
  const modal = document.getElementById("playerModal");
  modal.style.backdropFilter = "";
  modal.style.webkitBackdropFilter = "";
  modal.classList.add("hidden");
  modal.classList.remove("flex");

  if (isSwipeTabActive() && activeReelSlideIdx >= 0) {
    setTimeout(() => activateReelSlide(activeReelSlideIdx, false), 80);
  }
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
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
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
    const imported = Array.isArray(parsed.reels) ? parsed.reels : Array.isArray(parsed) ? parsed : [];
    const byId = new Map(allReels.map((r) => [String(r.id), r]));
    for (const item of imported) if (item?.id != null && !byId.has(String(item.id))) byId.set(String(item.id), item);
    allReels = Array.from(byId.values());
    renderStoryCategories();
    updateHomeCategorySwipeBanner();
    renderHomeFeed();
    renderExploreGrid();
    renderProfileTab();
    syncProfileDpUi();
    if (isSwipeTabActive()) renderReelsTab();
    showToast(`Imported ${imported.length} items`);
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
  try { history.replaceState({ rgBase: true }, ""); } catch (_) {}
  setupPlayerSwipeClose();
  setupModalVideoSync();
  setupModalSceneScrubber();
  syncMediaFilterUi();
  ensureProgressDom();

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  switchTab("home", true);
  if (IS_LOCAL_HOST) showToast("⚡ Local Wi-Fi Turbo ON");
  syncProfileDpUi();

  const params = new URLSearchParams(window.location.search);
  const rawShared = [params.get("add_url"), params.get("url"), params.get("text"), params.get("title")].filter(Boolean).join(" ");
  const urlMatch = rawShared.match(/https?:\/\/[^\s"'<>]+/i);
  const sharedUrl = urlMatch ? urlMatch[0].trim() : "";
  if (sharedUrl) {
    setAddModalMode("url");
    document.getElementById("reelUrlInput").value = sharedUrl;
    openAddReelModal(true, isPornhubUrl(sharedUrl));
    autoSelectAdultIfPornhub(sharedUrl);
    history.replaceState({ rgBase: true }, "", window.location.pathname);
  }

  if (sbClient?.auth) {
    const { data } = await sbClient.auth.getSession();
    syncAuthUi(data?.session?.user || null);
  }
  await fetchReels();
  resumeActiveJobIfAny();

  if (!sharedUrl) checkClipboardForMediaLink("focus");
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkClipboardForMediaLink("focus"); });
  window.addEventListener("focus", () => checkClipboardForMediaLink("focus"));
}

initApp();
