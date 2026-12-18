(function () {
  var slots = Array.from(document.querySelectorAll('.slot'));
  var pool = document.getElementById('pool');
  var info = document.getElementById('missionInfo');
  var liveFlowBox = document.getElementById('liveFlowBox');
  var missionId = info ? Number(info.dataset.id) : 0;
  var matrix = [];
  var depts = [];

  try { matrix = info && info.dataset.matrix ? JSON.parse(info.dataset.matrix) : []; } catch (e) { matrix = []; }
  try { depts = info && info.dataset.depts ? JSON.parse(info.dataset.depts) : []; } catch (e) { depts = []; }

  var dragged = null;
  var selected = null;
  var lastPlacedCode = null;

  var sound = window.PathFixSound || {
    playDrop: function () {},
    playCheck: function () {},
    playError: function () {},
    playUtil: function () {}
  };

  var deptColors = {
    R: { fill: '#FFE5DF', stroke: '#D63B1E' },
    Q: { fill: '#E3EBFF', stroke: '#1F42B5' },
    S: { fill: '#FFF2C6', stroke: '#C27D00' },
    P: { fill: '#DCF5EE', stroke: '#0D7465' },
    K: { fill: '#FFEAD8', stroke: '#C85716' },
    D: { fill: '#ECE8FF', stroke: '#4A3AA6' },
    T: { fill: '#FFE2EE', stroke: '#C63670' },
    L: { fill: '#E5F4DF', stroke: '#407F33' },
    H: { fill: '#F7E2EB', stroke: '#932C58' }
  };

  function bersihkanHighlight() {
    slots.forEach(function (s) { s.classList.remove('over'); });
  }

  function getLayout() {
    return slots.map(function (slot) {
      var card = slot.querySelector('.dept-card');
      return card ? card.dataset.code : null;
    });
  }
  window.getLayout = getLayout;

  function syncSlotClasses() {
    slots.forEach(function (slot) {
      var has = !!slot.querySelector('.dept-card');
      slot.classList.toggle('has-card', has);
    });
  }

  function updateStatus() {
    var terisi = getLayout().filter(function (k) { return k !== null; }).length;
    var el = document.getElementById('status');
    if (el) el.textContent = 'Terisi ' + terisi + ' / ' + slots.length;
    syncSlotClasses();
    gambarAliranLangsung();
  }

  function triggerFillAnim(card) {
    card.classList.remove('just-placed');
    void card.offsetWidth;
    card.classList.add('just-placed');
  }

  function placeCard(card, target) {
    var asal = card.parentElement;
    if (target === pool) {
      card.classList.remove('just-placed');
      pool.appendChild(card);
      sound.playUtil();
      lastPlacedCode = null;
    } else {
      var isi = target.querySelector('.dept-card');
      if (isi && isi !== card) {
        asal.appendChild(isi);
        if (asal.classList.contains('slot')) {
          triggerFillAnim(isi);
        } else {
          isi.classList.remove('just-placed');
        }
      }
      target.appendChild(card);
      triggerFillAnim(card);
      sound.playDrop();
      lastPlacedCode = card.dataset.code;
    }
    updateStatus();
  }

  document.querySelectorAll('.dept-card').forEach(function (card) {
    card.setAttribute('draggable', 'true');
  });

  // ===== DRAG AND DROP =====
  document.addEventListener('dragstart', function (e) {
    var card = e.target.closest ? e.target.closest('.dept-card') : null;
    if (!card) return;
    dragged = card;
    e.dataTransfer.setData('text/plain', card.dataset.code);
    e.dataTransfer.effectAllowed = 'move';
    card.classList.add('dragging');
  });

  document.addEventListener('dragover', function (e) {
    var target = e.target.closest('.slot, #pool');
    if (!target || !dragged) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    bersihkanHighlight();
    if (target.classList.contains('slot')) target.classList.add('over');
  });

  document.addEventListener('drop', function (e) {
    var target = e.target.closest('.slot, #pool');
    if (!target || !dragged) return;
    e.preventDefault();
    placeCard(dragged, target);
    bersihkanHighlight();
  });

  document.addEventListener('dragend', function () {
    if (dragged) dragged.classList.remove('dragging');
    dragged = null;
    bersihkanHighlight();
  });

  // ===== CADANGAN: KLIK KARTU, LALU KLIK KOTAK =====
  function pilih(card) {
    if (selected) selected.classList.remove('selected');
    selected = card;
    if (card) {
      card.classList.add('selected');
      sound.playUtil();
    }
  }

  document.addEventListener('click', function (e) {
    var card = e.target.closest('.dept-card');
    var target = e.target.closest('.slot, #pool');

    if (card) {
      if (!selected) { pilih(card); return; }
      if (selected === card) { pilih(null); return; }
      var tempatKartu = card.closest('.slot');
      if (tempatKartu) { placeCard(selected, tempatKartu); pilih(null); }
      else { pilih(card); }
      return;
    }
    if (target && selected) {
      placeCard(selected, target);
      pilih(null);
    }
  });

  // ===== RESET =====
  var resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      sound.playUtil();
      document.querySelectorAll('.dept-card').forEach(function (c) {
        c.classList.remove('just-placed');
        pool.appendChild(c);
      });
      pilih(null);
      lastPlacedCode = null;
      updateStatus();
    });
  }

  // ===== VISUALISASI ALIRAN MATERIAL =====
  function gambarAliranLangsung() {
    if (!liveFlowBox || !matrix.length || !depts.length) return;
    var layout = getLayout();
    var placedCount = layout.filter(function (c) { return c !== null; }).length;
    var rows = Math.ceil(slots.length / 3);
    var tinggi = rows * 112 + 12;

    function pos(slot) {
      return { x: 100 + (slot % 3) * 200, y: 56 + Math.floor(slot / 3) * 112 };
    }
    function nama(code) {
      var d = depts.find(function (x) { return x.code === code; });
      return d ? d.name : code;
    }

    var activePairs = [];
    for (var i = 0; i < depts.length; i++) {
      for (var j = i + 1; j < depts.length; j++) {
        var flow = matrix[i] ? matrix[i][j] : 0;
        if (!flow || flow <= 0) continue;
        var codeA = depts[i].code;
        var codeB = depts[j].code;
        var slotA = layout.indexOf(codeA);
        var slotB = layout.indexOf(codeB);
        if (slotA === -1 || slotB === -1) continue;
        var dist = Math.abs(Math.floor(slotA / 3) - Math.floor(slotB / 3)) + Math.abs((slotA % 3) - (slotB % 3));
        activePairs.push({
          a: codeA,
          b: codeB,
          slotA: slotA,
          slotB: slotB,
          flow: flow,
          adjacent: dist === 1
        });
      }
    }

    var kotakSvg = '';
    layout.forEach(function (code, slot) {
      var p = pos(slot);
      if (!code) {
        kotakSvg += '<rect x="' + (p.x - 76) + '" y="' + (p.y - 32) + '" width="152" height="64" rx="10" class="flow-box-empty"/>';
        kotakSvg += '<text x="' + p.x + '" y="' + (p.y + 4) + '" text-anchor="middle" class="flow-empty-text">Kosong</text>';
      } else {
        var col = deptColors[code] || { fill: '#FFF2C6', stroke: '#1D2B64' };
        kotakSvg += '<rect x="' + (p.x - 76) + '" y="' + (p.y - 32) + '" width="152" height="64" rx="10" fill="' + col.fill + '" stroke="' + col.stroke + '" stroke-width="2.4"/>';
        kotakSvg += '<text x="' + p.x + '" y="' + (p.y - 6) + '" text-anchor="middle" class="flow-code" fill="' + col.stroke + '">' + window.escapeHtml(code) + '</text>';
        kotakSvg += '<text x="' + p.x + '" y="' + (p.y + 14) + '" text-anchor="middle" class="flow-text">' + window.escapeHtml(nama(code)) + '</text>';
      }
    });

    var garisSvg = '';
    var labelSvg = '';

    activePairs.forEach(function (pair) {
      var a = pos(pair.slotA);
      var b = pos(pair.slotB);
      var tebal = Math.min(1.8 + pair.flow / 26, 7.5);
      var lx, ly, path;

      if (pair.adjacent) {
        lx = (a.x + b.x) / 2;
        ly = (a.y + b.y) / 2;
        path = 'M' + a.x + ',' + a.y + ' L' + b.x + ',' + b.y;
      } else {
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var cx = (a.x + b.x) / 2 - (dy / len) * 52;
        var cy = (a.y + b.y) / 2 + (dx / len) * 52;
        lx = 0.25 * a.x + 0.5 * cx + 0.25 * b.x;
        ly = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
        path = 'M' + a.x + ',' + a.y + ' Q' + cx + ',' + cy + ' ' + b.x + ',' + b.y;
      }

      garisSvg += '<path d="' + path + '" class="' + (pair.adjacent ? 'flow-ok' : 'flow-bad') +
        '" stroke-width="' + tebal + '" fill="none"><title>' +
        window.escapeHtml(pair.a + ' - ' + pair.b + ': ' + pair.flow) + '</title></path>';

      var showLabel = (placedCount < slots.length) ||
        (activePairs.length <= 10) ||
        (pair.flow >= 50) ||
        (pair.a === lastPlacedCode || pair.b === lastPlacedCode);

      if (showLabel) {
        labelSvg += '<rect x="' + (lx - 18) + '" y="' + (ly - 11) + '" width="36" height="22" rx="6" class="flow-label-bg"/>';
        labelSvg += '<text x="' + lx + '" y="' + (ly + 4) + '" text-anchor="middle" class="flow-label">' + pair.flow + '</text>';
      }
    });

    var infoText = '';
    if (placedCount < 2) {
      infoText = '<p class="live-flow-hint">Taruh minimal 2 kartu area di kotak atas untuk melihat aliran materialnya.</p>';
    } else if (activePairs.length === 0) {
      infoText = '<p class="live-flow-hint">Belum ada aliran material langsung (beban = 0) di antara area yang sudah ditaruh.</p>';
    } else {
      infoText = '<p class="legend"><span class="dot-ok"></span> Bersebelahan (jarak 1) ' +
        '<span class="dot-bad"></span> Tidak bersebelahan (jarak &gt; 1)</p>';
    }

    liveFlowBox.innerHTML =
      '<div class="live-flow-head">' +
        '<h4>Visualisasi Aliran Material</h4>' +
      '</div>' +
      '<svg viewBox="0 0 600 ' + tinggi + '" class="flow-svg">' + garisSvg + kotakSvg + labelSvg + '</svg>' +
      infoText;
  }

  // ===== CHECK LAYOUT =====
  var checkBtn = document.getElementById('checkBtn');
  var resultBox = document.getElementById('result');

  function tampilkanHasil(data) {
    if (!data.valid) {
      sound.playError();
      resultBox.innerHTML = '<div class="warning">' + data.errors.join('<br>') + '</div>';
      return;
    }

    if (data.constraintMet === false) {
      sound.playError();
    } else {
      sound.playCheck(missionId);
    }

    var esc = window.escapeHtml;
    var rata = (data.score / data.totalLoad).toFixed(2);

    var html = '<div class="result-box">';
    html += '<div class="score-row">';
    html += '<div><div class="note">Load-Distance Score</div><span class="score">' + data.score + '</span></div>';
    html += '<div><div class="note">Nonadjacent Material Load</div><span class="score score-small">' + data.nonAdjacentLoad + '</span></div>';
    html += '<div><div class="note">Rata-rata jarak</div><span class="score score-small">' + rata + '</span></div>';
    html += '</div>';
    html += '<p class="note">Semakin kecil semakin baik. Rata-rata jarak terbaik secara teori adalah 1.00.</p>';

    if (data.constraintMet === true) {
      html += '<p class="status-ok">✓ Management Requirement Met</p>';
    } else if (data.constraintMet === false) {
      html += '<p class="status-bad">✗ Management Requirement Not Met</p>';
    }

    var perbaiki = data.pairs.filter(function (p) { return p.distance > 1; }).slice(0, 5);
    if (perbaiki.length > 0) {
      html += '<p><strong>Penyumbang skor terbesar (jarak lebih dari 1):</strong></p>';
      html += '<div class="table-wrap"><table class="matrix"><thead><tr><th>Pasangan</th><th>Beban</th><th>Jarak</th><th>Beban x Jarak</th></tr></thead><tbody>';
      perbaiki.forEach(function (p) {
        html += '<tr><td>' + esc(p.aName) + ' - ' + esc(p.bName) + '</td><td>' + p.flow + '</td><td>' + p.distance + '</td><td>' + p.contribution + '</td></tr>';
      });
      html += '</tbody></table></div>';
    }

    html += '<p><strong>Smart Feedback:</strong> ' + esc(data.feedback) + '</p></div>';
    resultBox.innerHTML = html;
  }

  async function kirimLayout() {
    try {
      var res = await fetch('/api/mission/' + missionId + '/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ layout: getLayout() })
      });
      var data = await res.json();
      tampilkanHasil(data);
      if (data.valid) {
        if (window.simpanProgress) window.simpanProgress(missionId, getLayout(), data);
        if (window.rakaEvaluasi) window.rakaEvaluasi(data);
      }
    } catch (err) {
      sound.playError();
      resultBox.innerHTML = '<div class="warning">Gagal menghubungi server.</div>';
    }
  }

  if (checkBtn) checkBtn.addEventListener('click', kirimLayout);

  updateStatus();
})();