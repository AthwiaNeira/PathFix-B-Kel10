const express = require("express");
const expressLayouts = require("express-ejs-layouts");
const fs = require("fs").promises;
const path = require("path");
const { sequelize, Player, MissionAttempt } = require("./models");
const Mission = require("./src/Mission");
const ConstrainedMission = require("./src/ConstrainedMission");

const app = express();
const PORT = process.env.PORT || 3000;
const MISSIONS_FILE = path.join(__dirname, "data", "missions.json");
const EXPORTS_DIR = path.join(__dirname, "exports");

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(expressLayouts);
app.set("layout", "layout");

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let gameData = null;
const missionInstances = {};

// Async proses 1 (fs.promises): baca skenario misi dari missions.json
async function loadGameData() {
  const raw = await fs.readFile(MISSIONS_FILE, "utf-8");
  gameData = JSON.parse(raw);

  for (const mData of gameData.missions) {
    missionInstances[mData.id] =
      mData.type === "constrained"
        ? new ConstrainedMission(mData, gameData.departments)
        : new Mission(mData, gameData.departments);
  }
}

function parseLayoutInput(input) {
  if (Array.isArray(input)) {
    return input.map((val) => {
      if (val === null || val === undefined) return null;
      const clean = String(val).trim().toUpperCase();
      return clean === "" ? null : clean;
    });
  }

  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parseLayoutInput(parsed);
    } catch {
      // Fallback: format teks dipisah koma, contoh "R,Q,S,D,K,P"
    }
    return trimmed.split(",").map((val) => {
      const clean = val.trim().toUpperCase();
      return clean === "" ? null : clean;
    });
  }

  return [];
}

async function saveAttempt({ playerId, missionId, layout, evaluation, hintsUsed }) {
  return MissionAttempt.create({
    playerId,
    missionId,
    layoutJson: JSON.stringify(layout),
    loadDistanceScore: evaluation.loadDistanceScore,
    optimalLoadDistance: evaluation.optimalLoadDistance,
    nonadjacentLoad: evaluation.nonadjacentLoad,
    optimalNonadjacent: evaluation.optimalNonadjacent,
    efficiency: evaluation.efficiency,
    totalFlow: evaluation.totalFlow,
    constraintSatisfied: evaluation.constraintSatisfied,
    constraintStatus: evaluation.constraintStatus,
    smartFeedback: evaluation.smartFeedback,
    hintsUsed: Number(hintsUsed) || 0,
  });
}

async function buildPlayerEvaluation(playerId) {
  const attempts = await MissionAttempt.findAll({
    where: { playerId },
    order: [["createdAt", "DESC"]],
  });

  const latestOf = (id) => attempts.find((a) => a.missionId === id) || null;
  const pickAttempt = (id) => {
    if (id === 3) {
      return attempts.find((a) => a.missionId === 3 && a.constraintSatisfied) || latestOf(3);
    }
    return latestOf(id);
  };

  const evalFromAttempt = (id) => {
    const attempt = pickAttempt(id);
    if (!attempt) return { layout: null, result: null };
    const layout = JSON.parse(attempt.layoutJson);
    const result = missionInstances[id].evaluate(layout);
    return { layout, result };
  };

  const m1 = evalFromAttempt(1);
  const m2 = evalFromAttempt(2);
  const m3 = evalFromAttempt(3);

  const finalEval = Mission.buildFinalEvaluation({
    mission1Result: m1.result,
    mission1Layout: m1.layout,
    mission2Result: m2.result,
    mission2Layout: m2.layout,
    mission3Result: m3.result,
    mission3Layout: m3.layout,
    meta: gameData.finalEvaluation,
  });

  return { attempts, finalEval };
}

// ==================== HALAMAN HOME & CRUD PLAYERS ====================

app.get("/", async (req, res) => {
  try {
    const players = await Player.findAll({
      include: "attempts",
      order: [["createdAt", "DESC"]],
    });
    res.render("home", {
      title: "Home",
      gameMeta: gameData.gameMeta,
      players,
    });
  } catch (err) {
    res.status(500).send("Gagal memuat data pemain: " + err.message);
  }
});

