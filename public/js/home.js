(function () {
  var startScreen = document.getElementById('homeStartScreen');
  var introScreen = document.getElementById('homeIntroScreen');
  var startBtn = document.getElementById('startGameBtn');
  if (!startScreen || !introScreen || !startBtn) return;

  var storyTextEl = document.getElementById('storyText');
  var cursorEl = document.getElementById('typeCursor');
  var missionsSection = document.getElementById('missionsSection');
  var closingSection = document.getElementById('closingSection');
  var skipBtn = document.getElementById('skipTypeBtn');
  var rakaCard = document.getElementById('rakaHomeCard');
  var rakaTipEl = document.getElementById('rakaHomeTip');
  var missionCards = Array.from(document.querySelectorAll('.riso-mission-card'));
  var goMission1Btn = document.getElementById('goMission1Btn');

  var sound = window.PathFixSound || {
    startMusic: function () {},
    playStart: function () {},
    playType: function () {},
    playDing: function () {},
    playRaka: function () {},
    playCard: function () {},
    playCta: function () {},
    playUtil: function () {}
  };

  var fullStory =
    'NusaKirim Fulfillment adalah perusahaan logistik dan e-commerce fulfillment di kawasan industri Cikarang, Jawa Barat. Bisnisnya tumbuh cepat, dan perpindahan material antardepartemen di gudang makin tinggi.\n\n' +
    'Kamu adalah Junior Facility Planner yang baru direkrut. Tugasmu merancang, mengevaluasi, dan memperbaiki tata letak gudang agar perpindahan material lebih efisien. Engineer Raka, seorang senior engineer, akan menjadi mentormu.';

  var rakaTips = [
    'Halo Planner baru! Jangan buru-buru menggeser ruangan. Baca dulu angka perpindahan material tertinggi di tabel sebelum memutuskan posisi.',
    'Tips dari saya: makin sering dua area saling kirim barang, makin besar dampaknya jika mereka diletakkan berjauhan.',
    'Ingat ya, saya hanya mentor — bukan pembuat jawaban otomatis. Kamu yang menganalisis data, saya bantu beri petunjuk saat macet!'
  ];

  var tipIndex = 0;
  var typeTimer = null;
  var charIndex = 0;

  function revealLowerSections() {
    if (missionsSection) missionsSection.classList.add('is-visible');
    if (closingSection) closingSection.classList.add('is-visible');
    if (cursorEl) cursorEl.style.display = 'none';
    if (skipBtn) skipBtn.style.display = 'none';
  }

  function stopTyping() {
    if (typeTimer) {
      clearTimeout(typeTimer);
      typeTimer = null;
    }
  }

  function finishTyping(withDing) {
    stopTyping();
    storyTextEl.textContent = fullStory;
    revealLowerSections();
    if (withDing) sound.playDing();
  }

  function startTyping() {
    stopTyping();
    storyTextEl.textContent = '';
    charIndex = 0;
    if (cursorEl) cursorEl.style.display = 'inline-block';
    if (skipBtn) skipBtn.style.display = 'inline-flex';
    if (missionsSection) missionsSection.classList.remove('is-visible');
    if (closingSection) closingSection.classList.remove('is-visible');

    function step() {
      if (charIndex >= fullStory.length) {
        finishTyping(true);
        return;
      }
      var ch = fullStory.charAt(charIndex);
      storyTextEl.textContent += ch;
      charIndex++;

      if (ch !== ' ' && ch !== '\n' && charIndex % 2 === 0) {
        sound.playType();
      }

      var delay = 22;
      if (ch === '.' || ch === '!') delay = 180;
      else if (ch === ',') delay = 90;
      else if (ch === '\n') delay = 220;

      typeTimer = setTimeout(step, delay);
    }

    typeTimer = setTimeout(step, 240);
  }

  startBtn.addEventListener('click', function () {
    sound.playStart();
    sound.startMusic();
    startScreen.classList.add('is-hidden');
    introScreen.classList.remove('is-hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    startTyping();
  });

  if (skipBtn) {
    skipBtn.addEventListener('click', function () {
      sound.playUtil();
      finishTyping(true);
    });
  }

  if (rakaCard && rakaTipEl) {
    rakaCard.addEventListener('click', function () {
      sound.playRaka();
      tipIndex = (tipIndex + 1) % rakaTips.length;
      rakaTipEl.textContent = rakaTips[tipIndex];
      rakaCard.classList.remove('raka-bounce');
      void rakaCard.offsetWidth;
      rakaCard.classList.add('raka-bounce');
    });
  }

  missionCards.forEach(function (card, idx) {
    card.addEventListener('click', function () {
      sound.playCard(idx);
      missionCards.forEach(function (c) { c.classList.remove('is-active'); });
      card.classList.add('is-active');
    });
  });

  if (goMission1Btn) {
    goMission1Btn.addEventListener('pointerdown', function () {
      sound.playCta();
    });
  }

  try {
    var saved = JSON.parse(localStorage.getItem('pathfixProgress')) || {};
    ['m1', 'm2', 'm3'].forEach(function (key) {
      var data = saved[key];
      var badge = document.getElementById('status-' + key);
      if (data && badge) {
        var ok = data.constraintMet !== false;
        badge.textContent = ok
          ? '✓ SELESAI • LD ' + data.score
          : '⚠ PERLU PERBAIKAN';
        badge.classList.add(ok ? 'done' : 'warn');
      }
    });
    if (saved.m1 && saved.m2 && saved.m3) {
      var badge4 = document.getElementById('status-m4');
      if (badge4) {
        badge4.textContent = '★ SIAP DIEVALUASI';
        badge4.classList.add('done');
      }
    }
  } catch (e) {}
})();