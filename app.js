(() => {
  "use strict";

  const VOCAB = Array.isArray(window.TOKI_PONA_VOCAB) ? window.TOKI_PONA_VOCAB : [];

  const STORAGE_KEYS = {
    progress: "sona_pona_v1_progress",
    sessions: "sona_pona_v1_sessions",
    theme: "sona_pona_v1_theme",
    config: "sona_pona_v1_config",
  };

  const FREQUENCY_ORDER = ["core", "common", "uncommon", "obscure"];
  const FREQUENCY_LABELS = {
    core: "Esencial",
    common: "Común",
    uncommon: "Poco común",
    obscure: "Rara",
  };

  const AVAILABLE_TAGS = [
    "gramática",
    "acción",
    "cualidad",
    "objeto",
    "naturaleza",
    "persona",
    "cuerpo",
    "espacio",
    "tiempo",
    "color",
    "número",
    "animal",
    "alimento",
    "comunicación",
    "emoción",
  ];

  const DIRECTION_OPTIONS = [
    {
      value: "glyph_to_meaning",
      label: "Glifo → Significado",
      desc: "Ves el glifo Sitelen Pona y recuerdas su sentido",
    },
    {
      value: "word_to_meaning",
      label: "Palabra → Significado",
      desc: "Ves la palabra en Toki Pona y recuerdas su glifo y significado",
    },
    {
      value: "meaning_to_tokipona",
      label: "Español → Toki Pona",
      desc: "Ves el significado en español y recuerdas palabra y glifo",
    },
    {
      value: "mixed",
      label: "Mixto",
      desc: "Alterna direcciones en cada tarjeta",
    },
  ];

  const DIRECTION_SHORT_LABEL = {
    glyph_to_meaning: "Glifo → Español",
    word_to_meaning: "Palabra → Español",
    meaning_to_tokipona: "Español → Toki Pona",
  };

  const STUDY_MODE_OPTIONS = [
    { value: "standard", label: "Estándar" },
    { value: "smart_srs", label: "Repaso inteligente" },
  ];

  const DEFAULT_CONFIG = {
    cardCount: 10,
    shuffleOrder: true,
    selectedTags: [],
    selectedFrequencies: [],
    hardWordsOnly: false,
    direction: "glyph_to_meaning",
    studyMode: "standard",
    typingPractice: false,
  };

  const DifficultyCalculator = {
    TIMEOUT_THRESHOLD_MS: 10000,
    DIFFICULT_THRESHOLD: 35,

    calculateDifficultyIndex(attempts, failureCount, timeoutCount, consecutiveCorrect, isManuallyHard) {
      const safeAttempts = Math.max(0, attempts);
      const safeFailures = Math.max(0, failureCount);
      const safeTimeouts = Math.max(0, timeoutCount);

      const failureComponent =
        safeAttempts > 0 ? (safeFailures / safeAttempts) * 36 + Math.min(safeFailures, 5) * 2.5 : 0;
      const timeoutComponent =
        safeAttempts > 0 ? (safeTimeouts / safeAttempts) * 18 + Math.min(safeTimeouts, 5) * 2.0 : 0;
      const manualComponent = isManuallyHard ? 30 : 0;
      const masteryRelief = Math.min(consecutiveCorrect, 4) * 3.5;

      const rawScore = Math.max(0, failureComponent + timeoutComponent - masteryRelief) + manualComponent;
      return Math.min(100, Math.max(0, rawScore));
    },

    isWordDifficult(p) {
      return (
        p.isManuallyHard ||
        p.difficultyIndex >= this.DIFFICULT_THRESHOLD ||
        (p.attempts > 0 && p.failureCount > p.correctCount)
      );
    },

    isWordLearned(p) {
      return (
        p.attempts >= 2 &&
        p.consecutiveCorrect >= 2 &&
        !p.isManuallyHard &&
        p.difficultyIndex < this.DIFFICULT_THRESHOLD
      );
    },

    isTimedOut(flipDurationMs, answerDurationMs) {
      return (
        flipDurationMs > this.TIMEOUT_THRESHOLD_MS ||
        answerDurationMs > this.TIMEOUT_THRESHOLD_MS
      );
    },
  };

  /* -------------------- SVG Icon Library -------------------- */
  const SVG_NS = "http://www.w3.org/2000/svg";
  const ICON_PATHS = {
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    filterX: '<path d="M13.013 3H2l8 9.46V19l4 2v-8.54l.9-1.055"/><path d="m22 3-5 5"/><path d="m17 3 5 5"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
    alertTriangle: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    keyboard: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01"/><path d="M10 8h.01"/><path d="M14 8h.01"/><path d="M18 8h.01"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/><path d="M7 16h10"/>',
    arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
    flip: '<path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/><path d="M12 20v2"/><path d="M12 14v2"/><path d="M12 8v2"/><path d="M12 2v2"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    bookmarkCheck: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z"/><path d="m9 10 2 2 4-4"/>',
    checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    rotateCcw: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    alertCircle: '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
    graduationCap: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
  };

  function icon(name, extraClass) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", extraClass ? "icon " + extraClass : "icon");
    svg.innerHTML = ICON_PATHS[name] || "";
    return svg;
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  /* -------------------- Helpers & Storage -------------------- */
  function defaultProgress(wordId) {
    return {
      wordId,
      attempts: 0,
      correctCount: 0,
      failureCount: 0,
      timeoutCount: 0,
      consecutiveCorrect: 0,
      isManuallyHard: false,
      difficultyIndex: 0,
      lastReviewedAtMillis: 0,
    };
  }

  function getProgress(wordId) {
    return state.progressMap[wordId] || defaultProgress(wordId);
  }

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  function getInitialTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === "dark" || saved === "light") return saved;
    } catch {
      // Ignorar
    }
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // Ignorar
    }
  }

  function millisToLocalEpochDay(millis) {
    const d = new Date(millis);
    const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.floor(midnight.getTime() / 86400000);
  }

  function computeStreakDays(daySet, todayEpochDay) {
    if (daySet.size === 0) return 0;
    let cursor;
    if (daySet.has(todayEpochDay)) {
      cursor = todayEpochDay;
    } else if (daySet.has(todayEpochDay - 1)) {
      cursor = todayEpochDay - 1;
    } else {
      return 0;
    }
    let streak = 0;
    while (daySet.has(cursor)) {
      streak++;
      cursor--;
    }
    return streak;
  }

  function capitalize(str) {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function normalizeText(str) {
    return String(str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[¡!¿?().,:;«»"']/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function matchesTypedAnswer(input, card, direction) {
    const cleanInput = normalizeText(input);
    if (!cleanInput) return false;

    if (direction === "meaning_to_tokipona") {
      return cleanInput === normalizeText(card.word);
    }

    if (cleanInput === normalizeText(card.word)) return true;

    return card.meanings.some((m) => {
      if (normalizeText(m) === cleanInput) return true;
      const withoutParens = normalizeText(m.replace(/\([^)]*\)/g, ""));
      if (withoutParens.length >= 2 && withoutParens === cleanInput) return true;
      return m.split("/").some((part) => {
        const p = normalizeText(part.replace(/\([^)]*\)/g, ""));
        return p.length >= 2 && p === cleanInput;
      });
    });
  }

  function filterCatalogItems(cfg) {
    return VOCAB.map((card) => ({
      card,
      progress: getProgress(card.id),
    })).filter(({ card, progress }) => {
      const matchesFreq =
        cfg.selectedFrequencies.length === 0 ||
        cfg.selectedFrequencies.includes(card.frequency);
      const matchesTag =
        cfg.selectedTags.length === 0 ||
        card.tags.some((t) => cfg.selectedTags.includes(t));
      const matchesHard =
        !cfg.hardWordsOnly || DifficultyCalculator.isWordDifficult(progress);
      return matchesFreq && matchesTag && matchesHard;
    });
  }

  function resolveCardDirection(direction, index) {
    if (direction !== "mixed") return direction;
    const pool = ["glyph_to_meaning", "word_to_meaning", "meaning_to_tokipona"];
    return pool[index % pool.length];
  }

  function buildStudyQueue(cfg) {
    let ordered = filterCatalogItems(cfg);

    if (cfg.studyMode === "smart_srs") {
      const now = Date.now();
      ordered.sort((a, b) => {
        const scoreItem = (p) => {
          const isHard = DifficultyCalculator.isWordDifficult(p) ? 200 : 0;
          const isUnseen = p.attempts === 0 ? 120 : 0;
          const isNotLearned = !DifficultyCalculator.isWordLearned(p) ? 60 : 0;
          const hoursSinceReview =
            p.lastReviewedAtMillis > 0
              ? Math.min(240, (now - p.lastReviewedAtMillis) / 3600000)
              : 48;
          return isHard + isUnseen + isNotLearned + p.difficultyIndex + hoursSinceReview * 0.4;
        };
        return scoreItem(b.progress) - scoreItem(a.progress);
      });
      if (cfg.shuffleOrder) {
        const sliceSize = Math.max(1, cfg.cardCount);
        const topPool = ordered.slice(0, Math.min(ordered.length, sliceSize + 4));
        for (let i = topPool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [topPool[i], topPool[j]] = [topPool[j], topPool[i]];
        }
        ordered = topPool;
      }
    } else if (cfg.hardWordsOnly && !cfg.shuffleOrder) {
      ordered.sort((a, b) => b.progress.difficultyIndex - a.progress.difficultyIndex);
    } else if (cfg.shuffleOrder) {
      for (let i = ordered.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
      }
    }

    return ordered.slice(0, Math.max(1, cfg.cardCount)).map((item, idx) => ({
      card: item.card,
      progress: item.progress,
      direction: resolveCardDirection(cfg.direction, idx),
    }));
  }

  function computeStats() {
    const items = VOCAB.map((card) => ({
      card,
      progress: getProgress(card.id),
    }));

    let totalReviews = 0;
    let totalCorrect = 0;
    let totalTimeouts = 0;
    let learnedCount = 0;

    for (const item of items) {
      totalReviews += item.progress.attempts;
      totalCorrect += item.progress.correctCount;
      totalTimeouts += item.progress.timeoutCount;
      if (DifficultyCalculator.isWordLearned(item.progress)) {
        learnedCount++;
      }
    }

    const accuracyPercent = totalReviews === 0 ? 0 : Math.floor((totalCorrect / totalReviews) * 100);

    const hardestWords = items
      .filter((item) => DifficultyCalculator.isWordDifficult(item.progress) || item.progress.difficultyIndex > 0)
      .sort((a, b) => {
        if (a.progress.isManuallyHard !== b.progress.isManuallyHard) {
          return a.progress.isManuallyHard ? -1 : 1;
        }
        if (b.progress.difficultyIndex !== a.progress.difficultyIndex) {
          return b.progress.difficultyIndex - a.progress.difficultyIndex;
        }
        return b.progress.failureCount - a.progress.failureCount;
      });

    const daySet = new Set();
    for (const s of state.sessions) {
      daySet.add(s.localEpochDay);
    }
    for (const item of items) {
      if (item.progress.lastReviewedAtMillis > 0) {
        daySet.add(millisToLocalEpochDay(item.progress.lastReviewedAtMillis));
      }
    }

    const byFrequency = FREQUENCY_ORDER.map((tier) => {
      const tierItems = items.filter((i) => i.card.frequency === tier);
      return {
        tier,
        total: tierItems.length,
        learned: tierItems.filter((i) => DifficultyCalculator.isWordLearned(i.progress)).length,
        attempted: tierItems.filter((i) => i.progress.attempts > 0).length,
      };
    });

    return {
      streakDays: computeStreakDays(daySet, millisToLocalEpochDay(Date.now())),
      accuracyPercent,
      totalReviews,
      totalTimeouts,
      learnedCount,
      pendingCount: items.length - learnedCount,
      totalCatalogCount: items.length,
      hardestWords,
      byFrequency,
    };
  }

  function getWordStatus(progress) {
    if (DifficultyCalculator.isWordDifficult(progress)) {
      return { key: "hard", label: "Difícil" };
    }
    if (DifficultyCalculator.isWordLearned(progress)) {
      return { key: "learned", label: "Aprendida" };
    }
    if (progress.attempts > 0) {
      return { key: "learning", label: "En progreso" };
    }
    return { key: "new", label: "Nueva" };
  }

  /* -------------------- Application State -------------------- */
  const state = {
    route: "session_config",
    theme: getInitialTheme(),
    config: { ...DEFAULT_CONFIG, ...loadJSON(STORAGE_KEYS.config, {}) },
    progressMap: loadJSON(STORAGE_KEYS.progress, {}),
    sessions: Array.isArray(loadJSON(STORAGE_KEYS.sessions, []))
      ? loadJSON(STORAGE_KEYS.sessions, [])
      : [],
    study: null,
    studyUi: {
      typedAnswer: "",
      typedResult: "idle",
      timerId: null,
    },
    lexicon: {
      query: "",
      freqFilter: "all",
      statusFilter: "all",
      selectedCardId: null,
    },
    statsUi: {
      backupFeedback: null,
    },
    configUi: {
      activeSection: "direction",
    },
    modals: {
      about: false,
      reset: false,
    },
  };

  /* -------------------- DOM Refs -------------------- */
  const shellEl = document.getElementById("app-shell");
  const views = {
    session_config: document.getElementById("view-session-config"),
    study: document.getElementById("view-study"),
    lexicon: document.getElementById("view-lexicon"),
    stats: document.getElementById("view-stats"),
  };
  const aboutModal = document.getElementById("about-modal");
  const lexiconModal = document.getElementById("lexicon-modal");
  const lexiconModalCard = document.getElementById("lexicon-modal-card");
  const resetModal = document.getElementById("reset-modal");

  /* -------------------- Actions -------------------- */
  function setRoute(nextRoute) {
    if (state.route === "study" && nextRoute !== "study") {
      stopStudyTimer();
    }
    state.route = nextRoute;
    shellEl.classList.toggle("study-mode", nextRoute === "study");

    Object.keys(views).forEach((key) => {
      views[key].classList.toggle("active", key === nextRoute);
    });

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-route") === nextRoute);
    });

    renderCurrentView();
  }

  let configRefs = null;

  function syncConfigView() {
    if (!configRefs) return;
    const cfg = state.config;
    const matchingItems = filterCatalogItems(cfg);
    const matchingCount = Math.min(matchingItems.length, cfg.cardCount);
    const hasFilters =
      cfg.selectedTags.length > 0 ||
      cfg.selectedFrequencies.length > 0 ||
      cfg.hardWordsOnly;

    configRefs.modeBtns.forEach(({ value, btn }) => {
      btn.classList.toggle("active", cfg.studyMode === value);
    });

    configRefs.dirCards.forEach(({ value, card, checkIcon }) => {
      const selected = cfg.direction === value;
      card.classList.toggle("selected", selected);
      checkIcon.classList.toggle("hidden", !selected);
    });

    configRefs.countBtns.forEach(({ count, btn, checkIcon }) => {
      const selected = cfg.cardCount === count;
      btn.classList.toggle("selected", selected);
      checkIcon.classList.toggle("hidden", !selected);
    });

    configRefs.shuffleInput.checked = Boolean(cfg.shuffleOrder);
    configRefs.hardInput.checked = Boolean(cfg.hardWordsOnly);
    configRefs.typingInput.checked = Boolean(cfg.typingPractice);

    configRefs.clearBtn.classList.toggle("hidden", !hasFilters);

    configRefs.freqBtns.forEach(({ tier, btn }) => {
      btn.classList.toggle("selected", cfg.selectedFrequencies.includes(tier));
    });

    configRefs.tagBtns.forEach(({ tag, btn }) => {
      btn.classList.toggle("selected-secondary", cfg.selectedTags.includes(tag));
    });

    configRefs.ctaCountLabel.textContent = `${matchingItems.length} en el filtro · sesión de ${matchingCount}`;
    const btnText =
      matchingCount > 0 ? `Iniciar sesión (${matchingCount} tarjetas)` : "Sin tarjetas disponibles";

    configRefs.desktopWarning.classList.toggle("hidden", matchingCount > 0);
    configRefs.desktopBtn.disabled = matchingCount === 0;
    configRefs.desktopBtnText.textContent = btnText;

    configRefs.mobileWarning.classList.toggle("hidden", matchingCount > 0);
    configRefs.mobileBtn.disabled = matchingCount === 0;
    configRefs.mobileBtnText.textContent = btnText;

    /* Solo mode accordion state & live summaries */
    const modeOpt = STUDY_MODE_OPTIONS.find((o) => o.value === cfg.studyMode);
    const dirOpt = DIRECTION_OPTIONS.find((o) => o.value === cfg.direction);
    const dirSummary = `${modeOpt ? modeOpt.label : "Estándar"} · ${dirOpt ? dirOpt.label : ""}`;

    const sizeParts = [
      cfg.cardCount === VOCAB.length ? `Todas (${cfg.cardCount})` : `${cfg.cardCount} tarjetas`,
    ];
    if (cfg.shuffleOrder) sizeParts.push("Aleatorio");
    if (cfg.hardWordsOnly) sizeParts.push("Difíciles");
    if (cfg.typingPractice) sizeParts.push("Escritura");
    const sizeSummary = sizeParts.join(" · ");

    const activeFilterCount =
      cfg.selectedFrequencies.length + cfg.selectedTags.length + (cfg.hardWordsOnly ? 1 : 0);
    const filterSummary =
      activeFilterCount > 0
        ? `${activeFilterCount} ${activeFilterCount === 1 ? "filtro" : "filtros"} · ${matchingItems.length} tarjetas`
        : `Todo el léxico (${VOCAB.length})`;

    const summaries = {
      direction: dirSummary,
      size: sizeSummary,
      filters: filterSummary,
    };

    configRefs.accordions.forEach(({ key, panel, trigger, summaryEl }) => {
      const isOpen = state.configUi.activeSection === key;
      panel.classList.toggle("is-open", isOpen);
      trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
      summaryEl.textContent = summaries[key] || "";
    });
  }

  function updateConfig(patchOrFn) {
    const next =
      typeof patchOrFn === "function"
        ? patchOrFn(state.config)
        : { ...state.config, ...patchOrFn };
    state.config = next;
    saveJSON(STORAGE_KEYS.config, next);
    if (configRefs && views.session_config.contains(configRefs.scrollEl)) {
      syncConfigView();
    } else {
      renderConfigView();
    }
  }

  function toggleManualHard(wordId) {
    const current = getProgress(wordId);
    const nextHard = !current.isManuallyHard;
    const newDifficulty = DifficultyCalculator.calculateDifficultyIndex(
      current.attempts,
      current.failureCount,
      current.timeoutCount,
      current.consecutiveCorrect,
      nextHard
    );
    state.progressMap[wordId] = {
      ...current,
      isManuallyHard: nextHard,
      difficultyIndex: newDifficulty,
    };
    saveJSON(STORAGE_KEYS.progress, state.progressMap);
  }

  function startStudyWithQueue(queue, typingPractice) {
    if (!queue || queue.length === 0) return;
    const now = Date.now();
    state.study = {
      mode: "active",
      queue,
      currentIndex: 0,
      isFlipped: false,
      showWordHintOnFront: false,
      cardShownAtMillis: now,
      cardFlippedAtMillis: null,
      phaseStartMillis: now,
      correctCount: 0,
      failedIds: [],
      timeoutCount: 0,
      typingPractice: Boolean(typingPractice),
    };
    state.studyUi.typedAnswer = "";
    state.studyUi.typedResult = "idle";
    setRoute("study");
  }

  function startConfiguredSession() {
    const queue = buildStudyQueue(state.config);
    startStudyWithQueue(queue, state.config.typingPractice);
  }

  function startHardReview() {
    const hardQueue = VOCAB.map((card) => ({
      card,
      progress: getProgress(card.id),
      direction: state.config.direction === "mixed" ? "glyph_to_meaning" : state.config.direction,
    }))
      .filter((i) => DifficultyCalculator.isWordDifficult(i.progress))
      .sort((a, b) => b.progress.difficultyIndex - a.progress.difficultyIndex)
      .slice(0, Math.max(10, state.config.cardCount));

    startStudyWithQueue(hardQueue, state.config.typingPractice);
  }

  function studySpecificCards(cards) {
    if (!cards || cards.length === 0) return;
    const queue = cards.map((card, idx) => ({
      card,
      progress: getProgress(card.id),
      direction: resolveCardDirection(state.config.direction, idx),
    }));
    startStudyWithQueue(queue, state.config.typingPractice);
  }

  function stopStudyTimer() {
    if (state.studyUi.timerId !== null) {
      window.clearInterval(state.studyUi.timerId);
      state.studyUi.timerId = null;
    }
  }

  function flipCard() {
    if (!state.study || state.study.mode !== "active") return;
    const now = Date.now();
    state.study.isFlipped = !state.study.isFlipped;
    if (state.study.cardFlippedAtMillis === null) {
      state.study.cardFlippedAtMillis = now;
    }
    state.study.phaseStartMillis = now;
    renderStudyView();
  }

  function toggleHint() {
    if (!state.study || state.study.mode !== "active") return;
    state.study.showWordHintOnFront = !state.study.showWordHintOnFront;
    renderStudyView();
  }

  function answerCard(isCorrect) {
    if (!state.study || state.study.mode !== "active") return;
    const s = state.study;
    const now = Date.now();
    const flippedAt = s.cardFlippedAtMillis !== null ? s.cardFlippedAtMillis : now;
    const flipDurationMs = Math.max(0, flippedAt - s.cardShownAtMillis);
    const answerDurationMs = Math.max(0, now - flippedAt);
    const timedOut = DifficultyCalculator.isTimedOut(flipDurationMs, answerDurationMs);

    const currentCardId = s.queue[s.currentIndex].card.id;
    const cp = getProgress(currentCardId);
    const newAttempts = cp.attempts + 1;
    const newCorrect = cp.correctCount + (isCorrect ? 1 : 0);
    const newFailures = cp.failureCount + (isCorrect ? 0 : 1);
    const newTimeouts = cp.timeoutCount + (timedOut ? 1 : 0);
    const newConsecutive = isCorrect && !timedOut ? cp.consecutiveCorrect + 1 : 0;
    const newDifficulty = DifficultyCalculator.calculateDifficultyIndex(
      newAttempts,
      newFailures,
      newTimeouts,
      newConsecutive,
      cp.isManuallyHard
    );

    state.progressMap[currentCardId] = {
      ...cp,
      attempts: newAttempts,
      correctCount: newCorrect,
      failureCount: newFailures,
      timeoutCount: newTimeouts,
      consecutiveCorrect: newConsecutive,
      difficultyIndex: newDifficulty,
      lastReviewedAtMillis: now,
    };
    saveJSON(STORAGE_KEYS.progress, state.progressMap);

    s.correctCount += isCorrect ? 1 : 0;
    if (!isCorrect) s.failedIds.push(currentCardId);
    s.timeoutCount += timedOut ? 1 : 0;

    if (s.currentIndex >= s.queue.length - 1) {
      state.sessions.push({
        localEpochDay: millisToLocalEpochDay(now),
        totalCards: s.queue.length,
        correctCards: s.correctCount,
        timeoutCards: s.timeoutCount,
        completedAtMillis: now,
      });
      saveJSON(STORAGE_KEYS.sessions, state.sessions);
      s.mode = "summary";
      stopStudyTimer();
    } else {
      const nextNow = Date.now();
      s.currentIndex += 1;
      s.isFlipped = false;
      s.showWordHintOnFront = false;
      s.cardShownAtMillis = nextNow;
      s.cardFlippedAtMillis = null;
      s.phaseStartMillis = nextNow;
      state.studyUi.typedAnswer = "";
      state.studyUi.typedResult = "idle";
    }
    renderStudyView();
  }

  /* -------------------- Modals -------------------- */
  function openAboutModal() {
    state.modals.about = true;
    aboutModal.classList.remove("hidden");
  }

  function closeAboutModal() {
    state.modals.about = false;
    aboutModal.classList.add("hidden");
  }

  function openResetModal() {
    state.modals.reset = true;
    resetModal.classList.remove("hidden");
  }

  function closeResetModal() {
    state.modals.reset = false;
    resetModal.classList.add("hidden");
  }

  function openLexiconModal(cardId) {
    state.lexicon.selectedCardId = cardId;
    renderLexiconModal();
  }

  function closeLexiconModal() {
    state.lexicon.selectedCardId = null;
    lexiconModal.classList.add("hidden");
  }

  function anyModalOpen() {
    return (
      state.modals.about ||
      state.modals.reset ||
      state.lexicon.selectedCardId !== null
    );
  }

  /* -------------------- Render: Session Config -------------------- */
  function buildHeroArtwork() {
    const art = el("div", "hero-art");
    art.setAttribute("aria-hidden", "true");
    art.appendChild(el("div", "hero-glow-1"));
    art.appendChild(el("div", "hero-glow-2"));

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 360 180");
    svg.setAttribute("class", "hero-svg");
    svg.setAttribute("fill", "none");
    svg.innerHTML =
      '<circle cx="255" cy="90" r="72" stroke="currentColor" stroke-width="1.2" stroke-dasharray="4 6" class="primary-tint" />' +
      '<circle cx="255" cy="90" r="46" stroke="currentColor" stroke-width="1" class="secondary-tint" />' +
      '<path d="M170 90 H340 M255 12 V168" stroke="currentColor" stroke-width="0.75" stroke-dasharray="2 5" style="color:var(--outline)" />' +
      '<circle cx="195" cy="52" r="3" fill="currentColor" class="primary-tint" />' +
      '<circle cx="312" cy="48" r="2.5" fill="currentColor" class="secondary-tint" />' +
      '<circle cx="308" cy="134" r="3" fill="currentColor" class="primary-tint" />';
    art.appendChild(svg);

    const emblems = el("div", "hero-emblems");
    const g1 = el("span", "sitelen-glyph primary-tint", "󱥬");
    g1.style.fontSize = "60px";
    const g2 = el("span", "sitelen-glyph secondary-tint", "󱥔");
    g2.style.fontSize = "48px";
    emblems.append(g1, g2);
    art.appendChild(emblems);

    return art;
  }

  function buildSwitchRow({ id, iconName, iconTintClass, title, sub, checked, onChange }) {
    const label = el("label", "toggle-row");
    label.setAttribute("for", id);

    const info = el("div", "toggle-info");
    info.appendChild(icon(iconName, iconTintClass));

    const textCol = el("div");
    textCol.appendChild(el("div", "toggle-title", title));
    textCol.appendChild(el("div", "toggle-sub", sub));
    info.appendChild(textCol);

    const input = document.createElement("input");
    input.id = id;
    input.type = "checkbox";
    input.className = "sp-switch";
    input.checked = Boolean(checked);
    input.addEventListener("change", (e) => onChange(e.target.checked));

    label.append(info, input);
    return label;
  }

  function renderConfigView() {
    const root = views.session_config;
    const prevScrollEl = root.querySelector(".view-scroll");
    const savedScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;
    root.textContent = "";

    const stats = computeStats();
    const cfg = state.config;
    const totalCount = VOCAB.length;
    const hardCount = VOCAB.filter((c) => DifficultyCalculator.isWordDifficult(getProgress(c.id))).length;
    const countOptions = Array.from(new Set([5, 10, 20, totalCount]));

    const scroll = el("div", "view-scroll");
    const container = el("div", "container-wide");

    const refs = {
      scrollEl: scroll,
      accordions: [],
      modeBtns: [],
      dirCards: [],
      countBtns: [],
      shuffleInput: null,
      hardInput: null,
      typingInput: null,
      clearBtn: null,
      freqBtns: [],
      tagBtns: [],
      ctaCountLabel: null,
      desktopWarning: null,
      desktopBtn: null,
      desktopBtnText: null,
      mobileWarning: null,
      mobileBtn: null,
      mobileBtnText: null,
    };

    function createAccordionPanel(key, titleText) {
      const panel = el("section", "card-panel accordion-panel");
      const trigger = el("button", "accordion-trigger");
      trigger.type = "button";

      const titleWrap = el("div", "accordion-title-wrap");
      titleWrap.appendChild(el("h2", "panel-title", titleText));
      const summaryEl = el("div", "accordion-summary font-mono-tabular", "");
      titleWrap.appendChild(summaryEl);

      const chevron = icon("chevronDown", "accordion-chevron");
      trigger.append(titleWrap, chevron);

      const body = el("div", "accordion-body");
      panel.append(trigger, body);

      trigger.addEventListener("click", () => {
        if (window.matchMedia && window.matchMedia("(min-width: 1024px)").matches) {
          return;
        }
        state.configUi.activeSection = state.configUi.activeSection === key ? null : key;
        syncConfigView();
      });

      refs.accordions.push({ key, panel, trigger, summaryEl });
      return { panel, body };
    }

    /* Hero */
    const hero = el("header", "hero-card");
    hero.appendChild(buildHeroArtwork());
    const heroContent = el("div", "hero-content");

    const heroLeft = el("div");
    const metaLine = el("div", "hero-meta-line font-mono-tabular");
    metaLine.appendChild(el("span", null, "100 % Offline"));
    metaLine.appendChild(el("span", null, "·"));
    const streakSpan = el("span", "hero-streak");
    streakSpan.appendChild(icon("flame", "icon-xs"));
    streakSpan.appendChild(document.createTextNode(`Racha ${stats.streakDays} d`));
    metaLine.appendChild(streakSpan);
    metaLine.appendChild(el("span", null, "·"));
    metaLine.appendChild(el("span", null, `${stats.learnedCount}/${totalCount} aprendidas`));

    heroLeft.appendChild(metaLine);
    heroLeft.appendChild(el("h1", "hero-title", "Sona Pona"));
    heroLeft.appendChild(
      el(
        "p",
        "hero-desc",
        "Entrena el léxico de Toki Pona y sus glifos Sitelen Pona con dificultad adaptativa, ejemplos y seguimiento local."
      )
    );

    const heroActions = el("div", "hero-actions");
    const themeBtn = el("button", "icon-btn-circle");
    themeBtn.type = "button";
    themeBtn.title = "Cambiar tema";
    themeBtn.setAttribute(
      "aria-label",
      state.theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro"
    );
    themeBtn.appendChild(icon(state.theme === "dark" ? "sun" : "moon"));
    themeBtn.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
      renderConfigView();
    });

    const aboutBtn = el("button", "icon-btn-circle");
    aboutBtn.type = "button";
    aboutBtn.title = "Acerca de Sona Pona";
    aboutBtn.setAttribute("aria-label", "Información de la aplicación y atajos");
    aboutBtn.appendChild(icon("info"));
    aboutBtn.addEventListener("click", openAboutModal);

    heroActions.append(themeBtn, aboutBtn);
    heroContent.append(heroLeft, heroActions);
    hero.appendChild(heroContent);
    container.appendChild(hero);

    /* Main 2-column grid */
    const grid = el("div", "config-grid");
    const leftCol = el("div", "config-col");
    const rightCol = el("div", "config-col");

    /* Modo y dirección */
    const dirAcc = createAccordionPanel("direction", "Modo y dirección de estudio");
    const dirSubbar = el("div", "accordion-subbar");

    const segGroup = el("div", "segmented-group");
    segGroup.setAttribute("role", "group");
    segGroup.setAttribute("aria-label", "Modo de selección de tarjetas");
    STUDY_MODE_OPTIONS.forEach((opt) => {
      const btn = el("button", "segmented-btn");
      btn.type = "button";
      if (opt.value === "smart_srs") btn.appendChild(icon("sparkles", "icon-xs"));
      btn.appendChild(document.createTextNode(opt.label));
      btn.addEventListener("click", () => updateConfig({ studyMode: opt.value }));
      segGroup.appendChild(btn);
      refs.modeBtns.push({ value: opt.value, btn });
    });
    dirSubbar.appendChild(segGroup);
    dirAcc.body.appendChild(dirSubbar);

    const dirGrid = el("div", "direction-grid");
    DIRECTION_OPTIONS.forEach((opt) => {
      const btn = el("button", "direction-card");
      btn.type = "button";
      const top = el("div", "direction-top");
      top.appendChild(el("span", null, opt.label));
      const checkIcon = icon("check", "icon-sm primary-tint hidden");
      top.appendChild(checkIcon);
      btn.appendChild(top);
      btn.appendChild(el("span", "direction-desc", opt.desc));
      btn.addEventListener("click", () => updateConfig({ direction: opt.value }));
      dirGrid.appendChild(btn);
      refs.dirCards.push({ value: opt.value, card: btn, checkIcon });
    });
    dirAcc.body.appendChild(dirGrid);
    leftCol.appendChild(dirAcc.panel);

    /* Tamaño y reglas de sesión */
    const sizeAcc = createAccordionPanel("size", "Tamaño y reglas de sesión");

    const countWrap = el("div", "chips-wrap");
    countOptions.forEach((count) => {
      const label = count === totalCount ? `Todas (${count})` : `${count} tarjetas`;
      const btn = el("button", "filter-chip");
      btn.type = "button";
      const checkIcon = icon("check", "icon-sm hidden");
      btn.appendChild(checkIcon);
      btn.appendChild(document.createTextNode(label));
      btn.addEventListener("click", () => updateConfig({ cardCount: count }));
      countWrap.appendChild(btn);
      refs.countBtns.push({ count, btn, checkIcon });
    });
    sizeAcc.body.appendChild(countWrap);

    const toggles = el("div", "toggles-list");
    const shuffleRow = buildSwitchRow({
      id: "shuffle-switch",
      iconName: "shuffle",
      iconTintClass: "primary-tint",
      title: "Orden aleatorio",
      sub: "Mezcla las tarjetas al iniciar cada sesión",
      checked: cfg.shuffleOrder,
      onChange: (checked) => updateConfig({ shuffleOrder: checked }),
    });
    refs.shuffleInput = shuffleRow.querySelector("input");

    const hardRow = buildSwitchRow({
      id: "hard-only-switch",
      iconName: "alertTriangle",
      iconTintClass: "tertiary-tint",
      title: "Repaso de palabras difíciles",
      sub:
        hardCount > 0
          ? `${hardCount} palabras con fallos, >${DifficultyCalculator.TIMEOUT_THRESHOLD_MS / 1000}s o marcadas`
          : "Aún no hay palabras difíciles registradas",
      checked: cfg.hardWordsOnly,
      onChange: (checked) => updateConfig({ hardWordsOnly: checked }),
    });
    refs.hardInput = hardRow.querySelector("input");

    const typingRow = buildSwitchRow({
      id: "typing-switch",
      iconName: "keyboard",
      iconTintClass: "secondary-tint",
      title: "Modo escritura (comprobación rápida)",
      sub: "Escribe tu respuesta antes de voltear la tarjeta",
      checked: cfg.typingPractice,
      onChange: (checked) => updateConfig({ typingPractice: checked }),
    });
    refs.typingInput = typingRow.querySelector("input");

    toggles.append(shuffleRow, hardRow, typingRow);
    sizeAcc.body.appendChild(toggles);
    leftCol.appendChild(sizeAcc.panel);

    /* Filtros del léxico */
    const filterAcc = createAccordionPanel("filters", "Filtros del léxico");
    const filterSubbar = el("div", "accordion-subbar");
    filterSubbar.style.minHeight = "36px";
    filterSubbar.style.marginBottom = "8px";
    const freqLabel = el("div", "filter-section-label", "Frecuencia (Linku / nimi.li)");
    freqLabel.style.marginBottom = "0";
    filterSubbar.appendChild(freqLabel);

    const clearBtn = el("button", "text-action-btn hidden");
    clearBtn.type = "button";
    clearBtn.appendChild(icon("filterX", "icon-xs"));
    clearBtn.appendChild(document.createTextNode("Limpiar filtros"));
    clearBtn.addEventListener("click", () =>
      updateConfig({
        selectedTags: [],
        selectedFrequencies: [],
        hardWordsOnly: false,
      })
    );
    filterSubbar.appendChild(clearBtn);
    refs.clearBtn = clearBtn;

    const freqBlock = el("div", "filter-block");
    freqBlock.appendChild(filterSubbar);
    const freqWrap = el("div", "chips-wrap");
    FREQUENCY_ORDER.forEach((tier) => {
      const countInTier = VOCAB.filter((c) => c.frequency === tier).length;
      const btn = el("button", "filter-chip filter-chip-sm", `${FREQUENCY_LABELS[tier]} (${countInTier})`);
      btn.type = "button";
      btn.addEventListener("click", () => {
        updateConfig((prev) => {
          const exists = prev.selectedFrequencies.includes(tier);
          return {
            ...prev,
            selectedFrequencies: exists
              ? prev.selectedFrequencies.filter((t) => t !== tier)
              : [...prev.selectedFrequencies, tier],
          };
        });
      });
      freqWrap.appendChild(btn);
      refs.freqBtns.push({ tier, btn });
    });
    freqBlock.appendChild(freqWrap);
    filterAcc.body.appendChild(freqBlock);

    const tagBlock = el("div", "filter-block");
    tagBlock.appendChild(el("div", "filter-section-label", "Temática"));
    const tagWrap = el("div", "chips-wrap chips-wrap-tight");
    AVAILABLE_TAGS.forEach((tag) => {
      const btn = el("button", "filter-chip filter-chip-sm", capitalize(tag));
      btn.type = "button";
      btn.addEventListener("click", () => {
        updateConfig((prev) => {
          const exists = prev.selectedTags.includes(tag);
          return {
            ...prev,
            selectedTags: exists
              ? prev.selectedTags.filter((t) => t !== tag)
              : [...prev.selectedTags, tag],
          };
        });
      });
      tagWrap.appendChild(btn);
      refs.tagBtns.push({ tag, btn });
    });
    tagBlock.appendChild(tagWrap);
    filterAcc.body.appendChild(tagBlock);
    rightCol.appendChild(filterAcc.panel);

    /* Desktop CTA Card */
    const desktopCta = el("section", "card-panel card-panel-elevated desktop-cta-card");
    const ctaMeta = el("div", "cta-meta-row");
    ctaMeta.appendChild(el("span", null, "Tarjetas disponibles"));
    refs.ctaCountLabel = el("span", "font-mono-tabular", "");
    ctaMeta.appendChild(refs.ctaCountLabel);
    desktopCta.appendChild(ctaMeta);

    refs.desktopWarning = el(
      "div",
      "cta-warning hidden",
      "No hay tarjetas con esos filtros. Ajusta o limpia los filtros para empezar."
    );
    desktopCta.appendChild(refs.desktopWarning);

    const startDesktopBtn = el("button", "btn-primary-lg");
    startDesktopBtn.type = "button";
    startDesktopBtn.appendChild(icon("play", "icon-fill"));
    refs.desktopBtnText = el("span", null, "");
    startDesktopBtn.appendChild(refs.desktopBtnText);
    startDesktopBtn.addEventListener("click", startConfiguredSession);
    refs.desktopBtn = startDesktopBtn;
    desktopCta.appendChild(startDesktopBtn);
    rightCol.appendChild(desktopCta);

    grid.append(leftCol, rightCol);
    container.appendChild(grid);
    scroll.appendChild(container);
    root.appendChild(scroll);

    /* Mobile Sticky CTA */
    const mobileCta = el("div", "mobile-sticky-cta");
    refs.mobileWarning = el(
      "div",
      "cta-warning hidden",
      "No hay tarjetas con esos filtros. Ajusta o limpia los filtros para empezar."
    );
    mobileCta.appendChild(refs.mobileWarning);

    const startMobileBtn = el("button", "btn-primary-lg");
    startMobileBtn.type = "button";
    startMobileBtn.appendChild(icon("play", "icon-fill"));
    refs.mobileBtnText = el("span", null, "");
    startMobileBtn.appendChild(refs.mobileBtnText);
    startMobileBtn.addEventListener("click", startConfiguredSession);
    refs.mobileBtn = startMobileBtn;
    mobileCta.appendChild(startMobileBtn);
    root.appendChild(mobileCta);

    configRefs = refs;
    syncConfigView();
    if (savedScrollTop > 0) {
      scroll.scrollTop = savedScrollTop;
    }
  }

  /* -------------------- Render: Study View -------------------- */
  function updateStudyTimerDisplay() {
    const s = state.study;
    if (!s || s.mode !== "active") return;
    const pill = document.getElementById("study-timer-pill");
    const label = document.getElementById("study-timer-text");
    if (!pill || !label) return;

    const elapsedMs = Math.max(0, Date.now() - s.phaseStartMillis);
    const flipTimeoutOccurred =
      s.cardFlippedAtMillis !== null
        ? s.cardFlippedAtMillis - s.cardShownAtMillis > DifficultyCalculator.TIMEOUT_THRESHOLD_MS
        : elapsedMs > DifficultyCalculator.TIMEOUT_THRESHOLD_MS;
    const answerTimeoutOccurred =
      s.isFlipped && elapsedMs > DifficultyCalculator.TIMEOUT_THRESHOLD_MS;
    const timedOut = flipTimeoutOccurred || answerTimeoutOccurred;

    pill.classList.toggle("timed-out", timedOut);
    label.textContent = timedOut
      ? `> ${DifficultyCalculator.TIMEOUT_THRESHOLD_MS / 1000}s`
      : `${(elapsedMs / 1000).toFixed(1)}s`;
  }

  function renderStudyView() {
    const root = views.study;
    root.textContent = "";
    stopStudyTimer();

    const s = state.study;
    if (!s) return;

    if (s.mode === "summary") {
      const totalCards = s.queue.length;
      const acc = totalCards === 0 ? 0 : Math.floor((s.correctCount / totalCards) * 100);

      const center = el("div", "summary-center");
      const card = el("div", "summary-card");

      const glyph = el("div", "sitelen-glyph summary-glyph", "󱥔");
      glyph.setAttribute("aria-hidden", "true");
      card.appendChild(glyph);
      card.appendChild(el("h2", "summary-title", "Sesión completada"));
      card.appendChild(
        el("p", "summary-acc font-mono-tabular", `${s.correctCount} de ${totalCards} aciertos (${acc}%)`)
      );

      const grid = el("div", "summary-grid");
      const box1 = el("div", "summary-box");
      box1.appendChild(el("div", "summary-box-val", s.failedIds.length));
      box1.appendChild(el("div", "summary-box-lbl", "Fallos"));

      const box2 = el("div", "summary-box");
      box2.appendChild(el("div", "summary-box-val", s.timeoutCount));
      box2.appendChild(
        el("div", "summary-box-lbl", `Timeouts >${DifficultyCalculator.TIMEOUT_THRESHOLD_MS / 1000}s`)
      );
      grid.append(box1, box2);
      card.appendChild(grid);

      const actions = el("div", "summary-actions");
      if (s.failedIds.length > 0) {
        const repeatBtn = el("button", "btn-secondary-lg");
        repeatBtn.type = "button";
        repeatBtn.appendChild(icon("rotateCcw", "icon-sm"));
        repeatBtn.appendChild(el("span", null, `Repetir falladas (${s.failedIds.length})`));
        repeatBtn.addEventListener("click", () => {
          const failedSet = new Set(s.failedIds);
          const retryCards = VOCAB.filter((c) => failedSet.has(c.id));
          studySpecificCards(retryCards);
        });
        actions.appendChild(repeatBtn);
      }

      const doneBtn = el("button", "btn-primary-lg", "Volver a configuración");
      doneBtn.type = "button";
      doneBtn.addEventListener("click", () => {
        state.study = null;
        setRoute("session_config");
      });
      actions.appendChild(doneBtn);

      card.appendChild(actions);
      center.appendChild(card);
      root.appendChild(center);
      return;
    }

    const currentItem = s.queue[s.currentIndex];
    if (!currentItem) return;
    const card = currentItem.card;
    const progress = getProgress(card.id);
    const pct = Math.round(((s.currentIndex + 1) / Math.max(1, s.queue.length)) * 100);
    const freqLabel = FREQUENCY_LABELS[card.frequency];
    const direction = currentItem.direction;

    const wrap = el("div", "study-wrap");

    /* Top bar */
    const topbar = el("header", "study-topbar");
    const exitBtn = el("button", "icon-btn-plain");
    exitBtn.type = "button";
    exitBtn.setAttribute("aria-label", "Salir del estudio");
    exitBtn.appendChild(icon("arrowLeft"));
    exitBtn.addEventListener("click", () => {
      state.study = null;
      setRoute("session_config");
    });

    const counterGroup = el("div", "study-counter-group");
    counterGroup.appendChild(
      el("div", "study-counter", `Tarjeta ${s.currentIndex + 1} de ${s.queue.length}`)
    );
    counterGroup.appendChild(
      el("div", "study-direction-label font-mono-tabular", DIRECTION_SHORT_LABEL[direction])
    );

    const timerPill = el("div", "timer-pill font-mono-tabular");
    timerPill.id = "study-timer-pill";
    timerPill.appendChild(icon("timer", "icon-xs"));
    const timerText = el("span", null, "0.0s");
    timerText.id = "study-timer-text";
    timerPill.appendChild(timerText);

    topbar.append(exitBtn, counterGroup, timerPill);
    wrap.appendChild(topbar);

    /* Progress bar */
    const track = el("div", "progress-track");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(pct));
    const fill = el("div", "progress-fill");
    fill.style.width = `${pct}%`;
    track.appendChild(fill);
    wrap.appendChild(track);

    /* 3D Flashcard */
    const stage = el("div", "flashcard-stage");
    const flashcard = el("div", "flashcard");
    flashcard.setAttribute("role", "button");
    flashcard.tabIndex = 0;
    flashcard.setAttribute("aria-label", "Voltear tarjeta de vocabulario");
    flashcard.addEventListener("click", (e) => {
      if (e.target.closest("button")) return;
      flipCard();
    });
    flashcard.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        flipCard();
      }
    });

    const inner = el("div", s.isFlipped ? "flashcard-inner is-flipped" : "flashcard-inner");

    /* Front face */
    const front = el("div", "flashcard-face flashcard-front");
    const frontHdr = el("div", "card-face-header");
    frontHdr.appendChild(
      el(
        "span",
        "font-mono-tabular",
        `${freqLabel} · Dificultad ${Math.floor(progress.difficultyIndex)}/100`
      )
    );

    const hintBtn = el("button", "text-action-btn");
    hintBtn.type = "button";
    hintBtn.appendChild(icon(s.showWordHintOnFront ? "eyeOff" : "eye", "icon-sm"));
    hintBtn.appendChild(
      el(
        "span",
        null,
        s.showWordHintOnFront
          ? "Ocultar pista"
          : direction === "glyph_to_meaning"
            ? "Ver palabra"
            : "Ver glifo"
      )
    );
    hintBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleHint();
    });
    frontHdr.appendChild(hintBtn);
    front.appendChild(frontHdr);

    const frontCenter = el("div", "card-front-center");
    if (direction === "glyph_to_meaning") {
      const gh = el("div", "sitelen-glyph glyph-hero", card.glyphText);
      gh.setAttribute("aria-label", "Glifo Sitelen Pona");
      frontCenter.appendChild(gh);
      if (s.showWordHintOnFront) {
        frontCenter.appendChild(el("div", "front-hint-word", card.word));
      }
    } else if (direction === "word_to_meaning") {
      frontCenter.appendChild(el("div", "word-hero", card.word));
      if (s.showWordHintOnFront) {
        const fg = el("div", "sitelen-glyph front-hint-glyph", card.glyphText);
        fg.setAttribute("aria-label", "Glifo Sitelen Pona");
        frontCenter.appendChild(fg);
      }
    } else {
      frontCenter.appendChild(el("div", "meaning-hero", capitalize(card.meanings[0] || "")));
      if (card.meanings.length > 1) {
        frontCenter.appendChild(el("div", "meaning-hero-sub", card.meanings.slice(1).join(" · ")));
      }
      frontCenter.appendChild(
        el("div", "font-mono-tabular", card.tags.map((t) => `#${t}`).join(" · "))
      );
      if (s.showWordHintOnFront) {
        const fg = el("div", "sitelen-glyph front-hint-glyph", card.glyphText);
        fg.setAttribute("aria-label", "Glifo Sitelen Pona");
        frontCenter.appendChild(fg);
      }
    }
    front.appendChild(frontCenter);

    const tapHint = el("p", "card-tap-hint");
    tapHint.appendChild(document.createTextNode("Toca la tarjeta o pulsa "));
    const spaceSpan = el("span", "font-mono-tabular", "Espacio");
    spaceSpan.style.fontWeight = "600";
    tapHint.appendChild(spaceSpan);
    tapHint.appendChild(document.createTextNode(" para ver la respuesta"));
    front.appendChild(tapHint);

    /* Back face */
    const back = el("div", "flashcard-face flashcard-back");
    const backHdr = el("div", "card-face-header");
    backHdr.appendChild(
      el(
        "span",
        "font-mono-tabular",
        `${freqLabel} · Dificultad ${Math.floor(progress.difficultyIndex)}/100`
      )
    );
    backHdr.appendChild(
      el("span", "font-mono-tabular", card.tags.map((t) => `#${t}`).join(" · "))
    );
    back.appendChild(backHdr);

    const backScroll = el("div", "card-back-scroll");
    if (state.studyUi.typedResult !== "idle") {
      const ok = state.studyUi.typedResult === "correct";
      const badge = el("div", ok ? "typed-badge correct" : "typed-badge mismatch");
      badge.appendChild(icon(ok ? "check" : "x", "icon-xs"));
      badge.appendChild(
        el(
          "span",
          null,
          ok
            ? `Tu respuesta «${state.studyUi.typedAnswer}» coincide`
            : `Escribiste «${state.studyUi.typedAnswer}»`
        )
      );
      backScroll.appendChild(badge);
    }

    const backGlyph = el("div", "sitelen-glyph glyph-back", card.glyphText);
    backGlyph.setAttribute("aria-label", "Glifo Sitelen Pona");
    backScroll.appendChild(backGlyph);
    backScroll.appendChild(el("h2", "word-back", card.word));

    const mBox = el("div", "meanings-box");
    mBox.appendChild(el("div", "meanings-primary", capitalize(card.meanings[0] || "")));
    if (card.meanings.length > 1) {
      mBox.appendChild(el("div", "meanings-secondary", card.meanings.slice(1).join(" · ")));
    }
    backScroll.appendChild(mBox);

    if (card.note) {
      const noteP = el("p", "grammar-note");
      noteP.appendChild(el("strong", null, "Nota gramatical: "));
      noteP.appendChild(document.createTextNode(card.note));
      backScroll.appendChild(noteP);
    }

    if (card.examples && card.examples.length > 0) {
      const exSection = el("div", "examples-section");
      exSection.appendChild(el("hr", "divider"));
      exSection.appendChild(el("h3", "examples-heading", "Ejemplos"));
      const exList = el("div", "examples-list");
      card.examples.forEach((ex) => {
        const exCard = el("div", "example-card");
        exCard.appendChild(el("div", "example-tp", ex.tokiPona));
        exCard.appendChild(el("div", "example-tr", ex.translation));
        exList.appendChild(exCard);
      });
      exSection.appendChild(exList);
      backScroll.appendChild(exSection);
    }

    back.appendChild(backScroll);
    inner.append(front, back);
    flashcard.appendChild(inner);
    stage.appendChild(flashcard);
    wrap.appendChild(stage);

    /* Typing form (pre-flip) */
    let typingInputEl = null;
    if (s.typingPractice && !s.isFlipped) {
      const form = el("form", "typing-form");
      typingInputEl = el("input", "typing-input");
      typingInputEl.type = "text";
      typingInputEl.value = state.studyUi.typedAnswer;
      typingInputEl.placeholder =
        direction === "meaning_to_tokipona"
          ? "Escribe la palabra en Toki Pona..."
          : "Escribe el significado o la palabra...";
      typingInputEl.addEventListener("input", (e) => {
        state.studyUi.typedAnswer = e.target.value;
      });

      const submitBtn = el("button", "typing-submit-btn", "Comprobar");
      submitBtn.type = "submit";
      form.append(typingInputEl, submitBtn);

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!state.studyUi.typedAnswer.trim()) {
          flipCard();
          return;
        }
        const ok = matchesTypedAnswer(state.studyUi.typedAnswer, card, direction);
        state.studyUi.typedResult = ok ? "correct" : "mismatch";
        if (!s.isFlipped) {
          flipCard();
        } else {
          renderStudyView();
        }
        window.setTimeout(() => {
          const btnId = ok ? "study-correct-btn" : "study-fail-btn";
          const target = document.getElementById(btnId);
          if (target) target.focus();
        }, 80);
      });
      wrap.appendChild(form);
    }

    /* Prominent Typing Feedback Banner */
    if (s.typingPractice && state.studyUi.typedResult !== "idle") {
      const ok = state.studyUi.typedResult === "correct";
      const banner = el(
        "div",
        ok ? "typing-feedback-banner correct" : "typing-feedback-banner mismatch"
      );
      banner.setAttribute("role", "status");
      banner.setAttribute("aria-live", "polite");

      const left = el("div", "typing-feedback-left");
      left.appendChild(icon(ok ? "checkCircle" : "xCircle", ok ? "primary-tint" : "tertiary-tint"));
      left.appendChild(
        el(
          "span",
          null,
          ok
            ? `¡Acierto! «${state.studyUi.typedAnswer}» es correcto`
            : `No coincide — escribiste «${state.studyUi.typedAnswer}»`
        )
      );
      banner.appendChild(left);
      banner.appendChild(
        el(
          "span",
          "typing-feedback-hint font-mono-tabular",
          ok ? "Pulsa Enter o Acierto" : "Revisa la tarjeta"
        )
      );
      wrap.appendChild(banner);
    }

    /* Bottom controls */
    const controls = el("div", "study-controls");
    const row1 = el("div", "controls-row");
    const hardBtn = el("button", progress.isManuallyHard ? "btn-tonal active-hard" : "btn-tonal");
    hardBtn.type = "button";
    hardBtn.appendChild(icon(progress.isManuallyHard ? "bookmarkCheck" : "bookmark", "icon-sm"));
    hardBtn.appendChild(
      el("span", null, progress.isManuallyHard ? "Marcada difícil" : "Marcar difícil")
    );
    hardBtn.addEventListener("click", () => {
      toggleManualHard(card.id);
      renderStudyView();
    });
    row1.appendChild(hardBtn);

    if (s.isFlipped) {
      const frontBtn = el("button", "btn-outlined-control");
      frontBtn.type = "button";
      frontBtn.appendChild(icon("flip", "icon-sm"));
      frontBtn.appendChild(el("span", null, "Anverso"));
      frontBtn.addEventListener("click", flipCard);
      row1.appendChild(frontBtn);
    }
    controls.appendChild(row1);

    if (!s.isFlipped) {
      const flipBtn = el("button", "btn-primary-lg");
      flipBtn.type = "button";
      flipBtn.appendChild(icon("flip"));
      flipBtn.appendChild(el("span", null, "Voltear tarjeta"));
      flipBtn.addEventListener("click", flipCard);
      controls.appendChild(flipBtn);
    } else {
      const row2 = el("div", "controls-row");
      const failBtn = el(
        "button",
        state.studyUi.typedResult === "mismatch"
          ? "btn-answer btn-fail ring-fail"
          : "btn-answer btn-fail"
      );
      failBtn.id = "study-fail-btn";
      failBtn.type = "button";
      failBtn.appendChild(icon("xCircle"));
      failBtn.appendChild(el("span", null, "Fallé"));
      failBtn.addEventListener("click", () => answerCard(false));

      const okBtn = el(
        "button",
        state.studyUi.typedResult === "correct"
          ? "btn-answer btn-correct ring-correct"
          : "btn-answer btn-correct"
      );
      okBtn.id = "study-correct-btn";
      okBtn.type = "button";
      okBtn.appendChild(icon("checkCircle"));
      okBtn.appendChild(el("span", null, "Acierto"));
      okBtn.addEventListener("click", () => answerCard(true));

      row2.append(failBtn, okBtn);
      controls.appendChild(row2);
    }

    wrap.appendChild(controls);
    root.appendChild(wrap);

    updateStudyTimerDisplay();
    state.studyUi.timerId = window.setInterval(updateStudyTimerDisplay, 100);

    if (typingInputEl && state.studyUi.typedResult === "idle") {
      window.setTimeout(() => typingInputEl.focus(), 60);
    }
  }

  /* -------------------- Render: Lexicon View -------------------- */
  function getFilteredLexiconItems() {
    const q = normalizeText(state.lexicon.query);
    return VOCAB.map((card) => {
      const progress = getProgress(card.id);
      const status = getWordStatus(progress);
      return { card, progress, status };
    }).filter(({ card, status }) => {
      if (state.lexicon.freqFilter !== "all" && card.frequency !== state.lexicon.freqFilter) {
        return false;
      }
      if (state.lexicon.statusFilter !== "all" && status.key !== state.lexicon.statusFilter) {
        return false;
      }
      if (!q) return true;
      const inWord = normalizeText(card.word).includes(q);
      const inMeanings = card.meanings.some((m) => normalizeText(m).includes(q));
      const inTags = card.tags.some((t) => normalizeText(t).includes(q));
      return inWord || inMeanings || inTags;
    }).sort((a, b) => a.card.word.localeCompare(b.card.word, "es", { sensitivity: "base" }));
  }

  function renderLexiconResultsOnly() {
    const host = document.getElementById("lexicon-results-host");
    const studyBtnText = document.getElementById("lexicon-study-count-text");
    const studyBtn = document.getElementById("lexicon-study-btn");
    if (!host) return;

    const filtered = getFilteredLexiconItems();
    if (studyBtnText) studyBtnText.textContent = `Estudiar filtradas (${filtered.length})`;
    if (studyBtn) studyBtn.disabled = filtered.length === 0;

    host.textContent = "";
    if (filtered.length === 0) {
      const empty = el("div", "empty-state-card");
      const g = el("div", "sitelen-glyph empty-state-glyph", "󱤎");
      g.style.color = "var(--on-surface-variant)";
      g.setAttribute("aria-hidden", "true");
      empty.appendChild(g);
      empty.appendChild(el("h2", "empty-state-title", "Sin coincidencias"));
      empty.appendChild(
        el("p", "empty-state-desc", "Prueba con otra búsqueda o cambia los filtros activos.")
      );
      host.appendChild(empty);
      return;
    }

    const grid = el("div", "lexicon-grid");
    filtered.forEach(({ card, progress, status }) => {
      const item = el("div", "lexicon-card");
      item.setAttribute("role", "button");
      item.tabIndex = 0;
      item.addEventListener("click", () => openLexiconModal(card.id));
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLexiconModal(card.id);
        }
      });

      const gBox = el("div", "sitelen-glyph lexicon-glyph-box", card.glyphText);
      gBox.setAttribute("aria-hidden", "true");

      const body = el("div", "lexicon-card-body");
      body.appendChild(el("div", "lexicon-word", card.word));
      const mText =
        capitalize(card.meanings[0] || "") +
        (card.meanings.length > 1 ? `, ${card.meanings[1]}` : "");
      body.appendChild(el("p", "lexicon-meaning", mText));

      const meta = el("div", "lexicon-meta font-mono-tabular");
      meta.appendChild(el("span", null, FREQUENCY_LABELS[card.frequency]));
      meta.appendChild(el("span", null, "·"));

      const statusClass =
        status.key === "hard"
          ? "status-label tertiary-tint"
          : status.key === "learned"
            ? "status-label primary-tint"
            : "status-label";
      const sSpan = el("span", statusClass);
      const statusIconName =
        status.key === "hard"
          ? "alertCircle"
          : status.key === "learned"
            ? "checkCircle"
            : status.key === "learning"
              ? "clock"
              : "sparkles";
      sSpan.appendChild(icon(statusIconName, "icon-xs"));
      sSpan.appendChild(document.createTextNode(status.label));
      meta.appendChild(sSpan);

      if (progress.difficultyIndex > 0) {
        meta.appendChild(el("span", null, "·"));
        meta.appendChild(el("span", null, `Idx ${Math.floor(progress.difficultyIndex)}`));
      }

      body.appendChild(meta);
      item.append(gBox, body);
      grid.appendChild(item);
    });
    host.appendChild(grid);
  }

  function renderLexiconModal() {
    const cardId = state.lexicon.selectedCardId;
    if (!cardId) {
      lexiconModal.classList.add("hidden");
      return;
    }
    const card = VOCAB.find((c) => c.id === cardId);
    if (!card) {
      lexiconModal.classList.add("hidden");
      return;
    }

    const progress = getProgress(card.id);
    lexiconModalCard.textContent = "";

    const top = el("div", "modal-top");
    top.appendChild(
      el(
        "div",
        "font-mono-tabular",
        `${FREQUENCY_LABELS[card.frequency]} · ${card.tags.map((t) => `#${t}`).join(" · ")}`
      )
    );
    top.firstChild.style.fontSize = "12px";
    top.firstChild.style.color = "var(--on-surface-variant)";

    const closeBtn = el("button", "modal-close-btn");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Cerrar detalle");
    closeBtn.appendChild(icon("x"));
    closeBtn.addEventListener("click", closeLexiconModal);
    top.appendChild(closeBtn);
    lexiconModalCard.appendChild(top);

    const center = el("div", "detail-center");
    const dg = el("div", "sitelen-glyph detail-glyph", card.glyphText);
    dg.setAttribute("aria-hidden", "true");
    center.appendChild(dg);
    const dw = el("h2", "detail-word", card.word);
    dw.id = "lexicon-detail-title";
    center.appendChild(dw);
    lexiconModalCard.appendChild(center);

    const mBox = el("div", "meanings-box");
    mBox.style.textAlign = "center";
    const mp = el("div", "meanings-primary", capitalize(card.meanings[0] || ""));
    mp.style.fontSize = "20px";
    mBox.appendChild(mp);
    if (card.meanings.length > 1) {
      mBox.appendChild(el("div", "meanings-secondary", card.meanings.slice(1).join(" · ")));
    }
    lexiconModalCard.appendChild(mBox);

    if (card.note) {
      const noteP = el("p", "grammar-note");
      noteP.appendChild(el("strong", null, "Nota gramatical: "));
      noteP.appendChild(document.createTextNode(card.note));
      lexiconModalCard.appendChild(noteP);
    }

    if (card.examples && card.examples.length > 0) {
      const exSection = el("div", "examples-section");
      exSection.appendChild(el("h3", "examples-heading", "Ejemplos"));
      const exList = el("div", "examples-list");
      card.examples.forEach((ex) => {
        const exCard = el("div", "example-card");
        exCard.appendChild(el("div", "example-tp", ex.tokiPona));
        exCard.appendChild(el("div", "example-tr", ex.translation));
        exList.appendChild(exCard);
      });
      exSection.appendChild(exList);
      lexiconModalCard.appendChild(exSection);
    }

    const snap = el("div", "detail-snapshot font-mono-tabular");
    const metrics = [
      { val: progress.attempts, lbl: "Repasos", cls: "" },
      { val: progress.correctCount, lbl: "Aciertos", cls: "primary-tint" },
      { val: progress.failureCount, lbl: "Fallos", cls: "tertiary-tint" },
      { val: Math.floor(progress.difficultyIndex), lbl: "Dificultad", cls: "" },
    ];
    metrics.forEach((m) => {
      const box = el("div");
      box.appendChild(el("div", `snapshot-val ${m.cls}`.trim(), m.val));
      box.appendChild(el("div", "snapshot-lbl", m.lbl));
      snap.appendChild(box);
    });
    lexiconModalCard.appendChild(snap);

    const actions = el("div", "detail-actions");
    const hardBtn = el("button", progress.isManuallyHard ? "btn-tonal active-hard" : "btn-tonal");
    hardBtn.type = "button";
    hardBtn.appendChild(icon(progress.isManuallyHard ? "bookmarkCheck" : "bookmark", "icon-sm"));
    hardBtn.appendChild(
      el("span", null, progress.isManuallyHard ? "Marcada difícil" : "Marcar difícil")
    );
    hardBtn.addEventListener("click", () => {
      toggleManualHard(card.id);
      renderLexiconModal();
      renderLexiconResultsOnly();
    });

    const practiceBtn = el("button", "btn-primary-sm");
    practiceBtn.type = "button";
    practiceBtn.appendChild(icon("play", "icon-sm icon-fill"));
    practiceBtn.appendChild(el("span", null, "Practicar"));
    practiceBtn.addEventListener("click", () => {
      closeLexiconModal();
      studySpecificCards([card]);
    });

    actions.append(hardBtn, practiceBtn);
    lexiconModalCard.appendChild(actions);
    lexiconModal.classList.remove("hidden");
  }

  function renderLexiconView() {
    const root = views.lexicon;
    root.textContent = "";

    const scroll = el("div", "view-scroll");
    const container = el("div", "container-wide");

    const header = el("header", "page-header");
    const hdrLeft = el("div");
    hdrLeft.appendChild(el("h1", "page-title", "Léxico Sitelen Pona"));
    hdrLeft.appendChild(
      el(
        "p",
        "page-subtitle",
        `Explora las ${VOCAB.length} palabras, consulta sus ejemplos o estudia un subconjunto`
      )
    );

    const studyBtn = el("button", "btn-primary-sm");
    studyBtn.id = "lexicon-study-btn";
    studyBtn.type = "button";
    studyBtn.appendChild(icon("play", "icon-sm icon-fill"));
    const studyBtnText = el("span", null, "");
    studyBtnText.id = "lexicon-study-count-text";
    studyBtn.appendChild(studyBtnText);
    studyBtn.addEventListener("click", () => {
      const cards = getFilteredLexiconItems().map((i) => i.card);
      studySpecificCards(cards);
    });
    header.append(hdrLeft, studyBtn);
    container.appendChild(header);

    /* Search & Filters */
    const panel = el("div", "card-panel");
    const searchWrap = el("div", "search-box-wrap");
    searchWrap.appendChild(icon("search", "icon-sm search-icon"));
    const searchInput = el("input", "search-input");
    searchInput.type = "search";
    searchInput.value = state.lexicon.query;
    searchInput.placeholder = "Buscar palabra, significado en español o etiqueta...";
    searchInput.setAttribute("aria-label", "Buscar en el léxico");
    searchInput.addEventListener("input", (e) => {
      state.lexicon.query = e.target.value;
      renderLexiconResultsOnly();
    });
    searchWrap.appendChild(searchInput);
    panel.appendChild(searchWrap);

    const filtersRow = el("div", "lexicon-filters-row");
    const statusTabs = [
      { value: "all", label: "Todas" },
      { value: "learned", label: "Aprendidas" },
      { value: "hard", label: "Difíciles" },
      { value: "learning", label: "En progreso" },
      { value: "new", label: "Nuevas" },
    ];
    const statusGroup = el("div", "chips-wrap chips-wrap-tight");
    statusGroup.setAttribute("role", "group");
    statusGroup.setAttribute("aria-label", "Filtrar por estado");

    const renderFilterButtons = () => {
      statusGroup.textContent = "";
      statusTabs.forEach((tab) => {
        const active = state.lexicon.statusFilter === tab.value;
        const btn = el("button", active ? "status-pill-btn active" : "status-pill-btn", tab.label);
        btn.type = "button";
        btn.addEventListener("click", () => {
          state.lexicon.statusFilter = tab.value;
          renderFilterButtons();
          renderLexiconResultsOnly();
        });
        statusGroup.appendChild(btn);
      });
    };

    const freqGroup = el("div", "chips-wrap chips-wrap-tight");
    freqGroup.setAttribute("role", "group");
    freqGroup.setAttribute("aria-label", "Filtrar por frecuencia");

    const renderFreqButtons = () => {
      freqGroup.textContent = "";
      const allBtn = el(
        "button",
        state.lexicon.freqFilter === "all"
          ? "filter-chip filter-chip-sm selected-secondary"
          : "filter-chip filter-chip-sm",
        "Cualquier frecuencia"
      );
      allBtn.type = "button";
      allBtn.addEventListener("click", () => {
        state.lexicon.freqFilter = "all";
        renderFreqButtons();
        renderLexiconResultsOnly();
      });
      freqGroup.appendChild(allBtn);

      FREQUENCY_ORDER.forEach((tier) => {
        const active = state.lexicon.freqFilter === tier;
        const btn = el(
          "button",
          active
            ? "filter-chip filter-chip-sm selected-secondary"
            : "filter-chip filter-chip-sm",
          FREQUENCY_LABELS[tier]
        );
        btn.type = "button";
        btn.addEventListener("click", () => {
          state.lexicon.freqFilter = tier;
          renderFreqButtons();
          renderLexiconResultsOnly();
        });
        freqGroup.appendChild(btn);
      });
    };

    renderFilterButtons();
    renderFreqButtons();
    filtersRow.append(statusGroup, freqGroup);
    panel.appendChild(filtersRow);
    container.appendChild(panel);

    const resultsHost = el("div");
    resultsHost.id = "lexicon-results-host";
    container.appendChild(resultsHost);

    scroll.appendChild(container);
    root.appendChild(scroll);

    renderLexiconResultsOnly();
  }

  /* -------------------- Render: Stats View -------------------- */
  function renderStatsView() {
    const root = views.stats;
    const prevScrollEl = root.querySelector(".view-scroll");
    const savedScrollTop = prevScrollEl ? prevScrollEl.scrollTop : 0;
    root.textContent = "";

    const stats = computeStats();
    const total = Math.max(1, stats.totalCatalogCount);
    const learnedPct = Math.min(100, (stats.learnedCount / total) * 100);

    const scroll = el("div", "view-scroll");
    const container = el("div", "container-wide");

    /* Header */
    const header = el("header", "page-header");
    const hdrLeft = el("div");
    hdrLeft.appendChild(el("h1", "page-title", "Estadísticas"));
    hdrLeft.appendChild(el("p", "page-subtitle", "Progreso guardado localmente en este navegador"));

    const actions = el("div", "stats-actions-row");
    const exportBtn = el("button", "btn-outline-sm");
    exportBtn.type = "button";
    exportBtn.appendChild(icon("download", "icon-sm"));
    exportBtn.appendChild(el("span", null, "Exportar"));
    exportBtn.addEventListener("click", () => {
      const payload = {
        app: "Sona Pona",
        exportedAt: new Date().toISOString(),
        progress: state.progressMap,
        sessions: state.sessions,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sona-pona-progreso-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      state.statsUi.backupFeedback = "Progreso exportado correctamente.";
      renderStatsView();
    });

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "application/json,.json";
    fileInput.className = "hidden";
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          if (parsed && typeof parsed.progress === "object" && Array.isArray(parsed.sessions)) {
            state.progressMap = parsed.progress;
            state.sessions = parsed.sessions;
            saveJSON(STORAGE_KEYS.progress, state.progressMap);
            saveJSON(STORAGE_KEYS.sessions, state.sessions);
            state.statsUi.backupFeedback = "Progreso importado correctamente.";
          } else {
            state.statsUi.backupFeedback = "El archivo no tiene el formato de Sona Pona.";
          }
        } catch {
          state.statsUi.backupFeedback = "No se pudo leer el archivo JSON.";
        } finally {
          fileInput.value = "";
          renderStatsView();
        }
      };
      reader.readAsText(file);
    });

    const importBtn = el("button", "btn-outline-sm");
    importBtn.type = "button";
    importBtn.appendChild(icon("upload", "icon-sm"));
    importBtn.appendChild(el("span", null, "Importar"));
    importBtn.addEventListener("click", () => fileInput.click());

    const resetBtn = el("button", "btn-danger-icon");
    resetBtn.type = "button";
    resetBtn.setAttribute("aria-label", "Reiniciar estadísticas");
    resetBtn.title = "Reiniciar progreso";
    resetBtn.appendChild(icon("trash", "icon-sm"));
    resetBtn.addEventListener("click", openResetModal);

    actions.append(exportBtn, importBtn, fileInput, resetBtn);
    header.append(hdrLeft, actions);
    container.appendChild(header);

    if (state.statsUi.backupFeedback) {
      container.appendChild(el("div", "feedback-banner", state.statsUi.backupFeedback));
    }

    /* Top KPI + Learned progress */
    const topGrid = el("div", "stats-top-grid");
    const kpiPair = el("div", "kpi-pair");

    const kpi1 = el("div", "kpi-card kpi-card-secondary");
    kpi1.appendChild(icon("flame", "secondary-tint"));
    kpi1.appendChild(el("div", "kpi-value", `${stats.streakDays} d`));
    kpi1.appendChild(el("div", "kpi-label", "Racha actual"));
    kpi1.appendChild(el("div", "kpi-sub font-mono-tabular", `${stats.totalReviews} repasos`));

    const kpi2 = el("div", "kpi-card kpi-card-primary");
    kpi2.appendChild(icon("checkCircle", "primary-tint"));
    kpi2.appendChild(el("div", "kpi-value", `${stats.accuracyPercent}%`));
    kpi2.appendChild(el("div", "kpi-label", "Acierto global"));
    kpi2.appendChild(
      el(
        "div",
        "kpi-sub font-mono-tabular",
        `${stats.totalTimeouts} timeouts (>${DifficultyCalculator.TIMEOUT_THRESHOLD_MS / 1000}s)`
      )
    );

    kpiPair.append(kpi1, kpi2);

    const learnedCard = el("div", "card-panel learned-card");
    const learnedTop = el("div", "learned-title-row");
    learnedTop.appendChild(icon("graduationCap", "primary-tint"));
    learnedTop.appendChild(el("h2", "panel-title", "Aprendidas vs. pendientes"));
    const lTrack = el("div", "progress-track thick");
    const lFill = el("div", "progress-fill");
    lFill.style.width = `${learnedPct}%`;
    lTrack.appendChild(lFill);
    const lCounts = el("div", "learned-counts-row font-mono-tabular");
    const lDone = el("span", "primary-tint", `Aprendidas: ${stats.learnedCount}`);
    lDone.style.fontWeight = "600";
    lCounts.append(lDone, el("span", null, `Pendientes: ${stats.pendingCount}`));
    learnedCard.append(learnedTop, lTrack, lCounts);

    topGrid.append(kpiPair, learnedCard);
    container.appendChild(topGrid);

    /* Mastery by frequency */
    const freqSection = el("section", "card-panel");
    freqSection.appendChild(el("h2", "panel-title", "Dominio por frecuencia"));
    const freqGrid = el("div", "freq-mastery-grid");
    stats.byFrequency.forEach((item) => {
      const pct = item.total === 0 ? 0 : Math.round((item.learned / item.total) * 100);
      const card = el("div", "freq-mastery-card");
      const top = el("div", "freq-mastery-top");
      top.appendChild(el("span", null, FREQUENCY_LABELS[item.tier]));
      top.appendChild(el("span", "font-mono-tabular primary-tint", `${item.learned}/${item.total}`));
      const trk = el("div", "progress-track");
      const fl = el("div", "progress-fill");
      fl.style.width = `${pct}%`;
      trk.appendChild(fl);
      const sub = el(
        "div",
        "freq-mastery-sub font-mono-tabular",
        `${pct}% dominadas · ${item.attempted} vistas`
      );
      card.append(top, trk, sub);
      freqGrid.appendChild(card);
    });
    freqSection.appendChild(freqGrid);
    container.appendChild(freqSection);

    /* Hardest words */
    const hardSection = el("section");
    const hardHdr = el("div", "hardest-header");
    hardHdr.appendChild(
      el("h2", "hardest-title", `Palabras más difíciles (${stats.hardestWords.length})`)
    );
    if (stats.hardestWords.length > 0) {
      const reviewBtn = el("button", "btn-tertiary-sm");
      reviewBtn.type = "button";
      reviewBtn.appendChild(icon("play", "icon-xs icon-fill"));
      reviewBtn.appendChild(el("span", null, "Repasar difíciles"));
      reviewBtn.addEventListener("click", startHardReview);
      hardHdr.appendChild(reviewBtn);
    }
    hardSection.appendChild(hardHdr);

    if (stats.hardestWords.length === 0) {
      const empty = el("div", "empty-state-card");
      const g = el("div", "sitelen-glyph empty-state-glyph primary-tint", "󱥔");
      g.setAttribute("aria-hidden", "true");
      empty.appendChild(g);
      empty.appendChild(el("h3", "empty-state-title", "Sin palabras difíciles todavía"));
      empty.appendChild(
        el(
          "p",
          "empty-state-desc",
          `Cuando falles una tarjeta, tardes más de ${DifficultyCalculator.TIMEOUT_THRESHOLD_MS / 1000}s o la marques manualmente como difícil, aparecerá aquí ordenada por índice de dificultad.`
        )
      );
      hardSection.appendChild(empty);
    } else {
      const hardGrid = el("div", "hardest-grid");
      stats.hardestWords.forEach(({ card, progress }) => {
        const row = el("div", "hard-word-card");
        const g = el("div", "sitelen-glyph hard-word-glyph", card.glyphText);
        g.setAttribute("aria-hidden", "true");

        const info = el("div", "hard-word-info");
        const top = el("div", "hard-word-top");
        top.appendChild(el("span", "hard-word-name", card.word));
        top.appendChild(
          el(
            "span",
            "hard-word-idx font-mono-tabular",
            `Índice ${Math.floor(progress.difficultyIndex)}`
          )
        );
        info.appendChild(top);
        info.appendChild(el("div", "hard-word-meanings", card.meanings.slice(0, 2).join(", ")));

        const metrics = el("div", "hard-word-metrics font-mono-tabular");
        metrics.appendChild(el("span", "tertiary-tint", `Fallos: ${progress.failureCount}`));
        const tSpan = el("span");
        tSpan.style.display = "inline-flex";
        tSpan.style.alignItems = "center";
        tSpan.style.gap = "4px";
        tSpan.style.color = "var(--on-surface-variant)";
        tSpan.appendChild(icon("timer", "icon-xs"));
        tSpan.appendChild(document.createTextNode(String(progress.timeoutCount)));
        metrics.appendChild(tSpan);
        info.appendChild(metrics);

        const bmBtn = el("button", "icon-btn-plain");
        bmBtn.type = "button";
        bmBtn.setAttribute(
          "aria-label",
          progress.isManuallyHard
            ? "Quitar marcado manual de difícil"
            : "Marcar manualmente como difícil"
        );
        bmBtn.style.color = progress.isManuallyHard
          ? "var(--tertiary)"
          : "var(--on-surface-variant)";
        bmBtn.appendChild(icon(progress.isManuallyHard ? "bookmarkCheck" : "bookmark"));
        bmBtn.addEventListener("click", () => {
          toggleManualHard(card.id);
          renderStatsView();
        });

        row.append(g, info, bmBtn);
        hardGrid.appendChild(row);
      });
      hardSection.appendChild(hardGrid);
    }

    container.appendChild(hardSection);
    scroll.appendChild(container);
    root.appendChild(scroll);
    if (savedScrollTop > 0) {
      scroll.scrollTop = savedScrollTop;
    }
  }

  function renderCurrentView() {
    if (state.route === "session_config") renderConfigView();
    else if (state.route === "study") renderStudyView();
    else if (state.route === "lexicon") renderLexiconView();
    else if (state.route === "stats") renderStatsView();
  }

  /* -------------------- Event Wiring & Init -------------------- */
  function init() {
    applyTheme(state.theme);

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-route");
        if (target) setRoute(target);
      });
    });

    document.getElementById("about-close-icon").addEventListener("click", closeAboutModal);
    document.getElementById("about-close-btn").addEventListener("click", closeAboutModal);
    aboutModal.addEventListener("click", (e) => {
      if (e.target === aboutModal) closeAboutModal();
    });

    lexiconModal.addEventListener("click", (e) => {
      if (e.target === lexiconModal) closeLexiconModal();
    });

    document.getElementById("reset-cancel-btn").addEventListener("click", closeResetModal);
    document.getElementById("reset-confirm-btn").addEventListener("click", () => {
      state.progressMap = {};
      state.sessions = [];
      saveJSON(STORAGE_KEYS.progress, {});
      saveJSON(STORAGE_KEYS.sessions, []);
      closeResetModal();
      renderStatsView();
    });
    resetModal.addEventListener("click", (e) => {
      if (e.target === resetModal) closeResetModal();
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (state.modals.about) {
          e.preventDefault();
          closeAboutModal();
          return;
        }
        if (state.modals.reset) {
          e.preventDefault();
          closeResetModal();
          return;
        }
        if (state.lexicon.selectedCardId !== null) {
          e.preventDefault();
          closeLexiconModal();
          return;
        }
      }

      if (anyModalOpen() || state.route !== "study" || !state.study || state.study.mode !== "active") {
        return;
      }

      const activeTag = (document.activeElement && document.activeElement.tagName || "").toLowerCase();
      if (activeTag === "input" || activeTag === "textarea") return;

      const currentItem = state.study.queue[state.study.currentIndex];
      if (!currentItem) return;

      if (e.key === "Escape") {
        e.preventDefault();
        state.study = null;
        setRoute("session_config");
      } else if (e.key === " " || e.key === "Enter") {
        if (document.activeElement && document.activeElement.id === "study-correct-btn") return;
        if (document.activeElement && document.activeElement.id === "study-fail-btn") return;
        e.preventDefault();
        flipCard();
      } else if ((e.key === "1" || e.key === "ArrowLeft") && state.study.isFlipped) {
        e.preventDefault();
        answerCard(false);
      } else if ((e.key === "2" || e.key === "ArrowRight") && state.study.isFlipped) {
        e.preventDefault();
        answerCard(true);
      } else if (e.key.toLowerCase() === "h") {
        e.preventDefault();
        toggleManualHard(currentItem.card.id);
        renderStudyView();
      } else if (e.key.toLowerCase() === "v") {
        e.preventDefault();
        toggleHint();
      }
    });

    renderConfigView();
  }

  init();
})();
