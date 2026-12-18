(function () {
  var finalChat = document.getElementById('rakaFinalChat');
  var finalStatus = document.getElementById('rakaFinalStatus');
  var finalAvatar = document.getElementById('rakaFinalAvatar');
  var finalCard = document.getElementById('rakaFinalCard');
  if (!finalChat || !finalCard) return;

  var sound = window.PathFixSound || {
    playRaka: function () {},
    playUtil: function () {}
  };

  var pesanBackend = (finalCard.dataset.finalMessage || '').trim();
  var pesanPenutup = ['Excellent work!'];
  if (pesanBackend) {
    pesanPenutup.push(pesanBackend);
  } else {
    pesanPenutup.push('Selama perjalanan ini, kamu telah menghadapi berbagai permasalahan dalam perancangan fasilitas NusaKirim.');
  }
  pesanPenutup.push('Perlu diingat, layout terbaik bukan hanya tentang menempatkan ruangan secara berdekatan, melainkan memahami hubungan aktivitas, jarak perpindahan, dan batasan fasilitas.');
  pesanPenutup.push('Congratulations! You have completed your Facility Planner Challenge.');

  var sudahMulai = false;

  function jalankanAnimasiPenutup() {
    if (sudahMulai) return;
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
      var jeda = index === 0 ? 550 : Math.min(Math.max(600, teks.length * 8), 1000);

      setTimeout(function () {
        if (typingEl.parentNode) typingEl.parentNode.removeChild(typingEl);

        var wrap = document.createElement('div');
        wrap.className = 'bubble-wrap wrap-raka';
        var b = document.createElement('div');
        b.className = 'bubble bubble-raka bubble-anim' + (index === pesanPenutup.length - 1 ? ' bubble-final-highlight' : '');
        b.textContent = teks;
        wrap.appendChild(b);
        finalChat.appendChild(wrap);

        if (index === 0 || index === pesanPenutup.length - 1) sound.playRaka();
        else sound.playUtil();

        index++;
        setTimeout(tampilkanBerikutnya, 260);
      }, jeda);
    }

    tampilkanBerikutnya();
  }

  if ('IntersectionObserver' in window) {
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