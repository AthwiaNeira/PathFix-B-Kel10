const LayoutEngine = require("./LayoutEngine");

function factorial(n) {
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

class Mission {
  constructor(missionData, masterDeptList) {
    this.id = missionData.id;
    this.title = missionData.title;
    this.story = missionData.story || "";
    this.objective = missionData.objective || "";
    this.briefing = missionData.briefing || [];
    this.hints = missionData.hints || [];
    this.symmetric = Boolean(missionData.symmetric);
    this.rows = (missionData.grid && missionData.grid.rows) || 2;
    this.cols = (missionData.grid && missionData.grid.cols) || 3;
    this.newDeptIds = missionData.newDeptIds || [];
    this.isHypothetical = Boolean(missionData.isHypothetical);
    this.scenarioNote = missionData.scenarioNote || "";
    this.changedFlows = missionData.changedFlows || [];
    this.flows = missionData.flows || {};

    if (Array.isArray(missionData.deptIds) && missionData.deptIds.length > 0) {
      this.deptList = missionData.deptIds.map((id) => {
        const found = masterDeptList.find((dept) => dept.id === id);
        return found || { id, name: id };
      });
    } else {
      this.deptList = masterDeptList;
    }

    this.validIds = this.deptList.map((dept) => dept.id);
    this.roomCount = this.validIds.length;
    this.totalPermutations = factorial(this.roomCount);
    this.engine = new LayoutEngine(this.validIds, this.rows, this.cols);

    this._optimalScores = null;
    this._validPermutationsChecked = null;
  }

  getDeptName(deptId) {
    const found = this.deptList.find((dept) => dept.id === deptId);
    return found ? found.name : deptId;
  }

  getFlow(fromDept, toDept) {
    return (this.flows[fromDept] && this.flows[fromDept][toDept]) || 0;
  }

  // Untuk matriks simetris, pasangan (i, j) hanya diambil satu kali agar tidak dobel
  getCombinedFlow(deptA, deptB) {
    const forward = this.getFlow(deptA, deptB);
    const backward = this.getFlow(deptB, deptA);
    return this.symmetric ? forward || backward : forward + backward;
  }

  calculateTotalFlow() {
    let total = 0;
    for (let i = 0; i < this.roomCount; i++) {
      for (let j = i + 1; j < this.roomCount; j++) {
        total += this.getCombinedFlow(this.validIds[i], this.validIds[j]);
      }
    }
    return total;
  }

  checkConstraintFast() {
    return true;
  }

  validate(layout, options = {}) {
    const baseCheck = this.engine.validateLayout(layout, options);
    return {
      ...baseCheck,
      constraintSatisfied: true,
      constraintStatus: "No Constraint",
    };
  }

  calculateMetrics(layout) {
    const posMap = new Map();
    for (let i = 0; i < layout.length; i++) {
      if (layout[i] !== null && layout[i] !== undefined) {
        posMap.set(layout[i], i);
      }
    }

    let loadDistanceScore = 0;
    let nonadjacentLoad = 0;
    let adjacentFlow = 0;
    let activePairsCount = 0;
    const adjacentPairs = [];
    const violations = [];
    const unplacedPairs = [];

    for (let i = 0; i < this.roomCount; i++) {
      for (let j = i + 1; j < this.roomCount; j++) {
        const deptA = this.validIds[i];
        const deptB = this.validIds[j];
        const flow = this.getCombinedFlow(deptA, deptB);
        if (flow === 0) continue;

        activePairsCount++;
        const idxA = posMap.get(deptA);
        const idxB = posMap.get(deptB);

        const pairInfo = {
          from: deptA,
          to: deptB,
          fromName: this.getDeptName(deptA),
          toName: this.getDeptName(deptB),
          flow,
          distance: null,
          weightedLoad: null,
        };

        if (idxA !== undefined && idxB !== undefined) {
          const distance = this.engine.getDistance(idxA, idxB);
          const weightedLoad = flow * distance;
          pairInfo.distance = distance;
          pairInfo.weightedLoad = weightedLoad;
          loadDistanceScore += weightedLoad;

          if (distance === 1) {
            adjacentFlow += flow;
            adjacentPairs.push(pairInfo);
          } else {
            nonadjacentLoad += flow;
            violations.push(pairInfo);
          }
        } else {
          nonadjacentLoad += flow;
          unplacedPairs.push(pairInfo);
        }
      }
    }

    violations.sort((a, b) => b.weightedLoad - a.weightedLoad || b.flow - a.flow);
    adjacentPairs.sort((a, b) => b.flow - a.flow);
    unplacedPairs.sort((a, b) => b.flow - a.flow);

    return {
      loadDistanceScore,
      nonadjacentLoad,
      adjacentFlow,
      activePairsCount,
      adjacentPairs,
      violations,
      unplacedPairs,
    };
  }

  // Algoritma Heap: cari angka Load-Distance & nonadjacent minimum tanpa membocorkan layout optimal
  findOptimalScores() {
    if (this._optimalScores !== null) {
      return this._optimalScores;
    }

    const n = this.roomCount;
    const activeEdges = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const flow = this.getCombinedFlow(this.validIds[i], this.validIds[j]);
        if (flow > 0) activeEdges.push([i, j, flow]);
      }
    }

    const distMatrix = Array.from({ length: this.engine.totalSlots }, (_, a) =>
      Array.from({ length: this.engine.totalSlots }, (_, b) =>
        this.engine.getDistance(a, b)
      )
    );

    const permIdx = Array.from({ length: n }, (_, i) => i);
    const slotOf = new Array(n);
    const edgeCount = activeEdges.length;

    let minLD = Infinity;
    let minNonadj = Infinity;
    let validCount = 0;

    const swap = (a, b) => {
      const temp = permIdx[a];
      permIdx[a] = permIdx[b];
      permIdx[b] = temp;
    };

    const permute = (k) => {
      if (k === 1) {
        if (!this.checkConstraintFast(permIdx)) return;
        validCount++;

        for (let s = 0; s < n; s++) slotOf[permIdx[s]] = s;

        let ldSum = 0;
        let nonadjSum = 0;
        for (let e = 0; e < edgeCount; e++) {
          const edge = activeEdges[e];
          const dist = distMatrix[slotOf[edge[0]]][slotOf[edge[1]]];
          ldSum += edge[2] * dist;
          if (dist > 1) nonadjSum += edge[2];
        }

        if (ldSum < minLD) minLD = ldSum;
        if (nonadjSum < minNonadj) minNonadj = nonadjSum;
        return;
      }

      permute(k - 1);
      for (let i = 0; i < k - 1; i++) {
        swap(k % 2 === 0 ? i : 0, k - 1);
        permute(k - 1);
      }
    };

    permute(n);

    this._optimalScores = {
      loadDistance: minLD === Infinity ? null : minLD,
      nonadjacent: minNonadj === Infinity ? null : minNonadj,
    };
    this._validPermutationsChecked = validCount;
    return this._optimalScores;
  }

  getSmartFeedback({ violations, unplacedPairs, loadDistanceScore, optimalLoadDistance, nonadjacentLoad, activePairsCount, isComplete }) {
    const edgeCount = this.engine.getAdjacentPairs().length;

    if (!isComplete) {
      if (violations.length > 0) {
        const top = violations[0];
        return `Beban jarak terbesar saat ini adalah ${top.fromName} (${top.from}) ↔ ${top.toName} (${top.to}) dengan jarak ${top.distance} (beban × jarak = ${top.weightedLoad}). Coba dekatkan keduanya hingga berbagi sisi.`;
      }
      if (unplacedPairs.length > 0) {
        const biggest = unplacedPairs[0];
        return `Prioritaskan menempatkan ${biggest.fromName} (${biggest.from}) bersebelahan dengan ${biggest.toName} (${biggest.to}) karena aliran materialnya paling besar (${biggest.flow}).`;
      }
      return "Lanjutkan mengisi seluruh slot area yang masih kosong.";
    }

    if (optimalLoadDistance !== null && loadDistanceScore === optimalLoadDistance) {
      return `Optimal! Load-Distance Score minimum (${optimalLoadDistance}) tercapai. Nonadjacent load tersisa ${nonadjacentLoad} karena ada ${activePairsCount} pasangan arus aktif pada grid ${this.rows}×${this.cols} (${edgeCount} sisi bersebelahan).`;
    }

    if (violations.length > 0) {
      const top = violations[0];
      let tip = `Penyumbang beban jarak terbesar adalah ${top.fromName} ↔ ${top.toName} (aliran ${top.flow}, jarak ${top.distance}, skor LD ${top.weightedLoad}). Coba geser keduanya agar berbagi sisi atas/bawah/kiri/kanan.`;
      if (violations.length > 1) {
        const second = violations[1];
        tip += ` Berikutnya, periksa juga pasangan ${second.fromName} ↔ ${second.toName} (skor LD ${second.weightedLoad}).`;
      }
      return tip;
    }

    return "Belum ada saran tambahan.";
  }

  buildEvaluation(layout, check) {
    const isComplete = layout.every((slot) => slot !== null && slot !== undefined);
    const totalFlow = this.calculateTotalFlow();
    const {
      loadDistanceScore,
      nonadjacentLoad,
      adjacentFlow,
      activePairsCount,
      adjacentPairs,
      violations,
      unplacedPairs,
    } = this.calculateMetrics(layout);

    const optimal = this.findOptimalScores();
    const optimalLoadDistance = optimal.loadDistance;
    const optimalNonadjacent = optimal.nonadjacent;
    const efficiency =
      loadDistanceScore === 0
        ? 100
        : optimalLoadDistance !== null
          ? Math.round((optimalLoadDistance / loadDistanceScore) * 100)
          : 0;
    const constraintSatisfied =
      check.constraintSatisfied !== undefined ? check.constraintSatisfied : true;

    return {
      valid: check.valid,
      structuralValid: true,
      missionId: this.id,
      title: this.title,
      story: this.story,
      objective: this.objective,
      briefing: this.briefing,
      hints: this.hints,
      grid: { rows: this.rows, cols: this.cols },
      roomCount: this.roomCount,
      newDeptIds: this.newDeptIds,
      isHypothetical: this.isHypothetical,
      scenarioNote: this.scenarioNote,
      changedFlows: this.changedFlows,
      constraint: this.constraint || null,
      isComplete,
      constraintSatisfied,
      constraintStatus: check.constraintStatus || "No Constraint",
      message: check.message,
      totalFlow,
      loadDistanceScore,
      optimalLoadDistance,
      nonadjacentLoad,
      optimalNonadjacent,
      adjacentFlow,
      efficiency,
      isOptimal:
        isComplete &&
        constraintSatisfied &&
        optimalLoadDistance !== null &&
        loadDistanceScore === optimalLoadDistance,
      totalPermutations: this.totalPermutations,
      validPermutationsChecked: this._validPermutationsChecked,
      activePairsCount,
      adjacentCount: adjacentPairs.length,
      adjacentPairs,
      violations,
      unplacedPairs,
      smartFeedback: this.getSmartFeedback({
        violations,
        unplacedPairs,
        loadDistanceScore,
        optimalLoadDistance,
        nonadjacentLoad,
        activePairsCount,
        isComplete,
      }),
    };
  }

  evaluate(layout, options = {}) {
    const check = this.validate(layout, options);
    if (!check.valid) {
      return {
        valid: false,
        structuralValid: false,
        missionId: this.id,
        title: this.title,
        story: this.story,
        message: check.message,
      };
    }

    return this.buildEvaluation(layout, check);
  }

  static buildFinalEvaluation({
    mission1Result,
    mission1Layout,
    mission2Result,
    mission2Layout,
    mission3Result,
    mission3Layout,
    meta,
  }) {
    const m3ConstraintNote =
      mission3Result && mission3Result.constraint
        ? `${mission3Result.roomCount} area, grid ${mission3Result.grid.rows}×${mission3Result.grid.cols}, ${mission3Result.constraint.requiredDeptName || mission3Result.constraint.requiredDept} wajib di Front Center.`
        : "9 area, grid 3×3, dengan batasan posisi manajemen.";

    return {
      id: (meta && meta.id) || 4,
      title: (meta && meta.title) || "Mission 4 – Final Operational Review",
      finalMessage: (meta && meta.finalMessage) || "",
      expansionSummary: {
        fromRooms: mission1Result ? mission1Result.roomCount : 6,
        toRooms: mission2Result ? mission2Result.roomCount : 9,
        addedRooms: mission2Result ? mission2Result.newDeptIds : [],
        fromGrid: "2×3",
        toGrid: "3×3",
      },
      missions: [
        {
          mission: mission1Result ? mission1Result.title : "Mission 1",
          grid: "2×3",
          roomCount: mission1Result ? mission1Result.roomCount : 6,
          layout: mission1Layout || null,
          loadDistanceScore: mission1Result ? mission1Result.loadDistanceScore : null,
          optimalLoadDistance: mission1Result ? mission1Result.optimalLoadDistance : null,
          nonadjacentLoad: mission1Result ? mission1Result.nonadjacentLoad : null,
          efficiency: mission1Result ? mission1Result.efficiency : null,
          totalFlow: mission1Result ? mission1Result.totalFlow : null,
          note: "Enam area operasional, grid 2×3.",
        },
        {
          mission: mission2Result ? mission2Result.title : "Mission 2",
          grid: "3×3",
          roomCount: mission2Result ? mission2Result.roomCount : 9,
          layout: mission2Layout || null,
          loadDistanceScore: mission2Result ? mission2Result.loadDistanceScore : null,
          optimalLoadDistance: mission2Result ? mission2Result.optimalLoadDistance : null,
          nonadjacentLoad: mission2Result ? mission2Result.nonadjacentLoad : null,
          efficiency: mission2Result ? mission2Result.efficiency : null,
          totalFlow: mission2Result ? mission2Result.totalFlow : null,
          note: "Sembilan area operasional, grid 3×3, data simulasi diperbarui.",
        },
        {
          mission: mission3Result ? mission3Result.title : "Mission 3",
          grid: "3×3",
          roomCount: mission3Result ? mission3Result.roomCount : 9,
          layout: mission3Layout || null,
          loadDistanceScore: mission3Result ? mission3Result.loadDistanceScore : null,
          optimalLoadDistance: mission3Result ? mission3Result.optimalLoadDistance : null,
          nonadjacentLoad: mission3Result ? mission3Result.nonadjacentLoad : null,
          efficiency: mission3Result ? mission3Result.efficiency : null,
          constraintStatus: mission3Result ? mission3Result.constraintStatus : "Not Met",
          totalFlow: mission3Result ? mission3Result.totalFlow : null,
          note: m3ConstraintNote,
        },
      ],
      comparisonWarning:
        (meta && meta.comparisonWarning) ||
        "Jangan membandingkan skor Mission 1, Mission 2, dan Mission 3 seolah kondisi soalnya sama.",
    };
  }
}

module.exports = Mission;