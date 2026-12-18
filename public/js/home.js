(function () {
  var startScreen = document.getElementById('homeStartScreen');
  var introScreen = document.getElementById('homeIntroScreen');
  var startBtn = document.getElementById('startGameBtn');
  if (!startScreen || !introScreen || !startBtn) return;

  var INTRO_KEY = 'pathfixIntroOpen';
  var storyTextEl = document.getElementById('storyText');
  var cursorEl = document.getElementById('typeCursor');
  var missionsSection = document.getElementById('missionsSection');
  var closingSection = document.getElementById('closingSection');
  var skipBtn = document.getElementById('skipTypeBtn');
  var backCoverBtn = document.getElementById('backCoverBtn');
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

  function openIntro(instant) {
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (e) {}
    startScreen.classList.add('is-hidden');
    introScreen.classList.remove('is-hidden');
    if (instant) {
      finishTyping(false);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      startTyping();
    }
  }

  startBtn.addEventListener('click', function () {
    sound.playStart();
    sound.startMusic();
    openIntro(false);
  });

  if (backCoverBtn) {
    backCoverBtn.addEventListener('click', function () {
      sound.playUtil();
      stopTyping();
      try { sessionStorage.removeItem(INTRO_KEY); } catch (e) {}
      introScreen.classList.add('is-hidden');
      startScreen.classList.remove('is-hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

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
    if (goMission1Btn.dataset.needPlayer === '1') {
      goMission1Btn.addEventListener('click', function (e) {
        e.preventDefault();
        var section = document.getElementById('playerSection');
        var input = document.getElementById('newPlayerName');
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (input) setTimeout(function () { input.focus(); }, 350);
      });
    }
  }

  // Simpan status intro agar setelah Create / Update / Delete player (redirect ke /) tidak kembali ke cover
  document.querySelectorAll('form[data-player-form="1"]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      if (form.dataset.deletePlayer === '1') {
        var name = form.dataset.playerName || 'planner ini';
        if (!window.confirm('Hapus planner "' + name + '" beserta seluruh riwayat misinya?')) {
          e.preventDefault();
          return;
        }
      }
      sound.playUtil();
      try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (err) {}
    });
  });

  // Jika baru kembali dari submit form player, langsung buka halaman intro + daftar planner
  try {
    if (sessionStorage.getItem(INTRO_KEY) === '1') {
      openIntro(true);
    }
  } catch (e) {}
})();