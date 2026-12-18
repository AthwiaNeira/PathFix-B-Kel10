(function () {
  var KEY = 'pathfixProgress';

  var infoEl = document.getElementById('missionInfo');
  try { window.DEPTS = infoEl ? JSON.parse(infoEl.dataset.depts) : []; } catch (e) { window.DEPTS = []; }

  function baca() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; }
    catch (e) { return {}; }
  }
  function tulis(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }
  function esc(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  }
  function namaArea(code) {
    var d = (window.DEPTS || []).find(function (x) { return x.code === code; });
    return d ? d.name : code;
  }

  // Gambar mini grid dari array layout (kolom selalu 3)
  function miniGrid(layout) {
    var html = '<div class="mini-grid">';
    layout.forEach(function (code) {
      html += '<div class="mini-cell">' + esc(namaArea(code)) + '</div>';
    });
    return html + '</div>';
  }

  window.bacaProgress = baca;
  window.miniGrid = miniGrid;
  window.escapeHtml = esc;
  window.resetProgress = function () { try { localStorage.removeItem(KEY); } catch (e) {} };

  // Dipanggil dari dragdrop.js setiap Check Layout berhasil.
  // Yang disimpan adalah percobaan TERBAIK (constraint terpenuhi dulu, lalu skor terkecil).
  window.simpanProgress = function (id, layout, data) {
    var p = baca();
    var key = 'm' + id;
    var lama = p[key];
    var baru = {
      layout: layout,
      score: data.score,
      nonAdjacentLoad: data.nonAdjacentLoad,
      totalLoad: data.totalLoad,
      constraintMet: data.constraintMet
    };
    var lamaGagal = lama && lama.constraintMet === false;
    var baruGagal = baru.constraintMet === false;
    var lebihBaik = !lama || (lamaGagal && !baruGagal) || (lamaGagal === baruGagal && baru.score < lama.score);
    if (lebihBaik) { p[key] = baru; tulis(p); }
    tampilkanLanjut(id, data);
  };

  function tampilkanLanjut(id, data) {
    var box = document.getElementById('nextBox');
    if (!box) return;
    if (data.constraintMet === false) {
      box.innerHTML = '<div class="warning">Permintaan manajemen belum terpenuhi. Letakkan Dispatch di Front Center untuk lanjut.</div>';
      return;
    }
    if (id < 3) {
      box.innerHTML = '<a class="btn" href="/mission/' + (id + 1) + '">Lanjut ke Mission ' + (id + 1) + '</a>';
    } else {
      box.innerHTML = '<a class="btn" href="/results">Lihat Final Operational Review</a>';
    }
  }
})();