app.post("/players", async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    const note = (req.body.note || "").trim();
    if (!name) return res.status(400).send("Nama pemain wajib diisi.");

    await Player.create({ name, note });
    res.redirect("/");
  } catch (err) {
    res.status(500).send("Gagal menambah pemain: " + err.message);
  }
});

app.post("/players/:id/update", async (req, res) => {
  try {
    const player = await Player.findByPk(req.params.id);
    if (!player) return res.status(404).send("Pemain tidak ditemukan.");

    const name = (req.body.name || "").trim();
    const note = (req.body.note || "").trim();
    if (!name) return res.status(400).send("Nama pemain wajib diisi.");

    await player.update({ name, note });
    res.redirect("/");
  } catch (err) {
    res.status(500).send("Gagal mengubah data pemain: " + err.message);
  }
});

app.post("/players/:id/delete", async (req, res) => {
  try {
    const player = await Player.findByPk(req.params.id);
    if (!player) return res.status(404).send("Pemain tidak ditemukan.");

    // Hapus riwayat mission pemain dulu (aman untuk SQLite)
    await MissionAttempt.destroy({ where: { playerId: player.id } });
    await player.destroy();
    res.redirect("/");
  } catch (err) {
    res.status(500).send("Gagal menghapus pemain: " + err.message);
  }
});

// ==================== HALAMAN MISSION & PENGECEKAN ====================

app.get("/players/:playerId/mission/:missionId", async (req, res) => {
  try {
    const player = await Player.findByPk(req.params.playerId);
    const missionId = Number(req.params.missionId);
    const missionObj = missionInstances[missionId];
    const missionData = gameData.missions.find((m) => m.id === missionId);

    if (!player) return res.status(404).send("Pemain tidak ditemukan.");
    if (!missionObj || !missionData) return res.status(404).send("Mission tidak ditemukan.");

    const lastAttempt = await MissionAttempt.findOne({
      where: { playerId: player.id, missionId },
      order: [["createdAt", "DESC"]],
    });

    const totalSlots = missionData.grid.rows * missionData.grid.cols;
    const currentLayout = lastAttempt
      ? JSON.parse(lastAttempt.layoutJson)
      : new Array(totalSlots).fill(null);

    res.render("mission", {
      title: missionData.title,
      gameMeta: gameData.gameMeta,
      player,
      mission: missionData,
      departments: missionObj.deptList,
      currentLayout,
      evaluation: null,
      errorMessage: null,
    });
  } catch (err) {
    res.status(500).send("Gagal membuka mission: " + err.message);
  }
});

app.post("/players/:playerId/mission/:missionId/check", async (req, res) => {
  try {
    const player = await Player.findByPk(req.params.playerId);
    const missionId = Number(req.params.missionId);
    const missionObj = missionInstances[missionId];
    const missionData = gameData.missions.find((m) => m.id === missionId);

    if (!player) return res.status(404).send("Pemain tidak ditemukan.");
    if (!missionObj || !missionData) return res.status(404).send("Mission tidak ditemukan.");

    const layout = parseLayoutInput(req.body.layout);
    const evaluation = missionObj.evaluate(layout);

    // Tetap simpan meski Mission 3 berstatus "Not Met" selama struktur grid valid
    if (evaluation.structuralValid) {
      await saveAttempt({
        playerId: player.id,
        missionId,
        layout,
        evaluation,
        hintsUsed: req.body.hintsUsed,
      });
    }

    res.render("mission", {
      title: missionData.title,
      gameMeta: gameData.gameMeta,
      player,
      mission: missionData,
      departments: missionObj.deptList,
      currentLayout: layout,
      evaluation: evaluation.structuralValid ? evaluation : null,
      errorMessage: evaluation.structuralValid ? null : evaluation.message,
    });
  } catch (err) {
    res.status(500).send("Gagal memeriksa layout: " + err.message);
  }
});

