/**
 * Sequenciador de 16 passos — Bateria Eletrônica
 */

(() => {
  const STEPS = 16;
  const MIN_BPM = 50;
  const MAX_BPM = 190;

  const TRACKS = [
    { id: "kick", name: "Bumbo" },
    { id: "snare", name: "Caixa" },
    { id: "hihatClosed", name: "Chimbal Fechado" },
    { id: "hihatOpen", name: "Chimbal Aberto" },
    { id: "crash", name: "Prato" },
    { id: "tomHigh", name: "Tom Agudo" },
    { id: "tomLow", name: "Tom Grave" },
    { id: "clap", name: "Palmas" },
  ];

  // 3 batidas prontas (Funk, Samba e Rock)
  const PRESETS = {
    funk: {
      label: "Funk",
      bpm: 105,
      pattern: {
        kick:        [1, 0, 0, 0,  0, 0, 0, 1,  0, 0, 1, 0,  0, 0, 0, 0],
        snare:       [0, 0, 0, 0,  1, 0, 0, 0,  0, 1, 0, 0,  1, 0, 0, 1],
        hihatClosed: [1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 0, 0],
        hihatOpen:   [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 1, 0],
        crash:       [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
        tomHigh:     [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
        tomLow:      [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
        clap:        [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0],
      },
    },
    samba: {
      label: "Samba",
      bpm: 102,
      pattern: {
        kick:        [1, 0, 0, 1,  1, 0, 0, 1,  1, 0, 0, 1,  1, 0, 0, 1],
        snare:       [1, 0, 1, 1,  0, 1, 0, 1,  0, 0, 1, 0,  1, 0, 1, 0],
        hihatClosed: [1, 1, 0, 1,  1, 1, 0, 1,  1, 1, 0, 1,  1, 1, 0, 1],
        hihatOpen:   [0, 0, 1, 0,  0, 0, 1, 0,  0, 0, 1, 0,  0, 0, 1, 0],
        crash:       [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
        tomHigh:     [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 1, 0, 0],
        tomLow:      [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0],
        clap:        [1, 0, 0, 1,  0, 0, 1, 0,  0, 0, 1, 0,  1, 0, 0, 0],
      },
    },
    rock: {
      label: "Rock",
      bpm: 122,
      pattern: {
        kick:        [1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 1, 0,  0, 0, 0, 0],
        snare:       [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0],
        hihatClosed: [0, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0],
        hihatOpen:   [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
        crash:       [1, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
        tomHigh:     [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 1, 0],
        tomLow:      [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 1],
        clap:        [0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0, 0],
      },
    },
  };

  // Estado
  const synth = new window.DrumSynth();
  let grid = {};
  let muted = {};
  let bpm = PRESETS.funk.bpm;
  let isPlaying = false;
  let currentStep = 0;
  let nextNoteTime = 0;
  let schedulerTimerId = null;
  let lastVisualStep = -1;
  let visualQueue = [];
  let rafId = null;
  let tapTimes = [];

  // Referências DOM
  const sequencerGridEl = document.getElementById("sequencerGrid");
  const playBtn = document.getElementById("playBtn");
  const playIcon = document.getElementById("playIcon");
  const playLabel = document.getElementById("playLabel");
  const statusLed = document.getElementById("statusLed");
  const bpmSlider = document.getElementById("bpmSlider");
  const bpmValue = document.getElementById("bpmValue");
  const bpmDown = document.getElementById("bpmDown");
  const bpmUp = document.getElementById("bpmUp");
  const tapTempoBtn = document.getElementById("tapTempoBtn");
  const masterVolumeSlider = document.getElementById("masterVolume");
  const clearBtn = document.getElementById("clearBtn");
  const presetButtons = Array.from(document.querySelectorAll(".btn-preset"));

  const stepIndicators = [];
  const stepButtons = {};
  const trackPads = {};
  const trackRows = {};
  const muteButtons = {};

  function createEmptyGrid() {
    const empty = {};
    TRACKS.forEach((track) => {
      empty[track.id] = Array(STEPS).fill(false);
    });
    return empty;
  }

  function initState() {
    TRACKS.forEach((track) => {
      muted[track.id] = false;
    });
    grid = createEmptyGrid();
  }

  function buildGridDOM() {
    sequencerGridEl.innerHTML = "";

    // Linha de cabeçalho (números 1 a 16)
    const headerRow = document.createElement("div");
    headerRow.className = "grid-row grid-header-row";

    const spacer = document.createElement("div");
    spacer.className = "header-spacer";
    spacer.textContent = "INSTRUMENTO";
    headerRow.appendChild(spacer);

    for (let step = 0; step < STEPS; step++) {
      const ind = document.createElement("div");
      ind.className = "step-indicator" + (step % 4 === 0 ? " beat-start" : "");
      ind.textContent = String(step + 1);
      headerRow.appendChild(ind);
      stepIndicators[step] = ind;
    }

    sequencerGridEl.appendChild(headerRow);

    // Linhas dos 8 instrumentos
    TRACKS.forEach((track) => {
      const row = document.createElement("div");
      row.className = "grid-row";
      row.dataset.track = track.id;
      trackRows[track.id] = row;

      // Coluna fixa do instrumento (Botão de teste + Mute)
      const info = document.createElement("div");
      info.className = "track-info";

      const pad = document.createElement("button");
      pad.type = "button";
      pad.className = "track-pad";
      pad.title = `Testar ${track.name}`;
      pad.innerHTML = `<span>${track.name}</span><span class="track-dot" aria-hidden="true"></span>`;
      pad.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        synth.trigger(track.id);
        flashTrackPad(track.id);
      });
      trackPads[track.id] = pad;

      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.className = "btn-mute";
      muteBtn.textContent = "M";
      muteBtn.title = `Silenciar ${track.name}`;
      muteBtn.setAttribute("aria-label", `Silenciar ${track.name}`);
      muteBtn.addEventListener("click", () => toggleMute(track.id));
      muteButtons[track.id] = muteBtn;

      info.appendChild(pad);
      info.appendChild(muteBtn);
      row.appendChild(info);

      // 16 botões de passo
      stepButtons[track.id] = [];
      for (let step = 0; step < STEPS; step++) {
        const btn = document.createElement("button");
        btn.type = "button";
        const isAltGroup = Math.floor(step / 4) % 2 === 1;
        btn.className = "step-btn" + (isAltGroup ? " group-alt" : "");
        btn.setAttribute("aria-label", `${track.name}, passo ${step + 1}`);
        btn.setAttribute("aria-pressed", "false");

        btn.addEventListener("click", () => {
          toggleStep(track.id, step);
        });

        row.appendChild(btn);
        stepButtons[track.id][step] = btn;
      }

      sequencerGridEl.appendChild(row);
    });
  }

  function flashTrackPad(trackId) {
    const pad = trackPads[trackId];
    if (!pad) return;
    pad.classList.add("triggered");
    clearTimeout(pad._flashTimer);
    pad._flashTimer = setTimeout(() => {
      pad.classList.remove("triggered");
    }, 110);
  }

  function toggleStep(trackId, step) {
    const nextVal = !grid[trackId][step];
    grid[trackId][step] = nextVal;
    updateStepButtonUI(trackId, step);
    clearActivePresetBadge();

    // Toca uma prévia suave ao ativar um passo quando estiver parado
    if (nextVal && !isPlaying && !muted[trackId]) {
      synth.trigger(trackId);
      flashTrackPad(trackId);
    }
  }

  function toggleMute(trackId) {
    muted[trackId] = !muted[trackId];
    const isMuted = muted[trackId];
    muteButtons[trackId].classList.toggle("is-muted", isMuted);
    trackPads[trackId].classList.toggle("muted", isMuted);
    trackRows[trackId].classList.toggle("row-muted", isMuted);
  }

  function updateStepButtonUI(trackId, step) {
    const btn = stepButtons[trackId][step];
    const active = Boolean(grid[trackId][step]);
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }

  function renderFullGrid() {
    TRACKS.forEach((track) => {
      for (let step = 0; step < STEPS; step++) {
        updateStepButtonUI(track.id, step);
      }
    });
  }

  function setBpm(newBpm) {
    bpm = Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(newBpm)));
    bpmSlider.value = String(bpm);
    bpmValue.textContent = String(bpm);
  }

  function clearActivePresetBadge() {
    presetButtons.forEach((b) => b.classList.remove("active"));
  }

  function loadPreset(presetKey) {
    const preset = PRESETS[presetKey];
    if (!preset) return;

    TRACKS.forEach((track) => {
      const source = preset.pattern[track.id] || Array(STEPS).fill(0);
      grid[track.id] = source.map((v) => Boolean(v));
    });

    setBpm(preset.bpm);
    renderFullGrid();

    presetButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.preset === presetKey);
    });
  }

  function clearPattern() {
    grid = createEmptyGrid();
    renderFullGrid();
    clearActivePresetBadge();
  }

  // Agendador Web Audio de alta precisão (lookahead)
  const LOOKAHEAD_MS = 25;
  const SCHEDULE_AHEAD_SEC = 0.1;

  function scheduleStep(stepIndex, time) {
    const triggeredTracks = [];

    TRACKS.forEach((track) => {
      if (grid[track.id][stepIndex] && !muted[track.id]) {
        synth.trigger(track.id, time);
        triggeredTracks.push(track.id);
      }
    });

    visualQueue.push({ step: stepIndex, time, triggeredTracks });
  }

  function advanceStep() {
    const secondsPerBeat = 60.0 / bpm;
    const secondsPer16th = secondsPerBeat / 4.0;
    nextNoteTime += secondsPer16th;
    currentStep = (currentStep + 1) % STEPS;
  }

  function scheduler() {
    const ctx = synth.ctx;
    if (!ctx) return;

    while (nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      scheduleStep(currentStep, nextNoteTime);
      advanceStep();
    }
  }

  function updateVisualPlayhead(stepIndex, triggeredTracks) {
    if (lastVisualStep >= 0) {
      stepIndicators[lastVisualStep].classList.remove("current");
      TRACKS.forEach((track) => {
        stepButtons[track.id][lastVisualStep].classList.remove("current");
      });
    }

    if (stepIndex >= 0) {
      stepIndicators[stepIndex].classList.add("current");
      TRACKS.forEach((track) => {
        stepButtons[track.id][stepIndex].classList.add("current");
      });
      triggeredTracks.forEach((trackId) => flashTrackPad(trackId));
    }

    lastVisualStep = stepIndex;
  }

  function drawLoop() {
    if (!isPlaying || !synth.ctx) return;

    const now = synth.ctx.currentTime;
    while (visualQueue.length > 0 && visualQueue[0].time <= now + 0.015) {
      const item = visualQueue.shift();
      updateVisualPlayhead(item.step, item.triggeredTracks);
    }

    rafId = requestAnimationFrame(drawLoop);
  }

  function startPlayback() {
    const ctx = synth.init();
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    isPlaying = true;
    currentStep = 0;
    visualQueue = [];
    nextNoteTime = ctx.currentTime + 0.04;

    playBtn.classList.add("is-playing");
    playIcon.textContent = "■";
    playLabel.textContent = "PARAR";
    statusLed.classList.add("playing");

    schedulerTimerId = setInterval(scheduler, LOOKAHEAD_MS);
    scheduler();
    rafId = requestAnimationFrame(drawLoop);
  }

  function stopPlayback() {
    isPlaying = false;
    clearInterval(schedulerTimerId);
    schedulerTimerId = null;
    cancelAnimationFrame(rafId);
    rafId = null;
    visualQueue = [];

    updateVisualPlayhead(-1, []);

    playBtn.classList.remove("is-playing");
    playIcon.textContent = "▶";
    playLabel.textContent = "TOCAR";
    statusLed.classList.remove("playing");
  }

  function togglePlayback() {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  }

  function handleTapTempo() {
    const now = performance.now();
    tapTempoBtn.classList.add("flash");
    setTimeout(() => tapTempoBtn.classList.remove("flash"), 120);

    if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2000) {
      tapTimes = [];
    }
    tapTimes.push(now);
    if (tapTimes.length > 5) {
      tapTimes.shift();
    }

    if (tapTimes.length >= 2) {
      let totalDiff = 0;
      for (let i = 1; i < tapTimes.length; i++) {
        totalDiff += tapTimes[i] - tapTimes[i - 1];
      }
      const avgMs = totalDiff / (tapTimes.length - 1);
      const calculatedBpm = 60000 / avgMs;
      setBpm(calculatedBpm);
    }
  }

  function bindEvents() {
    playBtn.addEventListener("click", togglePlayback);

    bpmSlider.addEventListener("input", (e) => {
      setBpm(Number(e.target.value));
    });

    bpmDown.addEventListener("click", () => setBpm(bpm - 1));
    bpmUp.addEventListener("click", () => setBpm(bpm + 1));
    tapTempoBtn.addEventListener("click", handleTapTempo);

    masterVolumeSlider.addEventListener("input", (e) => {
      synth.setVolume(Number(e.target.value) / 100);
    });

    presetButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        loadPreset(btn.dataset.preset);
      });
    });

    clearBtn.addEventListener("click", clearPattern);

    // Atalho de teclado: Espaço para tocar/parar
    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" && e.target.tagName !== "INPUT" && e.target.tagName !== "BUTTON") {
        e.preventDefault();
        togglePlayback();
      }
    });
  }

  // Inicialização
  initState();
  buildGridDOM();
  bindEvents();
  loadPreset("funk");
})();
