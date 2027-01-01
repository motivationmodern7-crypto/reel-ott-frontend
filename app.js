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
let selectedCreatorScope = "normal"; // "normal" | "adult"
let gallerySearchQuery = "";
let gallerySortMode = "latest"; // "latest" | "oldest" | "random"
let galleryPageSize = 30;
let galleryVisibleCount = 30;
let galleryShuffleSeed = 1;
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
  else if (topLayer === "thumbRefresh") closeThumbRefreshModal(true);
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

function normalizeCreatorHandle(raw) {
  return String(raw || "").trim().replace(/^@+/, "").trim().toLowerCase();
}

function getReelCreatorKey(reel, fallback = "reelgram_creator") {
  const norm = normalizeCreatorHandle(reel?.ig_username);
  return norm || normalizeCreatorHandle(fallback);
}

// ==================== PHOTO / VIDEO & THUMBNAIL FALLBACK HELPERS ====================
function isPhotoItem(reel) {
  if (!reel) return false;
  const mediaType = String(reel.media_type || reel.mime_type || reel.type || "").toLowerCase();
  if (mediaType.includes("image") || mediaType === "photo") return true;
  const rawUrl = String(reel.file_url || reel.media_url || reel.video_url || "").toLowerCase();
  const cleanUrl = rawUrl.split("?")[0];
  if (/\.(jpe?g|png|webp|gif|heic|avif)$/i.test(cleanUrl)) return true;
  if (/[?&]type=(?:photo|image)(?:&|$)/i.test(rawUrl)) return true;
  const thumbUrl = String(reel.thumbnail_url || "").toLowerCase();
  if (/[?&]type=(?:photo|image)(?:&|$)/i.test(thumbUrl)) return true;
  const srcUrl = String(reel.source_url || "").toLowerCase();
  if (/tiktok\.com\/(?:@[^/]+\/)?photo\/\d+/i.test(srcUrl)) return true;
  return false;
}

let globalThumbBust = 0;
let thumbRefreshPollTimer = null;
let isThumbRefreshRunning = false;

function getStreamUrl(reelId, cacheBust = 0) {
  const base = `${BACKEND_URL}/api/reels/${encodeURIComponent(reelId)}/stream`;
  return cacheBust ? `${base}?r=${cacheBust}` : base;
}

function getBackendThumbUrl(reelId, cacheBust = 0) {
  if (reelId == null) return "";
  const base = `${BACKEND_URL}/api/reels/${encodeURIComponent(reelId)}/thumbnail`;
  const bust = cacheBust || globalThumbBust;
  return bust ? `${base}?v=${encodeURIComponent(bust)}` : base;
}

