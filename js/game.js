(function (global) {
  'use strict';

  const Data = global.TypeRushData;
  const Storage = global.TypeRushStorage;
  const AudioFX = new global.TypeRushAudio();

  const STATE = {
    MENU: 'MENU',
    COUNTDOWN: 'COUNTDOWN',
    RACING: 'RACING',
    FINISHED: 'FINISHED'
  };

  const ORDINALS = ['1st', '2nd', '3rd', '4th'];
  const SPEEDO_ARC_LEN = 106.8;
  const START_ROAD_Y = [-0.58, -0.2, 0.2, 0.58];
  const NITRO_DURATION = 3.2;
  const GHOST_SAMPLE_INTERVAL = 0.5;

  const app = {
    phase: STATE.MENU,
    config: {
      mode: 30,
      difficulty: 'medium',
      theme: 'mountain',
      dynamicWeather: false,
      topic: 'all',
      customText: ''
    },
    weatherState: {
      mode: 'clear',
      rainWeight: 0,
      snowWeight: 0
    },
    records: null,
    activeProfile: null,
    profileCreateMode: false,
    profileDraftColor: '#84CC16',
    renderer: null,
    menuRenderer: null,
    menuRafId: null,
    menuLastTime: 0,
    menuTime: 0,
    menuCars: [],

    rafId: null,
    countdownTimerId: null,
    confettiRafId: null,
    confettiParticles: [],
    confettiElapsed: 0,
    confettiLastTime: 0,
    lastFrameTime: 0,
    raceTime: 0,
    timeLeft: 30,
    trackLength: 1000,
    cars: [],
    ghostCar: null,
    ghostSamples: [],
    nextGhostSampleTime: GHOST_SAMPLE_INTERVAL,
    boostPads: [],
    slipstreamTarget: null,
    slipstreamStrength: 0,
    lastSlipstreamCueTime: -10,
    lastScreechTime: -10,
    lastHornTime: -10,
    prevBehindAi: [true, true, true],
    revBurstTimer: 0,

    // Random paragraph pool, topic & drill typing state
    allPassages: [],
    isDrill: false,
    drillWords: [],
    missedWords: [],
    missedWordsMap: {},
    wordQueue: [],
    wordStatuses: [],
    wordElements: [],
    currentWordIndex: 0,
    lastPassageIndex: -1,
    correctWords: 0,
    incorrectWords: 0,
    correctChars: 0,
    totalTypedChars: 0,
    streak: 0,
    bestStreak: 0,
    nitroCharge: 0,
    nitroTimer: 0,
    topSpeed: 0,
    liveTypingWpm: 0,
    recentCompletions: [],
    lastWordTime: 0,
    lastKeyTime: 0,
    feedbackTimeoutId: null,

    dom: {}
  };

  function $(id) {
    return document.getElementById(id);
  }

  function buildRandomPassagePool() {
    const pool = [];
    for (let i = 0; i < Data.CATEGORIES.length; i++) {
      const cat = Data.CATEGORIES[i];
      for (let j = 0; j < cat.passages.length; j++) {
        pool.push(cat.passages[j]);
      }
    }
    return pool;
  }

  function isValidTopic(topicId) {
    const opts = Data.TOPIC_OPTIONS || [];
    return opts.some(function (t) { return t.id === topicId; });
  }

  function getTopicOption(topicId) {
    const opts = Data.TOPIC_OPTIONS || [];
    for (let i = 0; i < opts.length; i++) {
      if (opts[i].id === topicId) return opts[i];
    }
    return { id: 'all', label: 'All Random' };
  }

  function getCustomTextWords(rawText) {
    return String(rawText || '').trim().split(/\s+/).filter(Boolean);
  }

  function init() {
    app.allPassages = buildRandomPassagePool();
    app.records = Storage.load();
    app.activeProfile = Storage.getActiveProfile(app.records);
    app.config.mode = app.records.prefs.mode === 60 ? 60 : 30;
    app.config.difficulty = Data.DIFFICULTIES[app.records.prefs.difficulty]
      ? app.records.prefs.difficulty
      : 'medium';
    app.config.theme = Data.TRACK_THEMES[app.records.prefs.theme]
      ? app.records.prefs.theme
      : 'mountain';
    app.config.dynamicWeather = Boolean(app.records.prefs.dynamicWeather);
    app.config.topic = isValidTopic(app.records.prefs.topic) ? app.records.prefs.topic : 'all';
    app.config.customText = String(app.records.prefs.customText || '');
    AudioFX.setEnabled(app.records.prefs.soundEnabled !== false);
    AudioFX.setMusicVolume(app.records.prefs.musicVolume !== undefined ? app.records.prefs.musicVolume : 0.45);
    AudioFX.setSfxVolume(app.records.prefs.sfxVolume !== undefined ? app.records.prefs.sfxVolume : 0.8);

    cacheDom();
    populateTopicOptions();
    app.renderer = new global.TypeRushRenderer(app.dom.canvas);
    app.menuRenderer = new global.TypeRushRenderer(app.dom.menuPreviewCanvas);
    app.renderer.setTheme(app.config.theme);
    app.menuRenderer.setTheme(app.config.theme);

    syncWeatherToggle();
    syncMenuControls();
    updateTopbarRecords();
    syncSoundButton();
    syncAudioSliders();
    bindEvents();
    startMenuShowcase();

    window.addEventListener('resize', function () {
      if (app.renderer) {
        app.renderer.resize();
        if (app.phase === STATE.RACING || app.phase === STATE.COUNTDOWN) {
          updateStreamScroll();
        }
      }
      if (app.menuRenderer && app.phase === STATE.MENU) {
        app.menuRenderer.resize();
      }
      if (app.phase === STATE.FINISHED && app.confettiRafId !== null) {
        resizeConfettiCanvas();
      }
    });
  }

  function cacheDom() {
    app.dom = {
      screenMenu: $('screen-menu'),
      screenRace: $('screen-race'),
      screenResults: $('screen-results'),

      menuPreviewCanvas: $('menu-preview-canvas'),
      menuGridLineup: $('menu-grid-lineup'),
      gridCircuitMeta: $('grid-circuit-meta'),

      recordBestWpm: $('record-best-wpm'),
      recordTopSpeed: $('record-top-speed'),
      recordWins: $('record-wins'),
      recordRaces: $('record-races'),

      btnDriverProfile: $('btn-driver-profile'),
      topbarDriverSwatch: $('topbar-driver-swatch'),
      topbarDriverName: $('topbar-driver-name'),

      btnSoundToggle: $('btn-sound-toggle'),
      soundLabel: $('sound-label'),
      btnSettings: $('btn-settings'),
      settingsPopover: $('settings-popover'),
      btnCloseSettings: $('btn-close-settings'),
      sliderMusicVolume: $('slider-music-volume'),
      musicVolumeVal: $('music-volume-val'),
      sliderSfxVolume: $('slider-sfx-volume'),
      sfxVolumeVal: $('sfx-volume-val'),
      toggleWeatherSettings: $('toggle-weather-settings'),

      profileModal: $('profile-modal'),
      btnCloseProfileModal: $('btn-close-profile-modal'),
      btnNewProfileMode: $('btn-new-profile-mode'),
      profileList: $('profile-list'),
      profileForm: $('profile-form'),
      profileFormTitle: $('profile-form-title'),
      profileNameInput: $('profile-name-input'),
      profileColorName: $('profile-color-name'),
      profileColorSwatches: $('profile-color-swatches'),
      btnSaveProfile: $('btn-save-profile'),
      btnCancelProfileMode: $('btn-cancel-profile-mode'),
      profileAchievementsDriver: $('profile-achievements-driver'),
      profileWinStreak: $('profile-win-streak'),
      profileAchievementsCount: $('profile-achievements-count'),
      profileAchievementsGrid: $('profile-achievements-grid'),

      modeSelector: $('mode-selector'),
      difficultySelector: $('difficulty-selector'),
      difficultyPaceHint: $('difficulty-pace-hint'),
      btnThemeCycle: $('btn-theme-cycle'),
      themeSwatch: $('theme-swatch'),
      themeCycleName: $('theme-cycle-name'),
      themeSubtitleHint: $('theme-subtitle-hint'),
      themeDots: $('theme-dots'),
      topicSelect: $('topic-select'),
      topicStatusHint: $('topic-status-hint'),
      btnEditCustomText: $('btn-edit-custom-text'),
      customTextModal: $('custom-text-modal'),
      btnCloseCustomText: $('btn-close-custom-text'),
      btnCancelCustomText: $('btn-cancel-custom-text'),
      customTextForm: $('custom-text-form'),
      customTextInput: $('custom-text-input'),
      customTextCount: $('custom-text-count'),
      btnSaveCustomText: $('btn-save-custom-text'),
      btnWeatherToggle: $('btn-weather-toggle'),
      menuWeatherState: $('menu-weather-state'),
      menuSummary: $('menu-selection-summary'),
      btnStartRace: $('btn-start-race'),

      speedoArc: $('speedo-arc'),
      hudTimer: $('hud-timer'),
      hudTimerBox: $('hud-timer').parentElement,
      hudPosition: $('hud-position'),
      hudProgress: $('hud-progress'),
      hudSpeed: $('hud-speed'),
      hudWpm: $('hud-wpm'),
      hudAccuracy: $('hud-accuracy'),
      hudCorrect: $('hud-correct'),
      hudIncorrect: $('hud-incorrect'),
      hudStreak: $('hud-streak'),
      hudDraftBadge: $('hud-draft-badge'),
      hudModeLabel: $('hud-mode-label'),
      hudDifficultyLabel: $('hud-difficulty-label'),
      hudThemeLabel: $('hud-theme-label'),
      hudTopicLabel: $('hud-topic-label'),
      hudWeatherLabel: $('hud-weather-label'),

      miniGhost: $('mini-ghost'),
      miniCars: [$('mini-car-0'), $('mini-car-1'), $('mini-car-2'), $('mini-car-3')],

      btnRaceRestart: $('btn-race-restart'),
      btnRaceExit: $('btn-race-exit'),

      trackStage: $('track-stage'),
      canvas: $('race-canvas'),
      countdownOverlay: $('countdown-overlay'),
      gantryLamps: [$('lamp-1'), $('lamp-2'), $('lamp-3')],
      countdownValue: $('countdown-value'),
      countdownCaption: $('countdown-caption'),

      typingDeck: $('typing-deck'),
      streakMeterFill: $('streak-meter-fill'),
      typingViewport: $('typing-stream-viewport'),
      typingWords: $('typing-words'),
      typingInputWrap: $('typing-input-wrap'),
      typingInput: $('typing-input'),
      btnNitro: $('btn-nitro'),
      nitroFill: $('nitro-fill'),
      nitroLabel: $('nitro-label'),
      typingFeedback: $('typing-feedback'),

      resultsConfettiCanvas: $('results-confetti-canvas'),
      resultsKicker: $('results-kicker'),
      resultsPbTag: $('results-pb-tag'),
      resultsTitle: $('results-title'),
      resultsSubtitle: $('results-subtitle'),
      resultsAchievementsBanner: $('results-achievements-banner'),
      resPosition: $('res-position'),
      resWpm: $('res-wpm'),
      resAccuracy: $('res-accuracy'),
      resTopSpeed: $('res-top-speed'),
      resCorrect: $('res-correct'),
      resIncorrect: $('res-incorrect'),
      resDuration: $('res-duration'),
      resStreak: $('res-streak'),
      resStandings: $('res-standings'),
      resultsMissedSection: $('results-missed-section'),
      resultsMissedList: $('results-missed-list'),
      resultsMissedHint: $('results-missed-hint'),

      btnRaceAgain: $('btn-race-again'),
      btnPracticeMissed: $('btn-practice-missed'),
      btnMainMenu: $('btn-main-menu')
    };
  }

  function populateTopicOptions() {
    if (!app.dom.topicSelect) return;
    const opts = Data.TOPIC_OPTIONS || [];
    app.dom.topicSelect.innerHTML = '';
    for (let i = 0; i < opts.length; i++) {
      const opt = document.createElement('option');
      opt.value = opts[i].id;
      opt.textContent = opts[i].label;
      app.dom.topicSelect.appendChild(opt);
    }
    app.dom.topicSelect.value = app.config.topic;
  }

  function computeTrackLength(diffId, modeSec) {
    const diffCfg = Data.DIFFICULTIES[diffId];
    const topAiWpm = diffCfg.ais[2].baseWpm;
    const topAiMps = Data.kmhToMps(Data.wpmToKmh(topAiWpm));
    return Math.round(topAiMps * modeSec * 0.96);
  }

  /* ---------------- DYNAMIC WEATHER & HANDLING HELPERS ---------------- */
  function getTargetWeatherMode(timeSec, isShowcase) {
    if (!app.config.dynamicWeather) return 'clear';
    const cycleSec = isShowcase ? 9 : 14;
    const step = Math.floor(Math.max(0, timeSec) / cycleSec) % 2;
    const startsSnow = app.config.theme === 'mountain';
    if (startsSnow) {
      return step === 0 ? 'snow' : 'rain';
    }
    return step === 0 ? 'rain' : 'snow';
  }

  function updateWeatherState(dt, timeSec, isShowcase) {
    const targetMode = getTargetWeatherMode(timeSec, isShowcase);
    const rate = 1 - Math.exp(-1.9 * dt);
    const targetRain = targetMode === 'rain' ? 1 : 0;
    const targetSnow = targetMode === 'snow' ? 1 : 0;

    app.weatherState.mode = targetMode;
    app.weatherState.rainWeight += (targetRain - app.weatherState.rainWeight) * rate;
    app.weatherState.snowWeight += (targetSnow - app.weatherState.snowWeight) * rate;
  }

  function getWeatherHandlingModifiers() {
    const rainW = app.weatherState.rainWeight;
    const snowW = app.weatherState.snowWeight;
    const clearCfg = Data.WEATHER_TYPES.clear;
    const rainCfg = Data.WEATHER_TYPES.rain;
    const snowCfg = Data.WEATHER_TYPES.snow;

    return {
      accelMult: 1 - rainW * (1 - rainCfg.accelMult) - snowW * (1 - snowCfg.accelMult),
      responseMult: 1 - rainW * (1 - rainCfg.responseMult) - snowW * (1 - snowCfg.responseMult),
      coastDrag: 1 + rainW * (rainCfg.coastDrag - 1) + snowW * (snowCfg.coastDrag - 1),
      steerResponse:
        clearCfg.steerResponse -
        rainW * (clearCfg.steerResponse - rainCfg.steerResponse) -
        snowW * (clearCfg.steerResponse - snowCfg.steerResponse),
      driftSway: rainW * rainCfg.driftSway + snowW * snowCfg.driftSway,
      aiPaceMult: 1 - rainW * (1 - rainCfg.aiPaceMult) - snowW * (1 - snowCfg.aiPaceMult)
    };
  }

  /* ---------------- SINGLE-ROAD GO-KART OVERTAKING ---------------- */
  function updateOvertaking(cars, dt, weatherMod, timeSec) {
    const steerRate = weatherMod ? weatherMod.steerResponse : 4.6;
    const driftSway = weatherMod ? weatherMod.driftSway : 0;
    const hasDrift = driftSway > 0.002;
    const maxTilt = hasDrift ? 0.28 : 0.22;

    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      if (car.finishTime !== null) continue;

      let desiredY = car.roadY;
      let overtaking = false;

      // 1. Detect slower kart directly ahead on the single road and steer around it
      for (let j = 0; j < cars.length; j++) {
        if (i === j) continue;
        const other = cars[j];
        const dx = other.distance - car.distance;
        const dy = other.roadY - car.roadY;

        if (dx > 0.3 && dx < 11.5 && Math.abs(dy) < 0.38 && car.speed >= other.speed - 5) {
          // Pick passing side with more space inside road bounds [-0.7, 0.7]
          let passDir = other.roadY >= 0 ? -1 : 1;
          if (other.roadY < -0.45) passDir = 1;
          if (other.roadY > 0.45) passDir = -1;
          desiredY = Math.max(-0.7, Math.min(0.7, other.roadY + passDir * 0.5));
          overtaking = true;
          break;
        }
      }

      // 2. Keep lateral clearance from any side-by-side kart so karts never overlap
      for (let j = 0; j < cars.length; j++) {
        if (i === j) continue;
        const other = cars[j];
        const dx = Math.abs(other.distance - car.distance);
        const dy = car.roadY - other.roadY;
        if (dx < 5.6 && Math.abs(dy) < 0.36) {
          const pushDir = dy >= 0 ? 1 : -1;
          desiredY = Math.max(-0.74, Math.min(0.74, other.roadY + pushDir * 0.42));
          overtaking = true;
        }
      }

      if (overtaking) {
        car.targetRoadY = desiredY;
      } else {
        // Subtle lateral slip oscillation in rain/snow at racing speeds
        const swayOffset = hasDrift && car.speed > 75
          ? Math.sin((timeSec || 0) * 3.1 + i * 1.9) * driftSway * Math.min(1, car.speed / 145)
          : 0;
        const cruiseLine = Math.max(-0.68, Math.min(0.68, car.homeRoadY + swayOffset));
        car.targetRoadY += (cruiseLine - car.targetRoadY) * (1 - Math.exp(-0.75 * dt));
      }

      const steerDiff = car.targetRoadY - car.roadY;
      car.roadY += steerDiff * (1 - Math.exp(-steerRate * dt));
      car.tiltAngle = Math.max(-maxTilt, Math.min(maxTilt, steerDiff * (hasDrift ? 0.42 : 0.34)));
    }
  }

  /* ---------------- MENU LIVE GO-KART SHOWCASE ---------------- */
  function startMenuShowcase() {
    stopMenuShowcase();
    const diffCfg = Data.DIFFICULTIES[app.config.difficulty];
    app.menuCars = [
      {
        name: diffCfg.ais[0].name,
        isPlayer: false,
        color: diffCfg.ais[0].color,
        stripe: diffCfg.ais[0].stripe,
        accent: diffCfg.ais[0].accent,
        distance: 4,
        speed: 145,
        targetSpeed: 145,
        roadY: -0.48,
        targetRoadY: -0.48,
        homeRoadY: -0.35,
        tiltAngle: 0,
        wheelRot: 0,
        brakeFlash: 0,
        streak: 0,
        finishTime: null
      },
      {
        name: diffCfg.ais[1].name,
        isPlayer: false,
        color: diffCfg.ais[1].color,
        stripe: diffCfg.ais[1].stripe,
        accent: diffCfg.ais[1].accent,
        distance: 10,
        speed: 150,
        targetSpeed: 150,
        roadY: -0.1,
        targetRoadY: -0.1,
        homeRoadY: -0.05,
        tiltAngle: 0,
        wheelRot: 0,
        brakeFlash: 0,
        streak: 0,
        finishTime: null
      },
      {
        name: diffCfg.ais[2].name,
        isPlayer: false,
        color: diffCfg.ais[2].color,
        stripe: diffCfg.ais[2].stripe,
        accent: diffCfg.ais[2].accent,
        distance: 1,
        speed: 148,
        targetSpeed: 148,
        roadY: 0.28,
        targetRoadY: 0.28,
        homeRoadY: 0.25,
        tiltAngle: 0,
        wheelRot: 0,
        brakeFlash: 0,
        streak: 0,
        finishTime: null
      },
      {
        name: app.activeProfile ? app.activeProfile.name : 'Apex',
        isPlayer: true,
        color: Data.getKartPalette(app.activeProfile ? app.activeProfile.kartColor : '#84CC16').color,
        stripe: Data.getKartPalette(app.activeProfile ? app.activeProfile.kartColor : '#84CC16').stripe,
        accent: Data.getKartPalette(app.activeProfile ? app.activeProfile.kartColor : '#84CC16').accent,
        distance: 6,
        speed: 154,
        targetSpeed: 154,
        roadY: 0.45,
        targetRoadY: 0.45,
        homeRoadY: 0.15,
        tiltAngle: 0,
        wheelRot: 0,
        brakeFlash: 0,
        streak: 4,
        finishTime: null
      }
    ];

    app.menuRenderer.resize();
    app.menuLastTime = performance.now();
    app.menuRafId = requestAnimationFrame(menuShowcaseLoop);
  }

  function stopMenuShowcase() {
    if (app.menuRafId !== null) {
      cancelAnimationFrame(app.menuRafId);
      app.menuRafId = null;
    }
  }

  function menuShowcaseLoop(now) {
    if (app.phase !== STATE.MENU) return;

    const rawDt = (now - app.menuLastTime) / 1000;
    app.menuLastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    app.menuTime += dt;

    updateWeatherState(dt, app.menuTime, true);
    const wMod = getWeatherHandlingModifiers();

    const basePlayerDist = app.menuCars[3].distance;
    for (let i = 0; i < 4; i++) {
      const c = app.menuCars[i];
      if (i === 3) {
        c.speed = 152 + Math.sin(app.menuTime * 0.9) * 14;
        c.distance += Data.kmhToMps(c.speed) * dt;
      } else {
        const targetOffset = Math.sin(app.menuTime * (0.75 + i * 0.21) + i * 2.1) * 9;
        const desiredDist = basePlayerDist + targetOffset;
        const diff = desiredDist - c.distance;
        c.speed = Math.max(105, 152 + diff * 6.5);
        c.distance += Data.kmhToMps(c.speed) * dt;
      }
      c.wheelRot = (c.wheelRot || 0) + Data.kmhToMps(c.speed) * dt * 2.2;
      if (app.weatherState.rainWeight > 0.25 || app.weatherState.snowWeight > 0.25) {
        app.menuRenderer.spawnWeatherSpray(c, app.weatherState.snowWeight > app.weatherState.rainWeight ? 'snow' : 'rain', dt);
      }
    }

    updateOvertaking(app.menuCars, dt, wMod, app.menuTime);
    app.menuRenderer.updateParticles(dt);

    app.menuRenderer.render({
      phase: 'SHOWCASE',
      time: app.menuTime,
      trackLength: 99999,
      cars: app.menuCars,
      weather: app.weatherState
    });

    app.menuRafId = requestAnimationFrame(menuShowcaseLoop);
  }

  function bindEvents() {
    const unlockAudioOnce = function () {
      AudioFX.unlockAndStartMusic();
    };
    document.addEventListener('pointerdown', unlockAudioOnce, { once: true });
    document.addEventListener('keydown', unlockAudioOnce, { once: true });

    app.dom.btnSoundToggle.addEventListener('click', toggleSound);

    app.dom.btnSettings.addEventListener('click', function (e) {
      e.stopPropagation();
      toggleSettingsPopover();
    });

    app.dom.btnCloseSettings.addEventListener('click', function () {
      closeSettingsPopover();
    });

    document.addEventListener('click', function (e) {
      if (
        !app.dom.settingsPopover.hidden &&
        !app.dom.settingsPopover.contains(e.target) &&
        !app.dom.btnSettings.contains(e.target)
      ) {
        closeSettingsPopover();
      }
    });

    app.dom.sliderMusicVolume.addEventListener('input', function () {
      const vol = Number(app.dom.sliderMusicVolume.value) / 100;
      if (vol > 0 && !AudioFX.enabled) {
        AudioFX.setEnabled(true);
        Storage.savePrefs({ soundEnabled: true });
        syncSoundButton();
      }
      AudioFX.setMusicVolume(vol);
      AudioFX.unlockAndStartMusic();
      app.records = Storage.savePrefs({ musicVolume: vol });
      syncAudioSliders();
    });

    app.dom.sliderSfxVolume.addEventListener('input', function () {
      const vol = Number(app.dom.sliderSfxVolume.value) / 100;
      if (vol > 0 && !AudioFX.enabled) {
        AudioFX.setEnabled(true);
        Storage.savePrefs({ soundEnabled: true });
        syncSoundButton();
      }
      AudioFX.setSfxVolume(vol);
      if (vol > 0 && AudioFX.enabled && app.phase === STATE.RACING) {
        AudioFX.startEngine();
        if (app.nitroTimer > 0) {
          AudioFX.startNitroLoop();
        }
      }
      app.records = Storage.savePrefs({ sfxVolume: vol });
      syncAudioSliders();
    });

    app.dom.sliderSfxVolume.addEventListener('change', function () {
      if (AudioFX.sfxVolume > 0 && AudioFX.enabled) {
        AudioFX.playWordCorrect(4);
      }
    });

    app.dom.modeSelector.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-mode]');
      if (!btn) return;
      app.config.mode = Number(btn.getAttribute('data-mode')) === 60 ? 60 : 30;
      Storage.savePrefs({ mode: app.config.mode });
      syncMenuControls();
    });

    app.dom.difficultySelector.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-difficulty]');
      if (!btn) return;
      const diff = btn.getAttribute('data-difficulty');
      if (Data.DIFFICULTIES[diff]) {
        app.config.difficulty = diff;
        Storage.savePrefs({ difficulty: diff });
        syncMenuControls();
      }
    });

    app.dom.btnThemeCycle.addEventListener('click', function () {
      const order = Data.TRACK_THEME_ORDER;
      const idx = order.indexOf(app.config.theme);
      const nextTheme = order[(idx + 1) % order.length];
      app.config.theme = nextTheme;
      Storage.savePrefs({ theme: nextTheme });
      syncMenuControls();
    });

    app.dom.topicSelect.addEventListener('change', function () {
      const nextTopic = app.dom.topicSelect.value;
      app.config.topic = isValidTopic(nextTopic) ? nextTopic : 'all';
      Storage.savePrefs({ topic: app.config.topic });
      syncMenuControls();
      if (app.config.topic === 'custom' && getCustomTextWords(app.config.customText).length < 5) {
        openCustomTextModal();
      }
    });

    app.dom.btnEditCustomText.addEventListener('click', function () {
      openCustomTextModal();
    });

    app.dom.btnCloseCustomText.addEventListener('click', closeCustomTextModal);
    app.dom.btnCancelCustomText.addEventListener('click', closeCustomTextModal);
    app.dom.customTextModal.addEventListener('click', function (e) {
      if (e.target === app.dom.customTextModal) {
        closeCustomTextModal();
      }
    });
    app.dom.customTextInput.addEventListener('input', updateCustomTextCount);
    app.dom.customTextForm.addEventListener('submit', function (e) {
      e.preventDefault();
      submitCustomTextForm();
    });

    app.dom.btnWeatherToggle.addEventListener('click', function () {
      setDynamicWeather(!app.config.dynamicWeather);
    });

    app.dom.toggleWeatherSettings.addEventListener('click', function () {
      setDynamicWeather(!app.config.dynamicWeather);
    });

    app.dom.btnStartRace.addEventListener('click', function () {
      startRace();
    });

    app.dom.btnRaceRestart.addEventListener('click', function () {
      startRace(app.isDrill && app.drillWords.length ? { drillWords: app.drillWords } : undefined);
    });

    app.dom.btnRaceExit.addEventListener('click', function () {
      stopRaceLoops();
      showScreen(STATE.MENU);
    });

    app.dom.btnRaceAgain.addEventListener('click', function () {
      startRace();
    });

    app.dom.btnPracticeMissed.addEventListener('click', function () {
      if (app.missedWords.length > 0) {
        startRace({
          drillWords: app.missedWords.map(function (m) { return m.word; })
        });
      }
    });

    app.dom.btnMainMenu.addEventListener('click', function () {
      showScreen(STATE.MENU);
    });

    app.dom.typingDeck.addEventListener('click', function () {
      if (app.phase === STATE.RACING) {
        app.dom.typingInput.focus();
      }
    });

    app.dom.trackStage.addEventListener('click', function () {
      if (app.phase === STATE.RACING) {
        app.dom.typingInput.focus();
      }
    });

    app.dom.btnNitro.addEventListener('click', function () {
      if (app.phase === STATE.RACING) {
        activateNitro();
        app.dom.typingInput.focus();
      }
    });

    // Driver Profiles modal events
    app.dom.btnDriverProfile.addEventListener('click', openProfileModal);
    app.dom.btnCloseProfileModal.addEventListener('click', closeProfileModal);
    app.dom.profileModal.addEventListener('click', function (e) {
      if (e.target === app.dom.profileModal) {
        closeProfileModal();
      }
    });
    app.dom.btnNewProfileMode.addEventListener('click', function () {
      enterProfileCreateMode();
    });
    app.dom.btnCancelProfileMode.addEventListener('click', function () {
      app.profileCreateMode = false;
      syncProfileModalForm();
    });
    app.dom.profileForm.addEventListener('submit', function (e) {
      e.preventDefault();
      submitProfileForm();
    });

    // Global keyboard shortcuts (Ctrl+M sound, Ctrl+R restart, Shift Nitro) & Esc modal close
    document.addEventListener('keydown', function (e) {
      const keyLower = typeof e.key === 'string' ? e.key.toLowerCase() : '';
      const isCtrlOnly = e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey;

      if (isCtrlOnly && keyLower === 'm') {
        e.preventDefault();
        if (!e.repeat) {
          toggleSound();
        }
        return;
      }

      if (isCtrlOnly && keyLower === 'r') {
        e.preventDefault();
        if (!e.repeat && app.dom.customTextModal.hidden && app.dom.profileModal.hidden) {
          const keepDrill =
            app.isDrill &&
            app.drillWords.length > 0 &&
            (app.phase === STATE.RACING || app.phase === STATE.COUNTDOWN);
          startRace(keepDrill ? { drillWords: app.drillWords } : undefined);
        }
        return;
      }

      if (!app.dom.customTextModal.hidden) {
        if (e.key === 'Escape') {
          closeCustomTextModal();
        }
        return;
      }
      if (!app.dom.profileModal.hidden) {
        if (e.key === 'Escape') {
          closeProfileModal();
        }
        return;
      }
      if (!app.dom.settingsPopover.hidden && e.key === 'Escape') {
        closeSettingsPopover();
        return;
      }
      if (app.phase !== STATE.RACING) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Shift') {
        if (!e.repeat) {
          activateNitro();
        }
        if (document.activeElement !== app.dom.typingInput) {
          app.dom.typingInput.focus();
        }
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        if (document.activeElement !== app.dom.typingInput) {
          app.dom.typingInput.focus();
        }
        return;
      }

      if (document.activeElement !== app.dom.typingInput && (e.key.length === 1 || e.key === 'Backspace')) {
        app.dom.typingInput.focus();
      }
    });

    app.dom.typingInput.addEventListener('keydown', function (e) {
      if (app.phase !== STATE.RACING) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        submitCurrentWord();
      }
    });

    app.dom.typingInput.addEventListener('input', function () {
      if (app.phase !== STATE.RACING) return;

      const val = app.dom.typingInput.value;
      app.lastKeyTime = app.raceTime;

      if (val.endsWith(' ')) {
        const trimmed = val.trim();
        app.dom.typingInput.value = trimmed;
        if (trimmed.length > 0) {
          submitCurrentWord();
        } else {
          app.dom.typingInput.value = '';
          updateActiveWordHighlight('');
        }
        return;
      }

      updateActiveWordHighlight(val);
    });
  }

  function toggleSound() {
    const next = !AudioFX.enabled;
    AudioFX.setEnabled(next);
    if (next) {
      AudioFX.unlockAndStartMusic();
      if (app.phase === STATE.RACING && AudioFX.sfxVolume > 0) {
        AudioFX.startEngine();
        if (app.nitroTimer > 0) {
          AudioFX.startNitroLoop();
        }
      }
    }
    app.records = Storage.savePrefs({ soundEnabled: next });
    syncSoundButton();
  }

  function syncSoundButton() {
    app.dom.btnSoundToggle.setAttribute('aria-pressed', AudioFX.enabled ? 'true' : 'false');
    app.dom.soundLabel.textContent = AudioFX.enabled ? 'Sound On' : 'Sound Off';
  }

  function syncAudioSliders() {
    const musicPct = Math.round(AudioFX.musicVolume * 100);
    const sfxPct = Math.round(AudioFX.sfxVolume * 100);
    app.dom.sliderMusicVolume.value = String(musicPct);
    app.dom.musicVolumeVal.textContent = musicPct + '%';
    app.dom.sliderSfxVolume.value = String(sfxPct);
    app.dom.sfxVolumeVal.textContent = sfxPct + '%';
  }

  function setDynamicWeather(enabled) {
    app.config.dynamicWeather = Boolean(enabled);
    app.records = Storage.savePrefs({ dynamicWeather: app.config.dynamicWeather });
    syncWeatherToggle();
    syncMenuControls();
    updateWeatherHudLabel();
  }

  function syncWeatherToggle() {
    const on = app.config.dynamicWeather;
    if (app.dom.toggleWeatherSettings) {
      app.dom.toggleWeatherSettings.setAttribute('aria-checked', on ? 'true' : 'false');
    }
    if (app.dom.btnWeatherToggle) {
      app.dom.btnWeatherToggle.setAttribute('aria-checked', on ? 'true' : 'false');
    }
    if (app.dom.menuWeatherState) {
      app.dom.menuWeatherState.textContent = on ? 'On' : 'Off';
    }
  }

  function updateWeatherHudLabel() {
    if (!app.dom.hudWeatherLabel) return;
    const mode = app.weatherState.mode;
    const cfg = Data.WEATHER_TYPES[mode] || Data.WEATHER_TYPES.clear;
    app.dom.hudWeatherLabel.classList.remove('is-rain', 'is-snow');
    if (mode === 'rain') {
      app.dom.hudWeatherLabel.classList.add('is-rain');
      app.dom.hudWeatherLabel.textContent = cfg.shortLabel + ' · ' + cfg.handlingLabel;
    } else if (mode === 'snow') {
      app.dom.hudWeatherLabel.classList.add('is-snow');
      app.dom.hudWeatherLabel.textContent = cfg.shortLabel + ' · ' + cfg.handlingLabel;
    } else {
      app.dom.hudWeatherLabel.textContent = cfg.shortLabel;
    }
  }

  function toggleSettingsPopover() {
    const nextOpen = app.dom.settingsPopover.hidden;
    app.dom.settingsPopover.hidden = !nextOpen;
    app.dom.btnSettings.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  }

  function closeSettingsPopover() {
    app.dom.settingsPopover.hidden = true;
    app.dom.btnSettings.setAttribute('aria-expanded', 'false');
    if (app.phase === STATE.RACING && app.dom.profileModal.hidden) {
      app.dom.typingInput.focus();
    }
  }

  function updateTopbarRecords() {
    app.activeProfile = Storage.getActiveProfile(app.records);
    const prof = app.activeProfile;
    const palette = Data.getKartPalette(prof.kartColor);

    app.dom.recordBestWpm.textContent = String(prof.bestWpm);
    app.dom.recordTopSpeed.textContent = String(prof.topSpeed);
    app.dom.recordWins.textContent = String(prof.wins);
    app.dom.recordRaces.textContent = String(prof.racesCompleted);

    app.dom.topbarDriverName.textContent = prof.name;
    app.dom.topbarDriverSwatch.style.backgroundColor = palette.color;

    if (app.menuCars && app.menuCars[3]) {
      app.menuCars[3].name = prof.name;
      app.menuCars[3].color = palette.color;
      app.menuCars[3].stripe = palette.stripe;
      app.menuCars[3].accent = palette.accent;
    }
    if (app.cars && app.cars[3]) {
      app.cars[3].name = prof.name;
      app.cars[3].color = palette.color;
      app.cars[3].stripe = palette.stripe;
      app.cars[3].accent = palette.accent;
    }
    if (app.dom.miniCars && app.dom.miniCars[3]) {
      app.dom.miniCars[3].style.backgroundColor = palette.color;
      app.dom.miniCars[3].style.boxShadow = '0 0 10px ' + palette.color;
      app.dom.miniCars[3].title = prof.name;
    }
  }

  /* ---------------- DRIVER PROFILES MODAL ---------------- */
  function openProfileModal() {
    app.records = Storage.load();
    app.activeProfile = Storage.getActiveProfile(app.records);
    app.profileCreateMode = false;
    renderProfileList();
    syncProfileModalForm();
    renderProfileAchievements();
    app.dom.profileModal.hidden = false;
  }

  function closeProfileModal() {
    app.dom.profileModal.hidden = true;
    app.profileCreateMode = false;
    if (app.phase === STATE.RACING) {
      app.dom.typingInput.focus();
    }
  }

  function enterProfileCreateMode() {
    app.profileCreateMode = true;
    app.profileDraftColor = Data.KART_COLORS[Math.floor(Math.random() * Data.KART_COLORS.length)].color;
    app.dom.profileFormTitle.textContent = 'Create New Driver';
    app.dom.profileNameInput.value = '';
    app.dom.btnSaveProfile.textContent = 'Create Driver';
    app.dom.btnCancelProfileMode.hidden = false;
    renderProfileColorSwatches();
    app.dom.profileNameInput.focus();
  }

  function syncProfileModalForm() {
    app.activeProfile = Storage.getActiveProfile(app.records);
    if (app.profileCreateMode) return;
    app.profileDraftColor = app.activeProfile.kartColor;
    app.dom.profileFormTitle.textContent = 'Edit Active Driver';
    app.dom.profileNameInput.value = app.activeProfile.name;
    app.dom.btnSaveProfile.textContent = 'Save Driver';
    app.dom.btnCancelProfileMode.hidden = true;
    renderProfileColorSwatches();
  }

  function renderProfileList() {
    const list = app.dom.profileList;
    list.innerHTML = '';
    const profiles = app.records.profiles;
    const activeId = app.records.activeProfileId;

    for (let i = 0; i < profiles.length; i++) {
      const p = profiles[i];
      const isActive = p.id === activeId;
      const palette = Data.getKartPalette(p.kartColor);

      const card = document.createElement('div');
      card.className = 'profile-card' + (isActive ? ' is-active' : '');
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');

      const main = document.createElement('div');
      main.className = 'profile-card-main';

      const top = document.createElement('div');
      top.className = 'profile-card-top';

      const swatch = document.createElement('span');
      swatch.className = 'profile-card-swatch';
      swatch.style.backgroundColor = palette.color;

      const nameEl = document.createElement('span');
      nameEl.className = 'profile-card-name';
      nameEl.textContent = p.name;

      top.appendChild(swatch);
      top.appendChild(nameEl);

      if (isActive) {
        const tag = document.createElement('span');
        tag.className = 'profile-active-tag';
        tag.textContent = 'ACTIVE';
        top.appendChild(tag);
      }

      const stats = document.createElement('div');
      stats.className = 'profile-card-stats';
      stats.textContent =
        p.racesCompleted + ' Races · ' +
        p.wins + ' Wins · ' +
        p.bestWpm + ' WPM · ' +
        p.topSpeed + ' km/h';

      main.appendChild(top);
      main.appendChild(stats);
      card.appendChild(main);

      if (profiles.length > 1) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'profile-delete-btn';
        delBtn.textContent = 'Remove';
        delBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          app.records = Storage.deleteProfile(p.id);
          app.profileCreateMode = false;
          refreshAllProfileViews();
          renderProfileList();
          syncProfileModalForm();
          renderProfileAchievements();
        });
        card.appendChild(delBtn);
      }

      const activate = function () {
        app.records = Storage.selectProfile(p.id);
        app.profileCreateMode = false;
        refreshAllProfileViews();
        renderProfileList();
        syncProfileModalForm();
        renderProfileAchievements();
      };

      card.addEventListener('click', activate);
      card.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          activate();
        }
      });

      list.appendChild(card);
    }
  }

  function renderProfileColorSwatches() {
    const container = app.dom.profileColorSwatches;
    container.innerHTML = '';
    const selectedHex = String(app.profileDraftColor || '#84CC16').toUpperCase();
    let matchedPreset = false;

    for (let i = 0; i < Data.KART_COLORS.length; i++) {
      const item = Data.KART_COLORS[i];
      const isSelected = item.color.toUpperCase() === selectedHex;
      if (isSelected) matchedPreset = true;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch-btn' + (isSelected ? ' is-selected' : '');
      btn.style.backgroundColor = item.color;
      btn.title = item.label;
      btn.setAttribute('aria-label', item.label);
      btn.addEventListener('click', function () {
        app.profileDraftColor = item.color;
        renderProfileColorSwatches();
      });
      container.appendChild(btn);
    }

    const customLabel = document.createElement('label');
    customLabel.className = 'color-custom-label' + (!matchedPreset ? ' is-selected' : '');
    customLabel.title = 'Pick custom hex color';
    if (!matchedPreset) {
      customLabel.style.background = selectedHex;
    }

    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.className = 'color-custom-input';
    colorInput.value = /^#[0-9A-F]{6}$/i.test(selectedHex) ? selectedHex : '#84CC16';
    colorInput.setAttribute('aria-label', 'Custom kart color');
    colorInput.addEventListener('input', function () {
      app.profileDraftColor = colorInput.value.toUpperCase();
      renderProfileColorSwatches();
    });

    customLabel.appendChild(colorInput);
    container.appendChild(customLabel);

    const palette = Data.getKartPalette(app.profileDraftColor);
    app.dom.profileColorName.textContent = palette.id === 'custom' ? palette.color : palette.label;
  }

  function submitProfileForm() {
    const rawName = app.dom.profileNameInput.value.trim();
    const finalName = rawName || 'Apex';
    if (app.profileCreateMode) {
      app.records = Storage.createProfile({
        name: finalName,
        kartColor: app.profileDraftColor
      });
      app.profileCreateMode = false;
    } else {
      app.records = Storage.updateProfile(app.activeProfile.id, {
        name: finalName,
        kartColor: app.profileDraftColor
      });
    }
    refreshAllProfileViews();
    renderProfileList();
    syncProfileModalForm();
  }

  function refreshAllProfileViews() {
    updateTopbarRecords();
    renderStartingGridPreview();
    if (app.dom.profileModal && !app.dom.profileModal.hidden) {
      renderProfileAchievements();
    }
  }

  function createAchievementSvg(iconType) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.1');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    const paths = {
      trophy: ['M6 9H4.5a2.5 2.5 0 0 1 0-5H6', 'M18 9h1.5a2.5 2.5 0 0 0 0-5H18', 'M4 22h16', 'M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22', 'M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22', 'M18 2H6v7a6 6 0 0 0 12 0V2Z'],
      gauge: ['M12 14l4-4', 'M3.34 19a10 10 0 1 1 17.32 0'],
      bolt: ['M13 2L3 14h9l-1 8 10-12h-9l1-8z'],
      flame: ['M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'],
      crown: ['M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14'],
      target: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z', 'M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
      rocket: ['M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z', 'M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z', 'M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0', 'M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5'],
      flag: ['M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z', 'M4 22v-7']
    };

    const list = paths[iconType] || paths.trophy;
    for (let i = 0; i < list.length; i++) {
      const p = document.createElementNS(svgNS, 'path');
      p.setAttribute('d', list[i]);
      svg.appendChild(p);
    }
    return svg;
  }

  function renderProfileAchievements() {
    const grid = app.dom.profileAchievementsGrid;
    if (!grid) return;

    const prof = Storage.getActiveProfile(app.records);
    const defs = Data.ACHIEVEMENTS || [];
    const unlockedMap = prof.achievements || {};
    let unlockedCount = 0;

    grid.innerHTML = '';

    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];
      const isUnlocked = Boolean(unlockedMap[def.id]);
      if (isUnlocked) unlockedCount += 1;

      const rawVal = Number(prof[def.metric]) || 0;
      const clampedVal = Math.min(def.target, rawVal);
      const pct = isUnlocked ? 100 : Math.min(100, Math.round((clampedVal / def.target) * 100));

      const card = document.createElement('div');
      card.className = 'achievement-card tier-' + def.tier + (isUnlocked ? ' is-unlocked' : '');

      const iconBox = document.createElement('div');
      iconBox.className = 'achievement-badge-icon';
      iconBox.appendChild(createAchievementSvg(def.icon));

      const info = document.createElement('div');
      info.className = 'achievement-info';

      const titleRow = document.createElement('div');
      titleRow.className = 'achievement-title-row';

      const titleEl = document.createElement('span');
      titleEl.className = 'achievement-title';
      titleEl.textContent = def.title;

      const statusEl = document.createElement('span');
      statusEl.className = 'achievement-status';
      statusEl.textContent = isUnlocked ? 'Unlocked' : def.tier;

      titleRow.appendChild(titleEl);
      titleRow.appendChild(statusEl);

      const descEl = document.createElement('span');
      descEl.className = 'achievement-desc';
      descEl.textContent = def.description;

      const progRow = document.createElement('div');
      progRow.className = 'achievement-progress-row';

      const progTrack = document.createElement('div');
      progTrack.className = 'achievement-progress-track';
      const progFill = document.createElement('div');
      progFill.className = 'achievement-progress-fill';
      progFill.style.width = pct + '%';
      progTrack.appendChild(progFill);

      const progText = document.createElement('span');
      progText.className = 'achievement-progress-text tabular';
      progText.textContent = clampedVal + ' / ' + def.target + ' ' + def.unit;

      progRow.appendChild(progTrack);
      progRow.appendChild(progText);

      info.appendChild(titleRow);
      info.appendChild(descEl);
      info.appendChild(progRow);

      card.appendChild(iconBox);
      card.appendChild(info);
      grid.appendChild(card);
    }

    if (app.dom.profileAchievementsDriver) {
      app.dom.profileAchievementsDriver.textContent = prof.name;
    }
    if (app.dom.profileWinStreak) {
      app.dom.profileWinStreak.textContent = 'Win Streak: ' + (Number(prof.winStreak) || 0);
    }
    if (app.dom.profileAchievementsCount) {
      app.dom.profileAchievementsCount.textContent = unlockedCount + ' / ' + defs.length + ' Unlocked';
    }
  }

  function renderStartingGridPreview() {
    const diffCfg = Data.DIFFICULTIES[app.config.difficulty];
    const circuitMeters = computeTrackLength(app.config.difficulty, app.config.mode);
    app.dom.gridCircuitMeta.textContent = '~' + circuitMeters + 'm Circuit';

    const list = app.dom.menuGridLineup;
    list.innerHTML = '';

    for (let i = 0; i < diffCfg.ais.length; i++) {
      const ai = diffCfg.ais[i];
      list.appendChild(
        createGridRow('#' + (i + 1), ai.color, ai.name, 'Kart ' + (i + 1), ai.baseWpm + ' WPM', false)
      );
    }

    const prof = app.activeProfile || Storage.getActiveProfile(app.records);
    const palette = Data.getKartPalette(prof.kartColor);
    list.appendChild(
      createGridRow('YOU', palette.color, prof.name, 'Apex Kart', 'Live WPM', true)
    );
  }

  function createGridRow(slotLabel, color, driverName, kartName, paceText, isYou) {
    const row = document.createElement('div');
    row.className = 'grid-driver-row' + (isYou ? ' is-you' : '');

    const lane = document.createElement('span');
    lane.className = 'grid-lane-num';
    lane.textContent = slotLabel;

    const swatch = document.createElement('span');
    swatch.className = 'grid-swatch';
    swatch.style.backgroundColor = color;

    const name = document.createElement('span');
    name.className = 'grid-driver-name';
    name.textContent = driverName;

    const carSpan = document.createElement('span');
    carSpan.className = 'grid-driver-car';
    carSpan.textContent = kartName;
    name.appendChild(carSpan);

    const pace = document.createElement('span');
    pace.className = 'grid-driver-pace';
    pace.textContent = paceText;

    row.appendChild(lane);
    row.appendChild(swatch);
    row.appendChild(name);
    row.appendChild(pace);
    return row;
  }

  function syncMenuControls() {
    const modeButtons = app.dom.modeSelector.querySelectorAll('[data-mode]');
    modeButtons.forEach(function (btn) {
      const active = Number(btn.getAttribute('data-mode')) === app.config.mode;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    const diffButtons = app.dom.difficultySelector.querySelectorAll('[data-difficulty]');
    diffButtons.forEach(function (btn) {
      const active = btn.getAttribute('data-difficulty') === app.config.difficulty;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-checked', active ? 'true' : 'false');
    });

    const diffCfg = Data.DIFFICULTIES[app.config.difficulty];
    app.dom.difficultyPaceHint.textContent = diffCfg.paceHint;

    const themeCfg = Data.TRACK_THEMES[app.config.theme] || Data.TRACK_THEMES.mountain;
    app.dom.themeCycleName.textContent = themeCfg.label;
    app.dom.themeSubtitleHint.textContent = themeCfg.subtitle;
    app.dom.themeSwatch.style.backgroundColor = themeCfg.swatch;
    app.dom.themeSwatch.style.color = themeCfg.swatch;
    const dotEls = app.dom.themeDots.querySelectorAll('[data-theme-dot]');
    dotEls.forEach(function (dot) {
      dot.classList.toggle('is-active', dot.getAttribute('data-theme-dot') === themeCfg.id);
    });
    if (app.menuRenderer) {
      app.menuRenderer.setTheme(themeCfg.id);
    }

    if (app.dom.topicSelect) {
      app.dom.topicSelect.value = app.config.topic;
    }
    if (app.dom.btnEditCustomText) {
      app.dom.btnEditCustomText.hidden = app.config.topic !== 'custom';
    }
    if (app.dom.topicStatusHint) {
      if (app.config.topic === 'custom') {
        const wc = getCustomTextWords(app.config.customText).length;
        app.dom.topicStatusHint.textContent = wc >= 5 ? wc + ' custom words' : 'Needs 5+ words';
      } else if (app.config.topic === 'all') {
        app.dom.topicStatusHint.textContent = 'Mixed passages';
      } else {
        app.dom.topicStatusHint.textContent = getTopicOption(app.config.topic).label + ' pack';
      }
    }

    renderStartingGridPreview();

    const modeLabel = app.config.mode === 30 ? '30s Sprint' : '60s Standard';
    const topicLabel = getTopicOption(app.config.topic).label;
    const weatherLabel = app.config.dynamicWeather ? 'Dynamic Weather On' : 'Clear Skies';
    app.dom.menuSummary.innerHTML =
      '<span><strong>' + modeLabel + '</strong></span>' +
      '<span class="sep" aria-hidden="true">·</span>' +
      '<span>' + diffCfg.label + ' Difficulty</span>' +
      '<span class="sep" aria-hidden="true">·</span>' +
      '<span>' + themeCfg.label + '</span>' +
      '<span class="sep" aria-hidden="true">·</span>' +
      '<span>' + topicLabel + '</span>' +
      '<span class="sep" aria-hidden="true">·</span>' +
      '<span>' + weatherLabel + '</span>';
  }

  function openCustomTextModal() {
    app.dom.customTextInput.value = app.config.customText || '';
    updateCustomTextCount();
    app.dom.customTextModal.hidden = false;
    app.dom.customTextInput.focus();
  }

  function closeCustomTextModal() {
    app.dom.customTextModal.hidden = true;
  }

  function updateCustomTextCount() {
    const words = getCustomTextWords(app.dom.customTextInput.value);
    const ok = words.length >= 5;
    app.dom.customTextCount.textContent = words.length + (words.length === 1 ? ' word' : ' words') + (ok ? ' · Ready' : ' · Min 5 words');
    app.dom.btnSaveCustomText.disabled = !ok;
  }

  function submitCustomTextForm() {
    const text = app.dom.customTextInput.value.trim();
    if (getCustomTextWords(text).length < 5) return;
    app.config.customText = text;
    app.config.topic = 'custom';
    app.records = Storage.savePrefs({ customText: text, topic: 'custom' });
    closeCustomTextModal();
    syncMenuControls();
  }

  function showScreen(targetState) {
    app.phase = targetState;
    app.dom.screenMenu.hidden = targetState !== STATE.MENU;
    app.dom.screenRace.hidden = targetState !== STATE.COUNTDOWN && targetState !== STATE.RACING;
    app.dom.screenResults.hidden = targetState !== STATE.FINISHED;

    if (targetState !== STATE.FINISHED) {
      stopResultsConfetti();
    }

    if (targetState !== STATE.RACING && targetState !== STATE.COUNTDOWN) {
      AudioFX.stopEngine();
      AudioFX.stopNitroLoop();
    }

    if (targetState === STATE.MENU) {
      AudioFX.setMusicMode('menu');
      app.records = Storage.load();
      updateTopbarRecords();
      syncMenuControls();
      startMenuShowcase();
    } else {
      AudioFX.setMusicMode(targetState === STATE.RACING || targetState === STATE.COUNTDOWN ? 'race' : 'menu');
      stopMenuShowcase();
    }
  }

  function stopRaceLoops() {
    if (app.rafId !== null) {
      cancelAnimationFrame(app.rafId);
      app.rafId = null;
    }
    if (app.countdownTimerId !== null) {
      clearInterval(app.countdownTimerId);
      app.countdownTimerId = null;
    }
    if (app.feedbackTimeoutId !== null) {
      clearTimeout(app.feedbackTimeoutId);
      app.feedbackTimeoutId = null;
    }
    AudioFX.stopEngine();
    AudioFX.stopNitroLoop();
    stopResultsConfetti();
  }

  function setGantryLamps(redCount, isGo) {
    for (let i = 0; i < app.dom.gantryLamps.length; i++) {
      const lamp = app.dom.gantryLamps[i];
      lamp.classList.remove('is-red', 'is-go');
      if (isGo) {
        lamp.classList.add('is-go');
      } else if (i < redCount) {
        lamp.classList.add('is-red');
      }
    }
  }

  function startRace(options) {
    closeSettingsPopover();
    AudioFX.unlockAndStartMusic();
    stopRaceLoops();
    stopMenuShowcase();

    const drillList = options && Array.isArray(options.drillWords) ? options.drillWords.filter(Boolean) : [];
    app.isDrill = drillList.length > 0;
    app.drillWords = drillList.slice();
    app.missedWords = [];
    app.missedWordsMap = {};

    const diffCfg = Data.DIFFICULTIES[app.config.difficulty];
    app.trackLength = computeTrackLength(app.config.difficulty, app.config.mode);

    app.raceTime = 0;
    app.timeLeft = app.config.mode;
    app.correctWords = 0;
    app.incorrectWords = 0;
    app.correctChars = 0;
    app.totalTypedChars = 0;
    app.streak = 0;
    app.bestStreak = 0;
    app.nitroCharge = 0;
    app.nitroTimer = 0;
    app.topSpeed = 0;
    app.liveTypingWpm = 0;
    app.recentCompletions = [];
    app.lastWordTime = 0;
    app.lastKeyTime = 0;
    app.ghostSamples = [0];
    app.nextGhostSampleTime = GHOST_SAMPLE_INTERVAL;
    app.slipstreamTarget = null;
    app.slipstreamStrength = 0;
    app.lastSlipstreamCueTime = -10;
    app.lastScreechTime = -10;
    app.lastHornTime = -10;
    app.prevBehindAi = [true, true, true];
    app.revBurstTimer = 0;
    app.boostPads = app.renderer.getBoostPads(app.trackLength);

    // 4 Go-Karts staggered cleanly on the single road
    app.cars = [];
    for (let i = 0; i < diffCfg.ais.length; i++) {
      const ai = diffCfg.ais[i];
      app.cars.push({
        id: 'ai-' + i,
        name: ai.name,
        carName: 'Kart ' + (i + 1),
        isPlayer: false,
        color: ai.color,
        stripe: ai.stripe,
        accent: ai.accent,
        baseWpm: ai.baseWpm,
        variance: ai.variance,
        phaseSeed: Math.random() * Math.PI * 2,
        freqSeed: 0.35 + Math.random() * 0.25,
        distance: 0,
        speed: 0,
        targetSpeed: 0,
        topSpeed: 0,
        roadY: START_ROAD_Y[i],
        targetRoadY: START_ROAD_Y[i],
        homeRoadY: START_ROAD_Y[i] * 0.7,
        tiltAngle: 0,
        wheelRot: 0,
        brakeFlash: 0,
        streak: 0,
        finishTime: null
      });
    }

    const prof = app.activeProfile || Storage.getActiveProfile(app.records);
    const playerPalette = Data.getKartPalette(prof.kartColor);
    app.cars.push({
      id: 'player',
      name: prof.name,
      carName: 'Apex Kart',
      isPlayer: true,
      color: playerPalette.color,
      stripe: playerPalette.stripe,
      accent: playerPalette.accent,
      distance: 0,
      speed: 0,
      targetSpeed: 0,
      topSpeed: 0,
      roadY: START_ROAD_Y[3],
      targetRoadY: START_ROAD_Y[3],
      homeRoadY: 0.2,
      tiltAngle: 0,
      wheelRot: 0,
      brakeFlash: 0,
      nitroTimer: 0,
      streak: 0,
      finishTime: null
    });

    // Personal Best Ghost Kart for this mode + difficulty
    const ghostKey = app.config.mode + '_' + app.config.difficulty;
    const savedGhost = !app.isDrill && prof.ghostRuns ? prof.ghostRuns[ghostKey] : null;
    if (savedGhost && Array.isArray(savedGhost.samples) && savedGhost.samples.length >= 2) {
      app.ghostCar = {
        id: 'pb-ghost',
        name: 'PB Ghost',
        isPlayer: false,
        isGhost: true,
        color: '#38BDF8',
        stripe: '#F8FAFC',
        accent: '#0284C7',
        distance: 0,
        speed: 0,
        roadY: 0,
        tiltAngle: 0,
        wheelRot: 0,
        brakeFlash: 0,
        nitroTimer: 0,
        finishTime: null,
        savedRun: savedGhost
      };
      if (app.dom.miniGhost) {
        app.dom.miniGhost.hidden = false;
        app.dom.miniGhost.style.left = '1%';
        app.dom.miniGhost.title = 'PB Ghost (' + savedGhost.wpm + ' WPM)';
      }
    } else {
      app.ghostCar = null;
      if (app.dom.miniGhost) {
        app.dom.miniGhost.hidden = true;
      }
    }

    app.wordQueue = [];
    app.wordStatuses = [];
    app.wordElements = [];
    app.currentWordIndex = 0;
    app.lastPassageIndex = -1;
    app.dom.typingWords.innerHTML = '';
    app.dom.typingWords.style.transform = 'translateX(0px)';
    app.dom.typingInput.value = '';
    app.dom.typingInput.disabled = true;
    app.dom.typingInputWrap.classList.remove('has-error');
    app.dom.typingDeck.classList.remove('is-nitro-active');
    app.dom.typingFeedback.textContent = '';
    app.dom.typingFeedback.className = 'typing-feedback';
    app.dom.streakMeterFill.style.width = '0%';
    if (app.dom.hudDraftBadge) app.dom.hudDraftBadge.hidden = true;
    updateNitroUi();

    appendMoreWords(80);
    highlightWordElement(0, '');

    const themeCfg = Data.TRACK_THEMES[app.config.theme] || Data.TRACK_THEMES.mountain;
    const initWeather = getTargetWeatherMode(0, false);
    app.weatherState.mode = initWeather;
    app.weatherState.rainWeight = initWeather === 'rain' ? 1 : 0;
    app.weatherState.snowWeight = initWeather === 'snow' ? 1 : 0;

    app.dom.hudModeLabel.textContent = app.config.mode === 30 ? '30s Sprint' : '60s Standard';
    app.dom.hudDifficultyLabel.textContent = diffCfg.label;
    app.dom.hudThemeLabel.textContent = themeCfg.label;
    if (app.dom.hudTopicLabel) {
      app.dom.hudTopicLabel.textContent = app.isDrill ? 'Missed Words Drill' : getTopicOption(app.config.topic).label;
    }
    updateWeatherHudLabel();
    app.dom.trackStage.style.backgroundColor = themeCfg.stageBg;
    app.renderer.setTheme(themeCfg.id);
    showScreen(STATE.COUNTDOWN);

    app.renderer.resize();
    app.renderer.resetVisuals();
    updateStreamScroll();
    updateTopbarRecords();
    updateHud();

    let count = 3;
    app.dom.countdownOverlay.hidden = false;
    app.dom.countdownValue.textContent = '3';
    app.dom.countdownCaption.textContent = app.isDrill ? 'Missed Words Drill · Get ready' : 'Engines armed · Get ready to type';
    setGantryLamps(1, false);
    AudioFX.playCountdownTick(false);

    app.lastFrameTime = performance.now();
    app.rafId = requestAnimationFrame(gameLoop);

    app.countdownTimerId = setInterval(function () {
      count -= 1;
      if (count > 0) {
        app.dom.countdownValue.textContent = String(count);
        app.dom.countdownCaption.textContent = count === 1 ? 'Hands on keyboard' : 'Get ready to type';
        setGantryLamps(4 - count, false);
        AudioFX.playCountdownTick(false);
        if (count === 1) {
          AudioFX.playEngineRev(0.55);
        }
      } else if (count === 0) {
        app.dom.countdownValue.textContent = 'GO!';
        app.dom.countdownCaption.textContent = 'Type now!';
        setGantryLamps(3, true);
        AudioFX.playCountdownTick(true);
        AudioFX.startEngine();
        AudioFX.playEngineRev(1.0);

        clearInterval(app.countdownTimerId);
        app.countdownTimerId = null;

        app.phase = STATE.RACING;
        app.dom.typingInput.disabled = false;
        app.dom.typingInput.focus();
        app.lastWordTime = 0;
        app.lastKeyTime = 0;

        setTimeout(function () {
          if (app.phase === STATE.RACING) {
            app.dom.countdownOverlay.hidden = true;
          }
        }, 420);
      }
    }, 850);
  }

  function pushWordsBatch(words) {
    for (let i = 0; i < words.length; i++) {
      const wordText = words[i];
      const wordIndex = app.wordQueue.length;
      app.wordQueue.push(wordText);
      app.wordStatuses.push('upcoming');

      const span = document.createElement('span');
      span.className = 't-word is-upcoming';
      span.textContent = wordText;
      span.setAttribute('data-index', String(wordIndex));
      app.dom.typingWords.appendChild(span);
      app.wordElements.push(span);
    }
  }

  function getActivePassagePool() {
    if (app.config.topic !== 'all' && app.config.topic !== 'custom') {
      for (let i = 0; i < Data.CATEGORIES.length; i++) {
        if (Data.CATEGORIES[i].id === app.config.topic && Data.CATEGORIES[i].passages.length > 0) {
          return Data.CATEGORIES[i].passages;
        }
      }
    }
    return app.allPassages;
  }

  // Pull words from Drill list, Custom Text, Selected Topic, or Random Pool
  function appendMoreWords(minUpcoming) {
    if (app.isDrill && app.drillWords.length > 0) {
      while (app.wordQueue.length - app.currentWordIndex < minUpcoming) {
        const batch = app.drillWords.slice();
        for (let i = batch.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = batch[i];
          batch[i] = batch[j];
          batch[j] = tmp;
        }
        pushWordsBatch(batch);
      }
      return;
    }

    if (app.config.topic === 'custom') {
      const customWords = getCustomTextWords(app.config.customText);
      if (customWords.length >= 5) {
        while (app.wordQueue.length - app.currentWordIndex < minUpcoming) {
          pushWordsBatch(customWords);
        }
        return;
      }
    }

    const pool = getActivePassagePool();
    if (!pool.length) return;

    while (app.wordQueue.length - app.currentWordIndex < minUpcoming) {
      let idx = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && idx === app.lastPassageIndex) {
        idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
      }
      app.lastPassageIndex = idx;

      const words = pool[idx].trim().split(/\s+/);
      pushWordsBatch(words);
    }
  }

  function highlightWordElement(index, typedValue) {
    const el = app.wordElements[index];
    const target = app.wordQueue[index];
    if (!el || target === undefined) return;

    el.className = 't-word is-active';
    el.innerHTML = '';

    let hasMismatch = false;
    for (let i = 0; i < target.length; i++) {
      const ch = document.createElement('span');
      ch.className = 't-char';
      ch.textContent = target[i];

      if (i < typedValue.length) {
        if (typedValue[i] === target[i]) {
          ch.classList.add('is-match');
        } else {
          ch.classList.add('is-mismatch');
          hasMismatch = true;
        }
      } else if (i === typedValue.length) {
        ch.classList.add('is-caret');
      }
      el.appendChild(ch);
    }

    if (typedValue.length > target.length) {
      hasMismatch = true;
      const extra = document.createElement('span');
      extra.className = 't-char is-mismatch';
      extra.textContent = typedValue.slice(target.length);
      el.appendChild(extra);
    }

    app.dom.typingInputWrap.classList.toggle('has-error', hasMismatch);
  }

  function updateActiveWordHighlight(typedValue) {
    highlightWordElement(app.currentWordIndex, typedValue);
  }

  function submitCurrentWord() {
    const typed = app.dom.typingInput.value.trim();
    if (!typed) {
      app.dom.typingInput.value = '';
      updateActiveWordHighlight('');
      return;
    }

    const idx = app.currentWordIndex;
    const target = app.wordQueue[idx];
    const el = app.wordElements[idx];
    const isCorrect = typed === target;

    app.totalTypedChars += Math.max(typed.length, target.length) + 1;

    if (el) {
      el.textContent = target;
      el.className = isCorrect ? 't-word is-correct' : 't-word is-incorrect';
    }
    app.wordStatuses[idx] = isCorrect ? 'correct' : 'incorrect';

    const player = app.cars[3];

    if (isCorrect) {
      app.correctWords += 1;
      app.correctChars += target.length + 1;
      app.streak += 1;
      if (app.streak > app.bestStreak) {
        app.bestStreak = app.streak;
      }
      player.streak = app.streak;

      const dtWord = Math.max(0.18, Math.min(3.5, app.raceTime - app.lastWordTime));
      app.lastWordTime = app.raceTime;

      const instantWpm = Math.min(180, ((target.length + 1) / 5) / (dtWord / 60));
      app.recentCompletions.push({ time: app.raceTime, chars: target.length + 1 });

      while (
        app.recentCompletions.length > 0 &&
        app.raceTime - app.recentCompletions[0].time > 5.5
      ) {
        app.recentCompletions.shift();
      }

      let windowChars = 0;
      for (let i = 0; i < app.recentCompletions.length; i++) {
        windowChars += app.recentCompletions[i].chars;
      }
      const spanSec =
        app.recentCompletions.length > 1
          ? Math.max(1.2, app.raceTime - app.recentCompletions[0].time)
          : Math.max(1.2, dtWord);
      const rollingWpm = Math.min(175, (windowChars / 5) / (spanSec / 60));

      app.liveTypingWpm = app.liveTypingWpm === 0
        ? instantWpm * 0.85
        : app.liveTypingWpm * 0.45 + rollingWpm * 0.35 + instantWpm * 0.2;

      const acc = getAccuracy();
      const accFactor = 0.78 + 0.22 * (acc / 100);
      const streakBonus = Math.min(app.streak * 2.5, 32);
      const wMod = getWeatherHandlingModifiers();
      const maxSpeedCap = app.nitroTimer > 0 ? 345 : 285;
      const computedTarget = Data.wpmToKmh(app.liveTypingWpm) * accFactor * wMod.accelMult + streakBonus;

      player.targetSpeed = Math.min(
        maxSpeedCap,
        app.nitroTimer > 0 ? Math.max(player.targetSpeed, computedTarget) : computedTarget
      );
      player.speed = Math.min(maxSpeedCap, player.speed + 4.5 + Math.min(app.streak, 6) * 0.7);

      // Build Nitro charge on consecutive accurate, fast words (+35% faster while drafting)
      let nitroJustReady = false;
      if (app.nitroTimer <= 0 && app.nitroCharge < 100) {
        const wasReady = app.nitroCharge >= 100;
        const speedBonus = Math.max(0, Math.min(11, (instantWpm - 36) * 0.26));
        const streakCharge = app.streak >= 3 ? Math.min(10, app.streak * 1.4) : 0;
        const baseCharge = app.streak >= 3 || instantWpm >= 42 ? 12 : 6;
        const draftMult = app.slipstreamTarget ? 1.35 : 1.0;
        app.nitroCharge = Math.min(100, app.nitroCharge + (baseCharge + speedBonus + streakCharge) * draftMult);
        if (!wasReady && app.nitroCharge >= 100) {
          nitroJustReady = true;
        }
      }

      AudioFX.playWordCorrect(app.streak);
      if (instantWpm >= 52 || app.streak >= 3) {
        app.revBurstTimer = 0.28;
      }
      if (app.streak === 3 || (app.streak > 0 && app.streak % 6 === 0)) {
        AudioFX.playEngineRev(0.65);
      }

      if (nitroJustReady) {
        AudioFX.playNitroReady();
        showFeedback('Nitro Ready · Shift', 'nitro');
      } else if (app.nitroTimer > 0) {
        app.renderer.spawnSpeedSparks(player, 0, 4);
        showFeedback('NITRO ACTIVE', 'nitro');
      } else if (app.streak >= 3) {
        app.renderer.spawnSpeedSparks(player, 0, app.streak >= 8 ? 5 : 3);
        showFeedback(app.streak + ' word streak', 'good');
      } else {
        showFeedback('Good', 'good');
      }
    } else {
      app.incorrectWords += 1;
      app.streak = 0;
      player.streak = 0;
      app.lastWordTime = app.raceTime;

      const missedKey = target.toLowerCase();
      if (app.missedWordsMap[missedKey]) {
        app.missedWordsMap[missedKey].count += 1;
      } else {
        const entry = { word: target, count: 1 };
        app.missedWordsMap[missedKey] = entry;
        app.missedWords.push(entry);
      }

      if (app.nitroTimer <= 0) {
        app.nitroCharge = Math.max(0, app.nitroCharge - 25);
      }

      const prevSpeed = player.speed;
      player.speed = Math.max(15, player.speed * 0.85);
      player.targetSpeed = Math.max(25, player.targetSpeed - 22);
      player.brakeFlash = 0.35;

      app.renderer.spawnBrakeSkid(player);
      AudioFX.playWordError();
      if (prevSpeed >= 72 && (app.raceTime - app.lastScreechTime) >= 0.7) {
        AudioFX.playTireScreech(0.75);
        app.lastScreechTime = app.raceTime;
      }
      showFeedback('Typo -Speed', 'bad');
    }

    const streakPct = Math.min(100, (app.streak / 12) * 100);
    app.dom.streakMeterFill.style.width = streakPct + '%';
    updateNitroUi();

    app.currentWordIndex += 1;
    app.dom.typingInput.value = '';
    app.dom.typingInputWrap.classList.remove('has-error');

    appendMoreWords(65);
    highlightWordElement(app.currentWordIndex, '');
    updateStreamScroll();
  }

  function activateNitro() {
    if (app.phase !== STATE.RACING) return;
    if (app.nitroCharge < 100 || app.nitroTimer > 0) return;

    const player = app.cars[3];
    app.nitroCharge = 0;
    app.nitroTimer = NITRO_DURATION;
    player.nitroTimer = NITRO_DURATION;
    player.speed = Math.min(345, Math.max(player.speed + 65, 270));
    player.targetSpeed = Math.min(345, Math.max(player.targetSpeed + 75, 320));

    AudioFX.playNitroBoost();
    AudioFX.startNitroLoop();
    app.renderer.spawnNitroTrail(player, 0.045);
    showFeedback('NITRO BOOST!', 'nitro');
    updateNitroUi();
  }

  function updateNitroUi() {
    if (!app.dom.btnNitro) return;
    const isActive = app.nitroTimer > 0;
    const isReady = !isActive && app.nitroCharge >= 100;

    app.dom.btnNitro.classList.toggle('is-ready', isReady);
    app.dom.btnNitro.classList.toggle('is-active', isActive);
    app.dom.typingDeck.classList.toggle('is-nitro-active', isActive);
    app.dom.trackStage.classList.toggle('is-nitro-active', isActive);
    app.dom.btnNitro.disabled = !isReady || app.phase !== STATE.RACING;

    if (isActive) {
      const pct = Math.max(0, Math.min(100, (app.nitroTimer / NITRO_DURATION) * 100));
      app.dom.nitroFill.style.width = pct.toFixed(1) + '%';
      app.dom.nitroLabel.textContent = 'Nitro ' + app.nitroTimer.toFixed(1) + 's';
    } else if (isReady) {
      app.dom.nitroFill.style.width = '100%';
      app.dom.nitroLabel.textContent = 'Nitro · Shift';
    } else {
      const pct = Math.round(app.nitroCharge);
      app.dom.nitroFill.style.width = pct + '%';
      app.dom.nitroLabel.textContent = 'Nitro ' + pct + '%';
    }
  }

  function showFeedback(text, tone) {
    if (app.feedbackTimeoutId !== null) {
      clearTimeout(app.feedbackTimeoutId);
    }
    const toneClass = tone === 'nitro' ? 'is-nitro' : tone === 'bad' || tone === false ? 'is-bad' : 'is-good';
    app.dom.typingFeedback.textContent = text;
    app.dom.typingFeedback.className = 'typing-feedback ' + toneClass;
    app.feedbackTimeoutId = setTimeout(function () {
      app.dom.typingFeedback.textContent = '';
      app.dom.typingFeedback.className = 'typing-feedback';
    }, 900);
  }

  function updateStreamScroll() {
    const activeEl = app.wordElements[app.currentWordIndex];
    const viewport = app.dom.typingViewport;
    if (!activeEl || !viewport) return;

    const leadContext = Math.min(120, Math.round(viewport.clientWidth * 0.14));
    const scrollX = Math.max(0, activeEl.offsetLeft - leadContext);
    app.dom.typingWords.style.transform = 'translateX(' + -scrollX + 'px)';
  }

  function getCurrentWpm() {
    if (app.raceTime < 0.8) return 0;
    const effectiveMinutes = Math.max(1.5, app.raceTime) / 60;
    return Math.round((app.correctChars / 5) / effectiveMinutes);
  }

  function getAccuracy() {
    const totalWords = app.correctWords + app.incorrectWords;
    if (totalWords === 0) return 100;
    return Math.round((app.correctWords / totalWords) * 100);
  }

  function gameLoop(now) {
    const rawDt = (now - app.lastFrameTime) / 1000;
    app.lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (app.phase === STATE.COUNTDOWN) {
      app.raceTime += dt;
      updateWeatherState(dt, app.raceTime, false);
      app.renderer.render({
        phase: app.phase,
        time: app.raceTime,
        trackLength: app.trackLength,
        cars: app.cars,
        ghostCar: app.ghostCar,
        boostPads: app.boostPads,
        slipstream: null,
        weather: app.weatherState
      });
      app.rafId = requestAnimationFrame(gameLoop);
      return;
    }

    if (app.phase !== STATE.RACING) {
      return;
    }

    app.raceTime += dt;
    app.timeLeft = Math.max(0, app.config.mode - app.raceTime);

    updateWeatherState(dt, app.raceTime, false);
    updatePhysics(dt);
    app.renderer.updateParticles(dt);

    app.renderer.render({
      phase: app.phase,
      time: app.raceTime,
      trackLength: app.trackLength,
      cars: app.cars,
      ghostCar: app.ghostCar,
      boostPads: app.boostPads,
      isNitroActive: app.nitroTimer > 0,
      slipstream: app.slipstreamTarget
        ? { source: app.slipstreamTarget, strength: app.slipstreamStrength }
        : null,
      weather: app.weatherState
    });

    updateHud();

    const player = app.cars[3];
    const anyFinished = app.cars.some(function (c) {
      return c.distance >= app.trackLength;
    });

    if (
      player.distance >= app.trackLength ||
      app.timeLeft <= 0 ||
      (anyFinished && app.cars.every(function (c) { return c.distance >= app.trackLength; }))
    ) {
      finishRace();
      return;
    }

    app.rafId = requestAnimationFrame(gameLoop);
  }

  function sampleGhostRun(ghostCar, raceTime, dt, trackLength) {
    if (!ghostCar || !ghostCar.savedRun) return;
    const run = ghostCar.savedRun;
    const interval = run.sampleInterval || GHOST_SAMPLE_INTERVAL;
    const samples = run.samples;
    if (!samples || samples.length < 2) return;

    const exactIdx = Math.max(0, raceTime / interval);
    const i0 = Math.min(samples.length - 1, Math.floor(exactIdx));
    const i1 = Math.min(samples.length - 1, i0 + 1);
    const frac = exactIdx - i0;
    const prevDist = ghostCar.distance;
    const interpDist = i0 === i1
      ? samples[i0]
      : samples[i0] + (samples[i1] - samples[i0]) * frac;

    ghostCar.distance = Math.min(trackLength, Math.max(0, interpDist));
    ghostCar.speed = dt > 0 ? Math.max(0, ((ghostCar.distance - prevDist) / dt) * 3.6) : 0;
    ghostCar.wheelRot = (ghostCar.wheelRot || 0) + Data.kmhToMps(ghostCar.speed) * dt * 2.2;
    ghostCar.roadY = Math.sin(raceTime * 0.65) * 0.14;
  }

  function updatePhysics(dt) {
    const player = app.cars[3];
    const wMod = getWeatherHandlingModifiers();
    const sprayActive = app.weatherState.rainWeight > 0.25 || app.weatherState.snowWeight > 0.25;
    const sprayMode = app.weatherState.snowWeight > app.weatherState.rainWeight ? 'snow' : 'rain';

    if (app.nitroTimer > 0) {
      app.nitroTimer = Math.max(0, app.nitroTimer - dt);
      player.nitroTimer = app.nitroTimer;
      player.targetSpeed = Math.max(player.targetSpeed, 305);
      if (player.finishTime === null) {
        app.renderer.spawnNitroTrail(player, dt);
      }
      if (app.nitroTimer <= 0) {
        player.nitroTimer = 0;
        AudioFX.stopNitroLoop();
      }
    } else {
      player.nitroTimer = 0;
      if (AudioFX.nitroLoopActive) {
        AudioFX.stopNitroLoop();
      }
    }

    // Detect Slipstream / Drafting behind an AI kart ahead
    const wasDrafting = Boolean(app.slipstreamTarget);
    let draftTarget = null;
    let draftDist = 999;
    if (player.finishTime === null && player.speed >= 45) {
      for (let i = 0; i < 3; i++) {
        const ai = app.cars[i];
        const dx = ai.distance - player.distance;
        const dy = Math.abs(ai.roadY - player.roadY);
        if (dx >= 1.8 && dx <= 16.0 && dy <= 0.62 && dx < draftDist) {
          draftDist = dx;
          draftTarget = ai;
        }
      }
    }
    app.slipstreamTarget = draftTarget;
    app.slipstreamStrength = draftTarget
      ? Math.max(0.25, Math.min(1, 1 - (draftDist - 1.8) / 14.2))
      : 0;
    if (draftTarget && !wasDrafting && app.raceTime - app.lastSlipstreamCueTime > 2.5) {
      AudioFX.playSlipstreamEnter();
      app.lastSlipstreamCueTime = app.raceTime;
    }

    const idleTime = app.raceTime - app.lastKeyTime;
    if (idleTime > 1.1 && app.nitroTimer <= 0) {
      player.targetSpeed *= Math.exp(-1.15 * wMod.coastDrag * dt);
      if (player.targetSpeed < 2) player.targetSpeed = 0;
    }

    if (player.brakeFlash > 0) {
      player.brakeFlash = Math.max(0, player.brakeFlash - dt);
    }

    const draftBonusKmh = draftTarget ? 14 * app.slipstreamStrength : 0;
    const effectiveMaxCap = app.nitroTimer > 0 ? 345 : draftTarget ? 298 : 285;
    const effectiveTargetSpeed = Math.min(effectiveMaxCap, player.targetSpeed + draftBonusKmh);

    const baseResponse = effectiveTargetSpeed > player.speed ? 2.6 : 1.75;
    const draftResponseMult = draftTarget ? 1.18 : 1.0;
    const playerResponse = app.nitroTimer > 0
      ? 4.6
      : baseResponse * wMod.responseMult * draftResponseMult;
    player.speed += (effectiveTargetSpeed - player.speed) * (1 - Math.exp(-playerResponse * dt));

    if (player.speed > app.topSpeed) {
      app.topSpeed = player.speed;
    }

    if (player.finishTime === null) {
      player.distance += Data.kmhToMps(player.speed) * dt;
      if (player.distance >= app.trackLength) {
        player.distance = app.trackLength;
        player.finishTime = app.raceTime;
      }
    }
    player.wheelRot = (player.wheelRot || 0) + Data.kmhToMps(player.speed) * dt * 2.2;
    if (sprayActive && player.finishTime === null) {
      app.renderer.spawnWeatherSpray(player, sprayMode, dt);
    }

    // Track Boost Pads crossing check
    if (player.finishTime === null && Array.isArray(app.boostPads)) {
      for (let p = 0; p < app.boostPads.length; p++) {
        const pad = app.boostPads[p];
        if (pad.triggered) continue;
        if (player.distance >= pad.x - 1.5 && player.distance <= pad.x + 2.5) {
          pad.triggered = true;
          const cleanTyping = app.streak >= 1 && (app.raceTime - app.lastWordTime) <= 2.4;
          if (cleanTyping) {
            player.speed = Math.min(345, player.speed + 35);
            player.targetSpeed = Math.min(345, Math.max(player.targetSpeed + 28, 250));
            if (app.nitroTimer <= 0 && app.nitroCharge < 100) {
              const wasReady = app.nitroCharge >= 100;
              app.nitroCharge = Math.min(100, app.nitroCharge + 12);
              if (!wasReady && app.nitroCharge >= 100) {
                AudioFX.playNitroReady();
              }
            }
            app.renderer.spawnSpeedSparks(player, 0, 8);
            AudioFX.playTurboPad();
            showFeedback('TURBO PAD +SPEED', 'nitro');
          }
        }
      }
    }

    // Record PB Ghost telemetry every 0.5s & advance saved Ghost Kart
    if (app.raceTime >= app.nextGhostSampleTime) {
      app.ghostSamples.push(player.distance);
      app.nextGhostSampleTime += GHOST_SAMPLE_INTERVAL;
    }
    if (app.ghostCar) {
      sampleGhostRun(app.ghostCar, app.raceTime, dt, app.trackLength);
    }

    for (let i = 0; i < 3; i++) {
      const ai = app.cars[i];
      if (ai.finishTime !== null) {
        ai.speed *= Math.exp(-1.5 * dt);
        ai.distance += Data.kmhToMps(ai.speed) * dt;
        ai.wheelRot = (ai.wheelRot || 0) + Data.kmhToMps(ai.speed) * dt * 2.2;
        continue;
      }

      const launchFactor = Math.min(1, app.raceTime / 1.8);
      const wave =
        Math.sin(app.raceTime * ai.freqSeed + ai.phaseSeed) * 0.65 +
        Math.sin(app.raceTime * (ai.freqSeed * 1.9) + ai.phaseSeed * 2) * 0.35;
      const effectiveWpm = Math.max(10, ai.baseWpm + wave * ai.variance);

      ai.targetSpeed = Data.wpmToKmh(effectiveWpm) * launchFactor * wMod.aiPaceMult;
      ai.speed += (ai.targetSpeed - ai.speed) * (1 - Math.exp(-2.4 * wMod.responseMult * dt));

      if (ai.speed > ai.topSpeed) {
        ai.topSpeed = ai.speed;
      }

      ai.distance += Data.kmhToMps(ai.speed) * dt;
      ai.wheelRot = (ai.wheelRot || 0) + Data.kmhToMps(ai.speed) * dt * 2.2;
      if (sprayActive) {
        app.renderer.spawnWeatherSpray(ai, sprayMode, dt);
      }
      if (ai.distance >= app.trackLength) {
        ai.finishTime = app.raceTime;
      }
    }

    // Dynamic single-road overtaking & lateral avoidance across all 4 karts
    updateOvertaking(app.cars, dt, wMod, app.raceTime);

    // Update continuous engine pitch & throttle revs
    if (app.revBurstTimer > 0) {
      app.revBurstTimer = Math.max(0, app.revBurstTimer - dt);
    }
    AudioFX.updateEngine(player.speed, app.nitroTimer > 0, app.revBurstTimer > 0);

    // Tire screeching during sharp turns / lane weaves / wet or snow drift
    const steerDelta = Math.abs(player.targetRoadY - player.roadY);
    const tiltMag = Math.abs(player.tiltAngle || 0);
    if (
      player.finishTime === null &&
      player.speed >= 58 &&
      (steerDelta > 0.22 || tiltMag > 0.145) &&
      (app.raceTime - app.lastScreechTime) >= 0.85
    ) {
      const screechIntensity = Math.min(1, 0.52 + Math.max(steerDelta, tiltMag * 1.4));
      AudioFX.playTireScreech(screechIntensity);
      app.lastScreechTime = app.raceTime;
    }

    // Overtaking horn cue when the player passes an AI rival
    if (player.finishTime === null) {
      for (let i = 0; i < 3; i++) {
        const ai = app.cars[i];
        const isAheadNow = player.distance > ai.distance + 0.6;
        const wasBehind = app.prevBehindAi[i];
        if (wasBehind && isAheadNow && app.raceTime > 1.2 && (app.raceTime - app.lastHornTime) >= 1.6) {
          AudioFX.playHorn();
          app.lastHornTime = app.raceTime;
        }
        if (isAheadNow) {
          app.prevBehindAi[i] = false;
        } else if (player.distance < ai.distance - 0.3) {
          app.prevBehindAi[i] = true;
        }
      }
    }
  }

  function getStandings() {
    return app.cars.slice().sort(function (a, b) {
      if (a.finishTime !== null && b.finishTime !== null) {
        return a.finishTime - b.finishTime;
      }
      if (a.finishTime !== null) return -1;
      if (b.finishTime !== null) return 1;
      return b.distance - a.distance;
    });
  }

  function updateHud() {
    const player = app.cars[3];
    const standings = getStandings();
    const posIndex = standings.indexOf(player);
    const pos = posIndex >= 0 ? posIndex + 1 : 1;

    app.dom.hudTimer.textContent = app.timeLeft.toFixed(1) + 's';
    app.dom.hudTimerBox.classList.toggle('is-low', app.timeLeft <= 10 && app.timeLeft > 4);
    app.dom.hudTimerBox.classList.toggle('is-critical', app.timeLeft <= 4);

    app.dom.hudPosition.textContent = ORDINALS[pos - 1] + ' / 4';

    const progressPct = Math.min(100, Math.round((player.distance / app.trackLength) * 100));
    app.dom.hudProgress.textContent = progressPct + '%';

    const speedRounded = Math.round(player.speed);
    app.dom.hudSpeed.textContent = String(speedRounded);

    const speedRatio = Math.min(1, Math.max(0, player.speed / 330));
    app.dom.speedoArc.style.strokeDashoffset = (SPEEDO_ARC_LEN * (1 - speedRatio)).toFixed(1);
    app.dom.speedoArc.classList.toggle('is-nitro', app.nitroTimer > 0);
    updateNitroUi();

    app.dom.hudWpm.textContent = String(getCurrentWpm());
    app.dom.hudAccuracy.textContent = getAccuracy() + '%';
    app.dom.hudCorrect.textContent = String(app.correctWords);
    app.dom.hudIncorrect.textContent = String(app.incorrectWords);
    app.dom.hudStreak.textContent = String(app.streak);
    if (app.dom.hudDraftBadge) {
      app.dom.hudDraftBadge.hidden = !app.slipstreamTarget;
    }
    updateWeatherHudLabel();

    for (let i = 0; i < 4; i++) {
      const pct = Math.min(99, Math.max(1, (app.cars[i].distance / app.trackLength) * 100));
      app.dom.miniCars[i].style.left = pct.toFixed(2) + '%';
    }
    if (app.ghostCar && app.dom.miniGhost) {
      const gPct = Math.min(99, Math.max(1, (app.ghostCar.distance / app.trackLength) * 100));
      app.dom.miniGhost.style.left = gPct.toFixed(2) + '%';
    }
  }

  function finishRace() {
    stopRaceLoops();
    app.dom.typingInput.disabled = true;
    app.nitroTimer = 0;
    app.slipstreamTarget = null;
    if (app.dom.hudDraftBadge) app.dom.hudDraftBadge.hidden = true;
    if (app.cars[3]) app.cars[3].nitroTimer = 0;
    updateNitroUi();

    const player = app.cars[3];
    const standings = getStandings();
    const position = standings.indexOf(player) + 1;
    const isVictory = position === 1;

    const avgWpm = getCurrentWpm();
    const accuracy = getAccuracy();
    const topSpeedRounded = Math.round(app.topSpeed);
    const durationUsed = player.finishTime !== null ? player.finishTime : app.config.mode;
    app.ghostSamples.push(player.distance);

    const diffCfg = Data.DIFFICULTIES[app.config.difficulty];
    const modeLabel = app.config.mode === 30 ? '30s Sprint' : '60s Standard';

    const saved = Storage.recordRaceResult({
      position: position,
      avgWpm: avgWpm,
      accuracy: accuracy,
      correctWords: app.correctWords,
      topSpeed: topSpeedRounded,
      categoryId: app.isDrill ? 'drill' : app.config.topic,
      ghostKey: app.config.mode + '_' + app.config.difficulty,
      ghostSamples: app.ghostSamples,
      ghostSampleInterval: GHOST_SAMPLE_INTERVAL,
      durationUsed: durationUsed,
      isDrill: app.isDrill
    });
    app.records = saved.records;
    updateTopbarRecords();

    AudioFX.playFinish(isVictory);

    app.dom.resultsKicker.textContent = app.isDrill
      ? 'Missed Words Drill · Classification'
      : isVictory
        ? 'Victory · Race Classification'
        : 'Race Classification';
    app.dom.resultsPbTag.hidden = !saved.isNewBestWpm && !saved.isNewGhost;
    if (saved.isNewBestWpm) {
      app.dom.resultsPbTag.textContent = 'New Personal Best';
    } else if (saved.isNewGhost) {
      app.dom.resultsPbTag.textContent = 'New PB Ghost Saved';
    }

    app.dom.resultsTitle.textContent = isVictory
      ? 'Victory — 1st Place'
      : 'Defeat — Finished ' + ORDINALS[position - 1];
    app.dom.resultsTitle.classList.toggle('is-victory', isVictory);

    const themeCfg = Data.TRACK_THEMES[app.config.theme] || Data.TRACK_THEMES.mountain;
    const topicTag = app.isDrill ? ' · Missed Words Drill' : ' · ' + getTopicOption(app.config.topic).label;
    const weatherTag = app.config.dynamicWeather ? ' · Dynamic Weather' : '';
    app.dom.resultsSubtitle.textContent =
      'Finished ' + ORDINALS[position - 1] + ' out of 4 · ' + modeLabel + ' (' + diffCfg.label + ') · ' + themeCfg.label + topicTag + weatherTag;

    if (app.dom.resultsAchievementsBanner) {
      const unlocked = saved.newlyUnlocked || [];
      app.dom.resultsAchievementsBanner.innerHTML = '';
      if (unlocked.length > 0) {
        for (let u = 0; u < unlocked.length; u++) {
          const badge = unlocked[u];
          const chip = document.createElement('span');
          chip.className = 'results-badge-chip';
          chip.appendChild(createAchievementSvg(badge.icon));
          const txt = document.createElement('span');
          txt.textContent = 'Badge Unlocked: ' + badge.title;
          chip.appendChild(txt);
          app.dom.resultsAchievementsBanner.appendChild(chip);
        }
        app.dom.resultsAchievementsBanner.hidden = false;
      } else {
        app.dom.resultsAchievementsBanner.hidden = true;
      }
    }

    app.dom.resPosition.textContent = ORDINALS[position - 1] + ' / 4';
    app.dom.resWpm.textContent = String(avgWpm);
    app.dom.resAccuracy.textContent = accuracy + '%';
    app.dom.resTopSpeed.textContent = topSpeedRounded + ' km/h';
    app.dom.resCorrect.textContent = String(app.correctWords);
    app.dom.resIncorrect.textContent = String(app.incorrectWords);
    app.dom.resDuration.textContent = durationUsed.toFixed(1) + 's';
    app.dom.resStreak.textContent = String(app.bestStreak);

    app.dom.resStandings.innerHTML = '';
    for (let i = 0; i < standings.length; i++) {
      const car = standings[i];
      const row = document.createElement('div');
      row.className = 'standing-row' + (car.isPlayer ? ' is-player' : '');

      const posEl = document.createElement('span');
      posEl.className = 'standing-pos';
      posEl.textContent = ORDINALS[i];

      const driverEl = document.createElement('div');
      driverEl.className = 'standing-driver';

      const swatch = document.createElement('span');
      swatch.className = 'driver-swatch';
      swatch.style.backgroundColor = car.color;

      const nameSpan = document.createElement('span');
      nameSpan.textContent = car.isPlayer ? car.name + ' (You)' : car.name;

      const carSpan = document.createElement('span');
      carSpan.className = 'standing-car';
      carSpan.textContent = car.carName;

      driverEl.appendChild(swatch);
      driverEl.appendChild(nameSpan);
      driverEl.appendChild(carSpan);

      const paceEl = document.createElement('span');
      paceEl.className = 'standing-num standing-pace';
      paceEl.textContent = (car.isPlayer ? avgWpm : car.baseWpm) + ' WPM';

      const speedEl = document.createElement('span');
      speedEl.className = 'standing-num standing-speed';
      speedEl.textContent = Math.round(car.topSpeed) + ' km/h';

      const progEl = document.createElement('span');
      progEl.className = 'standing-num standing-progress';
      if (car.finishTime !== null) {
        progEl.textContent = car.finishTime.toFixed(1) + 's';
      } else {
        const pct = Math.min(100, Math.round((car.distance / app.trackLength) * 100));
        progEl.textContent = pct + '%';
      }

      row.appendChild(posEl);
      row.appendChild(driverEl);
      row.appendChild(paceEl);
      row.appendChild(speedEl);
      row.appendChild(progEl);
      app.dom.resStandings.appendChild(row);
    }

    if (app.dom.resultsMissedSection && app.dom.resultsMissedList && app.dom.btnPracticeMissed) {
      app.dom.resultsMissedList.innerHTML = '';
      if (app.missedWords.length > 0) {
        const maxShow = Math.min(8, app.missedWords.length);
        for (let m = 0; m < maxShow; m++) {
          const item = app.missedWords[m];
          const chip = document.createElement('span');
          chip.className = 'missed-word-chip';
          chip.textContent = item.word;
          if (item.count > 1) {
            const cnt = document.createElement('span');
            cnt.className = 'missed-word-count';
            cnt.textContent = '×' + item.count;
            chip.appendChild(cnt);
          }
          app.dom.resultsMissedList.appendChild(chip);
        }
        if (app.dom.resultsMissedHint) {
          app.dom.resultsMissedHint.textContent = app.missedWords.length + ' unique ' + (app.missedWords.length === 1 ? 'word' : 'words') + ' missed';
        }
        app.dom.resultsMissedSection.hidden = false;
        app.dom.btnPracticeMissed.hidden = false;
      } else {
        app.dom.resultsMissedSection.hidden = true;
        app.dom.btnPracticeMissed.hidden = true;
      }
    }

    showScreen(STATE.FINISHED);
    if (isVictory) {
      startResultsConfetti();
    } else {
      stopResultsConfetti();
    }
  }

  function resizeConfettiCanvas() {
    const canvas = app.dom.resultsConfettiCanvas;
    if (!canvas) return { w: 0, h: 0, dpr: 1 };
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    return { w: w, h: h, dpr: dpr };
  }

  function stopResultsConfetti() {
    if (app.confettiRafId !== null) {
      cancelAnimationFrame(app.confettiRafId);
      app.confettiRafId = null;
    }
    app.confettiParticles = [];
    const canvas = app.dom.resultsConfettiCanvas;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
  }

  function startResultsConfetti() {
    stopResultsConfetti();
    const canvas = app.dom.resultsConfettiCanvas;
    if (!canvas) return;

    const dims = resizeConfettiCanvas();
    const w = dims.w;
    const h = dims.h;
    if (w <= 0 || h <= 0) return;

    const reducedMotion = Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
    if (reducedMotion) return;

    const profColor = app.activeProfile && app.activeProfile.kartColor
      ? Data.getKartPalette(app.activeProfile.kartColor).color
      : '#A3E635';
    const colors = [profColor, '#A3E635', '#38BDF8', '#FACC15', '#F97316', '#EC4899', '#F8FAFC'];
    const particles = [];

    // Dual side cannons + top shower burst
    const count = 135;
    for (let i = 0; i < count; i++) {
      const mode = i % 3;
      let x;
      let y;
      let vx;
      let vy;

      if (mode === 0) {
        // Left podium cannon
        x = w * (0.04 + Math.random() * 0.1);
        y = h * (0.55 + Math.random() * 0.25);
        const angle = -Math.PI * (0.22 + Math.random() * 0.22);
        const speed = 520 + Math.random() * 440;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
      } else if (mode === 1) {
        // Right podium cannon
        x = w * (0.86 + Math.random() * 0.1);
        y = h * (0.55 + Math.random() * 0.25);
        const angle = -Math.PI * (0.56 + Math.random() * 0.22);
        const speed = 520 + Math.random() * 440;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
      } else {
        // Upper celebration rain
        x = w * (0.1 + Math.random() * 0.8);
        y = -15 - Math.random() * 140;
        vx = (Math.random() - 0.5) * 160;
        vy = 110 + Math.random() * 210;
      }

      const shape = i % 5 === 0 ? 'circle' : 'ribbon';
      particles.push({
        x: x,
        y: y,
        vx: vx,
        vy: vy,
        w: shape === 'circle' ? 4 + Math.random() * 3.5 : 7 + Math.random() * 6,
        h: shape === 'circle' ? 4 + Math.random() * 3.5 : 4 + Math.random() * 4,
        shape: shape,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 10,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: 3 + Math.random() * 5,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 2 + Math.random() * 2.5,
        life: 3.4 + Math.random() * 1.4,
        age: 0
      });
    }

    app.confettiParticles = particles;
    app.confettiElapsed = 0;
    app.confettiLastTime = performance.now();
    app.confettiRafId = requestAnimationFrame(confettiLoop);
  }

  function confettiLoop(now) {
    if (app.phase !== STATE.FINISHED || !app.dom.resultsConfettiCanvas) {
      stopResultsConfetti();
      return;
    }

    const rawDt = (now - app.confettiLastTime) / 1000;
    app.confettiLastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    app.confettiElapsed += dt;

    const canvas = app.dom.resultsConfettiCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      stopResultsConfetti();
      return;
    }

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const gravity = 430;
    const drag = Math.exp(-1.55 * dt);
    const particles = app.confettiParticles;

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life || p.y > h + 40) {
        particles.splice(i, 1);
        continue;
      }

      p.vx *= drag;
      p.vy = p.vy * drag + gravity * dt;
      const swayX = Math.sin(app.confettiElapsed * p.swayFreq + p.swayPhase) * 42;
      p.x += (p.vx + swayX) * dt;
      p.y += p.vy * dt;
      p.rot += p.rotSpeed * dt;
      p.tilt += p.tiltSpeed * dt;

      const fadeWindow = 0.9;
      const alpha = p.age > p.life - fadeWindow
        ? Math.max(0, (p.life - p.age) / fadeWindow)
        : 0.94;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const flipScale = Math.cos(p.tilt);
        ctx.scale(1, Math.abs(flipScale) < 0.2 ? 0.2 : flipScale);
        ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      app.confettiRafId = requestAnimationFrame(confettiLoop);
    } else {
      stopResultsConfetti();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
