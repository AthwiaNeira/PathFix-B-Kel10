const fs = require("fs").promises;
const path = require("path");
const Mission = require("./src/Mission");
const ConstrainedMission = require("./src/ConstrainedMission");

async function jalankanTes() {
  const filePath = path.join(__dirname, "data", "missions.json");
  const rawData = await fs.readFile(filePath, "utf-8");
  const data = JSON.parse(rawData);

  const m1Data = data.missions.find((m) => m.id === 1);
  const m2Data = data.missions.find((m) => m.id === 2);
  const m3Data = data.missions.find((m) => m.id === 3);

  const mission1 = new Mission(m1Data, data.departments);
  const mission2 = new Mission(m2Data, data.departments);
  const mission3 = new ConstrainedMission(m3Data, data.departments);

  console.log("=== TES 1: MISSION 1 – 6 AREA 2x3 (Total arus 550, LD optimal 610) ===");
  const layoutM1 = ["R", "Q", "S", "D", "K", "P"];
  const resM1 = mission1.evaluate(layoutM1);
  console.log({
    totalFlow: resM1.totalFlow,
    activePairsCount: resM1.activePairsCount,
    loadDistanceScore: resM1.loadDistanceScore,
    optimalLoadDistance: resM1.optimalLoadDistance,
    nonadjacentLoad: resM1.nonadjacentLoad,
    efficiency: resM1.efficiency + "%",
    totalPermutations: resM1.totalPermutations,
    smartFeedback: resM1.smartFeedback,
  });

  console.log("\n=== TES 2: MISSION 1 – CONTOH KURANG OPTIMAL (Tukar R & D) ===");
  const resM1Kurang = mission1.evaluate(["D", "Q", "S", "R", "K", "P"]);
  console.log({
    loadDistanceScore: resM1Kurang.loadDistanceScore,
    optimalLoadDistance: resM1Kurang.optimalLoadDistance,
    nonadjacentLoad: resM1Kurang.nonadjacentLoad,
    efficiency: resM1Kurang.efficiency + "%",
    smartFeedback: resM1Kurang.smartFeedback,
  });

  console.log("\n=== TES 3: CEK VALIDASI ERROR ===");
  console.log("Duplikat Mission 1      :", mission1.evaluate(["R", "R", "S", "P", "K", "D"]).message);
  console.log("Slot kosong Mission 1   :", mission1.evaluate(["R", "Q", "S", "P", "K", null]).message);
  console.log("Salah jumlah di Miss. 2 :", mission2.evaluate(["R", "Q", "S", "P", "K", "D"]).message);

  console.log("\n=== TES 4: MISSION 2 – EKSPANSI 9 AREA 3x3 (Total arus 1200) ===");
  const layoutM2 = ["R", "Q", "T", "S", "P", "L", "H", "K", "D"];
  const mulai = Date.now();
  const resM2 = mission2.evaluate(layoutM2);
  const durasiMs = Date.now() - mulai;
  console.log({
    newDeptIds: resM2.newDeptIds,
    totalFlow: resM2.totalFlow,
    activePairsCount: resM2.activePairsCount,
    loadDistanceScore: resM2.loadDistanceScore,
    optimalLoadDistance: resM2.optimalLoadDistance,
    nonadjacentLoad: resM2.nonadjacentLoad,
    optimalNonadjacent: resM2.optimalNonadjacent,
    efficiency: resM2.efficiency + "%",
    totalPermutations: resM2.totalPermutations,
    waktuHitung: durasiMs + " ms",
    top3Violations: resM2.violations.slice(0, 3),
    smartFeedback: resM2.smartFeedback,
  });

  console.log("\n=== TES 5: MISSION 3 – DISPATCH WAJIB DI FRONT CENTER (KOTAK 7) ===");
  const resM3Gagal = mission3.evaluate(["R", "Q", "T", "S", "D", "L", "H", "K", "P"]);
  console.log("D di kotak 4 (harus Not Met):", {
    valid: resM3Gagal.valid,
    structuralValid: resM3Gagal.structuralValid,
    constraintStatus: resM3Gagal.constraintStatus,
    loadDistanceScore: resM3Gagal.loadDistanceScore,
    smartFeedback: resM3Gagal.smartFeedback,
  });

  const layoutM3Lolos = ["R", "Q", "T", "S", "P", "L", "H", "D", "K"];
  const resM3Lolos = mission3.evaluate(layoutM3Lolos);
  console.log("D di kotak 7 (harus Met)    :", {
    valid: resM3Lolos.valid,
    constraintStatus: resM3Lolos.constraintStatus,
    loadDistanceScore: resM3Lolos.loadDistanceScore,
    optimalLoadDistance: resM3Lolos.optimalLoadDistance,
    nonadjacentLoad: resM3Lolos.nonadjacentLoad,
    efficiency: resM3Lolos.efficiency + "%",
    checkedValidLayouts: resM3Lolos.validPermutationsChecked,
    smartFeedback: resM3Lolos.smartFeedback,
  });

  console.log("\n=== TES 6: HINTS ENGINEER RAKA (MISSION 1) ===");
  console.log(resM1.hints);

  console.log("\n=== TES 7: MISSION 4 – FINAL EVALUATION ===");
  console.log(
    JSON.stringify(
      Mission.buildFinalEvaluation({
        mission1Result: resM1,
        mission1Layout: layoutM1,
        mission2Result: resM2,
        mission2Layout: layoutM2,
        mission3Result: resM3Lolos,
        mission3Layout: layoutM3Lolos,
        meta: data.finalEvaluation,
      }),
      null,
      2
    )
  );
}

jalankanTes();