function normalizeBackendThumbOrigin(rawUrl) {
  const u = String(rawUrl || "").trim();
  if (!u) return "";
  // Rewrite backend /api/reels/... URLs to active BACKEND_URL (works on Local Wi-Fi Turbo & Vercel!)
  const match = u.match(/^https?:\/\/[^/]+(\/api\/reels\/[^?#]+\/(?:thumbnail|photo\.[a-z0-9]+|stream)(?:\?.*)?)$/i);
  if (match) return `${BACKEND_URL}${match[1]}`;
  if (u.startsWith("/api/reels/")) return `${BACKEND_URL}${u}`;
  return u;
}

function appendThumbBust(url) {
  if (!url || !globalThumbBust) return url;
  if (!url.includes("/api/reels/")) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}cb=${globalThumbBust}`;
}

function getMediaThumbUrl(reel) {
  if (!reel) return "";
  const rawThumb = String(reel.thumbnail_url || "").trim();
  if (rawThumb) {
    return appendThumbBust(normalizeBackendThumbOrigin(rawThumb));
  }
  if (reel.id != null) {
    return getBackendThumbUrl(reel.id);
  }
  if (isPhotoItem(reel)) {
    const alt = String(reel.file_url || reel.video_url || "").trim();
    if (alt) return alt;
  }
  return "";
}

function getPhotoFallbackUrl(reel) {
  if (!reel || reel.id == null) return "";
  if (isPhotoItem(reel)) return getStreamUrl(reel.id);
  // Auto-heal broken legacy Supabase video thumbnails by falling back to Telegram backend thumbnail!
  return getBackendThumbUrl(reel.id, Date.now());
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
  galleryVisibleCount = galleryPageSize;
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
    const frameEl = document.getElementById("reelsViewportFrame") || document.getElementById("tabReels");
    const appRect = frameEl.getBoundingClientRect();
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
function extractAllUrls(rawText) {
  const matches = String(rawText || "").match(/https?:\/\/[^\s"'<>,]+/gi) || [];
  const seen = new Set();
  const urls = [];
  for (const raw of matches) {
    const cleaned = raw.trim().replace(/[),.;]+$/, "");
    if (!cleaned) continue;
    const norm = normalizeUrlComparable(cleaned);
    if (!seen.has(norm)) {
      seen.add(norm);
      urls.push(cleaned);
    }
  }
  return urls;
}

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

function formatFileSizeShort(bytes) {
  const b = Number(bytes) || 0;
  if (b >= 1024 * 1024 * 1024) return `${(b / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (b >= 1024 * 1024) return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  if (b >= 1024) return `${Math.round(b / 1024)} KB`;
  return `${b} B`;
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

function updateAddFormHintsAndBtn() {
  const btn = document.getElementById("submitReelBtn");
  const urlHint = document.getElementById("selectedUrlsHint");
  const fileHint = document.getElementById("selectedFilesHint");

  if (addModalMode === "upload") {
    const files = Array.from(document.getElementById("reelFileInput")?.files || []);
    if (fileHint) {
      if (files.length > 0) {
        const totalBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
        fileHint.textContent = files.length === 1
          ? `1 file selected (${formatFileSizeShort(totalBytes)})`
          : `${files.length} files selected (${formatFileSizeShort(totalBytes)} total)`;
        fileHint.classList.remove("hidden");
      } else {
        fileHint.textContent = "";
        fileHint.classList.add("hidden");
      }
    }
    if (btn) {
      btn.disabled = false;
      btn.textContent = files.length > 1
        ? `Upload ${files.length} Files to Queue`
        : "Upload & Add to Queue";
    }
    return;
  }

  const rawVal = document.getElementById("reelUrlInput")?.value || "";
  const urls = extractAllUrls(rawVal);
  if (urlHint) {
    if (urls.length > 1) {
      urlHint.textContent = `${urls.length} links detected — sab ek saath queue mein jayenge`;
      urlHint.classList.remove("hidden");
    } else {
      urlHint.textContent = "";
      urlHint.classList.add("hidden");
    }
  }
  if (btn) {
    btn.disabled = false;
    btn.textContent = urls.length > 1
      ? `Add ${urls.length} Links to Queue`
      : (hasActiveRgJobs() ? "+ Add Another Reel" : "Save Post");
  }
}

function handleAddUrlInput() {
  clearDuplicateWarning();
  const val = (document.getElementById("reelUrlInput")?.value || "").trim();
  const urls = extractAllUrls(val);
  const firstPh = urls.find((u) => isPornhubUrl(u));
  if (firstPh) autoSelectAdultIfPornhub(firstPh);
  updateAddFormHintsAndBtn();
}

function handleAddUrlKeydown(event) {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    document.getElementById("addReelForm")?.requestSubmit?.();
  }
}

function handleAddFilesSelected() {
  updateAddFormHintsAndBtn();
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

function appendUrlToInput(newUrl) {
  const input = document.getElementById("reelUrlInput");
  if (!input || !newUrl) return;
  const existing = extractAllUrls(input.value);
  const normNew = normalizeUrlComparable(newUrl);
  if (!existing.some((u) => normalizeUrlComparable(u) === normNew)) {
    input.value = existing.length ? `${existing.join("\n")}\n${newUrl}` : newUrl;
  }
  input.focus();
  updateAddFormHintsAndBtn();
}

function applyDetectedClipboardUrl() {
  if (!detectedClipboardUrl) return;
  appendUrlToInput(detectedClipboardUrl);
  autoSelectAdultIfPornhub(detectedClipboardUrl);
  dismissedClipboardUrl = detectedClipboardUrl;
  hideModalClipboardBanner();
  hideFloatingClipboardPill();
  clearDuplicateWarning();
  showToast("Link added!");
}

async function pasteFromClipboardManual() {
  if (!navigator.clipboard?.readText) return showToast("Clipboard access supported nahi hai");
  try {
    const text = await navigator.clipboard.readText();
    const urls = extractAllUrls(text);
    if (!urls.length) return showToast("Clipboard mein koi link nahi mila");
    for (const u of urls) appendUrlToInput(u);
    const firstPh = urls.find((u) => isPornhubUrl(u));
    if (firstPh) autoSelectAdultIfPornhub(firstPh);
    detectedClipboardUrl = urls[0];
    dismissedClipboardUrl = urls[0];
    hideModalClipboardBanner();
    hideFloatingClipboardPill();
    clearDuplicateWarning();
    showToast(urls.length > 1 ? `${urls.length} links pasted!` : "Link pasted!");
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
      const existing = extractAllUrls(document.getElementById("reelUrlInput")?.value || "");
      const alreadyInInput = existing.some((u) => normalizeUrlComparable(u) === normalizeUrlComparable(mediaUrl));
      if (!alreadyInInput && !findActiveJobByUrl(mediaUrl)) showModalClipboardBanner(mediaUrl);
      return;
    }
    if (hasActiveRgJobs()) return;
    if (mediaUrl === dismissedClipboardUrl || findDuplicateReel(mediaUrl) || findActiveJobByUrl(mediaUrl)) return;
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
  closePlayerSilentForNav();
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
  closePlayerSilentForNav();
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
  let list = (isAdultScope && reelsFeedFilter.type === "creator")
    ? getAdultReels()
    : getScopedPool(isAdultScope);

  if (reelsFeedFilter.type === "category" && reelsFeedFilter.value && !isAdultScope) {
    list = list.filter((r) => (r.category || "General").trim().toLowerCase() === reelsFeedFilter.value.toLowerCase());
  } else if (reelsFeedFilter.type === "creator" && reelsFeedFilter.value) {
    const targetKey = normalizeCreatorHandle(reelsFeedFilter.value);
    list = list.filter((r) => getReelCreatorKey(r, isAdultScope ? "pornhub" : "reelgram_creator") === targetKey);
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
  const deskImg = document.getElementById("deskProfileImg");
  const deskFallback = document.getElementById("deskProfileFallback");
  if (bigLetter) bigLetter.textContent = letter;
  if (navFallback) navFallback.textContent = letter;
  if (deskFallback) deskFallback.textContent = letter;
  if (dpUrl) {
    if (bigImg) { bigImg.src = dpUrl; bigImg.classList.remove("hidden"); }
    if (bigLetter) bigLetter.classList.add("hidden");
    if (navImg) { navImg.src = dpUrl; navImg.classList.remove("hidden"); }
    if (navFallback) navFallback.classList.add("hidden");
    if (deskImg) { deskImg.src = dpUrl; deskImg.classList.remove("hidden"); }
    if (deskFallback) deskFallback.classList.add("hidden");
  } else {
    if (bigImg) bigImg.classList.add("hidden");
    if (bigLetter) bigLetter.classList.remove("hidden");
    if (navImg) navImg.classList.add("hidden");
    if (navFallback) navFallback.classList.remove("hidden");
    if (deskImg) deskImg.classList.add("hidden");
    if (deskFallback) deskFallback.classList.remove("hidden");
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
        <div id="${trackId}" style="touch-action: none;" ontouchstart="handleReelsScrubStart(event, ${idx})" ontouchmove="handleReelsScrubMove(event, ${idx})" ontouchend="handleReelsScrubEnd(event, ${idx})" ontouchcancel="handleReelsScrubEnd(event, ${idx})" onmousedown="handleReelsScrubStart(event, ${idx})" onmousemove="handleReelsScrubMove(event, ${idx})" onmouseup="handleReelsScrubEnd(event, ${idx})" class="absolute bottom-[72px] lg:bottom-3 left-4 right-4 z-20 flex h-6 cursor-pointer items-center">
          <div id="${wrapId}" class="h-[3px] w-full overflow-hidden rounded-full bg-white/30 transition-all"><div id="${barId}" class="h-full w-0 rounded-full bg-white"></div></div>
        </div>`;

    return `
      <div data-reel-id="${escapeAttr(id)}" data-slide-idx="${idx}" data-active="0" class="reel-snap-slide relative flex h-full w-full snap-start snap-always items-center justify-center overflow-hidden bg-black">
        ${mediaMarkup}
        <div class="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/90 via-black/35 to-transparent"></div>
        <div class="absolute bottom-[98px] lg:bottom-11 left-4 right-16 z-10 space-y-2 text-white">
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
        <div class="absolute bottom-[100px] lg:bottom-11 right-3.5 z-10 flex flex-col items-center gap-2.5">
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

function stepReelSlide(delta) {
  const container = document.getElementById("reelsSnapContainer");
  if (!container || !currentRenderedSwipeReels.length) return;
  const cur = activeReelSlideIdx >= 0 ? activeReelSlideIdx : 0;
  const next = Math.max(0, Math.min(currentRenderedSwipeReels.length - 1, cur + delta));
  if (next === cur) return;
  const slide = container.querySelector(`.reel-snap-slide[data-slide-idx="${next}"]`);
  if (slide) slide.scrollIntoView({ behavior: "smooth" });
  activateReelSlide(next, false);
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

  document.getElementById("mainTopHeader")?.classList.toggle("hidden", isSwipe);
  document.getElementById("tabHome")?.classList.toggle("hidden", valid !== "home");
  document.getElementById("tabSearch")?.classList.toggle("hidden", valid !== "search");
  document.getElementById("tabReels")?.classList.toggle("hidden", !isSwipe);
  document.getElementById("tabProfile")?.classList.toggle("hidden", valid !== "profile");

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

  // Sync Desktop Left Glass Sidebar active highlight
  ["home", "reels", "search", "profile"].forEach((t) => {
    const dBtn = document.getElementById(`deskNav${t.charAt(0).toUpperCase() + t.slice(1)}`);
    if (dBtn) dBtn.classList.toggle("is-active", t === valid);
  });
  const dAdult = document.getElementById("deskNavAdult");
  if (dAdult) dAdult.classList.toggle("is-adult-active", valid === "adult");

  const homeIcon = document.getElementById("navIconHome");
  if (homeIcon) {
    homeIcon.setAttribute("fill", valid === "home" ? "currentColor" : "none");
    homeIcon.setAttribute("stroke", "currentColor");
    homeIcon.setAttribute("stroke-width", valid === "home" ? "0" : "1.9");
  }
  document.getElementById("navIconSearch")?.setAttribute("stroke-width", valid === "search" ? "2.5" : "1.9");
  document.getElementById("navIconReels")?.setAttribute("stroke-width", valid === "reels" ? "2.3" : "1.9");
  const navProf = document.getElementById("navIconProfile");
  if (navProf) {
    navProf.className = valid === "profile"
      ? "flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-white bg-white/15"
      : "flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-transparent bg-white/15";
  }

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
  selectedCreatorScope = "normal";
  gallerySearchQuery = "";
  galleryVisibleCount = galleryPageSize;
  const topIn = document.getElementById("galleryTopSearchInput");
  const dirIn = document.getElementById("searchInput");
  if (topIn) topIn.value = "";
  if (dirIn) dirIn.value = "";
  document.getElementById("galleryTopSearchClearBtn")?.classList.add("hidden");
  syncMediaFilterUi();
  syncGallerySortUi();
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
  const urlEl = document.getElementById("reelUrlInput");
  const fileEl = document.getElementById("reelFileInput");
  if (urlEl) urlEl.required = false;
  if (fileEl) fileEl.required = false;
  const activeCls = "rounded-xl bg-white/20 py-2 text-xs font-bold text-white transition cursor-pointer";
  const inactiveCls = "rounded-xl py-2 text-xs font-semibold text-white/55 hover:text-white transition cursor-pointer";
  document.getElementById("addModeUrlBtn").className = isUrl ? activeCls : inactiveCls;
  document.getElementById("addModeFileBtn").className = !isUrl ? activeCls : inactiveCls;
  clearDuplicateWarning();
  updateAddFormHintsAndBtn();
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

  const feedback = document.getElementById("formFeedback");
  if (feedback && !hasActiveRgJobs()) feedback.textContent = "";
  updateAddFormHintsAndBtn();
  renderUploadQueueUI();

  const modal = document.getElementById("addReelModal");
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  pushNavLayer("add");
  if (addModalMode === "url") {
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
  syncFloatingJobPillVisibility();
}

function openActiveJobModal() {
  const firstActive = rgJobs.find((j) => isJobActiveStatus(j.status));
  openAddReelModal(true, Boolean(firstActive?.savedToAdult));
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
  galleryVisibleCount = galleryPageSize;
  renderStoryCategories();
  updateHomeCategorySwipeBanner();
  renderExploreCategoryPills();
  renderHomeFeed();
  renderExploreGrid();
}

function renderStoryCategories() {
  const strip = document.getElementById("storyCategoryStrip");
  if (!strip) return;
  const normalPool = getNormalReels();
  const catPills = getNormalCategories().map((cat) => {
    const active = selectedCategory.toLowerCase() === cat.toLowerCase();
    const count = cat === "All"
      ? normalPool.length
      : normalPool.filter((r) => (r.category || "General").trim().toLowerCase() === cat.toLowerCase()).length;
    return `<button type="button" onclick="selectCategory('${escapeAttr(cat)}')" class="shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-1 text-[11.5px] transition cursor-pointer ${active ? "bg-rose-600 font-bold text-white shadow-sm shadow-rose-500/30" : "bg-white/[0.04] font-medium text-white/70 hover:bg-white/10 hover:text-white"}"><span>${escapeHtml(cat)}</span><span class="text-[10px] ${active ? "text-white/85" : "text-white/40"}">${count}</span></button>`;
  }).join("");

  const miniFaceAvatars = buildUniqueKnownFacesList(normalPool).slice(0, 5).map((f, idx) => `
    <button type="button" onclick="openKnownFaceSwipeByIndex(${idx})" title="Swipe ${escapeAttr(f.label)}" class="spatial-ring h-6 w-6 shrink-0 rounded-full p-[1.5px] active:scale-90 transition cursor-pointer">
      <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-neutral-900 text-[9px] font-bold text-white">
        ${f.avatar ? `<img src="${escapeAttr(f.avatar)}" alt="${escapeAttr(f.label)}" class="h-full w-full object-cover" />` : "F"}
      </div>
    </button>`).join("");

  strip.innerHTML = `${catPills}${miniFaceAvatars ? `<div class="ml-1.5 flex shrink-0 items-center gap-1.5 pl-2 border-l border-white/12">${miniFaceAvatars}</div>` : ""}`;
}

function renderExploreCategoryPills() {
  const el = document.getElementById("exploreCategoryPills");
  if (!el) return;
  el.innerHTML = getNormalCategories().map((cat) => {
    const active = selectedCategory.toLowerCase() === cat.toLowerCase();
    return `<button type="button" onclick="selectCategory('${escapeAttr(cat)}')" class="shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition cursor-pointer ${active ? "border-white/35 bg-white text-neutral-950 shadow-sm" : "border-white/12 bg-white/8 text-white/70 hover:bg-white/15"}">${escapeHtml(cat)}</button>`;
  }).join("");
}

// ==================== CREATOR PROFILE / FILTER ====================
function getCreatorPosts(creatorHandle, scope = "normal") {
  const targetKey = normalizeCreatorHandle(creatorHandle);
  if (!targetKey) return [];
  const isAdult = scope === "adult";
  const pool = isAdult ? getAdultReels() : getNormalReels();
  return pool.filter((r) => getReelCreatorKey(r, isAdult ? "pornhub" : "reelgram_creator") === targetKey);
}

function selectCreatorFilter(creatorHandle, event = null, scope = "auto") {
  if (event) {
    event.preventDefault?.();
    event.stopPropagation();
  }
  const cleanHandle = normalizeCreatorHandle(creatorHandle);
  if (!cleanHandle) return;

  // Auto-detect whether this creator belongs to normal or 18+ vault
  let resolvedScope = scope === "adult" ? "adult" : "normal";
  if (scope === "auto") {
    const normalHits = getCreatorPosts(cleanHandle, "normal").length;
    const adultHits = getCreatorPosts(cleanHandle, "adult").length;
    if (normalHits === 0 && adultHits > 0) resolvedScope = "adult";
    else resolvedScope = "normal";
  }

  selectedCreator = `@${cleanHandle}`;
  selectedCreatorScope = resolvedScope;
  // Reset category & media filters so the creator's full profile posts always show
  selectedCategory = "All";
  selectedMediaType = "all";
  syncMediaFilterUi();
  renderStoryCategories();
  updateHomeCategorySwipeBanner();
  renderExploreCategoryPills();
  updateCreatorBanner();
  switchTab("home");
}

function clearCreatorFilter() {
  selectedCreator = "";
  selectedCreatorScope = "normal";
  updateCreatorBanner();
  renderHomeFeed();
}

function updateCreatorBanner() {
  const bar = document.getElementById("activeCreatorBanner");
  const text = document.getElementById("activeCreatorText");
  if (!bar || !text) return;
  if (selectedCreator) {
    const posts = getCreatorPosts(selectedCreator, selectedCreatorScope).filter((r) => matchesMediaType(r));
    const scopePrefix = selectedCreatorScope === "adult" ? "18+ • " : "";
    text.textContent = `${scopePrefix}@${selectedCreator.replace(/^@+/, "")} • ${posts.length} ${posts.length === 1 ? "Post" : "Posts"}`;
    bar.classList.remove("hidden");
    bar.classList.add("flex");
  } else {
    bar.classList.add("hidden");
    bar.classList.remove("flex");
  }
}

function filterByCreatorFromModal(event = null) {
  if (event) event.stopPropagation();
  const reel = allReels.find((r) => String(r.id) === String(activePlayerReelId));
  const isAdult = reel ? isAdultItem(reel) : activePlayerIsAdult;
  const handle = reel?.ig_username || (isAdult ? "@pornhub" : "@reelgram_creator");
  closePlayerSilentForNav();
  selectCreatorFilter(handle, null, isAdult ? "adult" : "normal");
}

// ==================== FETCH & RENDER FEEDS ====================
async function getCurrentUserId() {
  return currentSessionUser?.id || DEFAULT_USER_ID;
}

let silentFetchTimer = null;
function scheduleSilentReelsRefresh(delayMs = 450) {
  clearTimeout(silentFetchTimer);
  silentFetchTimer = setTimeout(() => {
    silentFetchTimer = null;
    fetchReels({ silent: true });
  }, delayMs);
}

async function fetchReels(opts = {}) {
  const silent = Boolean(opts && opts.silent);
  const feed = document.getElementById("homeReelsFeed");
  if (!silent && feed) {
    feed.innerHTML = `<div class="py-16 text-center text-xs font-medium text-white/45">Syncing Spatial Vault...</div>`;
  }
  try {
    if (sbClient) {
      const { data, error } = await sbClient.from("user_reels").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      allReels = data || [];
    }
    // Keep user's currently selected category in Add Modal untouched during silent background sync
    const addOpen = isAddModalOpen();
    if (!silent || !addOpen) syncCategorySelectOptions();
    syncMediaFilterUi();
    renderStoryCategories();
    updateHomeCategorySwipeBanner();
    renderExploreCategoryPills();
    updateCreatorBanner();
    renderHomeFeed();
    renderExploreGrid();
    renderProfileTab();
    syncProfileDpUi();
    // Never interrupt an active swipe video during silent background refresh
    if (isSwipeTabActive() && (!silent || currentRenderedSwipeReels.length === 0)) {
      renderReelsTab();
    }
  } catch (err) {
    if (!silent && feed) {
      feed.innerHTML = `<div class="p-6 text-center text-xs text-red-400">Error: ${escapeHtml(err.message)}</div>`;
    }
  }
}

function formatRelativeDateShort(isoStr) {
  if (!isoStr) return "";
  const ts = Date.parse(isoStr);
  if (!Number.isFinite(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 30) return `${Math.floor(diffSec / 86400)}d ago`;
  try {
    return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  } catch (_) {
    return "";
  }
}

function syncGallerySortUi() {
  ["latest", "oldest", "random"].forEach((mode) => {
    const btn = document.getElementById(`sortBtn${mode.charAt(0).toUpperCase() + mode.slice(1)}`);
    if (btn) btn.classList.toggle("is-active", gallerySortMode === mode);
  });
}

function setGallerySortMode(mode) {
  const valid = ["latest", "oldest", "random"].includes(mode) ? mode : "latest";
  gallerySortMode = valid;
  if (valid === "random") galleryShuffleSeed = Math.floor(Math.random() * 999999) + 1;
  galleryVisibleCount = galleryPageSize;
  syncGallerySortUi();
  renderHomeFeed();
}

function applyGallerySort(list) {
  const arr = [...list];
  if (gallerySortMode === "oldest") {
    arr.reverse();
    return arr;
  }
  if (gallerySortMode === "random") {
    let seed = galleryShuffleSeed || 1;
    for (let i = arr.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  return arr;
}

function handleGlobalGallerySearch(val, forceHome = false) {
  gallerySearchQuery = String(val || "").trim();
  galleryVisibleCount = galleryPageSize;

  const clearBtn = document.getElementById("galleryTopSearchClearBtn");
  if (clearBtn) clearBtn.classList.toggle("hidden", !gallerySearchQuery);

  const dirInput = document.getElementById("searchInput");
  if (dirInput && dirInput.value !== val) dirInput.value = val;

  if (forceHome && activeTab !== "home" && activeTab !== "search") {
    switchTab("home");
    return;
  }

  if (activeTab === "search") {
    renderExploreGrid();
  } else {
    if (activeTab !== "home") switchTab("home");
    else renderHomeFeed();
  }
}

function handleDirectorySearchInput(val) {
  gallerySearchQuery = String(val || "").trim();
  const topIn = document.getElementById("galleryTopSearchInput");
  if (topIn && topIn.value !== val) topIn.value = val;
  document.getElementById("galleryTopSearchClearBtn")?.classList.toggle("hidden", !gallerySearchQuery);
  renderExploreGrid();
}

function clearGlobalGallerySearch() {
  gallerySearchQuery = "";
  galleryVisibleCount = galleryPageSize;
  const topIn = document.getElementById("galleryTopSearchInput");
  const dirIn = document.getElementById("searchInput");
  if (topIn) topIn.value = "";
  if (dirIn) dirIn.value = "";
  document.getElementById("galleryTopSearchClearBtn")?.classList.add("hidden");
  renderHomeFeed();
  renderExploreGrid();
}

function loadMoreGalleryItems() {
  galleryVisibleCount += galleryPageSize;
  renderHomeFeed();
}

function matchesSearchQuery(reel, q) {
  if (!q) return true;
  const needle = q.toLowerCase().replace(/^@+/, "");
  const title = String(reel?.ai_title || "").toLowerCase();
  const creator = normalizeCreatorHandle(reel?.ig_username);
  const cat = String(reel?.category || "").toLowerCase();
  return title.includes(needle) || creator.includes(needle) || cat.includes(needle);
}

function buildPeopleAndFacesSection() {
  const knownFaces = buildUniqueKnownFacesList(getNormalReels());
  if (!knownFaces.length) return "";
  const bubblesHtml = knownFaces.slice(0, 16).map((faceItem, idx) => `
    <button type="button" onclick="openKnownFaceSwipeByIndex(${idx})" class="flex shrink-0 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#131620] py-1.5 pl-1.5 pr-3 hover:border-rose-500/45 active:scale-95 transition cursor-pointer">
      <div class="spatial-ring h-8 w-8 shrink-0 rounded-full p-[1.5px]">
        <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-neutral-900">
          ${faceItem.avatar ? `<img src="${escapeAttr(faceItem.avatar)}" alt="${escapeAttr(faceItem.label)}" class="h-full w-full object-cover" />` : `<span class="text-[10px] font-bold text-white">F${idx + 1}</span>`}
        </div>
      </div>
      <div class="text-left min-w-0">
        <div class="max-w-[84px] truncate text-[11.5px] font-bold text-white">${escapeHtml(faceItem.label)}</div>
        <div class="text-[10px] text-white/45">${faceItem.reels?.length || 1} posts</div>
      </div>
    </button>`).join("");

  return `
    <section class="space-y-2">
      <div class="flex items-center justify-between px-0.5">
        <h3 class="text-xs font-extrabold uppercase tracking-wider text-white/55">People & Faces</h3>
        <span class="text-[11px] text-white/40">Tap to swipe</span>
      </div>
      <div class="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">${bubblesHtml}</div>
    </section>`;
}

function buildLeakGalleryCard(reel, isAdultCard = false) {
  const id = reel.id;
  const creator = reel.ig_username || (isAdultCard ? "@pornhub" : "@reelgram_creator");
  const cleanUser = creator.replace(/^@+/, "").trim();
  const title = getCleanTitle(reel);
  const category = isAdultFullItem(reel)
    ? "Full"
    : (isAdultCard ? "18+" : (reel.category || "General"));
  const thumb = getMediaThumbUrl(reel);
  const fallback = getPhotoFallbackUrl(reel);
  const isPhoto = isPhotoItem(reel);
  const isFull = isAdultFullItem(reel);
  const dateStr = formatRelativeDateShort(reel.created_at);
  const clickCreatorScope = isAdultCard ? "adult" : "normal";

  return `
    <article class="lg-card group flex flex-col">
      <div onclick="openPlayer('${escapeAttr(id)}')" class="relative ${isFull ? "aspect-[16/10]" : "aspect-[3/4]"} w-full cursor-pointer overflow-hidden bg-[#0a0c12]">
        ${thumb
          ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" onerror="handleImgFallback(this, '${escapeAttr(fallback)}')" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />`
          : `<div class="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-950/40 via-neutral-900 to-black text-xs font-bold text-white/30">${isPhoto ? "PHOTO" : "VIDEO"}</div>`}
        <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 opacity-90"></div>

        <!-- Top-Left Badge -->
        <div class="absolute top-2 left-2 z-10 flex items-center gap-1">
          ${isAdultCard
            ? `<span class="rounded-md bg-red-600/95 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-white shadow">${isFull ? "18+ FULL" : "18+"}</span>`
            : `<span class="rounded-md border border-white/15 bg-black/65 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-white/95 backdrop-blur-md">${isPhoto ? "PHOTO" : "VIDEO"}</span>`}
        </div>

        <!-- Top-Right Quick Options -->
        <button
          type="button"
          onclick="openPostOptions('${escapeAttr(id)}', event)"
          title="Options"
          class="absolute top-2 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-black/60 text-white/90 opacity-90 lg:opacity-0 lg:group-hover:opacity-100 backdrop-blur-md hover:bg-black/85 transition cursor-pointer"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="5" cy="12" r="1.8"></circle>
            <circle cx="12" cy="12" r="1.8"></circle>
            <circle cx="19" cy="12" r="1.8"></circle>
          </svg>
        </button>

        <!-- Center Play Hover Pill (Video Only) -->
        ${isPhoto ? "" : `
          <span class="pointer-events-none absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white backdrop-blur-md transition duration-200 group-hover:scale-110 group-hover:bg-rose-600/90">
            <svg class="h-4 w-4 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
          </span>`}

        <!-- Bottom-Left Category Tag Overlay -->
        <button
          type="button"
          onclick="event.stopPropagation(); ${isAdultCard ? `openAdultTabFromDock('${escapeAttr(id)}')` : `selectCategory('${escapeAttr(reel.category || "General")}')`}"
          class="absolute bottom-2 left-2 z-10 max-w-[75%] truncate rounded-md border border-white/15 bg-black/65 px-2 py-0.5 text-[10px] font-bold text-white/90 backdrop-blur-md hover:bg-rose-600/85 transition cursor-pointer"
        >
          #${escapeHtml(category)}
        </button>
      </div>

      <!-- Clean LeakGallery Card Footer -->
      <div class="flex flex-col gap-1 p-2.5">
        <button
          type="button"
          onclick="openPlayer('${escapeAttr(id)}')"
          class="line-clamp-1 text-left text-[12.5px] font-bold leading-snug text-white/95 hover:text-rose-300 transition cursor-pointer"
          title="${escapeAttr(title)}"
        >
          ${escapeHtml(title)}
        </button>
        <div class="flex items-center justify-between gap-2 text-[11px]">
          <button
            type="button"
            onclick="selectCreatorFilter('${escapeAttr(creator)}', event, '${clickCreatorScope}')"
            class="min-w-0 truncate font-semibold text-rose-300/90 hover:text-rose-200 hover:underline cursor-pointer"
          >
            @${escapeHtml(cleanUser)}
          </button>
          ${dateStr ? `<span class="shrink-0 text-[10px] font-medium text-white/40">${escapeHtml(dateStr)}</span>` : ""}
        </div>
      </div>
    </article>`;
}

function buildBentoMemoryCard(reel) {
  return buildLeakGalleryCard(reel, isAdultItem(reel));
}

function buildSpatialFeedCard(reel) {
  return buildLeakGalleryCard(reel, isAdultItem(reel));
}

function renderHomeFeed() {
  const feed = document.getElementById("homeReelsFeed");
  const empty = document.getElementById("homeEmptyState");
  if (!feed) return;
  syncGallerySortUi();

  // 1) Creator Profile View (when user clicks any @creator anywhere in the app)
  if (selectedCreator) {
    const isAdultCreator = selectedCreatorScope === "adult";
    const rawCreatorPosts = getCreatorPosts(selectedCreator, selectedCreatorScope).filter((reel) => {
      const cat = (reel.category || "General").trim();
      return (
        (isAdultCreator || selectedCategory === "All" || cat.toLowerCase() === selectedCategory.toLowerCase()) &&
        matchesMediaType(reel) &&
        matchesSearchQuery(reel, gallerySearchQuery)
      );
    });
    const creatorPosts = applyGallerySort(rawCreatorPosts);

    if (!creatorPosts.length) {
      feed.innerHTML = "";
      empty?.classList.remove("hidden");
      return;
    }
    empty?.classList.add("hidden");

    const cleanHandle = selectedCreator.replace(/^@+/, "");
    const firstThumb = creatorPosts.map((r) => getMediaThumbUrl(r)).find(Boolean) || "";
    const videosCount = creatorPosts.filter((r) => !isPhotoItem(r)).length;
    const photosCount = creatorPosts.length - videosCount;

    feed.className = "space-y-4";
    feed.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#131620] p-4">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="spatial-ring h-14 w-14 shrink-0 rounded-full p-[2px] shadow-lg">
            <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full border-2 border-[#0e1018] bg-white/10 text-base font-bold text-white">
              ${firstThumb ? `<img src="${escapeAttr(firstThumb)}" alt="${escapeAttr(cleanHandle)}" class="h-full w-full object-cover" />` : escapeHtml((cleanHandle[0] || "C").toUpperCase())}
            </div>
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <h2 class="truncate text-base font-extrabold text-white">@${escapeHtml(cleanHandle)}</h2>
              ${isAdultCreator ? `<span class="spatial-adult-badge">18+</span>` : ""}
            </div>
            <p class="text-xs text-white/55">${creatorPosts.length} Posts${videosCount ? ` • ${videosCount} Videos` : ""}${photosCount ? ` • ${photosCount} Photos` : ""}</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="openCreatorSwipeMode('${escapeAttr(selectedCreator)}', null, '${isAdultCreator ? "adult" : "normal"}')" class="rounded-xl bg-gradient-to-r from-rose-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow hover:brightness-110 active:scale-95 transition cursor-pointer">▶ Swipe All</button>
          <button type="button" onclick="clearCreatorFilter()" class="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 active:scale-95 transition cursor-pointer">← Back to Gallery</button>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 lg:gap-3.5">
        ${creatorPosts.map((r) => buildLeakGalleryCard(r, isAdultCreator)).join("")}
      </div>`;
    return;
  }

  // 2) Standard LeakGallery Search / Tag / Latest Gallery View
  const rawFiltered = getNormalReels().filter((reel) => {
    const cat = (reel.category || "General").trim();
    return (
      (selectedCategory === "All" || cat.toLowerCase() === selectedCategory.toLowerCase()) &&
      matchesMediaType(reel) &&
      matchesSearchQuery(reel, gallerySearchQuery)
    );
  });

  const filtered = applyGallerySort(rawFiltered);

  if (!filtered.length) {
    feed.innerHTML = "";
    empty?.classList.remove("hidden");
    return;
  }
  empty?.classList.add("hidden");

  const visibleItems = filtered.slice(0, galleryVisibleCount);
  const remainingCount = Math.max(0, filtered.length - visibleItems.length);

  let headingTitle = "Latest Gallery";
  if (gallerySearchQuery) headingTitle = `Search: "${gallerySearchQuery}"`;
  else if (selectedCategory !== "All") headingTitle = `#${selectedCategory}`;
  else if (gallerySortMode === "random") headingTitle = "Shuffled Gallery";
  else if (gallerySortMode === "oldest") headingTitle = "Oldest First";

  const mediaBadge = selectedMediaType === "photo" ? "Photos" : selectedMediaType === "video" ? "Videos" : "Posts";
  const hasAnyFilter = Boolean(gallerySearchQuery || selectedCategory !== "All" || selectedMediaType !== "all");

  const headerBarHtml = `
    <div class="flex flex-wrap items-center justify-between gap-2 px-0.5">
      <div class="flex items-center gap-2.5 min-w-0">
        <h2 class="truncate text-[16px] lg:text-[19px] font-extrabold tracking-tight text-white">${escapeHtml(headingTitle)}</h2>
        <span class="shrink-0 rounded-lg border border-white/10 bg-[#161923] px-2 py-0.5 text-[11px] font-bold text-rose-300">${filtered.length} ${mediaBadge}</span>
      </div>
      <div class="flex items-center gap-2">
        ${hasAnyFilter ? `<button type="button" onclick="goHomeAndReset()" class="rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-white/75 hover:bg-white/15 hover:text-white cursor-pointer">✕ Reset</button>` : ""}
        <button type="button" onclick="openCategorySwipeMode('${escapeAttr(selectedCategory)}', null, '${escapeAttr(selectedMediaType)}')" class="rounded-lg border border-rose-500/35 bg-rose-500/15 px-3 py-1 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer">▶ Swipe Feed</button>
      </div>
    </div>`;

  const facesBarHtml = (!gallerySearchQuery && selectedCategory === "All") ? buildPeopleAndFacesSection() : "";

  const loadMoreHtml = remainingCount > 0
    ? `
      <div class="flex flex-col items-center gap-2 pt-3">
        <button
          type="button"
          onclick="loadMoreGalleryItems()"
          class="rounded-xl border border-white/15 bg-[#161923] px-6 py-2.5 text-xs font-bold text-white hover:border-rose-500/50 hover:bg-[#1c2030] active:scale-95 transition cursor-pointer"
        >
          Load More (${remainingCount} remaining)
        </button>
        <span class="text-[11px] text-white/40">Showing ${visibleItems.length} of ${filtered.length}</span>
      </div>`
    : `<div class="pt-2 text-center text-[11px] text-white/35">Showing all ${filtered.length} ${mediaBadge.toLowerCase()}</div>`;

  feed.className = "space-y-4";
  feed.innerHTML = `
    ${headerBarHtml}
    ${facesBarHtml}
    <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 lg:gap-3.5">
      ${visibleItems.map((r) => buildLeakGalleryCard(r, false)).join("")}
    </div>
    ${loadMoreHtml}`;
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
    <button type="button" onclick="${clickFn}" class="group relative aspect-[3/4] w-full overflow-hidden rounded-xl border ${isAdultGrid ? "border-red-400/25" : "border-white/12"} bg-[#131620] cursor-pointer shadow-md">
      ${thumb ? `<img src="${escapeAttr(thumb)}" alt="${escapeAttr(title)}" loading="lazy" onerror="handleImgFallback(this, '${escapeAttr(fallback)}')" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />` : ""}
      ${isAdultGrid ? `<span class="spatial-adult-badge absolute left-1.5 top-1.5">18+</span>` : ""}
      <span class="absolute right-1.5 top-1.5 rounded-md border border-white/20 bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">${isPhoto ? "▣" : "▶"}</span>
    </button>`;
}

function buildAdultFullTile(reel) {
  return buildLeakGalleryCard(reel, true);
}

function renderCreatorsDirectory(query = "") {
  const grid = document.getElementById("creatorsDirectoryGrid");
  const countEl = document.getElementById("creatorsDirectoryCount");
  const section = document.getElementById("creatorsDirectorySection");
  if (!grid) return;

  const map = new Map();
  for (const r of getNormalReels()) {
    const key = getReelCreatorKey(r, "reelgram_creator");
    if (!key) continue;
    if (!map.has(key)) {
      map.set(key, {
        handle: `@${key}`,
        clean: key,
        count: 0,
        thumb: getMediaThumbUrl(r),
      });
    }
    const entry = map.get(key);
    entry.count += 1;
    if (!entry.thumb) entry.thumb = getMediaThumbUrl(r);
  }

  let list = Array.from(map.values()).sort((a, b) => b.count - a.count);
  const needle = String(query || "").trim().toLowerCase().replace(/^@+/, "");
  if (needle) list = list.filter((c) => c.clean.includes(needle));

  if (countEl) countEl.textContent = `${list.length} creators`;
  if (!list.length) {
    if (section) section.classList.add("hidden");
    grid.innerHTML = "";
    return;
  }
  if (section) section.classList.remove("hidden");

  grid.innerHTML = list.slice(0, 24).map((c) => `
    <button
      type="button"
      onclick="selectCreatorFilter('${escapeAttr(c.handle)}', event, 'normal')"
      class="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#131620] p-2.5 text-left hover:border-rose-500/45 hover:bg-[#181c29] active:scale-[0.98] transition cursor-pointer"
    >
      <div class="spatial-ring h-10 w-10 shrink-0 rounded-full p-[1.5px]">
        <div class="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-neutral-900 text-xs font-bold text-white">
          ${c.thumb ? `<img src="${escapeAttr(c.thumb)}" alt="${escapeAttr(c.clean)}" loading="lazy" class="h-full w-full object-cover" />` : escapeHtml((c.clean[0] || "C").toUpperCase())}
        </div>
      </div>
      <div class="min-w-0 flex-1">
        <div class="truncate text-xs font-bold text-white">@${escapeHtml(c.clean)}</div>
        <div class="text-[10.5px] font-medium text-white/50">${c.count} ${c.count === 1 ? "post" : "posts"}</div>
      </div>
    </button>`).join("");
}

function renderExploreGrid() {
  const grid = document.getElementById("exploreGrid");
  const empty = document.getElementById("exploreEmptyState");
  const query = (document.getElementById("searchInput")?.value || gallerySearchQuery || "").trim();

  renderCreatorsDirectory(query);

  const filtered = getNormalReels().filter((reel) => {
    const cat = (reel.category || "General").trim();
    return (
      (selectedCategory === "All" || cat.toLowerCase() === selectedCategory.toLowerCase()) &&
      matchesMediaType(reel) &&
      matchesSearchQuery(reel, query)
    );
  });
  if (!grid) return;
  if (!filtered.length) { grid.innerHTML = ""; empty?.classList.remove("hidden"); return; }
  empty?.classList.add("hidden");
  grid.innerHTML = filtered.slice(0, 60).map((r) => buildLeakGalleryCard(r, false)).join("");
}

function renderProfileTab() {
  const normalReels = getNormalReels();
  const adultFullReels = getAdultFullReels();
  const adultReelItems = getAdultReelItems();
  const adultTotalCount = adultFullReels.length + adultReelItems.length;
  const catsCount = getNormalCategories().filter((c) => c !== "All").length;

  const postsCountEl = document.getElementById("profilePostsCount");
  if (postsCountEl) postsCountEl.textContent = String(normalReels.length);
  const adultCountEl = document.getElementById("profileAdultCount");
  if (adultCountEl) adultCountEl.textContent = String(adultTotalCount);
  const catsCountEl = document.getElementById("profileCatsCount");
  if (catsCountEl) catsCountEl.textContent = String(catsCount);

  const email = currentSessionUser?.email || "";
  const nameEl = document.getElementById("profileDisplayName");
  const emailEl = document.getElementById("profileEmailText");
  if (nameEl) nameEl.textContent = email ? email.split("@")[0] : "Guest Workspace";
  if (emailEl) emailEl.textContent = email || "Not signed in (default workspace)";
  document.getElementById("profileLoginBtn")?.classList.toggle("hidden", Boolean(currentSessionUser));
  document.getElementById("profileLogoutBtn")?.classList.toggle("hidden", !currentSessionUser);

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

  grid.className = isFullMode
    ? "grid grid-cols-1 gap-3 p-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-3.5 lg:px-0 lg:py-4"
    : "grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 lg:gap-3.5 lg:px-0 lg:py-4";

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
    ? targetList.map((r) => buildLeakGalleryCard(r, true)).join("")
    : targetList.map((r) => buildLeakGalleryCard(r, isAdultTab)).join("");
}

// ==================== DUPLICATE CHECK & ADD / UPLOAD ====================
function extractShortcode(rawUrl) {
  const m = String(rawUrl || "").match(/instagram\.com\/(?:[^/]+\/)?(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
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

// ==================== MULTI-UPLOAD QUEUE & LIVE PROGRESS ENGINE ====================
const RG_ACTIVE_JOBS_KEY = "rg_active_jobs_v2";
const RG_LEGACY_JOB_KEY = "rg_active_job_meta_v1";
const MAX_PARALLEL_DEVICE_XFRS = 1;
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

let rgJobs = [];
let rgJobSeq = 0;
let activeDeviceXhrCount = 0;
let rgPillDoneTimer = null;

function isJobActiveStatus(status) {
  return status === "pending" || status === "starting" || status === "uploading_device" || status === "running";
}

function hasActiveRgJobs() {
  return rgJobs.some((j) => isJobActiveStatus(j.status));
}

function getActiveRgJobs() {
  return rgJobs.filter((j) => isJobActiveStatus(j.status));
}

function makeLocalJobId() {
  rgJobSeq += 1;
  return `rg_${Date.now()}_${rgJobSeq}`;
}

function getJobDisplayTitle(item) {
  if (!item) return "Untitled";
  if (item.title) return item.title;
  if (item.kind === "upload") return item.fileName || "Device File";
  return formatShortUrlPreview(item.url) || "Link Upload";
}

function matchesSameUrlKey(urlA, urlB) {
  if (!urlA || !urlB) return false;
  const nA = normalizeUrlComparable(urlA);
  const nB = normalizeUrlComparable(urlB);
  if (nA && nB && nA === nB) return true;
  const igA = extractShortcode(urlA), igB = extractShortcode(urlB);
  if (igA && igB && igA === igB) return true;
  const ytA = extractYoutubeVideoId(urlA), ytB = extractYoutubeVideoId(urlB);
  if (ytA && ytB && ytA === ytB) return true;
  const ttA = extractTiktokVideoId(urlA), ttB = extractTiktokVideoId(urlB);
  if (ttA && ttB && ttA === ttB) return true;
  const phA = extractPornhubKey(urlA), phB = extractPornhubKey(urlB);
  if (phA && phB && phA === phB) return true;
  return false;
}

function findActiveJobByUrl(url) {
  return rgJobs.find((j) => j.kind === "link" && isJobActiveStatus(j.status) && matchesSameUrlKey(j.url, url)) || null;
}

function ensureProgressDom() {
  // Fallback injection only if an older index.html without #rgQueueList is cached
  if (!document.getElementById("rgQueueList")) {
    const oldWrap = document.getElementById("rgProgressWrap");
    if (oldWrap) {
      oldWrap.className = "hidden space-y-2.5 rounded-2xl border border-white/12 bg-white/[0.04] p-3";
      oldWrap.innerHTML =
        `<div class="flex items-center justify-between gap-2">` +
          `<div class="flex items-center gap-2 min-w-0">` +
            `<span class="text-[11px] font-extrabold uppercase tracking-wider text-white/85">Upload Queue</span>` +
            `<span id="rgQueueSummary" class="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-rose-200">0 active</span>` +
          `</div>` +
          `<button id="rgClearDoneBtn" type="button" onclick="clearCompletedQueueItems()" class="hidden rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/20 active:scale-95 transition cursor-pointer">Clear Done</button>` +
        `</div>` +
        `<div id="rgQueueList" class="max-h-[210px] space-y-2 overflow-y-auto no-scrollbar pr-0.5"></div>`;
    } else {
      const feedback = document.getElementById("formFeedback");
      if (feedback && feedback.parentNode) {
        const wrap = document.createElement("div");
        wrap.id = "rgProgressWrap";
        wrap.className = "hidden space-y-2.5 rounded-2xl border border-white/12 bg-white/[0.04] p-3";
        wrap.innerHTML =
          `<div class="flex items-center justify-between gap-2">` +
            `<div class="flex items-center gap-2 min-w-0">` +
              `<span class="text-[11px] font-extrabold uppercase tracking-wider text-white/85">Upload Queue</span>` +
              `<span id="rgQueueSummary" class="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-rose-200">0 active</span>` +
            `</div>` +
            `<button id="rgClearDoneBtn" type="button" onclick="clearCompletedQueueItems()" class="hidden rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-white/80 hover:bg-white/20 active:scale-95 transition cursor-pointer">Clear Done</button>` +
          `</div>` +
          `<div id="rgQueueList" class="max-h-[210px] space-y-2 overflow-y-auto no-scrollbar pr-0.5"></div>`;
        feedback.parentNode.insertBefore(wrap, feedback);
      }
    }
  }

  if (!document.getElementById("navAddJobBadge")) {
    const addBtn = document.getElementById("navBtnAdd");
    if (addBtn) {
      addBtn.classList.add("relative");
      const badge = document.createElement("span");
      badge.id = "navAddJobBadge";
      badge.className = "hidden absolute -top-0.5 -right-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full border border-[#0b0c12] bg-emerald-400 px-1 text-[9.5px] font-extrabold leading-none text-neutral-950 shadow";
      badge.textContent = "0";
      addBtn.appendChild(badge);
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

function persistActiveJobs() {
  try {
    const resumable = rgJobs
      .filter((j) => isJobActiveStatus(j.status) && j.jobId)
      .map((j) => ({
        jobId: j.jobId,
        kind: j.kind,
        url: j.url || "",
        fileName: j.fileName || "",
        title: j.title || null,
        category: j.category || "General",
        savedToAdult: Boolean(j.savedToAdult),
        savedToAdultFull: Boolean(j.savedToAdultFull),
        progress: Number(j.progress) || 0,
        createdAt: j.createdAt || Date.now(),
      }));
    if (resumable.length) localStorage.setItem(RG_ACTIVE_JOBS_KEY, JSON.stringify(resumable));
    else localStorage.removeItem(RG_ACTIVE_JOBS_KEY);
    localStorage.removeItem(RG_LEGACY_JOB_KEY);
  } catch (_) {}
}

function loadPersistedActiveJobs() {
  const out = [];
  try {
    const raw = localStorage.getItem(RG_ACTIVE_JOBS_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        for (const item of arr) if (item && item.jobId) out.push(item);
      }
    }
  } catch (_) {}
  try {
    const legacyRaw = localStorage.getItem(RG_LEGACY_JOB_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      if (legacy && legacy.jobId && !out.some((x) => String(x.jobId) === String(legacy.jobId))) {
        out.push(legacy);
      }
    }
  } catch (_) {}
  return out;
}

function makeJobError(message) {
  const err = new Error(message || "Job failed");
  err.isJobError = true;
  return err;
}

function syncDockAddBadge() {
  const activeCount = getActiveRgJobs().length;
  const label = activeCount > 9 ? "9+" : String(activeCount);
  ["navAddJobBadge", "deskAddJobBadge"].forEach((id) => {
    const badge = document.getElementById(id);
    if (!badge) return;
    if (activeCount > 0) {
      badge.textContent = label;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  });
}

function syncFloatingJobPillVisibility(forceShow = null) {
  const pill = document.getElementById("rgFloatingJobPill");
  const fFill = document.getElementById("rgFloatJobFill");
  const fText = document.getElementById("rgFloatJobText");
  const fPct = document.getElementById("rgFloatJobPct");
  const fMeta = document.getElementById("rgFloatJobMeta");
  syncDockAddBadge();
  if (!pill) return;

  const activeJobs = getActiveRgJobs();
  const doneJobs = rgJobs.filter((j) => j.status === "done");
  const errJobs = rgJobs.filter((j) => j.status === "error");

  if (forceShow === false) {
    pill.classList.add("hidden");
    pill.classList.remove("flex");
    return;
  }

  if (activeJobs.length > 0 && !isAddModalOpen()) {
    clearTimeout(rgPillDoneTimer);
    hideFloatingClipboardPill();
    const avgPct = Math.round(activeJobs.reduce((acc, j) => acc + (Number(j.progress) || 0), 0) / activeJobs.length);
    if (fFill) {
      fFill.classList.remove("is-done", "is-error", "is-indeterminate");
      fFill.style.width = `${Math.max(2, Math.min(100, avgPct))}%`;
    }
    if (fPct) fPct.textContent = `${avgPct}%`;

    if (activeJobs.length === 1) {
      const only = activeJobs[0];
      if (fText) fText.textContent = only.message || getJobDisplayTitle(only);
      const parts = [];
      if (only.speed) parts.push(only.speed);
      if (only.eta) parts.push(`ETA ${only.eta}`);
      if (doneJobs.length) parts.push(`${doneJobs.length} done`);
      parts.push("Tap for queue");
      if (fMeta) fMeta.textContent = parts.join(" • ");
    } else {
      const runningCount = activeJobs.filter((j) => j.status === "running" || j.status === "uploading_device" || j.status === "starting").length;
      const queuedCount = activeJobs.length - runningCount;
      if (fText) {
        fText.textContent = queuedCount > 0
          ? `${runningCount} active • ${queuedCount} queued`
          : `${activeJobs.length} uploads chal rahe hain...`;
      }
      const metaParts = [];
      if (doneJobs.length) metaParts.push(`${doneJobs.length} done`);
      if (errJobs.length) metaParts.push(`${errJobs.length} failed`);
      metaParts.push("Tap to open queue");
      if (fMeta) fMeta.textContent = metaParts.join(" • ");
    }

    pill.classList.remove("hidden");
    pill.classList.add("flex");
    return;
  }

  if (forceShow !== true && !rgPillDoneTimer) {
    pill.classList.add("hidden");
    pill.classList.remove("flex");
  }
}

function flashFloatingQueueComplete() {
  if (hasActiveRgJobs() || isAddModalOpen()) return;
  const pill = document.getElementById("rgFloatingJobPill");
  const fFill = document.getElementById("rgFloatJobFill");
  const fText = document.getElementById("rgFloatJobText");
  const fPct = document.getElementById("rgFloatJobPct");
  const fMeta = document.getElementById("rgFloatJobMeta");
  if (!pill) return;

  const doneCount = rgJobs.filter((j) => j.status === "done").length;
  const errCount = rgJobs.filter((j) => j.status === "error").length;
  if (!doneCount && !errCount) return;

  if (fFill) {
    fFill.classList.remove("is-indeterminate");
    fFill.classList.toggle("is-done", errCount === 0);
    fFill.classList.toggle("is-error", errCount > 0 && doneCount === 0);
    fFill.style.width = "100%";
  }
  if (fPct) fPct.textContent = errCount === 0 ? "✓" : "!";
  if (fText) {
    fText.textContent = errCount === 0
      ? (doneCount === 1 ? "Upload saved!" : `All ${doneCount} uploads saved!`)
      : `${doneCount} saved • ${errCount} failed`;
  }
  if (fMeta) fMeta.textContent = "Tap to view queue";

  pill.classList.remove("hidden");
  pill.classList.add("flex");
  clearTimeout(rgPillDoneTimer);
  rgPillDoneTimer = setTimeout(() => {
    rgPillDoneTimer = null;
    if (!hasActiveRgJobs()) {
      pill.classList.add("hidden");
      pill.classList.remove("flex");
    }
  }, 3500);
}

function renderUploadQueueUI() {
  ensureProgressDom();
  const wrap = document.getElementById("rgProgressWrap");
  const listEl = document.getElementById("rgQueueList");
  const summaryEl = document.getElementById("rgQueueSummary");
  const clearBtn = document.getElementById("rgClearDoneBtn");

  syncDockAddBadge();
  syncFloatingJobPillVisibility();

  if (!wrap || !listEl) return;

  if (!rgJobs.length) {
    wrap.classList.add("hidden");
    listEl.innerHTML = "";
    return;
  }

  wrap.classList.remove("hidden");
  const activeCount = getActiveRgJobs().length;
  const doneCount = rgJobs.filter((j) => j.status === "done").length;
  const errCount = rgJobs.filter((j) => j.status === "error").length;

  if (summaryEl) {
    const parts = [];
    if (activeCount > 0) parts.push(`${activeCount} active`);
    if (doneCount > 0) parts.push(`${doneCount} done`);
    if (errCount > 0) parts.push(`${errCount} err`);
    summaryEl.textContent = parts.join(" • ") || `${rgJobs.length}`;
  }
  if (clearBtn) clearBtn.classList.toggle("hidden", doneCount + errCount === 0);

  listEl.innerHTML = rgJobs.map((item) => {
    const isDone = item.status === "done";
    const isErr = item.status === "error";
    const pct = Math.max(0, Math.min(100, Math.round(Number(item.progress) || 0)));
    const catLabel = isAdultFullCategoryName(item.category)
      ? "Full"
      : (isAdultCategoryName(item.category) ? "18+" : item.category);
    const stageText = STAGE_LABELS[item.stage] || (isDone ? "Done" : isErr ? "Error" : "Queued");
    const metaParts = [];
    if (item.speed) metaParts.push(item.speed);
    if (item.eta) metaParts.push(`ETA ${item.eta}`);
    const statusLine = isErr ? (item.error || item.message || "Failed") : (item.message || "Queue mein hai...");
    const rightMeta = metaParts.join(" • ");

    return `
      <div id="rgJobCard_${escapeAttr(item.localId)}" class="rounded-xl border ${isErr ? "border-red-400/35 bg-red-500/10" : isDone ? "border-emerald-400/30 bg-emerald-500/10" : "border-white/12 bg-black/25"} p-2.5 space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="shrink-0 text-xs">${item.kind === "upload" ? "📁" : "🔗"}</span>
            <span class="truncate text-[11.5px] font-bold text-white">${escapeHtml(getJobDisplayTitle(item))}</span>
            <span class="shrink-0 rounded-full border border-white/15 bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-white/80">${escapeHtml(catLabel)}</span>
          </div>
          <span class="rg-job-pct shrink-0 text-[11px] font-extrabold tabular-nums ${isErr ? "text-red-300" : isDone ? "text-emerald-300" : "text-rose-300"}">${isDone ? "100%" : `${pct}%`}</span>
        </div>

        <div class="rg-progress-track">
          <div class="rg-progress-fill ${isDone ? "is-done" : ""} ${isErr ? "is-error" : ""}" style="width: ${isDone ? 100 : Math.max(2, pct)}%;"></div>
        </div>

        <div class="flex items-center justify-between gap-2 text-[10px]">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="rg-progress-stage shrink-0 ${isDone ? "is-done" : ""} ${isErr ? "is-error" : ""}">${escapeHtml(stageText)}</span>
            <span class="rg-job-msg truncate text-white/65">${escapeHtml(rightMeta ? `${statusLine} • ${rightMeta}` : statusLine)}</span>
          </div>
          <div class="flex shrink-0 items-center gap-1">
            ${isDone ? `<button type="button" onclick="openCompletedQueueItem('${escapeAttr(item.localId)}')" class="rounded-full bg-white px-2 py-0.5 text-[9.5px] font-extrabold text-neutral-950 active:scale-95 transition cursor-pointer">Open</button>` : ""}
            ${isErr && (item.kind === "link" || item.file) ? `<button type="button" onclick="retryQueueItem('${escapeAttr(item.localId)}')" class="rounded-full border border-amber-300/40 bg-amber-500/25 px-2 py-0.5 text-[9.5px] font-bold text-amber-200 active:scale-95 transition cursor-pointer">Retry</button>` : ""}
            <button type="button" onclick="removeQueueItem('${escapeAttr(item.localId)}')" title="${isJobActiveStatus(item.status) ? "Cancel / Hide" : "Remove"}" class="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[9.5px] font-bold text-white/75 hover:bg-white/20 cursor-pointer">✕</button>
          </div>
        </div>
      </div>`;
  }).join("");
}

function updateJobCardLive(item) {
  const card = document.getElementById(`rgJobCard_${item.localId}`);
  if (!card) {
    renderUploadQueueUI();
    return;
  }
  const pct = Math.max(0, Math.min(100, Math.round(Number(item.progress) || 0)));
  const fill = card.querySelector(".rg-progress-fill");
  const pctEl = card.querySelector(".rg-job-pct");
  const stageEl = card.querySelector(".rg-progress-stage");
  const msgEl = card.querySelector(".rg-job-msg");

  if (fill) fill.style.width = `${Math.max(2, pct)}%`;
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (stageEl && item.stage) stageEl.textContent = STAGE_LABELS[item.stage] || item.stage;
  if (msgEl) {
    const metaParts = [];
    if (item.speed) metaParts.push(item.speed);
    if (item.eta) metaParts.push(`ETA ${item.eta}`);
    const rightMeta = metaParts.join(" • ");
    const baseMsg = item.message || "Processing...";
    msgEl.textContent = rightMeta ? `${baseMsg} • ${rightMeta}` : baseMsg;
  }
  syncFloatingJobPillVisibility();
}

function clearCompletedQueueItems() {
  rgJobs = rgJobs.filter((j) => isJobActiveStatus(j.status));
  renderUploadQueueUI();
  updateAddFormHintsAndBtn();
}

function removeQueueItem(localId) {
  const idx = rgJobs.findIndex((j) => j.localId === localId);
  if (idx === -1) return;
  const item = rgJobs[idx];
  item.cancelled = true;
  clearTimeout(item.pollTimer);
  if (item.xhr) {
    try { item.xhr.abort(); } catch (_) {}
    item.xhr = null;
  }
  rgJobs.splice(idx, 1);
  persistActiveJobs();
  renderUploadQueueUI();
  updateAddFormHintsAndBtn();
  processDeviceUploadQueue();
}

function openCompletedQueueItem(localId) {
  const item = rgJobs.find((j) => j.localId === localId);
  if (!item) return;
  if (isAddModalOpen()) closeAddReelModal(false);
  if (item.savedToAdultFull) {
    profileSubTab = "adult";
    profileAdultMode = "full";
    switchTab("profile");
    if (item.reelId) setTimeout(() => openPlayer(item.reelId), 80);
  } else if (item.savedToAdult) {
    openAdultTabFromDock(item.reelId || null);
  } else if (item.reelId) {
    openPlayer(item.reelId);
  } else {
    switchTab("home");
  }
}

function retryQueueItem(localId) {
  const item = rgJobs.find((j) => j.localId === localId);
  if (!item) return;
  item.cancelled = false;
  item.error = "";
  item.speed = "";
  item.eta = "";
  item.progress = 2;
  item.stage = "queued";
  item.message = "Retrying...";
  if (item.kind === "link") {
    item.jobId = "";
    item.status = "starting";
    renderUploadQueueUI();
    startLinkJob(item);
  } else if (item.file) {
    item.jobId = "";
    item.status = "pending";
    renderUploadQueueUI();
    processDeviceUploadQueue();
  }
}

function markJobDone(item, job) {
  if (item.cancelled) return;
  clearTimeout(item.pollTimer);
  item.status = "done";
  item.stage = "done";
  item.progress = 100;
  item.speed = "";
  item.eta = "";
  item.xhr = null;
  item.finishedAt = Date.now();
  item.reelId = job?.reel?.id || (Array.isArray(job?.items) && job.items[0]?.id) || null;
  item.savedCount = Array.isArray(job?.items) ? job.items.length : 1;
  item.message = item.savedCount > 1
    ? `Saved ${item.savedCount} items!`
    : (job?.message || "Saved!");

  persistActiveJobs();
  renderUploadQueueUI();
  updateAddFormHintsAndBtn();

  const label = getJobDisplayTitle(item);
  showToast(
    item.savedToAdultFull
      ? `✓ Full saved: ${label}`
      : (item.savedToAdult ? `✓ 18+ saved: ${label}` : `✓ Saved: ${label}`)
  );

  scheduleSilentReelsRefresh(350);
  if (!hasActiveRgJobs()) flashFloatingQueueComplete();
}

function markJobError(item, msg) {
  if (item.cancelled) return;
  clearTimeout(item.pollTimer);
  item.status = "error";
  item.stage = "error";
  item.progress = 100;
  item.speed = "";
  item.eta = "";
  item.xhr = null;
  item.error = String(msg || "Upload failed");
  item.message = item.error;
  item.finishedAt = Date.now();

  persistActiveJobs();
  renderUploadQueueUI();
  updateAddFormHintsAndBtn();
  if (!isAddModalOpen()) showToast(`Error: ${item.error}`);
  if (!hasActiveRgJobs()) flashFloatingQueueComplete();
}

async function pollSingleJob(item, opts = {}) {
  const mapPct = opts.mapPct || ((p) => p);
  const maxRetries = opts.maxRetries || 18;
  let missed = 0;

  while (!item.cancelled && item.jobId && isJobActiveStatus(item.status)) {
    await new Promise((resolve) => {
      item.pollTimer = setTimeout(resolve, document.hidden ? 2200 : 1200);
    });
    if (item.cancelled || !isJobActiveStatus(item.status)) return;

    try {
      const res = await fetch(`${BACKEND_URL}/api/reels/jobs/${encodeURIComponent(item.jobId)}`, {
        cache: "no-store",
      });
      if (res.status === 404) {
        markJobError(item, "Job expire hui ya server restart hua — Sync check karein.");
        return;
      }
      if (!res.ok) {
        throw new Error(`Status HTTP ${res.status}`);
      }

      const data = await res.json();
      const job = data.job;
      if (!job) {
        markJobError(item, "Invalid job response.");
        return;
      }
      missed = 0;

      if (job.status === "done") {
        markJobDone(item, job);
        return;
      }
      if (job.status === "error") {
        markJobError(item, job.error || job.message || "Processing failed.");
        return;
      }

      const nextPct = mapPct(typeof job.progress === "number" ? job.progress : item.progress);
      item.progress = Math.max(item.progress, Math.max(0, Math.min(99, Math.round(nextPct))));
      item.stage = job.stage || "downloading";
      item.message = job.message || "Processing...";
      item.speed = job.speed || "";
      item.eta = job.eta || "";
      persistActiveJobs();
      updateJobCardLive(item);
    } catch (_) {
      if (document.hidden || item.cancelled) continue;
      missed += 1;
      if (missed >= maxRetries) {
        markJobError(item, "Connection weak hai — thodi der mein Sync dabayein.");
        return;
      }
      item.message = `Reconnect retry ${missed}/${maxRetries}...`;
      updateJobCardLive(item);
    }
  }
}

async function startLinkJob(item) {
  if (item.cancelled) return;
  item.status = "starting";
  item.stage = "queued";
  item.progress = Math.max(item.progress, 2);
  item.message = item.savedToAdult ? "18+ queue mein ja raha hai..." : "Queue mein bhej rahe hain...";
  renderUploadQueueUI();

  try {
    const resp = await fetch(`${BACKEND_URL}/api/reels/process-async`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: item.url,
        user_id: await getCurrentUserId(),
        title: item.title,
        category: item.category,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (item.cancelled) return;

    if (resp.status === 404 || resp.status === 405) {
      throw makeJobError("Backend update baaki hai — nayi main.py (3.2.0-async-progress) chalayein.");
    }
    if (!resp.ok) {
      throw makeJobError(data.detail?.message || data.detail || `Failed (${resp.status})`);
    }
    const jobId = data.job_id;
    if (!jobId) throw makeJobError("Server ne job_id nahi diya.");

    // Merge if another active card already tracks this exact backend job_id
    const duplicateTracker = rgJobs.find((j) => j.localId !== item.localId && String(j.jobId) === String(jobId));
    if (duplicateTracker) {
      rgJobs = rgJobs.filter((j) => j.localId !== item.localId);
      renderUploadQueueUI();
      showToast("Yeh link already upload ho raha hai.");
      return;
    }

    item.jobId = String(jobId);
    item.status = "running";
    item.progress = Math.max(item.progress, 5);
    item.message = data.reused ? "Already processing..." : "Processing started...";
    persistActiveJobs();
    renderUploadQueueUI();

    pollSingleJob(item);
  } catch (err) {
    markJobError(item, err.message || "Save failed.");
  }
}

function enqueueLinkJob({ url, customTitle, chosenCategory, autoStart = true }) {
  const finalCategory = isPornhubUrl(url) && !isAdultCategoryName(chosenCategory) ? ADULT_CATEGORY : chosenCategory;
  const savedToAdult = isAdultCategoryName(finalCategory) || isPornhubUrl(url);
  const savedToAdultFull = isAdultFullCategoryName(finalCategory);

  const item = {
    localId: makeLocalJobId(),
    jobId: "",
    kind: "link",
    url,
    file: null,
    fileName: "",
    fileSize: 0,
    title: customTitle || null,
    creator: "",
    category: finalCategory,
    savedToAdult,
    savedToAdultFull,
    status: "pending",
    stage: "queued",
    progress: 1,
    message: "Queue mein hai...",
    speed: "",
    eta: "",
    error: "",
    reelId: null,
    savedCount: 0,
    xhr: null,
    cancelled: false,
    pollTimer: null,
    createdAt: Date.now(),
    finishedAt: 0,
  };
  // Newest uploads on top so user immediately sees each added reel
  rgJobs.unshift(item);
  renderUploadQueueUI();
  updateAddFormHintsAndBtn();
  if (autoStart) startLinkJob(item);
  return item;
}

function enqueueFileUploadJob({ file, customTitle, creator, chosenCategory }) {
  const savedToAdult = isAdultCategoryName(chosenCategory);
  const savedToAdultFull = isAdultFullCategoryName(chosenCategory);
  const item = {
    localId: makeLocalJobId(),
    jobId: "",
    kind: "upload",
    url: "",
    file,
    fileName: file.name || "Media file",
    fileSize: file.size || 0,
    title: customTitle || null,
    creator: creator || "",
    category: chosenCategory,
    savedToAdult,
    savedToAdultFull,
    status: "pending",
    stage: "queued",
    progress: 0,
    message: `Waiting (${formatFileSizeShort(file.size || 0)})...`,
    speed: "",
    eta: "",
    error: "",
    reelId: null,
    savedCount: 0,
    xhr: null,
    cancelled: false,
    pollTimer: null,
    createdAt: Date.now(),
    finishedAt: 0,
  };
  rgJobs.unshift(item);
  renderUploadQueueUI();
  updateAddFormHintsAndBtn();
  return item;
}

function processDeviceUploadQueue() {
  while (activeDeviceXhrCount < MAX_PARALLEL_DEVICE_XFRS) {
    // Pick oldest pending file upload (FIFO order)
    const pendingList = rgJobs.filter((j) => j.kind === "upload" && j.status === "pending" && !j.cancelled);
    if (!pendingList.length) return;
    const nextItem = pendingList[pendingList.length - 1];
    startDeviceFileUpload(nextItem);
  }
}

async function startDeviceFileUpload(item) {
  if (!item || item.cancelled || !item.file) {
    if (item && !item.cancelled) markJobError(item, "File missing");
    return;
  }

  activeDeviceXhrCount += 1;
  item.status = "uploading_device";
  item.stage = "device_upload";
  item.progress = 1;
  item.message = "Device se server par bhej rahe hain...";
  renderUploadQueueUI();

  let releasedXhrSlot = false;
  const releaseSlot = () => {
    if (releasedXhrSlot) return;
    releasedXhrSlot = true;
    activeDeviceXhrCount = Math.max(0, activeDeviceXhrCount - 1);
    processDeviceUploadQueue();
  };

  try {
    const fd = new FormData();
    fd.append("file", item.file);
    fd.append("user_id", await getCurrentUserId());
    fd.append("category", item.category);
    if (item.title) fd.append("title", item.title);
    if (item.creator) fd.append("creator", item.creator);

    if (item.cancelled) {
      releaseSlot();
      return;
    }

    const xhr = new XMLHttpRequest();
    item.xhr = xhr;
    xhr.open("POST", `${BACKEND_URL}/api/reels/upload-async`);
    xhr.timeout = 15 * 60 * 1000;

    xhr.upload.onprogress = (e) => {
      if (item.cancelled) return;
      if (e.lengthComputable && e.total > 0) {
        const ratio = e.loaded / e.total;
        item.progress = Math.max(1, Math.round(ratio * 45));
        item.message = `Server upload ${Math.round(ratio * 100)}% (${formatFileSizeShort(e.loaded)} / ${formatFileSizeShort(e.total)})`;
        updateJobCardLive(item);
      }
    };

    xhr.onload = () => {
      item.xhr = null;
      releaseSlot();
      if (item.cancelled) return;

      let data = {};
      try { data = JSON.parse(xhr.responseText || "{}"); } catch (_) {}

      if (xhr.status === 404 || xhr.status === 405) {
        markJobError(item, "Backend update baaki hai — nayi main.py chalayein.");
        return;
      }
      if (xhr.status === 413) {
        markJobError(item, "File ~100 MB Cloudflare cap se badi hai — Local Wi-Fi Turbo ya Link URL use karein.");
        return;
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        markJobError(item, data.detail?.message || data.detail || `Upload error (${xhr.status})`);
        return;
      }

      const jobId = data.job_id;
      if (!jobId) {
        markJobError(item, "Server ne job_id nahi diya.");
        return;
      }

      item.jobId = String(jobId);
      item.status = "running";
      item.stage = "uploading";
      item.progress = Math.max(item.progress, 45);
      item.message = "Telegram par save ho raha hai...";
      // Release File reference once transferred to Termux to save RAM
      item.file = null;
      persistActiveJobs();
      renderUploadQueueUI();

      pollSingleJob(item, { mapPct: (p) => 45 + Math.round((p / 100) * 55) });
    };

    xhr.onerror = () => {
      item.xhr = null;
      releaseSlot();
      if (item.cancelled) return;
      const msg = (item.fileSize || 0) > 95 * 1024 * 1024
        ? "Upload block hua (~100 MB Cloudflare cap). Local Wi-Fi Turbo ya Link URL use karein."
        : "Upload connection toot gaya.";
      markJobError(item, msg);
    };

    xhr.ontimeout = () => {
      item.xhr = null;
      releaseSlot();
      if (item.cancelled) return;
      markJobError(item, "Upload timeout ho gaya.");
    };

    xhr.onabort = () => {
      item.xhr = null;
      releaseSlot();
    };

    xhr.send(fd);
  } catch (err) {
    releaseSlot();
    markJobError(item, err.message || "Upload failed.");
  }
}

async function handleAddReel(event) {
  event.preventDefault();
  ensureProgressDom();
  const feedback = document.getElementById("formFeedback");
  if (feedback) feedback.textContent = "";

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
    const files = Array.from(fileInput?.files || []);
    if (!files.length) {
      showToast("Kam se kam 1 video ya photo select karein");
      return;
    }
    const creator = (document.getElementById("reelCreatorInput")?.value || "").trim();
    const useCustomTitle = files.length === 1 ? customTitle : null;

    // Enqueue oldest-to-newest so File 1 uploads first
    for (let i = 0; i < files.length; i++) {
      enqueueFileUploadJob({
        file: files[i],
        customTitle: useCustomTitle,
        creator,
        chosenCategory,
      });
    }

    // Clear inputs immediately so user can pick MORE files right away!
    if (fileInput) fileInput.value = "";
    const titleEl = document.getElementById("reelTitleInput");
    if (titleEl) titleEl.value = "";
    updateAddFormHintsAndBtn();
    processDeviceUploadQueue();

    const activeTotal = getActiveRgJobs().length;
    showToast(
      files.length === 1
        ? `Added to queue (${activeTotal} active)`
        : `${files.length} files queue mein add hui (${activeTotal} active)`
    );
    return;
  }

  const urlInput = document.getElementById("reelUrlInput");
  const urls = extractAllUrls(urlInput?.value || "");
  if (!urls.length) {
    showToast("Valid link paste karein");
    urlInput?.focus();
    return;
  }

  clearDuplicateWarning();

  // Single URL mode keeps classic duplicate confirmation prompt
  if (urls.length === 1) {
    const singleUrl = urls[0];
    if (findActiveJobByUrl(singleUrl)) {
      showToast("Yeh link already upload queue mein hai!");
      return;
    }
    const finalCategory = isPornhubUrl(singleUrl) && !isAdultCategoryName(chosenCategory) ? ADULT_CATEGORY : chosenCategory;
    const existingMatch = findDuplicateReel(singleUrl);
    if (existingMatch) {
      pendingDuplicatePayload = { url: singleUrl, customTitle, chosenCategory: finalCategory };
      const existingLabel = isAdultFullItem(existingMatch)
        ? "18+ Adult Full"
        : (isAdultItem(existingMatch) ? "18+ Adult" : (existingMatch.category || "General"));
      document.getElementById("duplicateWarningText").textContent = `Already saved in ${existingLabel}.`;
      document.getElementById("duplicateWarningBox").classList.remove("hidden");
      return;
    }

    // Clear form IMMEDIATELY so user can paste & click Upload on the next reel right away!
    if (urlInput) urlInput.value = "";
    const titleEl = document.getElementById("reelTitleInput");
    if (titleEl) titleEl.value = "";
    lastAutoAdultUrl = "";
    dismissedClipboardUrl = singleUrl;
    hideModalClipboardBanner();

    enqueueLinkJob({ url: singleUrl, customTitle, chosenCategory: finalCategory, autoStart: true });
    showToast(`Added to queue (${getActiveRgJobs().length} active)`);
    urlInput?.focus();
    return;
  }

  // Batch multi-URL paste: auto-skip already queued/saved URLs, stagger launches slightly
  let added = 0;
  let skippedQueue = 0;
  let skippedSaved = 0;
  const toStart = [];

  for (const rawUrl of urls) {
    if (findActiveJobByUrl(rawUrl)) {
      skippedQueue += 1;
      continue;
    }
    if (findDuplicateReel(rawUrl)) {
      skippedSaved += 1;
      continue;
    }
    const item = enqueueLinkJob({ url: rawUrl, customTitle: null, chosenCategory, autoStart: false });
    toStart.push(item);
    added += 1;
  }

  if (added === 0) {
    showToast(skippedQueue ? "Yeh sab links already queue mein hain!" : "Yeh sab links already saved hain!");
    return;
  }

  if (urlInput) urlInput.value = "";
  const titleEl = document.getElementById("reelTitleInput");
  if (titleEl) titleEl.value = "";
  lastAutoAdultUrl = "";
  hideModalClipboardBanner();
  updateAddFormHintsAndBtn();

  toStart.forEach((item, idx) => {
    setTimeout(() => startLinkJob(item), idx * 180);
  });

  const skipTotal = skippedQueue + skippedSaved;
  showToast(
    skipTotal > 0
      ? `${added} links queue mein add hue (${skipTotal} duplicate skip)`
      : `${added} links queue mein add hue!`
  );
  urlInput?.focus();
}

async function confirmAddDuplicateReel() {
  if (!pendingDuplicatePayload) return;
  const payload = { ...pendingDuplicatePayload };
  clearDuplicateWarning();
  const urlInput = document.getElementById("reelUrlInput");
  const titleEl = document.getElementById("reelTitleInput");
  if (urlInput) urlInput.value = "";
  if (titleEl) titleEl.value = "";
  lastAutoAdultUrl = "";
  dismissedClipboardUrl = payload.url;
  hideModalClipboardBanner();
  enqueueLinkJob({
    url: payload.url,
    customTitle: payload.customTitle,
    chosenCategory: payload.chosenCategory,
    autoStart: true,
  });
  showToast(`Added to queue (${getActiveRgJobs().length} active)`);
  urlInput?.focus();
}

async function resumeActiveJobIfAny() {
  const savedList = loadPersistedActiveJobs();
  if (!savedList.length) return;
  ensureProgressDom();

  const resumed = [];
  for (const saved of savedList) {
    if (!saved?.jobId) continue;
    if (rgJobs.some((j) => String(j.jobId) === String(saved.jobId))) continue;
    const item = {
      localId: makeLocalJobId(),
      jobId: String(saved.jobId),
      kind: saved.kind === "upload" ? "upload" : "link",
      url: saved.url || "",
      file: null,
      fileName: saved.fileName || "",
      fileSize: 0,
      title: saved.title || null,
      creator: "",
      category: saved.category || "General",
      savedToAdult: Boolean(saved.savedToAdult),
      savedToAdultFull: Boolean(saved.savedToAdultFull),
      status: "running",
      stage: "downloading",
      progress: Number(saved.progress) || 5,
      message: "Background save track ho raha hai...",
      speed: "",
      eta: "",
      error: "",
      reelId: null,
      savedCount: 0,
      xhr: null,
      cancelled: false,
      pollTimer: null,
      createdAt: saved.createdAt || Date.now(),
      finishedAt: 0,
    };
    rgJobs.push(item);
    resumed.push(item);
  }

  if (!resumed.length) return;
  renderUploadQueueUI();
  updateAddFormHintsAndBtn();

  for (const item of resumed) {
    const mapPct = item.kind === "upload" ? (p) => 45 + Math.round((p / 100) * 55) : (p) => p;
    pollSingleJob(item, { mapPct });
  }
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

function closePlayerSilentForNav() {
  const pIdx = navLayerStack.lastIndexOf("player");
  if (pIdx !== -1) navLayerStack.splice(pIdx, 1);
  closePlayer(true);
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


// ==================== SITE-WIDE & SINGLE THUMBNAIL REFRESH CONTROLLER ====================
function openThumbRefreshModal() {
  const modal = document.getElementById("thumbRefreshModal");
  if (!modal) return;
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  pushNavLayer("thumbRefresh");
  syncThumbRefreshPillVisibility(false);
  pollThumbRefreshStatus(true);
}

function closeThumbRefreshModal(fromPopState = false) {
  if (!fromPopState) popNavLayerProgrammatically("thumbRefresh");
  const modal = document.getElementById("thumbRefreshModal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
  syncThumbRefreshPillVisibility();
}

function isThumbRefreshModalOpen() {
  const modal = document.getElementById("thumbRefreshModal");
  return Boolean(modal && !modal.classList.contains("hidden"));
}

function syncThumbRefreshButtons(running, pct = 0) {
  const deskLabel = document.getElementById("deskThumbRefreshLabel");
  const deskBtn = document.getElementById("deskThumbRefreshBtn");
  const mobBtn = document.getElementById("mobileThumbRefreshBtn");
  if (deskLabel) {
    deskLabel.textContent = running ? `Refreshing ${pct}%` : "Refresh Thumbs";
  }
  if (deskBtn) {
    deskBtn.classList.toggle("border-rose-500/60", running);
    deskBtn.classList.toggle("text-rose-200", running);
  }
  if (mobBtn) {
    mobBtn.classList.toggle("border-rose-400/60", running);
    mobBtn.classList.toggle("text-rose-300", running);
  }
}

function syncThumbRefreshPillVisibility(forceShow = null) {
  const pill = document.getElementById("rgThumbRefreshPill");
  if (!pill) return;
  if (forceShow === false) {
    pill.classList.add("hidden");
    pill.classList.remove("flex");
    return;
  }
  const shouldShow = isThumbRefreshRunning && !isThumbRefreshModalOpen();
  pill.classList.toggle("hidden", !shouldShow);
  pill.classList.toggle("flex", shouldShow);
}

function renderThumbRefreshJobState(job) {
  if (!job) return;
  const running = Boolean(job.running || job.status === "running");
  const pct = Math.max(0, Math.min(100, Math.round(Number(job.progress) || 0)));
  const status = String(job.status || "idle").toLowerCase();

  isThumbRefreshRunning = running;
  syncThumbRefreshButtons(running, pct);

  const actionsEl = document.getElementById("thumbRefreshActions");
  const progBox = document.getElementById("thumbRefreshProgressBox");
  const runBtns = document.getElementById("thumbRefreshRunningBtns");
  const badge = document.getElementById("thumbRefreshStatusBadge");
  const pctEl = document.getElementById("thumbRefreshPctText");
  const fillEl = document.getElementById("thumbRefreshBarFill");
  const msgEl = document.getElementById("thumbRefreshMsgText");
  const updEl = document.getElementById("thumbStatUpdated");
  const skipEl = document.getElementById("thumbStatSkipped");
  const failEl = document.getElementById("thumbStatFailed");

  if (actionsEl) actionsEl.classList.toggle("hidden", running);
  if (progBox) progBox.classList.toggle("hidden", status === "idle");
  if (runBtns) runBtns.classList.toggle("hidden", !running);

  if (badge) {
    badge.textContent = running
      ? (job.force ? "Refreshing ALL" : "Refreshing Missing")
      : (status === "done" ? "Completed" : status === "cancelled" ? "Stopped" : status === "error" ? "Error" : "Ready");
  }
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (fillEl) {
    fillEl.style.width = `${Math.max(2, pct)}%`;
    fillEl.classList.toggle("is-done", status === "done");
    fillEl.classList.toggle("is-error", status === "error");
  }
  if (msgEl) msgEl.textContent = job.message || "Ready";
  if (updEl) updEl.textContent = String(job.updated || 0);
  if (skipEl) skipEl.textContent = String(job.skipped || 0);
  if (failEl) failEl.textContent = String(job.failed || 0);

  // Update floating pill
  const pText = document.getElementById("rgThumbPillText");
  const pPct = document.getElementById("rgThumbPillPct");
  const pFill = document.getElementById("rgThumbPillFill");
  const pMeta = document.getElementById("rgThumbPillMeta");
  if (pText) pText.textContent = job.message || "🖼 Refreshing thumbnails...";
  if (pPct) pPct.textContent = `${pct}%`;
  if (pFill) pFill.style.width = `${Math.max(2, pct)}%`;
  if (pMeta) pMeta.textContent = `${job.updated || 0} refreshed • ${job.skipped || 0} skipped • Tap to view`;

  syncThumbRefreshPillVisibility();
}

function forceReloadAllVisibleThumbnails() {
  globalThumbBust = Date.now();
  renderHomeFeed();
  renderExploreGrid();
  renderProfileTab();
  syncProfileDpUi();
  if (isSwipeTabActive()) renderReelsTab();
}

async function startSiteThumbnailsRefresh(forceAll = true) {
  clearTimeout(thumbRefreshPollTimer);
  const btnAll = document.getElementById("btnRefreshAllThumbs");
  const btnMiss = document.getElementById("btnRefreshMissingThumbs");
  if (btnAll) btnAll.disabled = true;
  if (btnMiss) btnMiss.disabled = true;

  try {
    const resp = await fetch(`${BACKEND_URL}/api/reels/refresh-thumbnails-async`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ force: Boolean(forceAll), limit: 0 }),
    });
    if (resp.status === 404 || resp.status === 405) {
      throw new Error("Backend update baaki hai — nayi main.py (3.6.0) Termux mein start karein.");
    }
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.detail || `Refresh start failed (${resp.status})`);
    }
    renderThumbRefreshJobState(data.job);
    showToast(forceAll ? "🔄 Poori site ke thumbnails refresh shuru!" : "⚡ Missing thumbnails refresh shuru!");
    scheduleNextThumbPoll();
  } catch (err) {
    showToast(err.message || "Thumbnail refresh error");
  } finally {
    if (btnAll) btnAll.disabled = false;
    if (btnMiss) btnMiss.disabled = false;
  }
}

async function cancelSiteThumbnailsRefresh() {
  try {
    const resp = await fetch(`${BACKEND_URL}/api/reels/refresh-thumbnails/cancel`, { method: "POST" });
    const data = await resp.json().catch(() => ({}));
    if (data.job) renderThumbRefreshJobState(data.job);
    showToast("Thumbnail refresh rok diya...");
  } catch (_) {}
}

function scheduleNextThumbPoll() {
  clearTimeout(thumbRefreshPollTimer);
  thumbRefreshPollTimer = setTimeout(() => pollThumbRefreshStatus(false), document.hidden ? 2500 : 1200);
}

async function pollThumbRefreshStatus(isManualCheck = false) {
  try {
    const resp = await fetch(`${BACKEND_URL}/api/reels/refresh-thumbnails/status`, { cache: "no-store" });
    if (!resp.ok) return;
    const data = await resp.json().catch(() => ({}));
    const job = data.job;
    if (!job) return;

    const wasRunning = isThumbRefreshRunning;
    renderThumbRefreshJobState(job);

    if (job.running || job.status === "running") {
      scheduleNextThumbPoll();
      return;
    }

    if (wasRunning && (job.status === "done" || job.status === "cancelled")) {
      globalThumbBust = Date.now();
      showToast(`🖼 ${job.updated || 0} thumbnails refreshed!`);
      await fetchReels({ silent: true });
      forceReloadAllVisibleThumbnails();
    } else if (!isManualCheck && job.status === "error") {
      showToast(job.message || "Thumbnail refresh error");
    }
  } catch (_) {
    if (isThumbRefreshRunning) scheduleNextThumbPoll();
  }
}

async function refreshSinglePostThumbnailFromOptions() {
  if (!activeOptionsReelId) return;
  const targetId = activeOptionsReelId;
  const btn = document.getElementById("optionsRefreshThumbBtn");
  const statusEl = document.getElementById("optionsStatusMsg");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span>⏳</span><span>Refreshing Thumbnail...</span>`;
  }
  if (statusEl) {
    statusEl.className = "text-xs font-medium text-amber-300";
    statusEl.textContent = "Telegram se fresh thumbnail ban raha hai...";
    statusEl.classList.remove("hidden");
  }
  try {
    const resp = await fetch(`${BACKEND_URL}/api/reels/${encodeURIComponent(targetId)}/refresh-thumbnail`, {
      method: "POST",
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(data.detail || `Refresh failed (${resp.status})`);

    const freshUrl = data.thumbnail_url || getBackendThumbUrl(targetId, Date.now());
    allReels = allReels.map((r) => (String(r.id) === String(targetId) ? { ...r, thumbnail_url: freshUrl } : r));
    globalThumbBust = Date.now();
    renderHomeFeed();
    renderExploreGrid();
    renderProfileTab();
    syncProfileDpUi();
    if (isSwipeTabActive()) renderReelsTab();
    closePostOptions(false);
    showToast("🖼 Thumbnail refreshed!");
  } catch (err) {
    if (statusEl) {
      statusEl.className = "text-xs font-medium text-red-400";
      statusEl.textContent = err.message || "Thumbnail refresh nahi hua";
      statusEl.classList.remove("hidden");
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<span>🖼</span><span>Refresh Thumbnail (Telegram)</span>`;
    }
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
    appendUrlToInput(sharedUrl);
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
  pollThumbRefreshStatus(true);

  if (!window.__rgReelsKeyBound) {
    window.__rgReelsKeyBound = true;
    window.addEventListener("keydown", (e) => {
      if (!isSwipeTabActive() || activePlayerReelId) return;
      const tag = (document.activeElement?.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        stepReelSlide(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        stepReelSlide(-1);
      }
    });
  }

  if (!sharedUrl) checkClipboardForMediaLink("focus");
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkClipboardForMediaLink("focus"); });
  window.addEventListener("focus", () => checkClipboardForMediaLink("focus"));
}

initApp();
