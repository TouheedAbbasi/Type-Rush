(function (global) {
  'use strict';

  const STORAGE_KEY = 'typerush_records_v1';

  const DEFAULT_PREFS = {
    mode: 30,
    difficulty: 'medium',
    theme: 'mountain',
    dynamicWeather: false,
    topic: 'all',
    customText: '',
    category: 'football',
    soundEnabled: true,
    musicVolume: 0.45,
    sfxVolume: 0.8
  };

  function sanitizeGhostRuns(rawMap) {
    const clean = {};
    if (!rawMap || typeof rawMap !== 'object') return clean;
    const keys = Object.keys(rawMap);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const entry = rawMap[k];
      if (!entry || typeof entry !== 'object' || !Array.isArray(entry.samples) || entry.samples.length < 2) {
        continue;
      }
      clean[k] = {
        wpm: Number(entry.wpm) || 0,
        duration: Number(entry.duration) || 30,
        sampleInterval: Number(entry.sampleInterval) || 0.5,
        samples: entry.samples.map(function (v) { return Math.max(0, Number(v) || 0); })
      };
    }
    return clean;
  }

  function makeProfile(overrides) {
    const src = overrides || {};
    const cleanName = sanitizeName(src.name);
    const cleanColor = sanitizeColor(src.kartColor);
    return {
      id: typeof src.id === 'string' && src.id.trim() ? src.id.trim() : 'drv-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
      name: cleanName,
      kartColor: cleanColor,
      bestWpm: Number(src.bestWpm) || 0,
      topSpeed: Number(src.topSpeed) || 0,
      racesCompleted: Number(src.racesCompleted) || 0,
      wins: Number(src.wins) || 0,
      winStreak: Number(src.winStreak) || 0,
      bestWinStreak: Number(src.bestWinStreak) || 0,
      perfectRaces: Number(src.perfectRaces) || 0,
      achievements: src.achievements && typeof src.achievements === 'object'
        ? Object.assign({}, src.achievements)
        : {},
      ghostRuns: sanitizeGhostRuns(src.ghostRuns),
      categoryBestWpm: src.categoryBestWpm && typeof src.categoryBestWpm === 'object'
        ? Object.assign({}, src.categoryBestWpm)
        : {},
      createdAt: Number(src.createdAt) || Date.now()
    };
  }

  function evaluateAchievements(profile) {
    const defs = global.TypeRushData && Array.isArray(global.TypeRushData.ACHIEVEMENTS)
      ? global.TypeRushData.ACHIEVEMENTS
      : [];
    if (!profile.achievements || typeof profile.achievements !== 'object') {
      profile.achievements = {};
    }
    const newlyUnlocked = [];
    for (let i = 0; i < defs.length; i++) {
      const def = defs[i];
      const currentVal = Number(profile[def.metric]) || 0;
      if (currentVal >= def.target && !profile.achievements[def.id]) {
        profile.achievements[def.id] = Date.now();
        newlyUnlocked.push(def);
      }
    }
    return newlyUnlocked;
  }

  function sanitizeName(name) {
    const trimmed = String(name || '').trim().slice(0, 16);
    return trimmed || 'Apex';
  }

  function sanitizeColor(hex) {
    const val = String(hex || '').trim().toUpperCase();
    return /^#[0-9A-F]{6}$/.test(val) ? val : '#84CC16';
  }

  function createDefaultStore() {
    const starter = makeProfile({
      id: 'driver-1',
      name: 'Apex',
      kartColor: '#84CC16'
    });
    return {
      activeProfileId: starter.id,
      profiles: [starter],
      prefs: Object.assign({}, DEFAULT_PREFS)
    };
  }

  function normalizeStore(parsed) {
    if (!parsed || typeof parsed !== 'object') {
      return createDefaultStore();
    }

    let profiles = [];
    if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
      profiles = parsed.profiles.map(makeProfile);
    } else {
      // Migrate legacy single-driver records seamlessly
      profiles = [
        makeProfile({
          id: 'driver-1',
          name: 'Apex',
          kartColor: '#84CC16',
          bestWpm: parsed.bestWpm,
          topSpeed: parsed.topSpeed,
          racesCompleted: parsed.racesCompleted,
          wins: parsed.wins,
          categoryBestWpm: parsed.categoryBestWpm
        })
      ];
    }

    for (let i = 0; i < profiles.length; i++) {
      evaluateAchievements(profiles[i]);
    }

    const hasActive = profiles.some(function (p) { return p.id === parsed.activeProfileId; });
    const activeProfileId = hasActive ? parsed.activeProfileId : profiles[0].id;

    return {
      activeProfileId: activeProfileId,
      profiles: profiles,
      prefs: Object.assign({}, DEFAULT_PREFS, parsed.prefs || {})
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultStore();
      return normalizeStore(JSON.parse(raw));
    } catch (_err) {
      return createDefaultStore();
    }
  }

  function save(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_err) {
      // Ignore storage quota / privacy mode errors cleanly
    }
  }

  function getActiveProfile(storeArg) {
    const store = storeArg || load();
    for (let i = 0; i < store.profiles.length; i++) {
      if (store.profiles[i].id === store.activeProfileId) {
        return store.profiles[i];
      }
    }
    return store.profiles[0];
  }

  function selectProfile(profileId) {
    const store = load();
    const exists = store.profiles.some(function (p) { return p.id === profileId; });
    if (exists) {
      store.activeProfileId = profileId;
      save(store);
    }
    return store;
  }

  function createProfile(details) {
    const store = load();
    const profile = makeProfile({
      name: details && details.name,
      kartColor: details && details.kartColor
    });
    store.profiles.push(profile);
    store.activeProfileId = profile.id;
    save(store);
    return store;
  }

  function updateProfile(profileId, details) {
    const store = load();
    for (let i = 0; i < store.profiles.length; i++) {
      if (store.profiles[i].id === profileId) {
        if (details && details.name !== undefined) {
          store.profiles[i].name = sanitizeName(details.name);
        }
        if (details && details.kartColor !== undefined) {
          store.profiles[i].kartColor = sanitizeColor(details.kartColor);
        }
        break;
      }
    }
    save(store);
    return store;
  }

  function deleteProfile(profileId) {
    const store = load();
    if (store.profiles.length <= 1) {
      return store;
    }
    store.profiles = store.profiles.filter(function (p) {
      return p.id !== profileId;
    });
    if (!store.profiles.some(function (p) { return p.id === store.activeProfileId; })) {
      store.activeProfileId = store.profiles[0].id;
    }
    save(store);
    return store;
  }

  function savePrefs(prefsPatch) {
    const store = load();
    store.prefs = Object.assign({}, store.prefs, prefsPatch);
    save(store);
    return store;
  }

  function recordRaceResult(result) {
    const store = load();
    const profile = getActiveProfile(store);
    const isNewBestWpm = result.avgWpm > profile.bestWpm;

    profile.racesCompleted += 1;
    if (result.position === 1) {
      profile.wins += 1;
      profile.winStreak = (Number(profile.winStreak) || 0) + 1;
      if (profile.winStreak > (Number(profile.bestWinStreak) || 0)) {
        profile.bestWinStreak = profile.winStreak;
      }
    } else {
      profile.winStreak = 0;
    }

    if (result.accuracy === 100 && (Number(result.correctWords) || 0) >= 10) {
      profile.perfectRaces = (Number(profile.perfectRaces) || 0) + 1;
    }

    if (result.avgWpm > profile.bestWpm) {
      profile.bestWpm = result.avgWpm;
    }
    if (result.topSpeed > profile.topSpeed) {
      profile.topSpeed = result.topSpeed;
    }

    const prevCatBest = Number(profile.categoryBestWpm[result.categoryId]) || 0;
    if (result.avgWpm > prevCatBest) {
      profile.categoryBestWpm[result.categoryId] = result.avgWpm;
    }

    let isNewGhost = false;
    if (
      !result.isDrill &&
      result.ghostKey &&
      Array.isArray(result.ghostSamples) &&
      result.ghostSamples.length >= 2 &&
      (Number(result.correctWords) || 0) >= 3
    ) {
      if (!profile.ghostRuns || typeof profile.ghostRuns !== 'object') {
        profile.ghostRuns = {};
      }
      const prevGhost = profile.ghostRuns[result.ghostKey];
      const dur = Number(result.durationUsed) || 30;
      const shouldSave =
        !prevGhost ||
        result.avgWpm > prevGhost.wpm ||
        (result.avgWpm === prevGhost.wpm && dur < prevGhost.duration);
      if (shouldSave) {
        profile.ghostRuns[result.ghostKey] = {
          wpm: result.avgWpm,
          duration: Math.round(dur * 10) / 10,
          sampleInterval: Number(result.ghostSampleInterval) || 0.5,
          samples: result.ghostSamples.map(function (v) { return Math.round(v * 100) / 100; })
        };
        isNewGhost = true;
      }
    }

    const newlyUnlocked = evaluateAchievements(profile);

    save(store);
    return {
      records: store,
      activeProfile: profile,
      isNewBestWpm: isNewBestWpm,
      isNewGhost: isNewGhost,
      newlyUnlocked: newlyUnlocked
    };
  }

  global.TypeRushStorage = {
    load: load,
    getActiveProfile: getActiveProfile,
    selectProfile: selectProfile,
    createProfile: createProfile,
    updateProfile: updateProfile,
    deleteProfile: deleteProfile,
    savePrefs: savePrefs,
    recordRaceResult: recordRaceResult
  };
})(window);
