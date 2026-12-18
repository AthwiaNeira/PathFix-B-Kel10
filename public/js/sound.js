(function () {
  var BGM_KEY = 'pathfixMusicMuted';
  var STEP_KEY = 'pathfixMusicStep';
  var ctx = null;
  var bgmMuted = false;
  var bgmTimer = null;
  var bgmStep = 0;
  var bgmPlaying = false;

  try {
    bgmMuted = localStorage.getItem(BGM_KEY) === '1';
    bgmStep = Number(sessionStorage.getItem(STEP_KEY)) || 0;
  } catch (e) {}

  function getCtx() {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function tone(freq, type, dur, vol, delay, endFreq, isMusic) {
    if (isMusic && bgmMuted) return;
    var c = getCtx();
    if (!c || !freq) return;
    if (c.state === 'suspended') return;
    var start = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol || 0.12, start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  // ===== LAGU LATAR CERIA & HALUS (BERPUTAR TERUS DI SEMUA HALAMAN) =====
  var melody = [
    523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
    523.25, 587.33, 659.25, 783.99, 1046.50, 880.00, 783.99, 0,
    659.25, 783.99, 880.00, 783.99, 659.25, 587.33, 523.25, 587.33,
    659.25, 783.99, 659.25, 587.33, 523.25, 0, 392.00, 0
  ];

  var bass = [
    130.81, 0, 196.00, 0, 220.00, 0, 164.81, 0,
    146.83, 0, 220.00, 0, 196.00, 0, 146.83, 0,
    174.61, 0, 261.63, 0, 164.81, 0, 246.94, 0,
    146.83, 0, 196.00, 0, 130.81, 0, 196.00, 0
  ];

  function startMusic() {
    if (bgmMuted || bgmPlaying) return;
    var c = getCtx();
    if (!c) return;
    bgmPlaying = true;

    function tick() {
      if (bgmMuted) {
        stopMusic();
        return;
      }
      if (c.state === 'suspended') {
        c.resume().catch(function () {});
        return;
      }
      var m = melody[bgmStep % melody.length];
      var b = bass[bgmStep % bass.length];
      if (m > 0) tone(m, 'triangle', 0.21, 0.048, 0, null, true);
      if (b > 0) tone(b, 'sine', 0.30, 0.042, 0, null, true);
      bgmStep = (bgmStep + 1) % melody.length;
      try { sessionStorage.setItem(STEP_KEY, String(bgmStep)); } catch (e) {}
    }

    tick();
    bgmTimer = setInterval(tick, 225);
  }

  function stopMusic() {
    bgmPlaying = false;
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  // ===== EFEK SUARA TOMBOL & GAMEPLAY =====
  function playStart() {
    tone(180, 'triangle', 0.12, 0.16, 0, 95, false);
    tone(523.25, 'triangle', 0.15, 0.14, 0.02, null, false);
    tone(659.25, 'triangle', 0.15, 0.14, 0.09, null, false);
    tone(783.99, 'triangle', 0.17, 0.14, 0.16, null, false);
    tone(1046.5, 'sine', 0.28, 0.15, 0.23, null, false);
  }

  function playType() {
    var pitch = 780 + Math.random() * 240;
    tone(pitch, 'square', 0.02, 0.028, 0, pitch * 0.55, false);
  }

  function playDing() {
    tone(1318.5, 'sine', 0.34, 0.14, 0, null, false);
    tone(1975.5, 'sine', 0.26, 0.08, 0.04, null, false);
  }

  function playRaka() {
    tone(460, 'sine', 0.09, 0.13, 0, 580, false);
    tone(690, 'triangle', 0.14, 0.12, 0.09, 770, false);
  }

  function playCard(index) {
    var notes = [523.25, 587.33, 659.25, 783.99, 880];
    var f = notes[(index || 0) % notes.length];
    tone(f, 'triangle', 0.13, 0.13, 0, f * 1.08, false);
  }

  // Suara empuk saat kartu masuk mengisi kotak grid
  function playDrop() {
    tone(330, 'sine', 0.07, 0.13, 0, 520, false);
    tone(660, 'triangle', 0.11, 0.11, 0.045, 780, false);
  }

  // Suara "TRIRING~!" berbeda & berkilau untuk Check Layout Mission 1, 2, dan 3
  function playCheck(missionId) {
    if (missionId === 1) {
      // Mission 1: Triring cerah nada C Mayor
      tone(523.25, 'sine', 0.14, 0.14, 0.00, null, false);
      tone(659.25, 'sine', 0.14, 0.14, 0.07, null, false);
      tone(783.99, 'triangle', 0.18, 0.14, 0.14, null, false);
      tone(1046.5, 'sine', 0.38, 0.16, 0.21, null, false);
      tone(1567.98, 'sine', 0.32, 0.09, 0.27, null, false);
    } else if (missionId === 2) {
      // Mission 2: Triring ekspansi berkilau nada D Mayor
      tone(587.33, 'triangle', 0.13, 0.14, 0.00, null, false);
      tone(739.99, 'triangle', 0.13, 0.14, 0.065, null, false);
      tone(880.00, 'sine', 0.16, 0.15, 0.13, null, false);
      tone(1174.66, 'sine', 0.35, 0.16, 0.195, null, false);
      tone(1479.98, 'sine', 0.35, 0.12, 0.26, null, false);
      tone(1760.00, 'sine', 0.32, 0.08, 0.32, null, false);
    } else {
      // Mission 3: Triring megah fanfare nada E Mayor
      tone(659.25, 'triangle', 0.13, 0.15, 0.00, null, false);
      tone(830.61, 'triangle', 0.13, 0.15, 0.06, null, false);
      tone(987.77, 'sine', 0.15, 0.15, 0.12, null, false);
      tone(1318.51, 'sine', 0.32, 0.17, 0.18, null, false);
      tone(1661.22, 'sine', 0.32, 0.13, 0.24, null, false);
      tone(1975.53, 'sine', 0.42, 0.11, 0.30, null, false);
    }
  }

  function playCta() {
    tone(523.25, 'triangle', 0.12, 0.14, 0, null, false);
    tone(659.25, 'triangle', 0.12, 0.14, 0.08, null, false);
    tone(783.99, 'triangle', 0.14, 0.14, 0.16, null, false);
    tone(1046.5, 'sine', 0.30, 0.16, 0.24, null, false);
  }

  function playError() {
    tone(240, 'triangle', 0.14, 0.13, 0, 170, false);
    tone(175, 'triangle', 0.20, 0.13, 0.12, 130, false);
  }

  function playUtil() {
    tone(600, 'triangle', 0.055, 0.09, 0, 460, false);
  }

  function updateButton() {
    var btn = document.getElementById('musicToggleBtn');
    if (!btn) return;
    btn.textContent = bgmMuted ? '🔇 Musik: OFF' : '🎵 Musik: ON';
    btn.classList.toggle('sound-off', bgmMuted);
  }

  function toggleMusic() {
    bgmMuted = !bgmMuted;
    try { localStorage.setItem(BGM_KEY, bgmMuted ? '1' : '0'); } catch (e) {}
    updateButton();
    if (bgmMuted) {
      stopMusic();
    } else {
      playUtil();
      startMusic();
    }
  }

  window.PathFixSound = {
    startMusic: startMusic,
    stopMusic: stopMusic,
    toggleMusic: toggleMusic,
    playStart: playStart,
    playType: playType,
    playDing: playDing,
    playRaka: playRaka,
    playCard: playCard,
    playDrop: playDrop,
    playCheck: playCheck,
    playCta: playCta,
    playError: playError,
    playUtil: playUtil
  };

  function tryStartEverywhere() {
    if (!bgmMuted) {
      startMusic();
    }
  }

  function initSoundUI() {
    updateButton();
    var btn = document.getElementById('musicToggleBtn');
    if (btn) {
      btn.addEventListener('click', toggleMusic);
    }

    // Langsung coba jalankan musik saat halaman terbuka
    tryStartEverywhere();

    // Cadangan aturan browser Chrome: jika ditahan sebelum klik pertama, langsung jalan saat sentuhan/klik pertama di mana saja
    ['pointerdown', 'keydown'].forEach(function (ev) {
      document.addEventListener(ev, function () {
        var c = getCtx();
        if (c && c.state === 'suspended') {
          c.resume().then(tryStartEverywhere).catch(function () {});
        } else {
          tryStartEverywhere();
        }
      }, { passive: true });
    });

    document.addEventListener('click', function (e) {
      var el = e.target.closest('button, .btn');
      if (!el || el.dataset.sound === 'custom') return;
      playUtil();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSoundUI);
  } else {
    initSoundUI();
  }
})();