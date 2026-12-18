(function () {
  var info = document.getElementById('missionInfo');
  var chat = document.getElementById('chat');
  if (!info || !chat) return;

  var statusEl = document.getElementById('rakaStatus');
  var avatarEl = document.getElementById('rakaAvatar');
  var sound = window.PathFixSound || {
    playRaka: function () {},
    playUtil: function () {}
  };

  var pesanAwal = [];
  var hints = [];
  try { pesanAwal = JSON.parse(info.dataset.raka); } catch (e) {}
  try { hints = JSON.parse(info.dataset.hints); } catch (e) {}

  var faq = [
    { q: 'Apa maksud angka pada tabel?', a: [
      'Angka tersebut menunjukkan jumlah perpindahan material antara dua area dalam satu shift.',
      'Semakin tinggi angkanya, semakin besar intensitas perpindahan material di antara kedua area tersebut.',
      'Coba perhatikan pasangan area yang memiliki angka paling besar. Hubungan tersebut bisa menjadi salah satu prioritas dalam perancangan layout.'
    ] },
    { q: 'Kenapa jarak harus diperhatikan?', a: [
      'Karena perpindahan material membutuhkan waktu dan sumber daya.',
      'Ketika dua area memiliki aktivitas perpindahan yang tinggi, jarak yang lebih pendek dapat membantu mengurangi beban perjalanan.',
      'Itulah mengapa kita tidak hanya melihat jumlah perpindahan, tetapi juga jarak antarruangan.'
    ] },
    { q: 'Saya masih bingung menentukan posisi', a: [
      'Coba jangan langsung memikirkan seluruh ruangan.',
      'Mulailah dari beberapa pasangan dengan hubungan perpindahan tertinggi.',
      'Setelah itu, pikirkan bagaimana area lainnya dapat ditempatkan tanpa membuat total jarak perpindahan semakin besar.'
    ] },
    { q: 'Kasih tahu layout terbaiknya dong', a: [
      'Kalau saya langsung memberikan jawabannya, kamu tidak akan belajar banyak dari tantangan ini.',
      'Coba analisis datanya terlebih dahulu. Saya bisa membantu memberikan petunjuk, tetapi keputusan akhirnya tetap ada di tanganmu.'
    ] }
  ];

  // ===== ANTREAN PESAN RAKA (VISUAL MENGETIK ••• LALU BUBBLE SATU PER SATU) =====
  var antrean = [];
  var sedangMengetik = false;

  function setStatusMengetik(aktif) {
    if (statusEl) {
      statusEl.textContent = aktif ? '✎ Sedang mengetik...' : '● Siap membantu';
      statusEl.classList.toggle('is-typing', aktif);
    }
    if (avatarEl) {
      avatarEl.classList.toggle('is-typing', aktif);
    }
  }

  function buatBubble(siapa, teks, labelKhusus) {
    var wrap = document.createElement('div');
    wrap.className = 'bubble-wrap ' + (siapa === 'raka' ? 'wrap-raka' : 'wrap-player');

    if (siapa === 'raka' && labelKhusus) {
      var tag = document.createElement('div');
      tag.className = 'bubble-tag';
      tag.textContent = labelKhusus;
      wrap.appendChild(tag);
    }

    var div = document.createElement('div');
    div.className = 'bubble bubble-anim ' + (siapa === 'raka' ? 'bubble-raka' : 'bubble-player');
    div.textContent = teks;
    wrap.appendChild(div);

    chat.appendChild(wrap);
    chat.scrollTop = chat.scrollHeight;
  }

  function buatIndikatorMengetik() {
    var div = document.createElement('div');
    div.className = 'bubble bubble-raka typing-bubble bubble-anim';
    div.innerHTML =
      '<span class="typing-dots" aria-label="Engineer Raka sedang mengetik">' +
      '<span></span><span></span><span></span>' +
      '</span>';
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
  }

  function prosesAntrean() {
    if (sedangMengetik || antrean.length === 0) {
      if (antrean.length === 0) setStatusMengetik(false);
      return;
    }

    sedangMengetik = true;
    setStatusMengetik(true);
    var item = antrean.shift();

    // Tampilkan gelembung titik-titik mengetik sebentar
    var typingEl = buatIndikatorMengetik();
    var durasi = Math.min(Math.max(580, item.teks.length * 9), 1100);

    setTimeout(function () {
      if (typingEl && typingEl.parentNode) {
        typingEl.parentNode.removeChild(typingEl);
      }
      buatBubble('raka', item.teks, item.tag);
      if (item.suara === 'raka') {
        sound.playRaka();
      } else if (item.suara === 'pop') {
        sound.playUtil();
      }

      sedangMengetik = false;
      if (antrean.length > 0) {
        // Jeda pendek sebelum mengetik bubble berikutnya
        setTimeout(prosesAntrean, 260);
      } else {
        setStatusMengetik(false);
      }
    }, durasi);
  }

  function rakaAntre(teks, tag, suara) {
    antrean.push({ teks: teks, tag: tag || '', suara: suara || 'pop' });
    if (!sedangMengetik) {
      prosesAntrean();
    }
  }

  function rakaAntreBanyak(daftar, tagPertama) {
    daftar.forEach(function (teks, idx) {
      rakaAntre(teks, idx === 0 ? tagPertama : '', idx === 0 ? 'raka' : 'pop');
    });
  }

  window.rakaSay = function (teks) { rakaAntre(teks, '', 'raka'); };

  // Pesan pembuka misi keluar satu per satu setelah jeda singkat
  setTimeout(function () {
    rakaAntreBanyak(pesanAwal, 'Engineer Raka');
  }, 320);

  // Tombol pertanyaan cepat
  var quick = document.getElementById('quick');
  faq.forEach(function (item) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'quick-btn';
    b.dataset.sound = 'custom';
    b.textContent = item.q;
    b.addEventListener('click', function () {
      sound.playUtil();
      buatBubble('player', item.q);
      rakaAntreBanyak(item.a, 'Jawaban Mentor');
    });
    quick.appendChild(b);
  });

  // Hint bertahap (3 tingkat)
  var namaHint = ['Hint 1 • General Direction', 'Hint 2 • Analytical Clue', 'Hint 3 • Advanced Guidance'];
  var level = 0;
  var hintBtn = document.getElementById('hintBtn');
  hintBtn.addEventListener('click', function () {
    if (level >= hints.length) return;
    sound.playUtil();
    buatBubble('player', 'Boleh minta petunjuk?');
    var tag = namaHint[level];
    var isi = hints[level];
    level++;
    hintBtn.textContent = '💡 Minta Hint (' + level + '/3)';

    rakaAntre(isi, tag, 'raka');
    if (level >= hints.length) {
      hintBtn.disabled = true;
      rakaAntre('Itu semua petunjuk yang bisa saya berikan. Keputusan akhirnya ada di tanganmu.', '', 'pop');
    }
  });

  // Evaluasi singkat setelah Check Layout
  var skorTerakhir = null;
  window.rakaEvaluasi = function (data) {
    if (!data.valid) return;
    var pesan;
    if (data.constraintMet === false) {
      pesan = 'Hampir! Tapi Dispatch belum berada di Front Center. Itu permintaan manajemen yang tidak bisa ditawar.';
    } else if (skorTerakhir === null) {
      pesan = 'Percobaan pertama selesai. Skor LD-mu ' + data.score + '. Sekarang coba turunkan, mulai dari pasangan penyumbang terbesar.';
    } else if (data.score < skorTerakhir) {
      pesan = 'Bagus! Skor turun dari ' + skorTerakhir + ' menjadi ' + data.score + '. Coba lihat apakah masih ada pasangan yang bisa didekatkan.';
    } else if (data.score > skorTerakhir) {
      pesan = 'Skor naik dari ' + skorTerakhir + ' menjadi ' + data.score + '. Layout sebelumnya lebih baik. Apa yang berubah dari susunanmu?';
    } else {
      pesan = 'Skornya sama seperti sebelumnya (' + data.score + '). Coba ubah posisi area yang berbeda.';
    }
    skorTerakhir = data.score;
    rakaAntre(pesan, 'Evaluasi Layout', 'raka');
  };
})();