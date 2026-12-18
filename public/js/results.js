(function () {
  var box = document.getElementById('laporan');
  var p = window.bacaProgress();
  var esc = window.escapeHtml;
  var sound = window.PathFixSound || {
    playRaka: function () {},
    playUtil: function () {}
  };

  if (!p.m1 && !p.m2 && !p.m3) {
    box.innerHTML = '<div class="warning">Belum ada data. Mainkan Mission 1 dulu.</div>' +
      '<a class="btn" href="/mission/1">Mulai Mission 1</a>';
    return;
  }

  var daftar = [
    { key: 'm1', judul: 'Mission 1 - The First Warehouse Layout', area: 6 },
    { key: 'm2', judul: 'Mission 2 - The Business Expansion', area: 9 },
    { key: 'm3', judul: "Mission 3 - Management's Request", area: 9 }
  ];

  function rata(r) { return (r.score / r.totalLoad).toFixed(2); }

  var rakaSvg = '<svg viewBox="0 0 120 120" width="54" height="54">' +
    '<circle cx="60" cy="60" r="52" fill="#FFFBF0"/>' +
    '<path d="M24 106 C26 83 40 77 60 77 C80 77 94 83 96 106 Z" fill="#F04A2B" stroke="#1D2B64" stroke-width="3.2"/>' +
    '<rect x="40" y="80" width="7" height="25" fill="#F5B700" stroke="#1D2B64" stroke-width="2"/>' +
    '<rect x="73" y="80" width="7" height="25" fill="#F5B700" stroke="#1D2B64" stroke-width="2"/>' +
    '<rect x="52" y="66" width="16" height="14" rx="4" fill="#F2C6A0" stroke="#1D2B64" stroke-width="2.5"/>' +
    '<circle cx="60" cy="52" r="20" fill="#F2C6A0" stroke="#1D2B64" stroke-width="3"/>' +
    '<rect x="45" y="47" width="12" height="9" rx="3" fill="#FFFBF0" stroke="#1D2B64" stroke-width="2.3"/>' +
    '<rect x="63" y="47" width="12" height="9" rx="3" fill="#FFFBF0" stroke="#1D2B64" stroke-width="2.3"/>' +
    '<line x1="57" y1="51" x2="63" y2="51" stroke="#1D2B64" stroke-width="2.3"/>' +
    '<circle cx="51" cy="51.5" r="2" fill="#1D2B64"/><circle cx="69" cy="51.5" r="2" fill="#1D2B64"/>' +
    '<path d="M53 62 Q60 67 67 62" fill="none" stroke="#1D2B64" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M36 42 C37 22 83 22 84 42 Z" fill="#0F7B6C" stroke="#1D2B64" stroke-width="3"/>' +
    '<rect x="31" y="39" width="58" height="7" rx="3.5" fill="#F5B700" stroke="#1D2B64" stroke-width="2.6"/></svg>';

  var html = '';

  html += '<section class="card deco-card deco-cobalt">' +
    '<div class="section-banner banner-cobalt"><span class="step-tag">📊 REKAP PERFORMA</span><span class="banner-dots" aria-hidden="true">✦</span></div>' +
    '<h2 class="deco-title">Perbandingan Antar Misi</h2><div class="table-wrap"><table class="matrix"><thead><tr>' +
    '<th>Misi</th><th>Jumlah area</th><th>Total beban</th><th>Load-Distance Score</th><th>Nonadjacent Load</th><th>Rata-rata jarak</th><th>Constraint</th>' +
    '</tr></thead><tbody>';
  daftar.forEach(function (d) {
    var r = p[d.key];
    if (!r) {
      html += '<tr><td>' + esc(d.judul) + '</td><td colspan="6">Belum dikerjakan</td></tr>';
      return;
    }
    var c = r.constraintMet === null ? '-' : (r.constraintMet ? 'Met' : 'Not Met');
    html += '<tr><td>' + esc(d.judul) + '</td><td>' + d.area + '</td><td>' + r.totalLoad + '</td><td><strong>' + r.score +
      '</strong></td><td>' + r.nonAdjacentLoad + '</td><td>' + rata(r) + '</td><td>' + c + '</td></tr>';
  });
  html += '</tbody></table></div>';
  html += '<p class="note">Total beban naik setelah ekspansi, jadi skor LD antar-kondisi tidak sebanding langsung. ' +
    'Gunakan rata-rata jarak (LD dibagi total beban) untuk membandingkan efisiensi, di mana 1.00 adalah batas terbaik secara teori.</p></section>';

  if (p.m2 && p.m3) {
    var selisih = p.m3.score - p.m2.score;
    var teks = selisih > 0
      ? 'Skor naik ' + selisih + ' poin saat Dispatch dikunci di Front Center. Itu harga dari batasan manajemen.'
      : 'Skor tidak naik meski Dispatch dikunci di Front Center. Bisa jadi layout Mission 2 masih bisa diperbaiki.';
    html += '<section class="card briefing-card deco-card">' +
      '<div class="section-banner banner-teal"><span class="step-tag">⚖️ ANALISIS BATASAN</span><span class="banner-dots" aria-hidden="true">•••</span></div>' +
      '<h2 class="deco-title">Dampak Permintaan Manajemen</h2><p>Mission 2 dan 3 memakai data yang sama, jadi skornya bisa dibandingkan langsung: <strong>' +
      p.m2.score + '</strong> menjadi <strong>' + p.m3.score + '</strong>. ' + teks + '</p></section>';
  }

  daftar.forEach(function (d, idx) {
    var r = p[d.key];
    if (!r) return;
    var warnaDeco = idx === 0 ? 'deco-coral' : (idx === 1 ? 'deco-yellow' : 'deco-cobalt');
    html += '<section class="card deco-card ' + warnaDeco + '">' +
      '<h2 class="deco-title">' + esc(d.judul) + '</h2>' +
      '<p>Layout terbaikmu. Load-Distance Score: <span class="score">' + r.score + '</span></p>' +
      window.miniGrid(r.layout) + '</section>';
  });

  // Kartu Pesan Penutup Engineer Raka (chat diisi satu per satu dengan animasi!)
  html += '<section class="card raka-final-card" id="rakaFinalCard">' +
    '<div class="raka-head">' +
      '<div class="raka-avatar" id="rakaFinalAvatar">' + rakaSvg + '</div>' +
      '<div class="raka-meta">' +
        '<div class="raka-name-row"><strong>Engineer Raka</strong> <span class="raka-badge">PENUTUP</span></div>' +
        '<span class="raka-status" id="rakaFinalStatus">✎ Menyiapkan pesan penutup...</span>' +
      '</div>' +
    '</div>' +
    '<div class="chat chat-static" id="rakaFinalChat"></div>' +
    '<button type="button" class="btn btn-secondary" id="ulangBtn">↺ Main ulang (hapus progres)</button>' +
    '</section>';

  box.innerHTML = html;

  document.getElementById('ulangBtn').addEventListener('click', function () {
    window.resetProgress();
    location.href = '/';
  });

  // ===== ANIMASI MENGETIK + BUBBLE CHAT SATU PER SATU DI FINAL REVIEW =====
  var pesanPenutup = [
    'Excellent work!',
    'Selama perjalanan ini, kamu telah menghadapi berbagai permasalahan dalam perancangan fasilitas.',
    'Perlu diingat, layout terbaik bukan hanya tentang menempatkan ruangan secara berdekatan.',
    'Kita harus memahami hubungan aktivitas, mempertimbangkan jarak perpindahan, dan tetap memperhatikan keterbatasan fasilitas.',
    'Seorang Industrial Engineer harus mampu menganalisis kondisi, mengambil keputusan, dan mengevaluasi dampak dari setiap keputusan.',
    'Congratulations! You have completed your Facility Planner Challenge.'
  ];

  var finalChat = document.getElementById('rakaFinalChat');
  var finalStatus = document.getElementById('rakaFinalStatus');
  var finalAvatar = document.getElementById('rakaFinalAvatar');
  var finalCard = document.getElementById('rakaFinalCard');
  var sudahMulai = false;

  function jalankanAnimasiPenutup() {
    if (sudahMulai || !finalChat) return;
    sudahMulai = true;
    var index = 0;

    function tampilkanBerikutnya() {
      if (index >= pesanPenutup.length) {
        if (finalStatus) {
          finalStatus.textContent = '★ Tantangan Selesai!';
          finalStatus.classList.remove('is-typing');
        }
        if (finalAvatar) finalAvatar.classList.remove('is-typing');
        return;
      }

      if (finalStatus) {
        finalStatus.textContent = '✎ Sedang mengetik...';
        finalStatus.classList.add('is-typing');
      }
      if (finalAvatar) finalAvatar.classList.add('is-typing');

      var typingEl = document.createElement('div');
      typingEl.className = 'bubble bubble-raka typing-bubble bubble-anim';
      typingEl.innerHTML = '<span class="typing-dots"><span></span><span></span><span></span></span>';
      finalChat.appendChild(typingEl);

      var teks = pesanPenutup[index];
      var jeda = index === 0 ? 600 : Math.min(Math.max(650, teks.length * 8), 1050);

      setTimeout(function () {
        if (typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);

        var wrap = document.createElement('div');
        wrap.className = 'bubble-wrap wrap-raka';
        var b = document.createElement('div');
        b.className = 'bubble bubble-raka bubble-anim' + (index === pesanPenutup.length - 1 ? ' bubble-final-highlight' : '');
        b.textContent = teks;
        wrap.appendChild(b);
        finalChat.appendChild(wrap);

        if (index === 0 || index === pesanPenutup.length - 1) {
          sound.playRaka();
        } else {
          sound.playUtil();
        }

        index++;
        setTimeout(tampilkanBerikutnya, 280);
      }, jeda);
    }

    tampilkanBerikutnya();
  }

  // Mulai animasi tepat saat pengguna scroll sampai ke kotak Engineer Raka
  if ('IntersectionObserver' in window && finalCard) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          jalankanAnimasiPenutup();
          observer.disconnect();
        }
      });
    }, { threshold: 0.2 });
    observer.observe(finalCard);
  } else {
    jalankanAnimasiPenutup();
  }
})();