// Jalur JSON opsional untuk drag-and-drop / AJAX dari frontend Orang 3
app.post("/api/missions/:missionId/evaluate", async (req, res) => {
  try {
    const missionId = Number(req.params.missionId);
    const missionObj = missionInstances[missionId];
    if (!missionObj) {
      return res.status(404).json({ valid: false, message: "Mission tidak ditemukan." });
    }

    const layout = parseLayoutInput(req.body.layout);
    const allowPartial = Boolean(req.body.allowPartial);
    const evaluation = missionObj.evaluate(layout, { allowPartial });

    if (req.body.save && req.body.playerId && evaluation.structuralValid && !allowPartial) {
      const player = await Player.findByPk(req.body.playerId);
      if (!player) {
        return res.status(404).json({ valid: false, message: "Pemain tidak ditemukan." });
      }
      await saveAttempt({
        playerId: player.id,
        missionId,
        layout,
        evaluation,
        hintsUsed: req.body.hintsUsed,
      });
    }

    res.status(evaluation.structuralValid ? 200 : 400).json(evaluation);
  } catch (err) {
    res.status(500).json({ valid: false, message: err.message });
  }
});

// ==================== HASIL AKHIR & EKSPOR FILE ====================

app.get("/players/:playerId/results", async (req, res) => {
  try {
    const player = await Player.findByPk(req.params.playerId);
    if (!player) return res.status(404).send("Pemain tidak ditemukan.");

    const { attempts, finalEval } = await buildPlayerEvaluation(player.id);
    const exportedFile = req.query.exported ? path.basename(String(req.query.exported)) : null;

    res.render("results", {
      title: finalEval.title,
      gameMeta: gameData.gameMeta,
      player,
      finalEval,
      attempts,
      exportedFile,
    });
  } catch (err) {
    res.status(500).send("Gagal memuat hasil evaluasi: " + err.message);
  }
});

// Async proses 2 (fs.promises): simpan laporan evaluasi pemain ke file JSON
app.post("/players/:playerId/export", async (req, res) => {
  try {
    const player = await Player.findByPk(req.params.playerId);
    if (!player) return res.status(404).send("Pemain tidak ditemukan.");

    const { attempts, finalEval } = await buildPlayerEvaluation(player.id);
    await fs.mkdir(EXPORTS_DIR, { recursive: true });

    const safeName =
      player.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "player";
    const filename = `pathfix-${safeName}-${player.id}-${Date.now()}.json`;
    const filePath = path.join(EXPORTS_DIR, filename);

    const report = {
      exportedAt: new Date().toISOString(),
      caseStudy: gameData.gameMeta.caseStudy,
      player: {
        id: player.id,
        name: player.name,
        note: player.note,
      },
      finalEvaluation: finalEval,
      attemptHistory: attempts.map((a) => ({
        missionId: a.missionId,
        layout: JSON.parse(a.layoutJson),
        loadDistanceScore: a.loadDistanceScore,
        optimalLoadDistance: a.optimalLoadDistance,
        nonadjacentLoad: a.nonadjacentLoad,
        efficiency: a.efficiency,
        constraintStatus: a.constraintStatus,
        hintsUsed: a.hintsUsed,
        createdAt: a.createdAt,
      })),
    };

    await fs.writeFile(filePath, JSON.stringify(report, null, 2), "utf-8");
    res.redirect(`/players/${player.id}/results?exported=${encodeURIComponent(filename)}`);
  } catch (err) {
    res.status(500).send("Gagal mengekspor laporan: " + err.message);
  }
});

app.get("/exports/:filename", (req, res) => {
  const safeName = path.basename(req.params.filename);
  const filePath = path.join(EXPORTS_DIR, safeName);
  res.download(filePath, (err) => {
    if (err && !res.headersSent) {
      res.status(404).send("File laporan tidak ditemukan.");
    }
  });
});

async function startServer() {
  try {
    await loadGameData();
    await sequelize.sync();
    app.listen(PORT, () => {
      console.log(`Server PATHFIX berjalan di http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Gagal menjalankan server:", err);
  }
}

startServer();