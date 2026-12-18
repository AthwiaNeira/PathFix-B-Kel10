(function () {
  var infoEl = document.getElementById('missionInfo');
  try {
    window.DEPTS = infoEl && infoEl.dataset.depts ? JSON.parse(infoEl.dataset.depts) : [];
  } catch (e) {
    window.DEPTS = [];
  }

  function esc(t) {
    return String(t === null || t === undefined ? '' : t)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function namaArea(id) {
    var d = (window.DEPTS || []).find(function (x) {
      return x.id === id || x.code === id;
    });
    return d ? d.name : id;
  }

  window.escapeHtml = esc;
  window.namaArea = namaArea;

  window.tampilkanLanjut = function (missionId, playerId, data) {
    var box = document.getElementById('nextBox');
    if (!box || !playerId) return;

    if (data && data.constraintSatisfied === false) {
      box.innerHTML =
        '<div class="warning">Permintaan manajemen belum terpenuhi. Letakkan <strong>Dispatch (D)</strong> di <strong>Front Center (indeks 7)</strong> sebelum lanjut.</div>' +
        '<a class="btn btn-secondary" href="/players/' + playerId + '/results">Lihat Rekap Sementara →</a>';
      return;
    }

    if (Number(missionId) < 3) {
      var nextId = Number(missionId) + 1;
      box.innerHTML =
        '<a class="btn" href="/players/' + playerId + '/mission/' + nextId + '">Lanjut ke Mission ' + nextId + ' →</a>';
    } else {
      box.innerHTML =
        '<a class="btn" href="/players/' + playerId + '/results">★ Lihat Final Operational Review →</a>';
    }
  };
})();