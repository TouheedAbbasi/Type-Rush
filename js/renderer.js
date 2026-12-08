(function (global) {
  'use strict';

  const THEME_PALETTES = {
    mountain: {
      id: 'mountain',
      skyStops: ['#091122', '#14294A', '#23456E', '#315D85'],
      showStars: true,
      sunColor: '#FEF08A',
      sunGlowInner: 'rgba(254, 240, 138, 0.45)',
      sunGlowOuter: 'rgba(163, 230, 53, 0.1)',
      sunRadius: 19,
      cloudColor: 'rgba(241, 245, 249, 0.16)',
      hazeColor: 'rgba(49, 93, 133, 0.22)',
      waterStops: ['#38BDF8', '#0284C7', '#082F49'],
      waterFoam: 'rgba(224, 242, 254, 0.72)',
      waterRipple: 'rgba(224, 242, 254, 0.5)',
      earthStops: ['#6B442D', '#4A2D1E', '#321E14', '#1E110B'],
      stoneColor: 'rgba(255, 255, 255, 0.06)',
      crustBase: '#15803D',
      crustTop: '#4ADE80',
      roadDark: '#2B3340',
      roadDeck: '#3B4556',
      curbA: '#EF4444',
      curbB: '#F8FAFC',
      centerLine: 'rgba(250, 204, 21, 0.78)',
      bridgePier: '#475569',
      bridgeArch: '#EF4444',
      bridgeCable: 'rgba(226, 232, 240, 0.6)',
      bridgeLamp: '#FEF08A',
      bridgeRim: '#92400E'
    },
    cyber: {
      id: 'cyber',
      skyStops: ['#060714', '#110E2E', '#241447', '#3B185F'],
      showStars: true,
      sunColor: '#EC4899',
      sunGlowInner: 'rgba(236, 72, 153, 0.5)',
      sunGlowOuter: 'rgba(56, 189, 248, 0.15)',
      sunRadius: 24,
      cloudColor: 'rgba(168, 85, 247, 0.14)',
      hazeColor: 'rgba(236, 72, 153, 0.18)',
      waterStops: ['#22D3EE', '#0E7490', '#061B2E'],
      waterFoam: 'rgba(103, 232, 249, 0.85)',
      waterRipple: 'rgba(236, 72, 153, 0.55)',
      earthStops: ['#1E2235', '#131624', '#0B0E18', '#06070E'],
      stoneColor: 'rgba(56, 189, 248, 0.09)',
      crustBase: '#0284C7',
      crustTop: '#38BDF8',
      roadDark: '#161B28',
      roadDeck: '#222A3D',
      curbA: '#38BDF8',
      curbB: '#EC4899',
      centerLine: 'rgba(56, 189, 248, 0.85)',
      bridgePier: '#1E293B',
      bridgeArch: '#EC4899',
      bridgeCable: 'rgba(56, 189, 248, 0.72)',
      bridgeLamp: '#38BDF8',
      bridgeRim: '#0EA5E9'
    },
    beach: {
      id: 'beach',
      skyStops: ['#0284C7', '#0EA5E9', '#7DD3FC', '#FDE68A'],
      showStars: false,
      sunColor: '#FDE047',
      sunGlowInner: 'rgba(253, 224, 71, 0.55)',
      sunGlowOuter: 'rgba(251, 146, 60, 0.18)',
      sunRadius: 22,
      cloudColor: 'rgba(255, 255, 255, 0.52)',
      hazeColor: 'rgba(253, 224, 71, 0.16)',
      waterStops: ['#2DD4BF', '#0891B2', '#0E7490'],
      waterFoam: 'rgba(255, 255, 255, 0.86)',
      waterRipple: 'rgba(255, 255, 255, 0.6)',
      earthStops: ['#D97706', '#B45309', '#78350F', '#451A03'],
      stoneColor: 'rgba(254, 243, 199, 0.14)',
      crustBase: '#F59E0B',
      crustTop: '#FDE047',
      roadDark: '#334155',
      roadDeck: '#475569',
      curbA: '#FB7185',
      curbB: '#F8FAFC',
      centerLine: 'rgba(253, 224, 71, 0.9)',
      bridgePier: '#E2E8F0',
      bridgeArch: '#F97316',
      bridgeCable: 'rgba(255, 255, 255, 0.75)',
      bridgeLamp: '#FEF08A',
      bridgeRim: '#D97706'
    }
  };

  function TypeRushRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 960;
    this.height = 300;
    this.dpr = 1;
    this.pixelsPerMeter = 14;
    this.cameraMeters = 0;
    this.cameraY = 0;
    this.theme = 'mountain';
    this.particles = [];
    this.nitroTrailHistory = [];
    this.stars = this._generateStars(46);
    this.rainDrops = this._generateRainDrops(95);
    this.snowFlakes = this._generateSnowFlakes(75);
    this.lastWeatherTime = 0;

    this.resize();
  }

  TypeRushRenderer.prototype.setTheme = function (themeId) {
    this.theme = THEME_PALETTES[themeId] ? themeId : 'mountain';
  };

  TypeRushRenderer.prototype._generateStars = function (count) {
    const arr = [];
    let seed = 4242;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    for (let i = 0; i < count; i++) {
      arr.push({
        xFrac: rand(),
        yFrac: rand() * 0.42,
        r: 0.7 + rand() * 1.2,
        phase: rand() * Math.PI * 2
      });
    }
    return arr;
  };

  TypeRushRenderer.prototype._generateRainDrops = function (count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random(),
        y: Math.random(),
        len: 12 + Math.random() * 16,
        speed: 1.5 + Math.random() * 0.9,
        alpha: 0.25 + Math.random() * 0.4
      });
    }
    return arr;
  };

  TypeRushRenderer.prototype._generateSnowFlakes = function (count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.4 + Math.random() * 2.4,
        speed: 0.14 + Math.random() * 0.16,
        swayFreq: 1.2 + Math.random() * 1.6,
        swayPhase: Math.random() * Math.PI * 2,
        alpha: 0.4 + Math.random() * 0.45
      });
    }
    return arr;
  };

  TypeRushRenderer.prototype.resize = function () {
    const rect = this.canvas.parentElement
      ? this.canvas.parentElement.getBoundingClientRect()
      : this.canvas.getBoundingClientRect();

    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(150, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = h;
    this.dpr = dpr;

    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  TypeRushRenderer.prototype.resetVisuals = function () {
    this.cameraMeters = -((this.width * 0.29) / this.pixelsPerMeter);
    this.cameraY = 0;
    this.particles = [];
    this.nitroTrailHistory = [];
  };

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  // Continuous smooth Hill Climb terrain + scenic canyon bridges
  TypeRushRenderer.prototype.getTerrainInfo = function (worldX) {
    function rawHill(x) {
      const h =
        Math.sin(x * 0.044) * 28 +
        Math.sin(x * 0.092 + 1.1) * 14 +
        Math.cos(x * 0.021) * 20;
      return h * smoothstep(4, 24, x);
    }

    const period = 220;
    const bridgeStartOffset = 115;
    const bridgeLen = 56;
    const sector = Math.floor(worldX / period);
    const localX = worldX - sector * period;

    if (worldX > 70 && localX >= bridgeStartOffset && localX <= bridgeStartOffset + bridgeLen) {
      const bStartX = sector * period + bridgeStartOffset;
      const bEndX = bStartX + bridgeLen;
      const yStart = rawHill(bStartX);
      const yEnd = rawHill(bEndX);
      const t = (worldX - bStartX) / bridgeLen;

      const arch = -Math.sin(t * Math.PI) * 15;
      const deckY = yStart + (yEnd - yStart) * t + arch;

      const canyonDepth = Math.sin(t * Math.PI) * 92;
      const groundY = deckY + canyonDepth;

      return {
        roadY: deckY,
        groundY: groundY,
        isBridge: true,
        bridgeT: t,
        bridgeStart: bStartX,
        bridgeEnd: bEndX
      };
    }

    const hill = rawHill(worldX) * (worldX <= 4 ? 0 : 1);
    return {
      roadY: hill,
      groundY: hill,
      isBridge: false,
      bridgeT: 0,
      bridgeStart: 0,
      bridgeEnd: 0
    };
  };

  TypeRushRenderer.prototype.getSlopeAngle = function (worldX) {
    const step = 2.0;
    const y1 = this.getTerrainInfo(worldX - step).roadY;
    const y2 = this.getTerrainInfo(worldX + step).roadY;
    return Math.atan2(y2 - y1, step * 2 * this.pixelsPerMeter);
  };

  TypeRushRenderer.prototype.getBoostPads = function (trackLength) {
    const pads = [];
    if (!trackLength || trackLength < 140) return pads;
    const spacing = 110;
    const maxPadX = trackLength - 42;
    let id = 0;
    for (let wx = 85; wx <= maxPadX; wx += spacing) {
      let padX = wx;
      if (this.getTerrainInfo(padX).isBridge || this.getTerrainInfo(padX - 4).isBridge || this.getTerrainInfo(padX + 4).isBridge) {
        padX += 18;
      }
      if (padX <= maxPadX && !this.getTerrainInfo(padX).isBridge) {
        pads.push({
          id: id,
          x: Math.round(padX * 10) / 10,
          triggered: false
        });
        id += 1;
      }
    }
    return pads;
  };

  TypeRushRenderer.prototype.spawnSpeedSparks = function (car, _unused, count) {
    const info = this.getTerrainInfo(car.distance);
    const depthY = (car.roadY || 0) * 10;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        worldX: car.distance - 2.0,
        worldY: info.roadY + depthY - 8 + (Math.random() - 0.5) * 6,
        vx: -(3.5 + Math.random() * 5),
        vy: -10 - Math.random() * 14,
        radius: 3 + Math.random() * 3.5,
        life: 0.28 + Math.random() * 0.24,
        maxLife: 0.52,
        color: car.isPlayer ? '#A3E635' : '#E2E8F0'
      });
    }
    if (this.particles.length > 100) {
      this.particles.splice(0, this.particles.length - 100);
    }
  };

  TypeRushRenderer.prototype.spawnBrakeSkid = function (car) {
    const info = this.getTerrainInfo(car.distance);
    const depthY = (car.roadY || 0) * 10;
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        worldX: car.distance - 1.3 + Math.random() * 0.8,
        worldY: info.roadY + depthY - 2,
        vx: -2.2 - Math.random() * 3,
        vy: -14 - Math.random() * 16,
        radius: 2.6 + Math.random() * 2.5,
        life: 0.24 + Math.random() * 0.18,
        maxLife: 0.42,
        color: '#94A3B8'
      });
    }
  };

  TypeRushRenderer.prototype.spawnWeatherSpray = function (car, weatherMode, dt) {
    if (car.speed < 35) return;
    if (Math.random() > Math.min(0.85, dt * (weatherMode === 'snow' ? 24 : 32))) return;

    const info = this.getTerrainInfo(car.distance);
    const depthY = (car.roadY || 0) * 10;
    const isSnow = weatherMode === 'snow';

    this.particles.push({
      isSpray: true,
      worldX: car.distance - 1.4 - Math.random() * 0.4,
      worldY: info.roadY + depthY - 2.5,
      vx: -3.5 - Math.random() * 4.5,
      vy: -(isSnow ? 9 : 13) - Math.random() * 12,
      radius: isSnow ? 2.4 + Math.random() * 2.2 : 1.7 + Math.random() * 1.8,
      life: 0.18 + Math.random() * 0.16,
      maxLife: 0.34,
      color: isSnow ? 'rgba(241, 245, 249, 0.92)' : 'rgba(186, 230, 253, 0.78)'
    });

    if (this.particles.length > 160) {
      this.particles.splice(0, this.particles.length - 160);
    }
  };

  TypeRushRenderer.prototype.spawnNitroTrail = function (car, dt) {
    const info = this.getTerrainInfo(car.distance);
    const slopeAngle = this.getSlopeAngle(car.distance);
    const depthY = (car.roadY || 0) * 10;
    const count = Math.max(3, Math.min(7, Math.round(dt * 240)));
    const palette = ['#38BDF8', '#7DD3FC', '#F97316', '#FACC15', '#A3E635', '#FFFFFF'];

    for (let i = 0; i < count; i++) {
      const color = palette[Math.floor(Math.random() * palette.length)];
      const spreadY = (Math.random() - 0.5) * 9;
      const backSpeed = 14 + Math.random() * 18;
      this.particles.push({
        isNitro: true,
        worldX: car.distance - 2.2 - Math.random() * 0.5,
        worldY: info.roadY + depthY - 21 + spreadY,
        vx: -Math.cos(slopeAngle) * backSpeed,
        vy: -Math.sin(slopeAngle) * backSpeed * 12 + (Math.random() - 0.5) * 30,
        radius: 3.4 + Math.random() * 4.2,
        streakLen: 18 + Math.random() * 24,
        life: 0.26 + Math.random() * 0.22,
        maxLife: 0.48,
        color: color
      });
    }

    if (this.particles.length > 190) {
      this.particles.splice(0, this.particles.length - 190);
    }
  };

  TypeRushRenderer.prototype.updateParticles = function (dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.worldX += p.vx * dt;
      p.worldY += p.vy * dt;
      if (p.isNitro) {
        p.radius = Math.max(0.8, p.radius - dt * 5.2);
      } else {
        p.radius += dt * 7;
      }
    }
  };

  TypeRushRenderer.prototype.render = function (state) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const cars = state.cars;
    const player = cars[3];
    const trackLength = state.trackLength || 1000;
    const isShowcase = state.phase === 'SHOWCASE';

    const anchorRatio = isShowcase ? 0.55 : 0.29;
    const lookaheadMeters = isShowcase ? 0 : Math.min(7, (player.speed / 240) * 5.5);
    const targetCamX = player.distance + lookaheadMeters - (w * anchorRatio) / this.pixelsPerMeter;
    const playerTerrainY = this.getTerrainInfo(player.distance).roadY;

    if (isShowcase) {
      this.cameraMeters = targetCamX;
      this.cameraY = playerTerrainY;
    } else {
      this.cameraMeters += (targetCamX - this.cameraMeters) * 0.12;
      this.cameraY += (playerTerrainY - this.cameraY) * 0.08;
    }

    const camPx = this.cameraMeters * this.pixelsPerMeter;
    const baseRoadScreenY = h * 0.62 - this.cameraY;

    const pal = THEME_PALETTES[this.theme] || THEME_PALETTES.mountain;
    const weather = state.weather || { rainWeight: 0, snowWeight: 0, mode: 'clear' };
    const rainW = Math.max(0, Math.min(1, weather.rainWeight || 0));
    const snowW = Math.max(0, Math.min(1, weather.snowWeight || 0));

    let dtWeather = 0.016;
    if (this.lastWeatherTime > 0 && state.time >= this.lastWeatherTime) {
      dtWeather = Math.min(0.05, Math.max(0.001, state.time - this.lastWeatherTime));
    }
    this.lastWeatherTime = state.time;

    ctx.clearRect(0, 0, w, h);

    // 1. Theme-Aware Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, pal.skyStops[0]);
    skyGrad.addColorStop(0.42, pal.skyStops[1]);
    skyGrad.addColorStop(0.76, pal.skyStops[2]);
    skyGrad.addColorStop(1, pal.skyStops[3]);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Overcast storm / frosty mist veil when Dynamic Weather is active
    if (rainW > 0.01) {
      ctx.fillStyle = 'rgba(12, 20, 34, ' + (0.36 * rainW).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }
    if (snowW > 0.01) {
      ctx.fillStyle = 'rgba(203, 213, 225, ' + (0.18 * snowW).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
    }

    // Twinkling stars (Mountain Pass & Cyber City)
    if (pal.showStars && rainW < 0.75) {
      const starDim = 1 - Math.max(rainW * 0.85, snowW * 0.55);
      for (let s = 0; s < this.stars.length; s++) {
        const st = this.stars[s];
        const alpha = (0.22 + 0.35 * (0.5 + 0.5 * Math.sin(state.time * 1.6 + st.phase))) * starDim;
        ctx.fillStyle = 'rgba(241, 245, 249, ' + alpha.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(st.xFrac * w, st.yFrac * h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Sun / Moon / Synth-Sun Orb (softly veiled in heavy weather)
    const sunX = w * 0.77;
    const sunY = this.theme === 'beach' ? h * 0.2 : h * 0.23;
    const orbVis = 1 - Math.max(rainW * 0.55, snowW * 0.38);
    ctx.save();
    ctx.globalAlpha = orbVis;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 120);
    sunGlow.addColorStop(0, pal.sunGlowInner);
    sunGlow.addColorStop(0.42, pal.sunGlowOuter);
    sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, pal.sunRadius, 0, Math.PI * 2);
    ctx.fill();

    if (this.theme === 'cyber') {
      // Synthwave horizontal scan cuts across the neon moon
      ctx.fillStyle = pal.skyStops[1];
      for (let cut = 4; cut <= 16; cut += 5) {
        ctx.fillRect(sunX - pal.sunRadius - 2, sunY + cut, pal.sunRadius * 2 + 4, 2.2);
      }
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(sunX - 4, sunY - 4, pal.sunRadius * 0.56, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Parallax Clouds
    const cloudPeriod = 270;
    const cloudCam = camPx * 0.07;
    const firstCloud = Math.floor(cloudCam / cloudPeriod) * cloudPeriod;
    for (let cx = firstCloud; cx < cloudCam + w + cloudPeriod; cx += cloudPeriod) {
      const sx = cx - cloudCam;
      const idx = Math.abs(Math.floor(cx / cloudPeriod));
      const cy = 26 + (idx % 3) * 19;
      this._drawCloud(ctx, sx, cy, 0.95 + (idx % 2) * 0.25, pal.cloudColor);
    }

    // 3. Theme-Specific Parallax Scenery Layers
    if (this.theme === 'cyber') {
      this._drawCyberCitySkyline(ctx, w, h, camPx * 0.14, h * 0.62, state.time);
      this._drawCyberCityForeground(ctx, w, h, camPx * 0.34, h * 0.67);
    } else if (this.theme === 'beach') {
      this._drawBeachOceanBackdrop(ctx, w, h, camPx, state.time);
    } else {
      this._drawParallaxMountains(ctx, w, h, camPx * 0.1, h * 0.48, 42, 0.0046, '#12223D', '#24416B', true);
      this._drawParallaxHills(ctx, w, h, camPx * 0.22, h * 0.57, 28, 0.0075, '#162E41', '#21455C');
      this._drawParallaxPineRidge(ctx, w, h, camPx * 0.38, h * 0.65, 20, 0.011, '#1A3A3A', '#132B2E');
    }

    // Atmospheric horizon haze band
    const hazeGrad = ctx.createLinearGradient(0, h * 0.48, 0, h * 0.72);
    hazeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    hazeGrad.addColorStop(1, pal.hazeColor);
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, h * 0.48, w, h * 0.24);

    // 4. Sample visible terrain & identify bridge spans
    const startWorldX = this.cameraMeters - 5;
    const endWorldX = this.cameraMeters + w / this.pixelsPerMeter + 6;
    const stepM = 1.2;

    const bridges = [];
    let currentBridge = null;

    const samples = [];
    for (let wx = startWorldX; wx <= endWorldX + stepM; wx += stepM) {
      const info = this.getTerrainInfo(wx);
      const sx = wx * this.pixelsPerMeter - camPx;
      const roadSy = baseRoadScreenY + info.roadY;
      const groundSy = baseRoadScreenY + info.groundY;
      samples.push({ wx: wx, sx: sx, roadSy: roadSy, groundSy: groundSy, info: info });

      if (info.isBridge) {
        if (!currentBridge || currentBridge.start !== info.bridgeStart) {
          currentBridge = {
            start: info.bridgeStart,
            end: info.bridgeEnd,
            points: []
          };
          bridges.push(currentBridge);
        }
        currentBridge.points.push({ sx: sx, roadSy: roadSy, groundSy: groundSy, t: info.bridgeT });
      }
    }

    // 5. Canyon Rivers / Cyber Canals / Beach Coves under Bridges
    for (let b = 0; b < bridges.length; b++) {
      const br = bridges[b];
      if (br.points.length < 2) continue;
      const bLeft = br.start * this.pixelsPerMeter - camPx;
      const bRight = br.end * this.pixelsPerMeter - camPx;
      const startInfo = this.getTerrainInfo(br.start);
      const waterLevel = baseRoadScreenY + startInfo.roadY + 50;

      const waterGrad = ctx.createLinearGradient(0, waterLevel, 0, h);
      waterGrad.addColorStop(0, pal.waterStops[0]);
      waterGrad.addColorStop(0.25, pal.waterStops[1]);
      waterGrad.addColorStop(1, pal.waterStops[2]);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(bLeft - 26, waterLevel, bRight - bLeft + 52, h - waterLevel);

      ctx.fillStyle = pal.waterFoam;
      ctx.fillRect(bLeft - 26, waterLevel, bRight - bLeft + 52, 3);

      ctx.strokeStyle = pal.waterRipple;
      ctx.lineWidth = 2;
      const waveShift = (state.time * 32) % 42;
      for (let rx = bLeft - 12 + waveShift; rx < bRight + 12; rx += 42) {
        ctx.beginPath();
        ctx.moveTo(rx, waterLevel + 10);
        ctx.lineTo(rx + 16, waterLevel + 10);
        ctx.moveTo(rx + 12, waterLevel + 20);
        ctx.lineTo(rx + 24, waterLevel + 20);
        ctx.stroke();
      }
    }

    // 6. Layered Ground Strata & Theme Crust
    if (samples.length > 1) {
      ctx.beginPath();
      ctx.moveTo(samples[0].sx, h + 10);
      for (let i = 0; i < samples.length; i++) {
        ctx.lineTo(samples[i].sx, samples[i].groundSy + 12);
      }
      ctx.lineTo(samples[samples.length - 1].sx, h + 10);
      ctx.closePath();

      const earthGrad = ctx.createLinearGradient(0, baseRoadScreenY - 30, 0, h);
      earthGrad.addColorStop(0, pal.earthStops[0]);
      earthGrad.addColorStop(0.35, pal.earthStops[1]);
      earthGrad.addColorStop(0.75, pal.earthStops[2]);
      earthGrad.addColorStop(1, pal.earthStops[3]);
      ctx.fillStyle = earthGrad;
      ctx.fill();

      // Embedded strata detail (stones, cyber grid seams, or beach shells/pebbles)
      const stoneSpacing = 45;
      const firstStone = Math.floor(startWorldX / stoneSpacing) * stoneSpacing;
      for (let wx = firstStone; wx <= endWorldX; wx += stoneSpacing) {
        const info = this.getTerrainInfo(wx);
        if (info.isBridge) continue;
        const sx = wx * this.pixelsPerMeter - camPx;
        const sy = baseRoadScreenY + info.groundY + 34 + (Math.abs(wx) % 18);
        if (sy < h - 6) {
          ctx.fillStyle = pal.stoneColor;
          if (this.theme === 'cyber') {
            ctx.fillRect(sx - 10, sy - 2, 20, 3);
            ctx.fillRect(sx - 2, sy - 6, 4, 11);
          } else {
            ctx.beginPath();
            ctx.ellipse(sx, sy, 8 + (Math.abs(wx) % 5), 5, 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Ground top crust edge
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.lineWidth = 16;
      ctx.strokeStyle = pal.crustBase;
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const pt = samples[i];
        if (i === 0) ctx.moveTo(pt.sx, pt.groundSy + 11);
        else ctx.lineTo(pt.sx, pt.groundSy + 11);
      }
      ctx.stroke();

      ctx.lineWidth = 6;
      ctx.strokeStyle = pal.crustTop;
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const pt = samples[i];
        if (i === 0) ctx.moveTo(pt.sx, pt.groundSy + 6);
        else ctx.lineTo(pt.sx, pt.groundSy + 6);
      }
      ctx.stroke();

      // Snow frost crust dusting during snowfall
      if (snowW > 0.04) {
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(248, 250, 252, ' + (0.78 * snowW).toFixed(3) + ')';
        ctx.stroke();
      }
    }

    // 7. Suspension Bridge Back Arches, Pillars & Lit Lamps
    for (let b = 0; b < bridges.length; b++) {
      this._drawBridgeBack(ctx, bridges[b], camPx, baseRoadScreenY, h, pal);
    }

    // 8. Theme-Specific Roadside Props, Milestones & Finish Arch
    const propSpacing = 76;
    const firstProp = Math.floor(startWorldX / propSpacing) * propSpacing;
    for (let wx = firstProp; wx <= endWorldX; wx += propSpacing) {
      const info = this.getTerrainInfo(wx);
      if (info.isBridge) continue;
      const sx = wx * this.pixelsPerMeter - camPx;
      const sy = baseRoadScreenY + info.roadY - 13;
      const propHash = Math.abs(Math.round(wx / propSpacing));
      if (this.theme === 'cyber') {
        if (propHash % 3 === 0) {
          this._drawCyberPylon(ctx, sx, sy, 1.0 + (propHash % 2) * 0.16, propHash % 2 === 0 ? '#38BDF8' : '#EC4899');
        } else {
          this._drawCyberBollard(ctx, sx, sy + 2);
        }
      } else if (this.theme === 'beach') {
        if (propHash % 3 === 0) {
          this._drawPalmTree(ctx, sx, sy, 1.0 + (propHash % 2) * 0.16, propHash % 2 === 0 ? 1 : -1);
        } else {
          this._drawTropicalBush(ctx, sx, sy + 1, 13 + (propHash % 4));
        }
      } else {
        if (propHash % 3 === 0) {
          this._drawPineTree(ctx, sx, sy, 1.0 + (propHash % 2) * 0.2);
        } else {
          this._drawSideBush(ctx, sx, sy + 1, 13 + (propHash % 5));
        }
      }
    }

    if (!isShowcase) {
      if (startWorldX < 18) {
        const sInfo = this.getTerrainInfo(0);
        const sx = 0 - camPx;
        const sy = baseRoadScreenY + sInfo.roadY;
        this._drawStartBanner(ctx, sx - 28, sy - 10);
      }

      const marks = [0.25, 0.5, 0.75];
      for (let m = 0; m < marks.length; m++) {
        const distM = trackLength * marks[m];
        if (distM >= startWorldX && distM <= endWorldX) {
          const info = this.getTerrainInfo(distM);
          const mx = distM * this.pixelsPerMeter - camPx;
          const my = baseRoadScreenY + info.roadY - 12;
          this._drawMilestonePost(ctx, mx, my, Math.round(marks[m] * 100) + '%');
        }
      }

      if (trackLength >= startWorldX - 8 && trackLength <= endWorldX + 8) {
        const fInfo = this.getTerrainInfo(trackLength);
        const fx = trackLength * this.pixelsPerMeter - camPx;
        const fy = baseRoadScreenY + fInfo.roadY;
        this._drawFinishArch(ctx, fx, fy);
      }
    }

    // 9. 2.5D Sloped Cartoon Road Ribbon (shared single overtaking road)
    if (samples.length > 1) {
      const ribbonHalf = 14;

      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const pt = samples[i];
        if (i === 0) ctx.moveTo(pt.sx, pt.roadSy - ribbonHalf);
        else ctx.lineTo(pt.sx, pt.roadSy - ribbonHalf);
      }
      for (let i = samples.length - 1; i >= 0; i--) {
        const pt = samples[i];
        ctx.lineTo(pt.sx, pt.roadSy + ribbonHalf);
      }
      ctx.closePath();
      ctx.fillStyle = pal.roadDark;
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#090C10';
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const pt = samples[i];
        if (i === 0) ctx.moveTo(pt.sx, pt.roadSy - ribbonHalf + 3);
        else ctx.lineTo(pt.sx, pt.roadSy - ribbonHalf + 3);
      }
      for (let i = samples.length - 1; i >= 0; i--) {
        const pt = samples[i];
        ctx.lineTo(pt.sx, pt.roadSy + ribbonHalf - 4);
      }
      ctx.closePath();
      ctx.fillStyle = pal.roadDeck;
      ctx.fill();

      ctx.lineWidth = 3;
      ctx.setLineDash([12, 12]);
      ctx.lineDashOffset = camPx;
      ctx.strokeStyle = pal.curbA;
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const pt = samples[i];
        if (i === 0) ctx.moveTo(pt.sx, pt.roadSy - ribbonHalf + 1.5);
        else ctx.lineTo(pt.sx, pt.roadSy - ribbonHalf + 1.5);
      }
      ctx.stroke();

      ctx.lineDashOffset = camPx + 12;
      ctx.strokeStyle = pal.curbB;
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const pt = samples[i];
        if (i === 0) ctx.moveTo(pt.sx, pt.roadSy - ribbonHalf + 1.5);
        else ctx.lineTo(pt.sx, pt.roadSy - ribbonHalf + 1.5);
      }
      ctx.stroke();

      ctx.strokeStyle = pal.centerLine;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([18, 16]);
      ctx.lineDashOffset = camPx;
      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const pt = samples[i];
        if (i === 0) ctx.moveTo(pt.sx, pt.roadSy);
        else ctx.lineTo(pt.sx, pt.roadSy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Wet asphalt specular sheen in Rain
      if (rainW > 0.04) {
        ctx.strokeStyle = 'rgba(186, 230, 253, ' + (0.22 * rainW).toFixed(3) + ')';
        ctx.lineWidth = 10;
        ctx.beginPath();
        for (let i = 0; i < samples.length; i++) {
          const pt = samples[i];
          if (i === 0) ctx.moveTo(pt.sx, pt.roadSy + 1);
          else ctx.lineTo(pt.sx, pt.roadSy + 1);
        }
        ctx.stroke();
      }

      // Light snow edge dusting along asphalt shoulders in Snow
      if (snowW > 0.04) {
        ctx.strokeStyle = 'rgba(248, 250, 252, ' + (0.42 * snowW).toFixed(3) + ')';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let i = 0; i < samples.length; i++) {
          const pt = samples[i];
          if (i === 0) ctx.moveTo(pt.sx, pt.roadSy + ribbonHalf - 2);
          else ctx.lineTo(pt.sx, pt.roadSy + ribbonHalf - 2);
        }
        ctx.stroke();
      }
    }

    // 9b. Track Turbo Boost Pads on asphalt
    if (!isShowcase && Array.isArray(state.boostPads)) {
      for (let p = 0; p < state.boostPads.length; p++) {
        const pad = state.boostPads[p];
        if (pad.x < startWorldX - 8 || pad.x > endWorldX + 8) continue;
        const pInfo = this.getTerrainInfo(pad.x);
        const pSlope = this.getSlopeAngle(pad.x);
        const px = pad.x * this.pixelsPerMeter - camPx;
        const py = baseRoadScreenY + pInfo.roadY;
        this._drawBoostPad(ctx, px, py, pSlope, pad.triggered, state.time);
      }
    }

    // 9c. Aerodynamic Slipstream / Drafting Wind Ribbons
    if (!isShowcase && state.slipstream && state.slipstream.source) {
      this._drawSlipstreamEffect(
        ctx,
        camPx,
        baseRoadScreenY,
        player,
        state.slipstream.source,
        state.slipstream.strength || 0.7,
        state.time
      );
    }

    // 10. Exhaust, Nitro Trail & Boost Particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const px = p.worldX * this.pixelsPerMeter - camPx;
      const py = baseRoadScreenY + p.worldY;
      const lifeRatio = Math.max(0, p.life / p.maxLife);
      ctx.save();
      if (p.isNitro) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = lifeRatio * 0.92;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, p.radius * 1.15);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - (p.streakLen || 14) * lifeRatio, py - p.vy * 0.04);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = lifeRatio * 0.65;
        ctx.beginPath();
        ctx.arc(px, py, p.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.isSpray) {
        ctx.globalAlpha = lifeRatio * 0.78;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha = lifeRatio * 0.82;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#090C10';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(px, py, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 11. Track player multi-colored Nitro exhaust motion-trail history
    const stageHasNitroClass = Boolean(
      this.canvas &&
      this.canvas.parentElement &&
      this.canvas.parentElement.classList.contains('is-nitro-active')
    );
    const isNitroActive = !isShowcase && (
      Boolean(state.isNitroActive) ||
      stageHasNitroClass ||
      (player.nitroTimer || 0) > 0
    );

    if (isNitroActive) {
      const playerDepthY = (player.roadY || 0) * 10;
      const lastPt = this.nitroTrailHistory[this.nitroTrailHistory.length - 1];
      if (!lastPt || player.distance - lastPt.x >= 0.14) {
        this.nitroTrailHistory.push({
          x: player.distance,
          y: playerTerrainY + playerDepthY,
          t: state.time
        });
      } else {
        lastPt.x = player.distance;
        lastPt.y = playerTerrainY + playerDepthY;
        lastPt.t = state.time;
      }
    }

    const trailCutoff = state.time - (isNitroActive ? 0.38 : 0.26);
    while (this.nitroTrailHistory.length > 0 && this.nitroTrailHistory[0].t < trailCutoff) {
      this.nitroTrailHistory.shift();
    }
    if (this.nitroTrailHistory.length > 28) {
      this.nitroTrailHistory.splice(0, this.nitroTrailHistory.length - 28);
    }

    // 12. Draw Cartoon Side-View Go-Karts (including PB Ghost if present) sorted back-to-front by roadY depth
    const renderCars = !isShowcase && state.ghostCar ? cars.concat([state.ghostCar]) : cars;
    const sortedCars = renderCars.slice().sort(function (a, b) {
      return (a.roadY || 0) - (b.roadY || 0);
    });

    for (let i = 0; i < sortedCars.length; i++) {
      const car = sortedCars[i];
      const tInfo = this.getTerrainInfo(car.distance);
      const slopeAngle = this.getSlopeAngle(car.distance);
      const depthOffset = (car.roadY || 0) * 10;

      const cx = car.distance * this.pixelsPerMeter - camPx;
      const cy = baseRoadScreenY + tInfo.roadY + depthOffset;

      let bounceY = 0;
      if (!car.isGhost) {
        if (state.phase === 'COUNTDOWN') {
          bounceY = Math.sin(state.time * 36 + i * 2) * 0.85;
        } else if (car.speed > 5) {
          bounceY = Math.sin(state.time * 22 + i * 1.7) * Math.min(1.8, car.speed / 115);
        }
      }

      if (cx > -100 && cx < w + 100) {
        if (car.isPlayer && !isShowcase && (isNitroActive || this.nitroTrailHistory.length >= 2)) {
          this._drawNitroMotionTrail(
            ctx,
            camPx,
            baseRoadScreenY,
            cx,
            cy + bounceY,
            slopeAngle,
            state.time,
            isNitroActive
          );
        }
        if (!car.isGhost && ((car.nitroTimer || 0) > 0 || (car.isPlayer && isNitroActive))) {
          this._drawKartAfterimage(ctx, cx, cy + bounceY, slopeAngle, car, state.time);
        }
        ctx.save();
        if (car.isGhost) {
          ctx.globalAlpha = 0.44;
        }
        this._drawSideGoKart(
          ctx,
          cx,
          cy + bounceY,
          slopeAngle,
          car,
          !car.isGhost && (state.phase === 'RACING' || isShowcase),
          state.time
        );
        if (!isShowcase) {
          this._drawKartLabel(ctx, cx, cy + bounceY - 40, car);
        }
        ctx.restore();
      } else if (!isShowcase && !car.isGhost) {
        const gapMeters = Math.round(car.distance - player.distance);
        const isAhead = cx >= w + 100;
        const clampedY = Math.max(26, Math.min(h - 26, cy - 12));
        this._drawOffscreenIndicator(ctx, isAhead ? w - 12 : 12, clampedY, isAhead, car, gapMeters);
      }
    }

    // 13. Foreground Bridge Deck Railings & Rim
    for (let b = 0; b < bridges.length; b++) {
      this._drawBridgeFront(ctx, bridges[b], camPx, baseRoadScreenY, pal);
    }

    // 14. Dynamic Weather Foreground Precipitation (Rain / Snow)
    if (rainW > 0.01 || snowW > 0.01) {
      this._drawWeatherEffects(ctx, w, h, dtWeather, state.time, rainW, snowW, samples);
    }

    // 15. Nitro Screen-Edge Speed Blur Lines
    if (isNitroActive) {
      this._drawNitroSpeedLines(ctx, w, h, state.time, Math.max(player.nitroTimer || 0, 1));
    }
  };

  TypeRushRenderer.prototype._drawNitroMotionTrail = function (
    ctx,
    camPx,
    baseRoadScreenY,
    cx,
    cy,
    slopeAngle,
    timeSec,
    isNitroActive
  ) {
    const cosA = Math.cos(slopeAngle);
    const sinA = Math.sin(slopeAngle);
    const tailOffsetBack = 27;
    const tailOffsetUp = 17;

    // Anchor at the kart's exhaust tailpipe
    const headX = cx - cosA * tailOffsetBack + sinA * tailOffsetUp;
    const headY = cy - sinA * tailOffsetBack - cosA * tailOffsetUp;

    const pts = [];
    for (let i = 0; i < this.nitroTrailHistory.length; i++) {
      const hPt = this.nitroTrailHistory[i];
      const sx = hPt.x * this.pixelsPerMeter - camPx - cosA * tailOffsetBack + sinA * tailOffsetUp;
      const sy = baseRoadScreenY + hPt.y - sinA * tailOffsetBack - cosA * tailOffsetUp;
      pts.push({ x: sx, y: sy, t: hPt.t });
    }

    // Guarantee a rich trailing wake even on the very first boost frame
    if (pts.length < 2) {
      pts.length = 0;
      const span = 155;
      const segs = 10;
      for (let s = segs; s >= 0; s--) {
        const backPx = (s / segs) * span;
        pts.push({
          x: headX - cosA * backPx,
          y: headY - sinA * backPx,
          t: timeSec - (s / segs) * 0.34
        });
      }
    } else {
      // Ensure tip always connects cleanly to the live bouncing tailpipe
      pts[pts.length - 1] = { x: headX, y: headY, t: timeSec };
    }

    const fadeOut = isNitroActive ? 1.0 : Math.max(0, 1 - (timeSec - pts[pts.length - 1].t) / 0.26);
    if (fadeOut <= 0.02 || pts.length < 2) return;

    const bands = [
      { rgb: '56, 189, 248', offsetY: -6.5, width: 5.5, alpha: 0.72 },  // Electric Cyan
      { rgb: '236, 72, 153', offsetY: -2.0, width: 6.2, alpha: 0.68 },  // Hyper Magenta
      { rgb: '250, 204, 21', offsetY: 2.2, width: 6.5, alpha: 0.74 },   // Solar Gold
      { rgb: '163, 230, 53', offsetY: 6.5, width: 5.2, alpha: 0.7 },    // Apex Lime
      { rgb: '255, 255, 255', offsetY: 0, width: 3.4, alpha: 0.85 }     // White-Hot Core
    ];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let b = 0; b < bands.length; b++) {
      const band = bands[b];
      for (let i = 1; i < pts.length; i++) {
        const progress = i / (pts.length - 1); // 0 = far tail (faded), 1 = exhaust pipe (bright)
        const prev = pts[i - 1];
        const curr = pts[i];

        const wavePrev = Math.sin(timeSec * 32 + (i - 1) * 0.75 + b * 1.3) * (1.2 + (1 - (i - 1) / (pts.length - 1)) * 4.2);
        const waveCurr = Math.sin(timeSec * 32 + i * 0.75 + b * 1.3) * (1.2 + (1 - progress) * 4.2);

        const segAlpha = Math.pow(progress, 1.55) * band.alpha * fadeOut;
        const segWidth = Math.max(0.8, band.width * (0.2 + 0.95 * progress));

        ctx.strokeStyle = 'rgba(' + band.rgb + ', ' + segAlpha.toFixed(3) + ')';
        ctx.lineWidth = segWidth;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y + band.offsetY + wavePrev);
        ctx.lineTo(curr.x, curr.y + band.offsetY + waveCurr);
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  TypeRushRenderer.prototype._drawKartAfterimage = function (ctx, cx, cy, slopeAngle, car, timeSec) {
    const offsets = [16, 33, 52];
    const alphas = [0.32, 0.2, 0.11];
    const tintPalette = ['#38BDF8', '#EC4899', '#FACC15'];
    const streakRgba = ['163, 230, 53', '236, 72, 153', '56, 189, 248'];
    const cosA = Math.cos(slopeAngle);
    const sinA = Math.sin(slopeAngle);

    for (let g = offsets.length - 1; g >= 0; g--) {
      const back = offsets[g];
      const gx = cx - cosA * back;
      const gy = cy - sinA * back;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alphas[g];
      ctx.translate(gx, gy);
      ctx.rotate(slopeAngle + (car.tiltAngle || 0) * 0.12 - 0.055);

      // Multi-colored motion-blur silhouette of kart body + helmet
      ctx.fillStyle = tintPalette[g];
      ctx.beginPath();
      ctx.moveTo(-24, -4);
      ctx.lineTo(-19, -14);
      ctx.lineTo(8, -14);
      ctx.lineTo(27, -7);
      ctx.lineTo(25, -2);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.arc(-1, -27, 7.2, 0, Math.PI * 2);
      ctx.fill();

      // Multi-colored horizontal blur streak trailing behind ghost
      const streakGrad = ctx.createLinearGradient(18, -12, -52, -12);
      streakGrad.addColorStop(0, 'rgba(' + streakRgba[g] + ', 0.78)');
      streakGrad.addColorStop(1, 'rgba(' + streakRgba[g] + ', 0)');
      ctx.strokeStyle = streakGrad;
      ctx.lineWidth = 4.2 - g;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(12, -8);
      ctx.lineTo(-46 - (timeSec * 40) % 10, -8);
      ctx.moveTo(4, -22);
      ctx.lineTo(-52, -22);
      ctx.stroke();

      ctx.restore();
    }
  };

  TypeRushRenderer.prototype._drawNitroSpeedLines = function (ctx, w, h, timeSec, nitroTimer) {
    const fade = Math.min(1, nitroTimer * 2.5);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    const lineCount = 18;
    for (let i = 0; i < lineCount; i++) {
      const topBand = i % 2 === 0;
      const bandFrac = ((i * 37) % 100) / 100;
      const y = topBand ? 10 + bandFrac * (h * 0.2) : h - 10 - bandFrac * (h * 0.2);
      const speed = 950 + (i % 4) * 260;
      const len = 55 + (i % 5) * 28;
      const travel = (timeSec * speed + i * 173) % (w + len * 2);
      const xStart = w + len - travel;

      const grad = ctx.createLinearGradient(xStart, y, xStart + len, y);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.5, 'rgba(125, 211, 252, ' + (0.32 * fade).toFixed(2) + ')');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.3;
      ctx.beginPath();
      ctx.moveTo(xStart, y);
      ctx.lineTo(xStart + len, y);
      ctx.stroke();
    }
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawWeatherEffects = function (ctx, w, h, dt, timeSec, rainW, snowW, samples) {
    if (rainW > 0.01) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < this.rainDrops.length; i++) {
        const drop = this.rainDrops[i];
        drop.x -= dt * 0.34 * drop.speed;
        drop.y += dt * 1.45 * drop.speed;
        if (drop.y > 1.05) {
          drop.y = -0.05;
          drop.x = Math.random();
        }
        if (drop.x < -0.05) {
          drop.x += 1.08;
        }

        const rx = drop.x * w;
        const ry = drop.y * h;
        ctx.strokeStyle = 'rgba(186, 230, 253, ' + (drop.alpha * rainW).toFixed(3) + ')';
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - drop.len * 0.28, ry + drop.len);
        ctx.stroke();
      }

      // Subtle raindrop impact ticks on road samples
      if (samples && samples.length > 4) {
        ctx.strokeStyle = 'rgba(224, 242, 254, ' + (0.48 * rainW).toFixed(3) + ')';
        ctx.lineWidth = 1.2;
        const tickOffset = Math.floor(timeSec * 14);
        for (let s = 2; s < samples.length - 2; s += 7) {
          const idx = (s + tickOffset) % (samples.length - 2);
          const pt = samples[idx];
          ctx.beginPath();
          ctx.moveTo(pt.sx - 3, pt.roadSy - 2);
          ctx.lineTo(pt.sx, pt.roadSy - 6);
          ctx.lineTo(pt.sx + 3, pt.roadSy - 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    if (snowW > 0.01) {
      ctx.save();
      for (let i = 0; i < this.snowFlakes.length; i++) {
        const flake = this.snowFlakes[i];
        flake.y += dt * flake.speed;
        flake.x += Math.sin(timeSec * flake.swayFreq + flake.swayPhase) * dt * 0.045 - dt * 0.03;
        if (flake.y > 1.04) {
          flake.y = -0.04;
          flake.x = Math.random();
        }
        if (flake.x < -0.04) flake.x += 1.06;
        if (flake.x > 1.04) flake.x -= 1.06;

        const fx = flake.x * w;
        const fy = flake.y * h;
        ctx.fillStyle = 'rgba(248, 250, 252, ' + (flake.alpha * snowW).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(fx, fy, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  TypeRushRenderer.prototype._drawCloud = function (ctx, x, y, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color || 'rgba(241, 245, 249, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.arc(17, -5, 19, 0, Math.PI * 2);
    ctx.arc(36, 0, 14, 0, Math.PI * 2);
    ctx.arc(18, 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawCyberCitySkyline = function (ctx, w, h, scrollPx, baseY, timeSec) {
    const blockW = 54;
    const firstIdx = Math.floor(scrollPx / blockW);
    const count = Math.ceil(w / blockW) + 2;

    for (let i = firstIdx; i < firstIdx + count; i++) {
      const sx = i * blockW - scrollPx;
      const hash = Math.abs((i * 73 + 19) % 97);
      const bh = 46 + (hash % 5) * 20;
      const bw = blockW - 6;
      const topY = baseY - bh;

      ctx.fillStyle = '#120F2D';
      ctx.fillRect(sx, topY, bw, h - topY);

      ctx.strokeStyle = hash % 2 === 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(236, 72, 153, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(sx, topY, bw, h - topY);

      // Spire antenna on tall towers
      if (hash % 3 === 0) {
        ctx.beginPath();
        ctx.moveTo(sx + bw * 0.5, topY);
        ctx.lineTo(sx + bw * 0.5, topY - 14);
        ctx.stroke();
        const blink = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * 3 + i));
        ctx.fillStyle = 'rgba(236, 72, 153, ' + blink.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(sx + bw * 0.5, topY - 15, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lit cyber window strips
      for (let wy = topY + 10; wy < baseY - 10; wy += 12) {
        for (let wx = sx + 7; wx < sx + bw - 9; wx += 11) {
          if (((wx + wy + hash) % 5) < 2) {
            ctx.fillStyle = (wx + hash) % 3 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(244, 114, 182, 0.4)';
            ctx.fillRect(wx, wy, 5, 6);
          }
        }
      }
    }
  };

  TypeRushRenderer.prototype._drawCyberCityForeground = function (ctx, w, h, scrollPx, baseY) {
    const blockW = 74;
    const firstIdx = Math.floor(scrollPx / blockW);
    const count = Math.ceil(w / blockW) + 2;

    for (let i = firstIdx; i < firstIdx + count; i++) {
      const sx = i * blockW - scrollPx;
      const hash = Math.abs((i * 41 + 11) % 83);
      const bh = 28 + (hash % 4) * 16;
      const bw = blockW - 10;
      const topY = baseY - bh;

      ctx.fillStyle = '#0B0E1E';
      ctx.fillRect(sx, topY, bw, h - topY);

      ctx.fillStyle = hash % 2 === 0 ? 'rgba(56, 189, 248, 0.55)' : 'rgba(236, 72, 153, 0.55)';
      ctx.fillRect(sx, topY, bw, 2.5);
    }
  };

  TypeRushRenderer.prototype._drawBeachOceanBackdrop = function (ctx, w, h, camPx, timeSec) {
    // Distant turquoise ocean band
    const seaY = h * 0.48;
    const seaGrad = ctx.createLinearGradient(0, seaY, 0, h * 0.68);
    seaGrad.addColorStop(0, '#0D9488');
    seaGrad.addColorStop(1, '#2DD4BF');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, seaY, w, h * 0.22);

    // Distant horizon sailboats
    const boatPeriod = 340;
    const boatCam = camPx * 0.12;
    const firstBoat = Math.floor(boatCam / boatPeriod) * boatPeriod;
    for (let bx = firstBoat; bx < boatCam + w + boatPeriod; bx += boatPeriod) {
      const sx = bx - boatCam;
      const by = seaY + 10 + Math.sin(timeSec * 2 + bx) * 1.5;
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(sx, by);
      ctx.lineTo(sx + 10, by - 16);
      ctx.lineTo(sx + 14, by);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.moveTo(sx - 3, by + 1);
      ctx.lineTo(sx + 18, by + 1);
      ctx.lineTo(sx + 14, by + 6);
      ctx.lineTo(sx + 1, by + 6);
      ctx.closePath();
      ctx.fill();
    }

    // Soft coastal sand dunes
    this._drawParallaxHills(ctx, w, h, camPx * 0.24, h * 0.62, 18, 0.008, '#EAB308', '#FDE047');
  };

  TypeRushRenderer.prototype._drawParallaxMountains = function (ctx, w, h, scrollPx, baseY, amp, freq, fill, snowCap, hasSnow) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let sx = 0; sx <= w + 24; sx += 24) {
      const wx = sx + scrollPx;
      const peak = Math.abs(Math.sin(wx * freq) * amp + Math.cos(wx * freq * 0.55) * (amp * 0.65));
      ctx.lineTo(sx, baseY - peak);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    if (hasSnow) {
      ctx.strokeStyle = snowCap;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let sx = 0; sx <= w + 24; sx += 24) {
        const wx = sx + scrollPx;
        const peak = Math.abs(Math.sin(wx * freq) * amp + Math.cos(wx * freq * 0.55) * (amp * 0.65));
        if (sx === 0) ctx.moveTo(sx, baseY - peak);
        else ctx.lineTo(sx, baseY - peak);
      }
      ctx.stroke();
    }
  };

  TypeRushRenderer.prototype._drawParallaxHills = function (ctx, w, h, scrollPx, baseY, amp, freq, fill, ridgeColor) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let sx = 0; sx <= w + 22; sx += 22) {
      const wx = sx + scrollPx;
      const y = baseY - Math.abs(Math.sin(wx * freq) * amp + Math.cos(wx * freq * 0.6) * (amp * 0.55));
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.strokeStyle = ridgeColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let sx = 0; sx <= w + 22; sx += 22) {
      const wx = sx + scrollPx;
      const y = baseY - Math.abs(Math.sin(wx * freq) * amp + Math.cos(wx * freq * 0.6) * (amp * 0.55));
      if (sx === 0) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.stroke();
  };

  TypeRushRenderer.prototype._drawParallaxPineRidge = function (ctx, w, h, scrollPx, baseY, amp, freq, fill, outline) {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let sx = 0; sx <= w + 16; sx += 16) {
      const wx = sx + scrollPx;
      const saw = Math.abs((wx % 32) - 16) * 0.45;
      const y = baseY - Math.abs(Math.sin(wx * freq) * amp) - saw;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };

  TypeRushRenderer.prototype._drawBridgeBack = function (ctx, br, camPx, baseRoadScreenY, h, pal) {
    const startX = br.start * this.pixelsPerMeter - camPx;
    const endX = br.end * this.pixelsPerMeter - camPx;
    const midX = (startX + endX) * 0.5;
    const startInfo = this.getTerrainInfo(br.start);
    const endInfo = this.getTerrainInfo(br.end);
    const yStart = baseRoadScreenY + startInfo.roadY;
    const yEnd = baseRoadScreenY + endInfo.roadY;

    const pillars = [0.18, 0.5, 0.82];
    for (let i = 0; i < pillars.length; i++) {
      const t = pillars[i];
      const px = startX + (endX - startX) * t;
      const py = yStart + (yEnd - yStart) * t - Math.sin(t * Math.PI) * 15;
      ctx.fillStyle = pal.bridgePier;
      ctx.strokeStyle = '#090C10';
      ctx.lineWidth = 2;
      ctx.fillRect(px - 7, py + 6, 14, h - py);
      ctx.strokeRect(px - 7, py + 6, 14, h - py);
    }

    const archPeakY = Math.min(yStart, yEnd) - 74;
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(startX, yStart - 6);
    ctx.quadraticCurveTo(midX, archPeakY, endX, yEnd - 6);
    ctx.stroke();

    ctx.strokeStyle = pal.bridgeArch;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(startX, yStart - 6);
    ctx.quadraticCurveTo(midX, archPeakY, endX, yEnd - 6);
    ctx.stroke();

    for (let c = 1; c < 11; c++) {
      const t = c / 11;
      const cx = startX + (endX - startX) * t;
      const archY = (1 - t) * (1 - t) * (yStart - 6) + 2 * (1 - t) * t * archPeakY + t * t * (yEnd - 6);
      const deckY = yStart + (yEnd - yStart) * t - Math.sin(t * Math.PI) * 15;

      ctx.strokeStyle = pal.bridgeCable;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, archY);
      ctx.lineTo(cx, deckY - 6);
      ctx.stroke();

      if (c % 2 === 0) {
        ctx.fillStyle = pal.bridgeLamp;
        ctx.beginPath();
        ctx.arc(cx, archY - 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  TypeRushRenderer.prototype._drawBridgeFront = function (ctx, br, camPx, baseRoadScreenY, pal) {
    const startX = br.start * this.pixelsPerMeter - camPx;
    const endX = br.end * this.pixelsPerMeter - camPx;
    const startInfo = this.getTerrainInfo(br.start);
    const endInfo = this.getTerrainInfo(br.end);
    const yStart = baseRoadScreenY + startInfo.roadY;
    const yEnd = baseRoadScreenY + endInfo.roadY;

    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 9;
    ctx.beginPath();
    for (let c = 0; c <= 14; c++) {
      const t = c / 14;
      const px = startX + (endX - startX) * t;
      const py = yStart + (yEnd - yStart) * t - Math.sin(t * Math.PI) * 15 + 15;
      if (c === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.strokeStyle = pal.bridgeRim;
    ctx.lineWidth = 5;
    ctx.stroke();
  };

  TypeRushRenderer.prototype._drawPineTree = function (ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 2;

    ctx.fillStyle = '#78350F';
    ctx.fillRect(-3.5, -14, 7, 14);
    ctx.strokeRect(-3.5, -14, 7, 14);

    const tiers = [
      { y: -12, w: 17, h: 20, fill: '#15803D' },
      { y: -25, w: 13, h: 18, fill: '#22C55E' },
      { y: -37, w: 9, h: 14, fill: '#4ADE80' }
    ];
    for (let i = 0; i < tiers.length; i++) {
      const tr = tiers[i];
      ctx.fillStyle = tr.fill;
      ctx.beginPath();
      ctx.moveTo(-tr.w, tr.y);
      ctx.lineTo(0, tr.y - tr.h);
      ctx.lineTo(tr.w, tr.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawSideBush = function (ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = '#15803D';
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x - r * 0.45, y, r * 0.65, 0, Math.PI * 2);
    ctx.arc(x + r * 0.45, y, r * 0.65, 0, Math.PI * 2);
    ctx.arc(x, y - r * 0.35, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.arc(x - r * 0.15, y - r * 0.44, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawCyberPylon = function (ctx, x, y, scale, neonColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 2;
    ctx.fillRect(-3, -46, 6, 46);
    ctx.strokeRect(-3, -46, 6, 46);

    ctx.fillStyle = neonColor;
    ctx.fillRect(-2, -43, 4, 24);

    ctx.beginPath();
    ctx.arc(0, -50, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawCyberBollard = function (ctx, x, y) {
    ctx.save();
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 1.8;
    this._roundRect(ctx, x - 5, y - 16, 10, 16, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(x - 3.5, y - 12, 7, 3);
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawPalmTree = function (ctx, x, y, scale, leanDir) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    const topX = leanDir * 8;
    const topY = -50;
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(leanDir * 2, -26, topX, topY);
    ctx.stroke();

    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // Coconuts
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.arc(topX - 2, topY + 3, 2.8, 0, Math.PI * 2);
    ctx.arc(topX + 3, topY + 3.5, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Palm fronds
    const fronds = [-2.5, -1.8, -0.7, 0.4, 1.2];
    for (let i = 0; i < fronds.length; i++) {
      const ang = fronds[i];
      const fx = topX + Math.cos(ang) * 20;
      const fy = topY + Math.sin(ang) * 14 + 4;
      ctx.strokeStyle = '#090C10';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(topX + Math.cos(ang) * 11, topY + Math.sin(ang) * 6 - 5, fx, fy);
      ctx.stroke();

      ctx.strokeStyle = i % 2 === 0 ? '#22C55E' : '#4ADE80';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawTropicalBush = function (ctx, x, y, r) {
    ctx.save();
    ctx.fillStyle = '#16A34A';
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x - r * 0.42, y, r * 0.62, 0, Math.PI * 2);
    ctx.arc(x + r * 0.42, y, r * 0.62, 0, Math.PI * 2);
    ctx.arc(x, y - r * 0.34, r * 0.74, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hibiscus-style warm flower dots
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(x - 4, y - 5, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawStartBanner = function (ctx, x, y) {
    ctx.save();
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 2;
    ctx.fillRect(x - 2, y - 58, 4, 58);
    ctx.strokeRect(x - 2, y - 58, 4, 58);

    ctx.fillStyle = '#A3E635';
    this._roundRect(ctx, x + 2, y - 56, 46, 18, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#090D04';
    ctx.font = '700 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('START', x + 25, y - 46.5);
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawMilestonePost = function (ctx, x, y, text) {
    ctx.save();
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 1.8;
    ctx.fillRect(x - 2, y - 34, 4, 34);
    ctx.strokeRect(x - 2, y - 34, 4, 34);

    ctx.fillStyle = '#F8FAFC';
    this._roundRect(ctx, x - 18, y - 47, 36, 18, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - 37.5);
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawFinishArch = function (ctx, x, y) {
    ctx.save();
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#090C10';
    ctx.lineWidth = 2;
    ctx.fillRect(x - 3, y - 82, 6, 82);
    ctx.strokeRect(x - 3, y - 82, 6, 82);

    const flagW = 48;
    const flagH = 24;
    const fx = x + 3;
    const fy = y - 80;
    const cell = 8;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#F8FAFC' : '#0F172A';
        ctx.fillRect(fx + c * cell, fy + r * cell, cell, cell);
      }
    }
    ctx.strokeRect(fx, fy, flagW, flagH);
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawBoostPad = function (ctx, x, y, slopeAngle, triggered, timeSec) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(slopeAngle);

    // Asphalt Turbo Pad base plate
    const padW = 46;
    const padH = 18;
    ctx.fillStyle = triggered ? 'rgba(30, 41, 59, 0.72)' : 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = triggered ? '#475569' : '#38BDF8';
    ctx.lineWidth = 1.8;
    this._roundRect(ctx, -padW * 0.5, -padH * 0.5, padW, padH, 4);
    ctx.fill();
    ctx.stroke();

    if (!triggered) {
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
      glow.addColorStop(0, 'rgba(163, 230, 53, 0.28)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, 0, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Animated glowing chevrons (>>>)
    const phase = ((timeSec || 0) * 6) % 3;
    for (let c = 0; c < 3; c++) {
      const cx = -12 + c * 11;
      const distPhase = Math.abs(((c - phase + 3) % 3));
      const pulse = triggered ? 0.25 : 0.45 + 0.55 * Math.max(0, 1 - distPhase * 0.65);
      ctx.strokeStyle = triggered
        ? 'rgba(100, 116, 139, 0.5)'
        : c === 2
          ? 'rgba(163, 230, 53, ' + pulse.toFixed(2) + ')'
          : 'rgba(56, 189, 248, ' + pulse.toFixed(2) + ')';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 4, -5);
      ctx.lineTo(cx + 2, 0);
      ctx.lineTo(cx - 4, 5);
      ctx.stroke();
    }

    ctx.restore();
  };

  TypeRushRenderer.prototype._drawSlipstreamEffect = function (ctx, camPx, baseRoadScreenY, player, source, strength, timeSec) {
    const pInfo = this.getTerrainInfo(player.distance);
    const sInfo = this.getTerrainInfo(source.distance);
    const px = player.distance * this.pixelsPerMeter - camPx + 22;
    const py = baseRoadScreenY + pInfo.roadY + (player.roadY || 0) * 10 - 15;
    const sx = source.distance * this.pixelsPerMeter - camPx - 24;
    const sy = baseRoadScreenY + sInfo.roadY + (source.roadY || 0) * 10 - 15;

    if (sx <= px + 6) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const offsetY = (i - 1) * 7;
      const wave = Math.sin((timeSec || 0) * 14 + i * 1.9) * 3.5;
      const alpha = (0.28 + 0.36 * strength) * (i === 1 ? 1.0 : 0.72);

      const grad = ctx.createLinearGradient(sx, sy + offsetY, px, py + offsetY);
      grad.addColorStop(0, 'rgba(125, 211, 252, 0.06)');
      grad.addColorStop(0.5, 'rgba(56, 189, 248, ' + alpha.toFixed(2) + ')');
      grad.addColorStop(1, 'rgba(163, 230, 53, ' + (alpha * 0.95).toFixed(2) + ')');

      ctx.strokeStyle = grad;
      ctx.lineWidth = i === 1 ? 2.4 : 1.6;
      ctx.setLineDash([16, 12]);
      ctx.lineDashOffset = -(timeSec || 0) * 180 - i * 14;
      ctx.beginPath();
      ctx.moveTo(sx, sy + offsetY);
      ctx.quadraticCurveTo((sx + px) * 0.5, (sy + py) * 0.5 + offsetY + wave, px, py + offsetY);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  };

  TypeRushRenderer.prototype._drawKartLabel = function (ctx, cx, ty, car) {
    const label = car.name || (car.isPlayer ? 'You' : 'Racer');
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(label).width;
    const tagW = textW + 12;
    const tagH = 16;
    const bx = cx - tagW * 0.5;
    const by = ty - tagH;

    ctx.fillStyle = car.isGhost
      ? 'rgba(14, 165, 233, 0.25)'
      : car.isPlayer
        ? (car.color || '#A3E635')
        : 'rgba(11, 14, 19, 0.88)';
    this._roundRect(ctx, bx, by, tagW, tagH, 4);
    ctx.fill();
    ctx.strokeStyle = car.isGhost ? '#7DD3FC' : car.isPlayer ? '#F8FAFC' : '#090C10';
    ctx.lineWidth = car.isPlayer ? 1.6 : 1.4;
    ctx.stroke();

    ctx.fillStyle = car.isGhost ? '#E0F2FE' : car.isPlayer ? (car.stripe || '#090D04') : '#F1F5F9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, by + tagH * 0.5 + 0.5);
  };

  TypeRushRenderer.prototype._drawOffscreenIndicator = function (ctx, edgeX, cy, isAhead, car, gapMeters) {
    const text = (gapMeters > 0 ? '+' : '') + gapMeters + 'm';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    const boxW = ctx.measureText(text).width + 24;
    const boxH = 22;
    const bx = isAhead ? edgeX - boxW : edgeX;
    const by = cy - boxH * 0.5;

    ctx.fillStyle = 'rgba(11, 14, 19, 0.92)';
    this._roundRect(ctx, bx, by, boxW, boxH, 5);
    ctx.fill();
    ctx.strokeStyle = car.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = car.color;
    ctx.beginPath();
    if (isAhead) {
      ctx.moveTo(bx + boxW - 6, cy);
      ctx.lineTo(bx + boxW - 12, cy - 4);
      ctx.lineTo(bx + boxW - 12, cy + 4);
    } else {
      ctx.moveTo(bx + 6, cy);
      ctx.lineTo(bx + 12, cy - 4);
      ctx.lineTo(bx + 12, cy + 4);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F1F5F9';
    ctx.textAlign = isAhead ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, isAhead ? bx + 7 : bx + boxW - 7, cy + 0.5);
  };

  // Detailed Illustrated Side-View Hill-Climb Go-Kart with Scarf, Spoiler, Nitro Jet & Headlight Cone
  TypeRushRenderer.prototype._drawSideGoKart = function (ctx, cx, cy, slopeAngle, car, isMoving, timeSec) {
    const nitroOn = (car.nitroTimer || 0) > 0;
    const wheeliePitch = nitroOn ? -0.055 : 0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(slopeAngle + (car.tiltAngle || 0) * 0.12 + wheeliePitch);

    const outline = '#090C10';

    // 1. Soft Volumetric Headlight Beam Cone (brighter & wider during Nitro)
    const beamLen = nitroOn ? 104 : 86;
    const beamGrad = ctx.createLinearGradient(22, -7, beamLen, -7);
    beamGrad.addColorStop(0, nitroOn ? 'rgba(125, 211, 252, 0.45)' : 'rgba(254, 249, 195, 0.34)');
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(22, -8);
    ctx.lineTo(beamLen, nitroOn ? -26 : -22);
    ctx.lineTo(beamLen, 5);
    ctx.lineTo(22, -4);
    ctx.closePath();
    ctx.fill();

    // 2. Speed wake lines when moving fast (intense cyan/lime lines during Nitro)
    if (isMoving && (car.speed > 105 || nitroOn)) {
      const intensity = nitroOn ? 1.25 : Math.min(1, (car.speed - 105) / 140);
      ctx.strokeStyle = nitroOn
        ? 'rgba(56, 189, 248, 0.85)'
        : car.isPlayer
          ? 'rgba(163, 230, 53, ' + (0.58 * intensity).toFixed(2) + ')'
          : 'rgba(241, 245, 249, ' + (0.36 * intensity).toFixed(2) + ')';
      ctx.lineWidth = nitroOn ? 2.6 : 2;
      ctx.beginPath();
      ctx.moveTo(-28, -10);
      ctx.lineTo(-38 - 18 * intensity, -10);
      ctx.moveTo(-28, -19);
      ctx.lineTo(-36 - 16 * intensity, -19);
      if (nitroOn) {
        ctx.moveTo(-24, -29);
        ctx.lineTo(-48, -29);
      }
      ctx.stroke();
    }

    // 2b. Multi-Stage Nitro Exhaust Jet Flame & Aerodynamic Shock Cone
    if (nitroOn) {
      const tNow = timeSec || 0;
      const flicker = 0.85 + Math.sin(tNow * 62) * 0.2 + Math.cos(tNow * 37) * 0.12;
      const flameLen = 46 * flicker;

      // Aerodynamic nose slipstream shock arc
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(16, -24);
      ctx.quadraticCurveTo(36, -11, 24, 3);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(10, -28);
      ctx.quadraticCurveTo(38, -11, 21, 5);
      ctx.stroke();
      ctx.restore();

      // Tailpipe plasma & combustion flame jet
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(-30, -21.5);
      ctx.rotate(-0.34);

      const outerGrad = ctx.createLinearGradient(0, 0, -flameLen, 0);
      outerGrad.addColorStop(0, '#38BDF8');
      outerGrad.addColorStop(0.45, '#0EA5E9');
      outerGrad.addColorStop(0.8, 'rgba(99, 102, 241, 0.45)');
      outerGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.moveTo(3, -8.5);
      ctx.lineTo(-flameLen, 0);
      ctx.lineTo(3, 8.5);
      ctx.closePath();
      ctx.fill();

      const midGrad = ctx.createLinearGradient(0, 0, -flameLen * 0.72, 0);
      midGrad.addColorStop(0, '#FB923C');
      midGrad.addColorStop(0.55, '#F97316');
      midGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = midGrad;
      ctx.beginPath();
      ctx.moveTo(2, -5.2);
      ctx.lineTo(-flameLen * 0.72, 0);
      ctx.lineTo(2, 5.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.moveTo(2, -2.8);
      ctx.lineTo(-flameLen * 0.42, 0);
      ctx.lineTo(2, 2.8);
      ctx.closePath();
      ctx.fill();

      // Exhaust spark rings popping backwards
      for (let sp = 0; sp < 2; sp++) {
        const spDist = ((tNow * 140 + sp * 22) % 36) + 12;
        ctx.fillStyle = sp === 0 ? '#FEF08A' : '#7DD3FC';
        ctx.globalAlpha = Math.max(0, 1 - spDist / 50);
        ctx.beginPath();
        ctx.arc(-spDist, (sp === 0 ? -1 : 1) * Math.sin(tNow * 25 + sp) * 3, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Ground shadow
    ctx.fillStyle = nitroOn ? 'rgba(56, 189, 248, 0.28)' : 'rgba(9, 11, 14, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 2, nitroOn ? 30 : 27, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 4. Fluttering Wind Scarf behind driver's neck
    if (isMoving || car.speed > 10) {
      const waveAmp = 2 + Math.min(4, car.speed / 45);
      const waveOffset = Math.sin((timeSec || 0) * 18 + (car.isPlayer ? 0 : 2)) * waveAmp;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5, -21);
      ctx.quadraticCurveTo(-15, -24 + waveOffset * 0.5, -23, -21 + waveOffset);
      ctx.stroke();

      ctx.strokeStyle = car.color || '#A3E635';
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    // 5. Rear Exposed Engine & Chrome Exhaust + Mini GT Wing
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    this._roundRect(ctx, -24, -17, 12, 11, 2);
    ctx.fill();
    ctx.stroke();

    // Exhaust pipe
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(-22, -15);
    ctx.lineTo(-31, -20);
    ctx.lineTo(-29, -23);
    ctx.lineTo(-20, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rear mini wing spoiler
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-19, -24, 2.5, 8);
    ctx.fillStyle = car.color;
    this._roundRect(ctx, -24, -27, 11, 4, 1.5);
    ctx.fill();
    ctx.stroke();

    // 6. Cartoon Driver Torso, Arm & Glossy Helmet
    ctx.fillStyle = car.accent || '#365314';
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.lineTo(-4, -23);
    ctx.lineTo(5, -21);
    ctx.lineTo(5, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(9, -15);
    ctx.stroke();

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(10, -10);
    ctx.lineTo(7, -19);
    ctx.stroke();

    // Helmet
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-1, -27, 7.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helmet stripe + highlight
    ctx.fillStyle = car.color;
    ctx.fillRect(-7.5, -30, 8, 3.2);

    // Visor
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(1, -29);
    ctx.lineTo(7.2, -27.5);
    ctx.lineTo(6.6, -24);
    ctx.lineTo(1, -24.5);
    ctx.closePath();
    ctx.fill();

    // Visor specular dot
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(4.2, -26.8, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // 7. Shaded Go-Kart Side Body Fairing & Nose Cone
    const bodyGrad = ctx.createLinearGradient(0, -14, 0, -2);
    bodyGrad.addColorStop(0, car.color);
    bodyGrad.addColorStop(1, car.accent);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-23, -6);
    ctx.lineTo(-19, -13);
    ctx.lineTo(8, -13);
    ctx.lineTo(25, -8.5);
    ctx.quadraticCurveTo(29, -5, 26, -2);
    ctx.lineTo(-23, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Racing stripe
    ctx.fillStyle = car.stripe;
    ctx.fillRect(-10, -10, 24, 3);

    // Headlight lens & Brake flash
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(25, -6, 2.6, 0, Math.PI * 2);
    ctx.fill();

    if (car.brakeFlash > 0) {
      ctx.fillStyle = '#FF2A2A';
      ctx.shadowColor = '#EF4444';
      ctx.shadowBlur = 10;
      ctx.fillRect(-24, -10, 3.5, 4.5);
      ctx.shadowBlur = 0;
    }

    // 8. Suspension Struts & Spinning Knobby Tires
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(-14, -2);
    ctx.moveTo(15, -7);
    ctx.lineTo(15, -1.5);
    ctx.stroke();

    const wheelRot = car.wheelRot || 0;
    this._drawWheel(ctx, -14, -2, 8.6, wheelRot, outline);
    this._drawWheel(ctx, 15, -1.5, 7.2, wheelRot, outline);

    ctx.restore();
  };

  TypeRushRenderer.prototype._drawWheel = function (ctx, x, y, r, rot, outline) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    ctx.fillStyle = '#181C24';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, 0);
    ctx.lineTo(r * 0.42, 0);
    ctx.moveTo(0, -r * 0.42);
    ctx.lineTo(0, r * 0.42);
    ctx.stroke();

    ctx.restore();
  };

  TypeRushRenderer.prototype._roundRect = function (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  global.TypeRushRenderer = TypeRushRenderer;
})(window);
