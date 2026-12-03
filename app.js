(() => {
  "use strict";

  const TOTAL_ROUNDS = 10;
  const ROUND_SECONDS = 30;
  const YEARS = [2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
  const ITEM_HEIGHT = 76;
  const MAX_SUGGESTIONS = 6;

  const catalog = Array.isArray(window.SPOTIFY_BR_SONGS) ? window.SPOTIFY_BR_SONGS : [];
  const audioCache = new Map();

  // Elementos de tela
  const screens = {
    intro: document.getElementById("screen-intro"),
    roulette: document.getElementById("screen-roulette"),
    round: document.getElementById("screen-round"),
    results: document.getElementById("screen-results")
  };

  // HUD & Tela Cheia
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const iconFsEnter = document.getElementById("icon-fs-enter");
  const iconFsExit = document.getElementById("icon-fs-exit");
  const fsLabelFull = document.getElementById("fs-label-full");
  const fsLabelShort = document.getElementById("fs-label-short");
  const hud = document.getElementById("hud");
  const hudRound = document.getElementById("hud-round");
  const hudScore = document.getElementById("hud-score");
  const progressWrapper = document.getElementById("progress-wrapper");
  const gameProgress = document.getElementById("game-progress");
  const yearsTimeline = document.getElementById("years-timeline");

  // Intro
  const btnStart = document.getElementById("btn-start");
  const bestScoreBadge = document.getElementById("best-score-badge");

  // Roleta
  const rouletteRoundTag = document.getElementById("roulette-round-tag");
  const rouletteHeading = document.getElementById("roulette-heading");
  const rouletteTrack = document.getElementById("roulette-track");
  const rouletteStatus = document.getElementById("roulette-status");

  // Rodada
  const roundYearBadge = document.getElementById("round-year-badge");
  const roundHeading = document.getElementById("round-heading");
  const timerBox = document.getElementById("timer-box");
  const timerValue = document.getElementById("timer-value");
  const timerBarFill = document.getElementById("timer-bar-fill");

  // Player / Deck
  const audioEl = document.getElementById("audio-player");
  const playerCard = document.getElementById("player-card");
  const mysteryCover = document.getElementById("mystery-cover");
  const coverImg = document.getElementById("cover-img");
  const coverPlaceholder = document.getElementById("cover-placeholder");
  const vinylYearLabel = document.getElementById("vinyl-year-label");
  const playerStatusTitle = document.getElementById("player-status-title");
  const playerStatusSub = document.getElementById("player-status-sub");
  const audioCurrent = document.getElementById("audio-current");
  const audioDuration = document.getElementById("audio-duration");
  const audioScrubTrack = document.getElementById("audio-scrub-track");
  const audioBarFill = document.getElementById("audio-bar-fill");
  const btnPlayPause = document.getElementById("btn-play-pause");
  const iconPlay = document.getElementById("icon-play");
  const iconPause = document.getElementById("icon-pause");
  const playPauseLabel = document.getElementById("play-pause-label");
  const btnReplay = document.getElementById("btn-replay");
  const btnMute = document.getElementById("btn-mute");
  const iconVolOn = document.getElementById("icon-vol-on");
  const iconVolOff = document.getElementById("icon-vol-off");
  const volumeSlider = document.getElementById("volume-slider");
  const audioFallbackBanner = document.getElementById("audio-fallback-banner");
  const btnSwapSong = document.getElementById("btn-swap-song");

  // Formulário
  const guessForm = document.getElementById("guess-form");
  const inputSong = document.getElementById("input-song");
  const listboxSong = document.getElementById("listbox-song");
  const inputArtist = document.getElementById("input-artist");
  const listboxArtist = document.getElementById("listbox-artist");
  const formError = document.getElementById("form-error");
  const btnSubmitGuess = document.getElementById("btn-submit-guess");
  const btnSkip = document.getElementById("btn-skip");

  // Popup de Revelação
  const revealDialog = document.getElementById("reveal-dialog");
  const revealCoverImg = document.getElementById("reveal-cover-img");
  const revealCoverFallback = document.getElementById("reveal-cover-fallback");
  const revealCoverYear = document.getElementById("reveal-cover-year");
  const btnModalAudio = document.getElementById("btn-modal-audio");
  const modalAudioLabel = document.getElementById("modal-audio-label");
  const feedbackBadge = document.getElementById("feedback-badge");
  const feedbackPoints = document.getElementById("feedback-points");
  const revealRank = document.getElementById("reveal-rank");
  const revealSpotifyLink = document.getElementById("reveal-spotify-link");
  const revealTitle = document.getElementById("reveal-title");
  const revealArtist = document.getElementById("reveal-artist");
  const breakdownSong = document.getElementById("breakdown-song");
  const breakdownArtist = document.getElementById("breakdown-artist");
  const statusSong = document.getElementById("status-song");
  const statusArtist = document.getElementById("status-artist");
  const pointsDetail = document.getElementById("points-detail");
  const btnNextRound = document.getElementById("btn-next-round");

  // Resultados
  const resultsModeKicker = document.getElementById("results-mode-kicker");
  const resultsHeading = document.getElementById("results-heading");
  const finalRankTitle = document.getElementById("final-rank-title");
  const newRecordTag = document.getElementById("new-record-tag");
  const finalScore = document.getElementById("final-score");
  const finalBestNote = document.getElementById("final-best-note");
  const finalSummary = document.getElementById("final-summary");
  const statSongs = document.getElementById("stat-songs");
  const statArtists = document.getElementById("stat-artists");
  const statPerfect = document.getElementById("stat-perfect");
  const recapList = document.getElementById("recap-list");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const btnShareResult = document.getElementById("btn-share-result");
  const shareBtnLabel = document.getElementById("share-btn-label");

  // Estado da partida
  const state = {
    roundIndex: 0,
    score: 0,
    streak: 0,
    roundYears: [],
    playedYears: new Set(),
    activeYear: null,
    usedTitles: new Set(),
    currentSong: null,
    currentMedia: null,
    roundResolved: false,
    timerStarted: false,
    timeLeft: ROUND_SECONDS,
    timerId: null,
    history: []
  };

  audioEl.volume = Number(volumeSlider.value);

  // ---------- Storage seguro (compatível com iframes restritos) ----------
  const STORAGE_BEST_KEY = "arquivo_musical_br_best_v1";
  const STORAGE_PLAYED_KEY = "arquivo_musical_br_played_v1";

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch {
      // Ignora em iframes com storage bloqueado
    }
  }

  // Cache persistente de músicas já sorteadas por ano (evita repetição entre partidas e reloads)
  let playedSongsCache = (() => {
    const raw = storageGet(STORAGE_PLAYED_KEY);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  })();

  function savePlayedCache() {
    try {
      storageSet(STORAGE_PLAYED_KEY, JSON.stringify(playedSongsCache));
    } catch {
      // Ignora
    }
  }

  function markSongAsPlayed(song) {
    const yearKey = String(song.year);
    const titleKey = normalizeText(song.cleanTitle);
    const list = Array.isArray(playedSongsCache[yearKey]) ? playedSongsCache[yearKey] : [];
    if (!list.includes(titleKey)) {
      list.push(titleKey);
    }
    playedSongsCache[yearKey] = list;
    savePlayedCache();
  }

  function buildSpotifySearchUrl(song) {
    const firstArtist = (song.artists && song.artists[0]) || song.artistDisplay || "";
    const query = `${song.cleanTitle} ${firstArtist}`.trim();
    return `https://open.spotify.com/search/${encodeURIComponent(query)}`;
  }

  // ---------- Som mecânico sutil na roleta (Web Audio API) ----------
  let sfxCtx = null;

  function ensureAudioContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!sfxCtx) {
      try {
        sfxCtx = new Ctx();
      } catch {
        return null;
      }
    }
    if (sfxCtx.state === "suspended") {
      sfxCtx.resume().catch(() => {});
    }
    return sfxCtx;
  }

  function playMechanicalTick(isLanding = false) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isLanding ? "triangle" : "sine";
      osc.frequency.setValueAtTime(isLanding ? 520 : 880, now);
      osc.frequency.exponentialRampToValueAtTime(isLanding ? 260 : 220, now + (isLanding ? 0.09 : 0.028));

      gain.gain.setValueAtTime(isLanding ? 0.07 : 0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (isLanding ? 0.1 : 0.03));

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (isLanding ? 0.11 : 0.035));
    } catch {
      // Falha silenciosa se Web Audio não puder tocar
    }
  }

  function scheduleRouletteTicks() {
    // 13 cliques desacelerando ao longo dos 2.05s do tambor mecânico
    const delays = [70, 145, 230, 325, 435, 560, 700, 860, 1040, 1235, 1445, 1665, 1885];
    delays.forEach((ms) => {
      setTimeout(() => {
        if (!screens.roulette.hidden) playMechanicalTick(false);
      }, ms);
    });
  }

  function playOutcomeChime(outcome) {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes =
        outcome === "perfect"
          ? [523.25, 659.25]
          : outcome === "partial"
            ? [440]
            : [220];

      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const start = now + i * 0.09;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.06, start);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.24);
      });
    } catch {
      // Falha silenciosa
    }
  }

  // ---------- Helper de fechamento animado para <dialog> (fallback Firefox/Safari) ----------
  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS || !window.CSS.supports || !window.CSS.supports("transition-behavior", "allow-discrete") || !document.body) {
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS && window.CSS.supports && window.CSS.supports("overlay", "auto") && canTransitionDisplay());
  }

  async function closeRevealDialog() {
    if (!revealDialog.open) return;
    if (!supportsTopLayerExit()) {
      revealDialog.setAttribute("data-closing", "");
      const animations = revealDialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 600))
        ]);
      }
      if (!revealDialog.hasAttribute("data-closing")) return;
      revealDialog.removeAttribute("data-closing");
    }
    revealDialog.close();
  }

  // ---------- Eventos de analytics para site hospedeiro ----------
  function emitAnalyticsEvent(eventName, payload = {}) {
    if (window.self === window.top) return;
    try {
      window.parent.postMessage(
        { type: "QUIZ_SPOTIFY_EVENT", event: eventName, ...payload },
        "*"
      );
    } catch {
      // Ignora se bloqueado
    }
  }

  function refreshIntroMeta() {
    const best = Number(storageGet(STORAGE_BEST_KEY) || 0);
    if (best > 0) {
      bestScoreBadge.textContent = `Recorde: ${best} pts`;
      bestScoreBadge.hidden = false;
    } else {
      bestScoreBadge.hidden = true;
    }
  }

  // ---------- Comunicação de altura para Embed (iframe) ----------
  let lastReportedHeight = 0;

  function notifyEmbedHeight() {
    if (window.self === window.top) return;
    const wrap = document.querySelector(".page-wrap");
    if (!wrap) return;

    const top = wrap.getBoundingClientRect().top;
    let maxBottom = wrap.getBoundingClientRect().bottom;

    for (const lb of [listboxSong, listboxArtist]) {
      if (lb && !lb.hidden) {
        const lbBottom = lb.getBoundingClientRect().bottom + 12;
        if (lbBottom > maxBottom) maxBottom = lbBottom;
      }
    }

    let height = Math.ceil(maxBottom - top + 8);
    if (revealDialog && revealDialog.open) {
      const dialogNeeded = Math.ceil(revealDialog.scrollHeight + 32);
      if (dialogNeeded > height) height = dialogNeeded;
    }

    if (Math.abs(height - lastReportedHeight) < 2) return;
    lastReportedHeight = height;

    try {
      window.parent.postMessage({ type: "QUIZ_SPOTIFY_RESIZE", height }, "*");
      window.parent.postMessage({ context: "iframe.resize", height }, "*");
    } catch {
      // Ignora caso o host bloqueie postMessage
    }
  }

  function requestParentScrollTo(offsetTop = 0) {
    if (window.self === window.top) return;
    try {
      window.parent.postMessage({ type: "QUIZ_SPOTIFY_SCROLL_TO", offsetTop }, "*");
    } catch {
      // Ignora
    }
  }

  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => notifyEmbedHeight());
    const wrap = document.querySelector(".page-wrap");
    if (wrap) ro.observe(wrap);
  }
  window.addEventListener("load", notifyEmbedHeight);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(notifyEmbedHeight);
  }

  // ---------- Utilidades ----------
  function shuffle(array, rng = Math.random) {
    const arr = array.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatSeconds(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function stripDiacritics(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function normalizeText(str) {
    return stripDiacritics(str)
      .replace(/&/g, " e ")
      .replace(/\b(ao vivo|acustico|feat\.?|ft\.?|part\.?)\b/g, " ")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;

    const prev = new Array(b.length + 1);
    const curr = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) prev[j] = j;

    for (let i = 1; i <= a.length; i++) {
      curr[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(
          curr[j - 1] + 1,
          prev[j] + 1,
          prev[j - 1] + cost
        );
      }
      for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
    }
    return prev[b.length];
  }

  function similarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const dist = levenshtein(a, b);
    return 1 - dist / Math.max(a.length, b.length);
  }

  function isFuzzyMatch(guessRaw, candidates) {
    const guess = normalizeText(guessRaw);
    if (!guess || guess.length < 2) return false;

    for (const candidateRaw of candidates) {
      const target = normalizeText(candidateRaw);
      if (!target) continue;
      if (guess === target) return true;

      const sim = similarity(guess, target);
      const threshold = target.length >= 10 ? 0.72 : target.length >= 5 ? 0.78 : 0.8;
      if (sim >= threshold) return true;

      if (guess.length >= 5 && target.includes(guess) && guess.length / target.length >= 0.65) {
        return true;
      }
      if (target.length >= 5 && guess.includes(target) && target.length / guess.length >= 0.65) {
        return true;
      }
    }
    return false;
  }

  function checkSongGuess(guess, song) {
    const candidates = [song.cleanTitle, song.title, ...(song.altTitles || [])];
    return isFuzzyMatch(guess, candidates);
  }

  function checkArtistGuess(guess, song) {
    const candidates = song.artists || [song.artistDisplay];
    if (isFuzzyMatch(guess, candidates)) return true;

    const parts = String(guess || "")
      .split(/[,/]|(?:\bfeat\.?\b)|(?:\bft\.?\b)/i)
      .map((p) => p.trim())
      .filter((p) => p.length >= 2);

    return parts.some((part) => isFuzzyMatch(part, candidates));
  }

  // ---------- Listas únicas para Autocomplete (catálogo oficial + extras para desafio) ----------
  const extraSongs = Array.isArray(window.EXTRA_SEARCH_SONGS) ? window.EXTRA_SEARCH_SONGS : [];
  const extraArtists = Array.isArray(window.EXTRA_SEARCH_ARTISTS) ? window.EXTRA_SEARCH_ARTISTS : [];

  const uniqueSongs = (() => {
    const map = new Map();
    for (const item of catalog) {
      const key = normalizeText(item.cleanTitle);
      if (key && !map.has(key)) map.set(key, item.cleanTitle);
    }
    for (const title of extraSongs) {
      const key = normalizeText(title);
      if (key && !map.has(key)) map.set(key, title);
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, "pt-BR"));
  })();

  const uniqueArtists = (() => {
    const map = new Map();
    for (const item of catalog) {
      const parts = String(item.artistDisplay || "")
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
      for (const name of parts) {
        const key = normalizeText(name);
        if (key && !map.has(key)) map.set(key, name);
      }
    }
    for (const name of extraArtists) {
      const key = normalizeText(name);
      if (key && !map.has(key)) map.set(key, name);
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, "pt-BR"));
  })();

  function attachAutocomplete({ input, listbox, items, onSelectNext }) {
    let matches = [];
    let activeIndex = -1;
    let interactingWithList = false;

    function close() {
      interactingWithList = false;
      listbox.hidden = true;
      listbox.innerHTML = "";
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      matches = [];
      activeIndex = -1;
      notifyEmbedHeight();
    }

    function selectItem(value) {
      input.value = value;
      input.removeAttribute("aria-invalid");
      clearFormError();
      close();
      if (typeof onSelectNext === "function") {
        onSelectNext();
      }
    }

    function highlightLabel(label, queryRaw) {
      const span = document.createElement("span");
      span.className = "suggestion-text";
      const normLabel = stripDiacritics(label);
      const normQuery = stripDiacritics(queryRaw.trim());
      const idx = normQuery ? normLabel.indexOf(normQuery) : -1;

      if (idx === -1) {
        span.appendChild(document.createTextNode(label));
        return span;
      }

      const end = idx + normQuery.length;
      if (idx > 0) span.appendChild(document.createTextNode(label.slice(0, idx)));
      const mark = document.createElement("mark");
      mark.textContent = label.slice(idx, end);
      span.appendChild(mark);
      if (end < label.length) span.appendChild(document.createTextNode(label.slice(end)));
      return span;
    }

    function updateActive(newIndex) {
      const options = listbox.querySelectorAll(".suggestion-option");
      options.forEach((opt, idx) => {
        const active = idx === newIndex;
        opt.classList.toggle("is-active", active);
        opt.setAttribute("aria-selected", active ? "true" : "false");
      });
      activeIndex = newIndex;
      if (newIndex >= 0 && options[newIndex]) {
        input.setAttribute("aria-activedescendant", options[newIndex].id);
        options[newIndex].scrollIntoView({ block: "nearest" });
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    }

    function render(query) {
      const q = stripDiacritics(query.trim());
      if (!q) {
        close();
        return;
      }

      const starts = [];
      const contains = [];
      for (const item of items) {
        const norm = stripDiacritics(item);
        if (norm.startsWith(q)) {
          starts.push(item);
        } else if (norm.includes(q)) {
          contains.push(item);
        }
      }

      matches = [...starts, ...contains].slice(0, MAX_SUGGESTIONS);
      if (!matches.length) {
        close();
        return;
      }

      listbox.innerHTML = "";
      matches.forEach((label, idx) => {
        const li = document.createElement("li");
        li.id = `${listbox.id}-opt-${idx}`;
        li.className = "suggestion-option";
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        li.appendChild(highlightLabel(label, query));

        // Mouse: seleção imediata sem perder foco; Touch: permite rolar a lista e seleciona no click
        li.addEventListener("pointerdown", (e) => {
          if (e.pointerType === "mouse") {
            e.preventDefault();
            selectItem(label);
          } else {
            interactingWithList = true;
          }
        });

        li.addEventListener("click", () => {
          selectItem(label);
        });

        listbox.appendChild(li);
      });

      activeIndex = -1;
      listbox.hidden = false;
      input.setAttribute("aria-expanded", "true");
      notifyEmbedHeight();
    }

    listbox.addEventListener("pointerdown", () => {
      interactingWithList = true;
    });

    document.addEventListener("pointerdown", (e) => {
      if (listbox.hidden) return;
      if (e.target === input || listbox.contains(e.target)) return;
      close();
    });

    input.addEventListener("input", () => {
      render(input.value);
    });

    input.addEventListener("focus", () => {
      if (input.value.trim()) render(input.value);

      // Em telas touch, posiciona o campo em área confortável quando o teclado virtual sobe
      if (window.matchMedia("(pointer: coarse)").matches) {
        setTimeout(() => {
          if (isInFullscreen() || window.self === window.top) {
            input.scrollIntoView({ block: "center", behavior: "smooth" });
          } else {
            const rect = input.getBoundingClientRect();
            requestParentScrollTo(Math.max(0, rect.top - 48));
          }
        }, 180);
      }
    });

    input.addEventListener("blur", () => {
      setTimeout(() => {
        if (!interactingWithList && document.activeElement !== input) {
          close();
        }
        interactingWithList = false;
      }, 140);
    });

    input.addEventListener("keydown", (e) => {
      if (e.isComposing) return;

      if (e.key === "ArrowDown") {
        if (!listbox.hidden && matches.length) {
          e.preventDefault();
          const next = activeIndex + 1 >= matches.length ? 0 : activeIndex + 1;
          updateActive(next);
        }
      } else if (e.key === "ArrowUp") {
        if (!listbox.hidden && matches.length) {
          e.preventDefault();
          const prev = activeIndex - 1 < 0 ? matches.length - 1 : activeIndex - 1;
          updateActive(prev);
        }
      } else if (e.key === "Escape") {
        if (!listbox.hidden) {
          e.preventDefault();
          close();
        }
      } else if (e.key === "Enter") {
        if (!listbox.hidden && activeIndex >= 0 && matches[activeIndex]) {
          e.preventDefault();
          selectItem(matches[activeIndex]);
        } else if (input === inputSong) {
          e.preventDefault();
          close();
          inputArtist.focus();
        }
      }
    });

    return { close };
  }

  const songAutocomplete = attachAutocomplete({
    input: inputSong,
    listbox: listboxSong,
    items: uniqueSongs,
    onSelectNext: () => inputArtist.focus()
  });

  const artistAutocomplete = attachAutocomplete({
    input: inputArtist,
    listbox: listboxArtist,
    items: uniqueArtists
  });

  // ---------- Busca de Prévias (Deezer JSONP + Fallback iTunes) ----------
  function scoreApiCandidate(trackTitle, trackArtist, song) {
    const normTrack = normalizeText(trackTitle);
    const normArtist = normalizeText(trackArtist);
    const normTargetTitle = normalizeText(song.cleanTitle);
    const wantsRemix = normalizeText(song.title).includes("remix");

    let score = 0;

    if (normTrack === normTargetTitle) {
      score += 60;
    } else if (normTrack.includes(normTargetTitle) || normTargetTitle.includes(normTrack)) {
      score += 45;
    } else {
      score += Math.round(similarity(normTrack, normTargetTitle) * 40);
    }

    const artistMatched = (song.artists || []).some((art) => {
      const nArt = normalizeText(art);
      return nArt && (normArtist.includes(nArt) || nArt.includes(normArtist) || similarity(normArtist, nArt) >= 0.75);
    });
    if (artistMatched) {
      score += 45;
    }

    const lowerRaw = `${trackTitle} ${trackArtist}`.toLowerCase();
    const badWords = ["karaoke", "tribute", "cover", "instrumental", "lullaby", "8-bit", "speed", "slowed", "sped up", "ringtone", "piano version"];
    for (const word of badWords) {
      if (lowerRaw.includes(word)) score -= 45;
    }
    if (!wantsRemix && lowerRaw.includes("remix")) {
      score -= 25;
    }

    return score;
  }

  function fetchFromDeezerJsonp(song) {
    return new Promise((resolve) => {
      const cbName = `__deezerCb_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
      const script = document.createElement("script");
      let settled = false;

      const cleanup = () => {
        if (script.parentNode) script.parentNode.removeChild(script);
        try {
          delete window[cbName];
        } catch {
          window[cbName] = undefined;
        }
      };

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          cleanup();
          resolve(null);
        }
      }, 7000);

      window[cbName] = (data) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cleanup();

        const results = (data && Array.isArray(data.data) ? data.data : []).filter((item) => item.preview);
        if (!results.length) {
          resolve(null);
          return;
        }

        let best = null;
        let bestScore = -Infinity;
        for (const item of results) {
          const s = scoreApiCandidate(item.title || "", (item.artist && item.artist.name) || "", song);
          if (s > bestScore) {
            bestScore = s;
            best = item;
          }
        }

        if (!best || bestScore < 40) {
          resolve(null);
          return;
        }

        resolve({
          previewUrl: best.preview,
          artworkUrl: (best.album && (best.album.cover_big || best.album.cover_medium || best.album.cover)) || "",
          source: "Deezer",
          score: bestScore
        });
      };

      script.onerror = () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          cleanup();
          resolve(null);
        }
      };

      script.src = `https://api.deezer.com/search?q=${encodeURIComponent(song.searchQuery)}&limit=10&output=jsonp&callback=${cbName}`;
      document.head.appendChild(script);
    });
  }

  async function fetchFromItunes(song) {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(song.searchQuery)}&country=BR&media=music&entity=song&limit=10`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);

    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const results = (data.results || []).filter((item) => item.previewUrl);
      if (!results.length) return null;

      let best = null;
      let bestScore = -Infinity;
      for (const item of results) {
        const s = scoreApiCandidate(item.trackName || "", item.artistName || "", song);
        if (s > bestScore) {
          bestScore = s;
          best = item;
        }
      }

      if (!best || bestScore < 45) return null;
      return {
        previewUrl: best.previewUrl,
        artworkUrl: (best.artworkUrl100 || "").replace("100x100bb", "500x500bb"),
        source: "iTunes",
        score: bestScore
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function resolveTrackMedia(song) {
    const key = `${song.year}|${song.title}`;
    if (audioCache.has(key)) return audioCache.get(key);

    let media = await fetchFromDeezerJsonp(song);
    if (!media) {
      media = await fetchFromItunes(song);
    }

    if (media) {
      audioCache.set(key, media);
    }
    return media;
  }

  // ---------- Navegação e HUD ----------
  function setPlayingVisual(playing) {
    mysteryCover.classList.toggle("is-playing", playing);
    playerCard.classList.toggle("is-playing", playing);
    iconPlay.toggleAttribute("hidden", playing);
    iconPause.toggleAttribute("hidden", !playing);
    playPauseLabel.textContent = playing ? "Pausar" : "Tocar";
    modalAudioLabel.textContent = playing ? "Pausar trecho" : "Ouvir trecho";
  }

  function showScreen(name) {
    for (const [key, el] of Object.entries(screens)) {
      el.hidden = key !== name;
    }

    const inGame = name === "roulette" || name === "round";
    hud.hidden = !inGame;
    progressWrapper.hidden = !inGame;

    if (isInFullscreen()) {
      document.body.scrollTo({ top: 0, behavior: "smooth" });
    } else if (window.self === window.top) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (name === "intro") {
      document.getElementById("intro-heading").focus({ preventScroll: true });
    } else if (name === "roulette") {
      rouletteHeading.focus({ preventScroll: true });
    } else if (name === "round") {
      roundHeading.focus({ preventScroll: true });
    } else if (name === "results") {
      resultsHeading.focus({ preventScroll: true });
    }

    notifyEmbedHeight();
  }

  function renderYearsTimeline() {
    yearsTimeline.innerHTML = "";
    for (const yr of YEARS) {
      const li = document.createElement("li");
      li.className = "year-chip";
      li.setAttribute("aria-label", String(yr));

      const s = String(yr);
      const prefix = document.createElement("span");
      prefix.className = "yr-prefix";
      prefix.setAttribute("aria-hidden", "true");
      prefix.textContent = s.slice(0, 2);

      const suffix = document.createElement("span");
      suffix.setAttribute("aria-hidden", "true");
      suffix.textContent = s.slice(2);

      li.append(prefix, suffix);

      if (state.activeYear === yr) {
        li.classList.add("is-current");
        li.setAttribute("aria-current", "step");
      } else if (state.playedYears.has(yr)) {
        li.classList.add("is-done");
      }
      yearsTimeline.appendChild(li);
    }
  }

  function updateHud() {
    const currentDisplay = Math.min(state.roundIndex + 1, TOTAL_ROUNDS);
    hudRound.textContent = `${pad2(currentDisplay)}/${pad2(TOTAL_ROUNDS)}`;
    hudScore.textContent = String(state.score);
    gameProgress.value = state.roundIndex;
    renderYearsTimeline();
  }

  function stopAudio() {
    audioEl.pause();
    audioEl.currentTime = 0;
    setPlayingVisual(false);
  }

  function stopTimer() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  // ---------- Seletor mecânico sem anos repetidos ----------
  function buildUniqueRouletteSequence(targetYear, reducedMotion) {
    const otherYears = YEARS.filter((y) => y !== targetYear);
    const poolForSpin = shuffle(otherYears);

    if (reducedMotion) {
      return {
        sequence: [poolForSpin[0], targetYear, poolForSpin[1]],
        targetIdx: 1
      };
    }

    const sequence = [];
    const targetLength = 22;

    while (sequence.length < targetLength) {
      const batch = shuffle(YEARS);
      for (const yr of batch) {
        if (sequence.length >= targetLength) break;
        const recent = sequence.slice(-3);
        if (!recent.includes(yr)) {
          sequence.push(yr);
        }
      }
    }

    while (sequence.length >= 1 && sequence[sequence.length - 1] === targetYear) {
      sequence.pop();
    }
    if (sequence.length >= 2 && sequence[sequence.length - 2] === targetYear) {
      sequence[sequence.length - 2] = otherYears.find((y) => y !== sequence[sequence.length - 1] && y !== sequence[sequence.length - 3]) || otherYears[0];
    }

    const targetIdx = sequence.length;
    sequence.push(targetYear);

    const prevYear = sequence[targetIdx - 1];
    const nextYear = otherYears.find((y) => y !== prevYear) || otherYears[0];
    sequence.push(nextYear);

    return { sequence, targetIdx };
  }

  // ---------- Fluxo do Jogo ----------
  function pickSongForYear(year, excludeTitles = new Set()) {
    const yearKey = String(year);
    const allForYear = catalog.filter((s) => s.year === year);
    const playedList = Array.isArray(playedSongsCache[yearKey]) ? playedSongsCache[yearKey] : [];
    const playedSet = new Set(playedList);

    // 1. Tenta pegar músicas ainda não jogadas nesse ano (nem na partida atual)
    let pool = allForYear.filter((s) => {
      const key = normalizeText(s.cleanTitle);
      return !playedSet.has(key) && !excludeTitles.has(key);
    });

    // 2. Se todas as músicas desse ano já foram jogadas, reinicia o ciclo do ano evitando repetir a última imediatamente
    if (!pool.length) {
      const lastPlayed = playedList[playedList.length - 1] || "";
      playedSongsCache[yearKey] = [];
      savePlayedCache();

      pool = allForYear.filter((s) => {
        const key = normalizeText(s.cleanTitle);
        return key !== lastPlayed && !excludeTitles.has(key);
      });
    }

    const chosenPool = pool.length ? pool : allForYear;
    const chosen = chosenPool[Math.floor(Math.random() * chosenPool.length)];
    markSongAsPlayed(chosen);
    return chosen;
  }

  function startNewGame() {
    stopAudio();
    stopTimer();
    ensureAudioContext();

    state.roundIndex = 0;
    state.score = 0;
    state.streak = 0;
    state.roundYears = shuffle(YEARS).slice(0, TOTAL_ROUNDS);
    state.playedYears = new Set();
    state.activeYear = null;
    state.usedTitles = new Set();
    state.history = [];
    state.currentSong = null;
    state.currentMedia = null;

    emitAnalyticsEvent("start");
    updateHud();
    startRouletteForCurrentRound();
  }

  async function startRouletteForCurrentRound() {
    stopAudio();
    stopTimer();
    state.activeYear = null;
    updateHud();

    const targetYear = state.roundYears[state.roundIndex];
    const song = pickSongForYear(targetYear, state.usedTitles);
    state.currentSong = song;
    state.usedTitles.add(normalizeText(song.cleanTitle));
    state.currentMedia = null;

    rouletteRoundTag.textContent = `Rodada ${pad2(state.roundIndex + 1)} de ${pad2(TOTAL_ROUNDS)}`;
    rouletteHeading.textContent = "Sorteando o ano...";
    rouletteStatus.textContent = "Escolhendo o próximo ano da partida...";
    showScreen("roulette");

    const mediaPromise = resolveTrackMedia(song);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { sequence, targetIdx } = buildUniqueRouletteSequence(targetYear, reducedMotion);

    rouletteTrack.style.transition = "none";
    rouletteTrack.style.transform = "translateY(0px)";
    rouletteTrack.innerHTML = sequence
      .map((yr, idx) => `<div class="roulette-item" data-idx="${idx}">${yr}</div>`)
      .join("");

    const finalOffset = -((targetIdx - 1) * ITEM_HEIGHT);

    if (reducedMotion) {
      rouletteTrack.style.transform = `translateY(${finalOffset}px)`;
      const landedEl = rouletteTrack.querySelector(`[data-idx="${targetIdx}"]`);
      if (landedEl) landedEl.classList.add("is-selected");
      state.activeYear = targetYear;
      renderYearsTimeline();
      rouletteHeading.textContent = `Ano sorteado: ${targetYear}`;
      rouletteStatus.textContent = "Preparando a música...";
      state.currentMedia = await mediaPromise;
      await wait(650);
      enterRoundScreen();
      return;
    }

    void rouletteTrack.offsetHeight;
    rouletteTrack.style.transition = "transform 2.05s cubic-bezier(0.12, 0.85, 0.18, 1)";
    rouletteTrack.style.transform = `translateY(${finalOffset}px)`;
    scheduleRouletteTicks();

    await wait(2100);
    playMechanicalTick(true);
    const landedEl = rouletteTrack.querySelector(`[data-idx="${targetIdx}"]`);
    if (landedEl) landedEl.classList.add("is-selected");

    state.activeYear = targetYear;
    renderYearsTimeline();
    rouletteHeading.textContent = `Ano sorteado: ${targetYear}`;
    rouletteStatus.textContent = "Preparando a música...";

    state.currentMedia = await mediaPromise;
    await wait(600);
    enterRoundScreen();
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function resetRoundUI() {
    const song = state.currentSong;
    state.roundResolved = false;
    state.timerStarted = false;
    state.timeLeft = ROUND_SECONDS;

    roundYearBadge.textContent = `ANO ${song.year}`;
    roundHeading.textContent = "Que música é essa?";
    vinylYearLabel.textContent = `'${String(song.year).slice(-2)}`;

    coverImg.hidden = true;
    coverImg.removeAttribute("src");
    coverPlaceholder.hidden = false;
    setPlayingVisual(false);

    updateTimerUI();

    guessForm.hidden = false;
    if (revealDialog.open) revealDialog.close();
    revealDialog.classList.remove("outcome-perfect", "outcome-partial", "outcome-miss");
    pointsDetail.hidden = true;
    pointsDetail.textContent = "";
    audioFallbackBanner.hidden = true;

    inputSong.value = "";
    inputArtist.value = "";
    inputSong.removeAttribute("aria-invalid");
    inputArtist.removeAttribute("aria-invalid");
    songAutocomplete.close();
    artistAutocomplete.close();
    clearFormError();

    btnSubmitGuess.disabled = false;
    btnSkip.disabled = false;

    audioBarFill.style.transform = "scaleX(0)";
    audioCurrent.textContent = "0:00";
    audioDuration.textContent = "0:30";
  }

  function enterRoundScreen() {
    resetRoundUI();
    showScreen("round");
    loadAudioForCurrentRound();

    // Em embed ou telas touch, mantém o topo do jogo centralizado sem puxar o scroll para baixo no input
    if (window.self === window.top && window.matchMedia("(pointer: fine)").matches) {
      inputSong.focus({ preventScroll: true });
    } else if (window.self !== window.top) {
      requestParentScrollTo(0);
    }
  }

  function loadAudioForCurrentRound() {
    const media = state.currentMedia;

    if (!media || !media.previewUrl) {
      stopTimer();
      playerStatusTitle.textContent = "Trecho indisponível";
      playerStatusSub.textContent = "Sorteie outra música deste ano.";
      btnPlayPause.disabled = true;
      btnReplay.disabled = true;
      audioFallbackBanner.hidden = false;
      notifyEmbedHeight();
      return;
    }

    audioFallbackBanner.hidden = true;
    playerStatusTitle.textContent = "Preparando reprodução...";
    playerStatusSub.textContent = `Parada Spotify Brasil · ${state.currentSong.year}`;

    audioEl.src = media.previewUrl;
    audioEl.currentTime = 0;
    btnPlayPause.disabled = false;
    btnReplay.disabled = false;

    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          playerStatusTitle.textContent = "Faixa oculta em reprodução";
          setPlayingVisual(true);
          ensureTimerStarted();
        })
        .catch(() => {
          setPlayingVisual(false);
          playerStatusTitle.textContent = "Áudio pronto";
          playerStatusSub.textContent = "Clique em Tocar para escutar e iniciar o relógio.";
        });
    }
  }

  function ensureTimerStarted() {
    if (state.timerStarted || state.roundResolved) return;
    state.timerStarted = true;
    startRoundTimer();
  }

  function startRoundTimer() {
    stopTimer();
    state.timeLeft = ROUND_SECONDS;
    updateTimerUI();

    state.timerId = setInterval(() => {
      state.timeLeft -= 1;
      updateTimerUI();

      if (state.timeLeft <= 0) {
        stopTimer();
        resolveRound({ timedOut: true });
      }
    }, 1000);
  }

  function updateTimerUI() {
    const t = Math.max(0, state.timeLeft);
    timerValue.textContent = `${t}s`;
    timerBarFill.style.transform = `scaleX(${t / ROUND_SECONDS})`;

    timerBox.classList.toggle("is-warning", t <= 12 && t > 5);
    timerBox.classList.toggle("is-danger", t <= 5);
    timerBarFill.classList.toggle("is-warning", t <= 12 && t > 5);
    timerBarFill.classList.toggle("is-danger", t <= 5);
  }

  function showFormError(msg) {
    formError.textContent = msg;
    formError.hidden = false;
    notifyEmbedHeight();
  }

  function clearFormError() {
    formError.textContent = "";
    formError.hidden = true;
    notifyEmbedHeight();
  }

  function resolveRound({ skipped = false, timedOut = false } = {}) {
    if (state.roundResolved) return;
    state.roundResolved = true;
    stopTimer();
    songAutocomplete.close();
    artistAutocomplete.close();

    const song = state.currentSong;
    const songGuess = inputSong.value.trim();
    const artistGuess = inputArtist.value.trim();

    const songHit = !skipped && (!timedOut || Boolean(songGuess)) ? checkSongGuess(songGuess, song) : false;
    const artistHit = !skipped && (!timedOut || Boolean(artistGuess)) ? checkArtistGuess(artistGuess, song) : false;

    let earned = 0;
    const parts = [];

    if (songHit) {
      earned += 60;
      parts.push("Música +60");
    }
    if (artistHit) {
      earned += 40;
      parts.push("Artista +40");
    }

    let speedBonus = 0;
    if (songHit && artistHit) {
      speedBonus = Math.round((state.timeLeft / ROUND_SECONDS) * 30);
    } else if (songHit || artistHit) {
      speedBonus = Math.round((state.timeLeft / ROUND_SECONDS) * 15);
    }

    if (speedBonus > 0) {
      earned += speedBonus;
      parts.push(`Rapidez +${speedBonus}`);
    }

    if (songHit || artistHit) {
      state.streak += 1;
    } else {
      state.streak = 0;
    }

    state.score += earned;
    state.playedYears.add(song.year);
    state.history.push({
      year: song.year,
      rank: song.rank,
      title: song.title,
      artistDisplay: song.artistDisplay,
      songHit,
      artistHit,
      points: earned
    });

    gameProgress.value = state.roundIndex + 1;
    hudScore.textContent = String(state.score);
    renderYearsTimeline();

    const hasArtwork = Boolean(state.currentMedia && state.currentMedia.artworkUrl);
    if (hasArtwork) {
      coverImg.src = state.currentMedia.artworkUrl;
      coverImg.alt = `Capa de ${song.title}`;
      coverImg.hidden = false;
      coverPlaceholder.hidden = true;

      revealCoverImg.src = state.currentMedia.artworkUrl;
      revealCoverImg.alt = `Capa do álbum de ${song.title}`;
      revealCoverImg.hidden = false;
      revealCoverFallback.hidden = true;
    } else {
      revealCoverImg.hidden = true;
      revealCoverImg.removeAttribute("src");
      revealCoverYear.textContent = String(song.year);
      revealCoverFallback.hidden = false;
    }

    btnModalAudio.hidden = !audioEl.src;
    modalAudioLabel.textContent = audioEl.paused ? "Ouvir trecho" : "Pausar trecho";

    playerStatusTitle.textContent = song.title;
    playerStatusSub.textContent = song.artistDisplay;

    const outcome = songHit && artistHit ? "perfect" : songHit || artistHit ? "partial" : "miss";
    playOutcomeChime(outcome);

    revealDialog.classList.remove("outcome-perfect", "outcome-partial", "outcome-miss");
    revealDialog.classList.add(`outcome-${outcome}`);

    feedbackBadge.className = "stamp-result";
    if (outcome === "perfect") {
      feedbackBadge.classList.add("is-perfect");
      feedbackBadge.textContent = state.streak >= 2 ? `Acertou tudo · ${state.streak} seguidas` : "Acertou tudo!";
    } else if (outcome === "partial") {
      feedbackBadge.classList.add("is-partial");
      feedbackBadge.textContent = "Acerto parcial";
    } else if (timedOut) {
      feedbackBadge.classList.add("is-miss");
      feedbackBadge.textContent = "Tempo esgotado";
    } else if (skipped) {
      feedbackBadge.classList.add("is-miss");
      feedbackBadge.textContent = "Faixa pulada";
    } else {
      feedbackBadge.classList.add("is-miss");
      feedbackBadge.textContent = "Não foi dessa vez";
    }

    feedbackPoints.textContent = `+${earned} pts`;
    revealRank.textContent = `#${song.rank} mais ouvida no Brasil em ${song.year}`;
    revealSpotifyLink.href = buildSpotifySearchUrl(song);
    revealTitle.textContent = song.title;
    revealArtist.textContent = song.artistDisplay;

    breakdownSong.className = `check-cell ${songHit ? "is-hit" : "is-miss"}`;
    statusSong.textContent = songHit ? "Acertou (+60 pts)" : "Não acertou";

    breakdownArtist.className = `check-cell ${artistHit ? "is-hit" : "is-miss"}`;
    statusArtist.textContent = artistHit ? "Acertou (+40 pts)" : "Não acertou";

    if (parts.length > 0) {
      pointsDetail.textContent = `Pontos: ${parts.join(" · ")}`;
      pointsDetail.hidden = false;
    } else {
      pointsDetail.hidden = true;
    }

    const isLastRound = state.roundIndex >= TOTAL_ROUNDS - 1;
    btnNextRound.textContent = isLastRound ? "Ver resultado final" : "Próxima rodada";

    if (!revealDialog.open) {
      revealDialog.showModal();
    }
    btnNextRound.focus({ preventScroll: true });
    notifyEmbedHeight();
    if (window.matchMedia("(pointer: coarse)").matches) {
      requestParentScrollTo(0);
    }
  }

  function showFinalResults() {
    stopAudio();
    stopTimer();
    shareBtnLabel.textContent = "Salvar imagem";
    showScreen("results");

    const songsRight = state.history.filter((h) => h.songHit).length;
    const artistsRight = state.history.filter((h) => h.artistHit).length;
    const perfects = state.history.filter((h) => h.songHit && h.artistHit).length;

    const prevBest = Number(storageGet(STORAGE_BEST_KEY) || 0);
    const isNewRecord = state.score > 0 && state.score > prevBest;
    const bestScore = Math.max(prevBest, state.score);
    if (isNewRecord) {
      storageSet(STORAGE_BEST_KEY, bestScore);
    }

    refreshIntroMeta();
    emitAnalyticsEvent("complete", {
      score: state.score,
      songsRight,
      artistsRight,
      perfects
    });

    resultsModeKicker.textContent = "Resultado final · 10 rodadas";

    let rankLabel = "Modo aleatório";
    let summaryMsg = "Vale outra partida para aquecer a memória das paradas.";

    if (state.score >= 1000) {
      rankLabel = "Lenda do Spotify BR";
      summaryMsg = "Você reconhece os maiores sucessos da última década nos primeiros segundos.";
    } else if (state.score >= 700) {
      rankLabel = "Manda muito bem";
      summaryMsg = "Repertório afiado: quase nada do Top Brasil passou batido por você.";
    } else if (state.score >= 400) {
      rankLabel = "Bom de ouvido";
      summaryMsg = "Bom resultado! Você reconheceu vários hits que tocaram em todo lugar.";
    }

    finalRankTitle.textContent = rankLabel;
    newRecordTag.hidden = !isNewRecord;
    finalScore.textContent = String(state.score);
    finalBestNote.textContent = bestScore > 0 ? `pontos · recorde ${bestScore}` : "pontos totais";
    finalSummary.textContent = summaryMsg;
    statSongs.textContent = `${songsRight}/${TOTAL_ROUNDS}`;
    statArtists.textContent = `${artistsRight}/${TOTAL_ROUNDS}`;
    statPerfect.textContent = String(perfects);

    recapList.innerHTML = "";
    state.history.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "recap-item";

      const main = document.createElement("div");
      main.className = "recap-main";

      const meta = document.createElement("div");
      meta.className = "recap-meta";

      const yearSpan = document.createElement("span");
      yearSpan.className = "recap-year";
      yearSpan.textContent = `${pad2(index + 1)}. [${item.year} #${item.rank}]`;

      const titleSpan = document.createElement("span");
      titleSpan.className = "recap-title";
      titleSpan.textContent = item.title;

      meta.append(yearSpan, titleSpan);

      const artistDiv = document.createElement("div");
      artistDiv.className = "recap-artist";
      artistDiv.textContent = item.artistDisplay;

      main.append(meta, artistDiv);

      const ptsSpan = document.createElement("span");
      ptsSpan.className = `recap-pts ${item.points > 0 ? "is-hit" : "is-miss"}`;
      ptsSpan.textContent = `+${item.points}`;

      li.append(main, ptsSpan);
      recapList.appendChild(li);
    });

    notifyEmbedHeight();
  }

  // ---------- Geração da Imagem do Resultado (Canvas 1080x1350 para print/compartilhamento) ----------
  function drawRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function truncateCanvasText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let out = text;
    while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
      out = out.slice(0, -1);
    }
    return `${out}…`;
  }

  async function renderResultCardBlob() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const isDark = document.documentElement.classList.contains("theme-dark");
    const pal = isDark
      ? {
          canvas: "#121210",
          paper: "#1b1b18",
          inset: "#242420",
          field: "#141412",
          ink: "#f3f0e8",
          soft: "#c7c3b8",
          muted: "#989387",
          rule: "#3a3934",
          green: "#24a860",
          amber: "#e2a23b",
          orange: "#f48c36"
        }
      : {
          canvas: "#eae4d7",
          paper: "#faf7f0",
          inset: "#f0ebe0",
          field: "#ffffff",
          ink: "#141413",
          soft: "#45433e",
          muted: "#6b6860",
          rule: "#d4cdc0",
          green: "#0c703c",
          amber: "#9e5800",
          orange: "#e87722"
        };

    const W = 1080;
    const H = 1350;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Fundo da página
    ctx.fillStyle = pal.canvas;
    ctx.fillRect(0, 0, W, H);

    // Moldura editorial principal com sombra sólida
    const cardX = 56;
    const cardY = 52;
    const cardW = W - 112;
    const cardH = H - 104;

    ctx.fillStyle = pal.ink;
    drawRoundRect(ctx, cardX + 8, cardY + 8, cardW, cardH, 20);
    ctx.fill();

    ctx.fillStyle = pal.paper;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 3;
    drawRoundRect(ctx, cardX, cardY, cardW, cardH, 20);
    ctx.fill();
    ctx.stroke();

    // Cabeçalho (Masthead)
    const headH = 78;
    ctx.save();
    drawRoundRect(ctx, cardX, cardY, cardW, cardH, 20);
    ctx.clip();
    ctx.fillStyle = pal.inset;
    ctx.fillRect(cardX, cardY, cardW, headH);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(cardX, cardY + headH);
    ctx.lineTo(cardX + cardW, cardY + headH);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Ícone de vinil no cabeçalho
    const vx = cardX + 46;
    const vy = cardY + headH / 2;
    ctx.beginPath();
    ctx.arc(vx, vy, 13, 0, Math.PI * 2);
    ctx.fillStyle = pal.ink;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(vx, vy, 6, 0, Math.PI * 2);
    ctx.fillStyle = pal.green;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(vx, vy, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = pal.paper;
    ctx.fill();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 22px "IBM Plex Mono", monospace';
    ctx.textBaseline = "middle";
    ctx.fillText("TOP SPOTIFY BRASIL / 2017–2026", cardX + 72, vy + 1);

    // Conteúdo principal
    const padX = cardX + 48;
    const innerW = cardW - 96;
    let curY = cardY + headH + 44;

    ctx.fillStyle = pal.green;
    ctx.font = '700 20px "IBM Plex Mono", monospace';
    ctx.textBaseline = "top";
    ctx.fillText("RESULTADO FINAL · 10 RODADAS", padX, curY);
    curY += 34;

    ctx.fillStyle = pal.ink;
    ctx.font = '800 50px "Fraunces", Georgia, serif';
    ctx.fillText("Seu resultado", padX, curY);
    curY += 74;

    // Banner de pontuação
    const bannerH = 152;
    ctx.fillStyle = pal.inset;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.5;
    drawRoundRect(ctx, padX, curY, innerW, bannerH, 14);
    ctx.fill();
    ctx.stroke();

    // Carimbo de nível
    const rankText = (finalRankTitle.textContent || "Bom de ouvido").toUpperCase();
    ctx.font = '700 18px "IBM Plex Mono", monospace';
    const rankW = ctx.measureText(rankText).width + 28;
    ctx.fillStyle = pal.ink;
    drawRoundRect(ctx, padX + 26, curY + 26, rankW, 34, 6);
    ctx.fill();
    ctx.fillStyle = pal.paper;
    ctx.textBaseline = "middle";
    ctx.fillText(rankText, padX + 40, curY + 44);

    // Resumo à esquerda
    ctx.fillStyle = pal.soft;
    ctx.font = '400 21px "DM Sans", sans-serif';
    ctx.textBaseline = "top";
    const summaryText = finalSummary.textContent || "";
    ctx.fillText(truncateCanvasText(ctx, summaryText, innerW - 290), padX + 26, curY + 78);

    // Pontuação grande à direita
    ctx.fillStyle = pal.green;
    ctx.font = '800 72px "Fraunces", Georgia, serif';
    ctx.textAlign = "right";
    ctx.fillText(String(state.score), padX + innerW - 26, curY + 26);

    ctx.fillStyle = pal.muted;
    ctx.font = '600 17px "IBM Plex Mono", monospace';
    ctx.fillText("PONTOS TOTAIS", padX + innerW - 26, curY + 108);
    ctx.textAlign = "left";

    curY += bannerH + 22;

    // 3 caixas de estatísticas
    const songsRight = state.history.filter((h) => h.songHit).length;
    const artistsRight = state.history.filter((h) => h.artistHit).length;
    const perfects = state.history.filter((h) => h.songHit && h.artistHit).length;
    const stats = [
      { label: "MÚSICAS", val: `${songsRight}/${TOTAL_ROUNDS}` },
      { label: "ARTISTAS", val: `${artistsRight}/${TOTAL_ROUNDS}` },
      { label: "ACERTOS TOTAIS", val: String(perfects) }
    ];
    const statGap = 16;
    const statW = (innerW - statGap * 2) / 3;
    const statH = 86;

    stats.forEach((st, i) => {
      const sx = padX + i * (statW + statGap);
      ctx.fillStyle = pal.field;
      ctx.strokeStyle = pal.rule;
      ctx.lineWidth = 2;
      drawRoundRect(ctx, sx, curY, statW, statH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = pal.muted;
      ctx.font = '600 15px "IBM Plex Mono", monospace';
      ctx.fillText(st.label, sx + statW / 2, curY + 16);

      ctx.fillStyle = pal.ink;
      ctx.font = '700 32px "IBM Plex Mono", monospace';
      ctx.fillText(st.val, sx + statW / 2, curY + 42);
    });
    ctx.textAlign = "left";
    curY += statH + 24;

    // Lista das 10 rodadas
    const rowH = 51;
    const tableHeadH = 40;
    const tableH = tableHeadH + state.history.length * rowH;

    ctx.fillStyle = pal.field;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.5;
    drawRoundRect(ctx, padX, curY, innerW, tableH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    drawRoundRect(ctx, padX, curY, innerW, tableH, 10);
    ctx.clip();
    ctx.fillStyle = pal.inset;
    ctx.fillRect(padX, curY, innerW, tableHeadH);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(padX, curY + tableHeadH);
    ctx.lineTo(padX + innerW, curY + tableHeadH);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = pal.soft;
    ctx.font = '700 16px "IBM Plex Mono", monospace';
    ctx.textBaseline = "middle";
    ctx.fillText("MÚSICAS DESTA PARTIDA", padX + 20, curY + tableHeadH / 2 + 1);
    ctx.textAlign = "right";
    ctx.fillText("PTS", padX + innerW - 20, curY + tableHeadH / 2 + 1);
    ctx.textAlign = "left";

    state.history.forEach((item, idx) => {
      const ry = curY + tableHeadH + idx * rowH;
      if (idx > 0) {
        ctx.beginPath();
        ctx.moveTo(padX, ry);
        ctx.lineTo(padX + innerW, ry);
        ctx.strokeStyle = pal.rule;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Indicador visual (verde = acertou tudo, âmbar = parcial, cinza = erro)
      const dotColor = item.songHit && item.artistHit ? pal.green : item.songHit || item.artistHit ? pal.amber : pal.rule;
      ctx.beginPath();
      ctx.arc(padX + 24, ry + rowH / 2, 6, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();

      // Ano e posição
      ctx.fillStyle = pal.green;
      ctx.font = '700 17px "IBM Plex Mono", monospace';
      const yrTag = `${item.year} #${item.rank}`;
      ctx.fillText(yrTag, padX + 44, ry + rowH / 2 + 1);

      // Título + Artista
      ctx.fillStyle = pal.ink;
      ctx.font = '700 20px "DM Sans", sans-serif';
      const labelStr = `${item.title} · ${item.artistDisplay}`;
      ctx.fillText(truncateCanvasText(ctx, labelStr, innerW - 265), padX + 148, ry + rowH / 2 + 1);

      // Pontos
      ctx.textAlign = "right";
      ctx.fillStyle = item.points > 0 ? pal.green : pal.muted;
      ctx.font = '700 19px "IBM Plex Mono", monospace';
      ctx.fillText(`+${item.points}`, padX + innerW - 20, ry + rowH / 2 + 1);
      ctx.textAlign = "left";
    });

    // Rodapé com Créditos ("Desenvolvido pela" + Selo Retrô CENTRAL DE DADOS OPOVO+)
    const footH = 112;
    const footY = cardY + cardH - footH;

    ctx.save();
    drawRoundRect(ctx, cardX, cardY, cardW, cardH, 20);
    ctx.clip();
    ctx.fillStyle = pal.inset;
    ctx.fillRect(cardX, footY, cardW, footH);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(cardX, footY);
    ctx.lineTo(cardX + cardW, footY);
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Texto "DESENVOLVIDO PELA"
    ctx.fillStyle = pal.muted;
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("DESENVOLVIDO PELA", cardX + cardW / 2, footY + 16);

    // Selo retrô CENTRAL DE DADOS OPOVO+
    const mainLogo = "CENTRAL DE DADOS OPOVO";
    const plusChar = "+";
    ctx.font = '700 30px "Barlow Condensed", "Arial Narrow", sans-serif';
    const mainW = ctx.measureText(mainLogo).width;
    const plusW = ctx.measureText(plusChar).width;
    const stampW = mainW + plusW + 44;
    const stampH = 48;
    const stampX = cardX + (cardW - stampW) / 2;
    const stampY = footY + 46;

    // Sombra sólida do selo
    ctx.fillStyle = pal.ink;
    drawRoundRect(ctx, stampX + 4, stampY + 4, stampW, stampH, 6);
    ctx.fill();

    // Caixa do selo
    ctx.fillStyle = pal.paper;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 2.5;
    drawRoundRect(ctx, stampX, stampY, stampW, stampH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = pal.ink;
    ctx.fillText(mainLogo, stampX + 20, stampY + stampH / 2 + 1);
    ctx.fillStyle = pal.orange;
    ctx.fillText(plusChar, stampX + 20 + mainW + 2, stampY + stampH / 2 + 1);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  async function saveResultImage() {
    btnShareResult.disabled = true;
    shareBtnLabel.textContent = "Gerando imagem...";

    try {
      const blob = await renderResultCardBlob();
      if (!blob) throw new Error("Falha ao gerar PNG");

      const fileName = "resultado-quiz-spotify-brasil.png";
      const file = new File([blob], fileName, { type: "image/png" });

      // Em celulares com Web Share API de arquivos, oferece compartilhamento nativo direto (WhatsApp/Stories)
      const isTouch = window.matchMedia("(pointer: coarse)").matches;
      if (isTouch && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: "Quiz Top Spotify Brasil",
            text: `Fiz ${state.score} pontos no Quiz Top Spotify Brasil (Central de Dados OPOVO+)`
          });
          shareBtnLabel.textContent = "Compartilhado!";
          return;
        } catch (err) {
          if (err && err.name === "AbortError") {
            shareBtnLabel.textContent = "Salvar imagem";
            return;
          }
        }
      }

      // Download direto do PNG (desktop e fallback mobile)
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      shareBtnLabel.textContent = "Imagem salva!";
    } catch {
      shareBtnLabel.textContent = "Erro ao gerar imagem";
    } finally {
      btnShareResult.disabled = false;
      setTimeout(() => {
        shareBtnLabel.textContent = "Salvar imagem";
      }, 2500);
    }
  }

  // ---------- Tela Cheia (Fullscreen API + fallback para nova aba em iOS/iframes restritos) ----------
  function isInFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function syncFullscreenUI() {
    const active = isInFullscreen();
    document.documentElement.classList.toggle("is-fullscreen", active);
    iconFsEnter.toggleAttribute("hidden", active);
    iconFsExit.toggleAttribute("hidden", !active);
    fsLabelFull.textContent = active ? "Sair da tela cheia" : "Melhor em tela cheia";
    fsLabelShort.textContent = active ? "Sair" : "Tela cheia";
    btnFullscreen.setAttribute("aria-label", active ? "Sair da tela cheia" : "Abrir em tela cheia");
    btnFullscreen.setAttribute("title", active ? "Sair da tela cheia" : "Melhor jogar em tela cheia");
  }

  async function toggleFullscreen() {
    const root = document.documentElement;
    try {
      if (isInFullscreen()) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
        return;
      }

      if (root.requestFullscreen) {
        await root.requestFullscreen();
        return;
      }
      if (root.webkitRequestFullscreen) {
        root.webkitRequestFullscreen();
        return;
      }
      throw new Error("Fullscreen API indisponível");
    } catch {
      // Fallback (ex.: iPhone Safari ou CMS sem allowfullscreen): abre o quiz em tela cheia numa nova aba
      if (window.self !== window.top) {
        const url = new URL(window.location.href);
        url.searchParams.delete("embed");
        window.open(url.toString(), "_blank", "noopener,noreferrer");
      }
    }
  }

  btnFullscreen.addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", () => {
    syncFullscreenUI();
    notifyEmbedHeight();
  });
  document.addEventListener("webkitfullscreenchange", () => {
    syncFullscreenUI();
    notifyEmbedHeight();
  });

  // ---------- Eventos ----------
  btnStart.addEventListener("click", startNewGame);
  btnPlayAgain.addEventListener("click", startNewGame);
  btnShareResult.addEventListener("click", saveResultImage);

  refreshIntroMeta();

  btnPlayPause.addEventListener("click", () => {
    if (!audioEl.src) return;
    if (audioEl.paused) {
      audioEl.play().catch(() => {});
    } else {
      audioEl.pause();
    }
  });

  btnReplay.addEventListener("click", () => {
    if (!audioEl.src) return;
    audioEl.currentTime = 0;
    audioEl.play().catch(() => {});
  });

  function syncMuteUI() {
    const muted = audioEl.muted || audioEl.volume === 0;
    iconVolOn.toggleAttribute("hidden", muted);
    iconVolOff.toggleAttribute("hidden", !muted);
    btnMute.setAttribute("aria-label", muted ? "Ativar som" : "Silenciar áudio");
  }

  btnMute.addEventListener("click", () => {
    audioEl.muted = !audioEl.muted;
    syncMuteUI();
  });

  function seekFromPointerEvent(e) {
    if (!audioEl.src || !Number.isFinite(audioEl.duration) || audioEl.duration <= 0) return;
    const rect = audioScrubTrack.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    audioEl.currentTime = ratio * audioEl.duration;
  }

  let isScrubbing = false;
  audioScrubTrack.addEventListener("pointerdown", (e) => {
    if (!audioEl.src) return;
    isScrubbing = true;
    try {
      audioScrubTrack.setPointerCapture(e.pointerId);
    } catch {
      // Ignora
    }
    seekFromPointerEvent(e);
  });

  audioScrubTrack.addEventListener("pointermove", (e) => {
    if (!isScrubbing) return;
    seekFromPointerEvent(e);
  });

  audioScrubTrack.addEventListener("pointerup", () => {
    isScrubbing = false;
  });

  audioScrubTrack.addEventListener("pointercancel", () => {
    isScrubbing = false;
  });

  volumeSlider.addEventListener("input", () => {
    audioEl.volume = Number(volumeSlider.value);
    if (audioEl.volume > 0 && audioEl.muted) {
      audioEl.muted = false;
    }
    syncMuteUI();
  });

  audioEl.addEventListener("playing", () => {
    setPlayingVisual(true);
    if (!state.roundResolved) {
      playerStatusTitle.textContent = "Faixa oculta em reprodução";
      playerStatusSub.textContent = `Parada Spotify Brasil · ${state.currentSong.year}`;
      ensureTimerStarted();
    }
  });

  audioEl.addEventListener("pause", () => {
    setPlayingVisual(false);
  });

  audioEl.addEventListener("ended", () => {
    setPlayingVisual(false);
  });

  audioEl.addEventListener("error", () => {
    if (screens.round.hidden || state.roundResolved) return;
    stopTimer();
    setPlayingVisual(false);
    btnPlayPause.disabled = true;
    btnReplay.disabled = true;
    playerStatusTitle.textContent = "Falha ao abrir o áudio";
    playerStatusSub.textContent = "Sorteie outra música deste ano sem perder pontos.";
    audioFallbackBanner.hidden = false;
    notifyEmbedHeight();
  });

  audioEl.addEventListener("timeupdate", () => {
    const dur = audioEl.duration || 30;
    const cur = audioEl.currentTime || 0;
    audioCurrent.textContent = formatSeconds(cur);
    audioDuration.textContent = formatSeconds(dur);
    audioBarFill.style.transform = `scaleX(${Math.min(1, cur / dur)})`;
  });

  document.addEventListener("keydown", (e) => {
    if (e.code !== "Space" || screens.round.hidden) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON") return;
    if (!audioEl.src || btnPlayPause.disabled) return;
    e.preventDefault();
    if (audioEl.paused) {
      audioEl.play().catch(() => {});
    } else {
      audioEl.pause();
    }
  });

  btnSwapSong.addEventListener("click", async () => {
    const year = state.currentSong.year;
    const replacement = pickSongForYear(year, state.usedTitles);
    state.currentSong = replacement;
    state.usedTitles.add(normalizeText(replacement.cleanTitle));
    state.timerStarted = false;
    state.timeLeft = ROUND_SECONDS;
    updateTimerUI();
    playerStatusTitle.textContent = "Buscando outra faixa...";
    playerStatusSub.textContent = `Parada Spotify Brasil · ${year}`;
    audioFallbackBanner.hidden = true;

    state.currentMedia = await resolveTrackMedia(replacement);
    loadAudioForCurrentRound();
  });

  inputSong.addEventListener("input", () => {
    inputSong.removeAttribute("aria-invalid");
    clearFormError();
  });

  inputArtist.addEventListener("input", () => {
    inputArtist.removeAttribute("aria-invalid");
    clearFormError();
  });

  guessForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (state.roundResolved) return;

    const songVal = inputSong.value.trim();
    const artistVal = inputArtist.value.trim();

    if (!songVal && !artistVal) {
      inputSong.setAttribute("aria-invalid", "true");
      showFormError('Preencha ao menos a música ou o artista, ou use "Pular faixa".');
      inputSong.focus();
      return;
    }

    clearFormError();
    btnSubmitGuess.disabled = true;
    resolveRound();
  });

  btnSkip.addEventListener("click", () => resolveRound({ skipped: true }));

  async function advanceAfterReveal() {
    if (btnNextRound.disabled) return;
    btnNextRound.disabled = true;
    await closeRevealDialog();
    btnNextRound.disabled = false;

    if (state.roundIndex >= TOTAL_ROUNDS - 1) {
      showFinalResults();
    } else {
      state.roundIndex += 1;
      startRouletteForCurrentRound();
    }
  }

  btnModalAudio.addEventListener("click", () => {
    if (!audioEl.src) return;
    if (audioEl.paused) {
      audioEl.play().catch(() => {});
    } else {
      audioEl.pause();
    }
  });

  revealDialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    advanceAfterReveal();
  });

  btnNextRound.addEventListener("click", advanceAfterReveal);
})();
