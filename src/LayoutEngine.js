class LayoutEngine {
  constructor(validDeptIds, rows = 2, cols = 3) {
    this.rows = rows;
    this.cols = cols;
    this.totalSlots = rows * cols;
    this.validDeptIds = validDeptIds;
  }

  getPosition(index) {
    return {
      row: Math.floor(index / this.cols),
      col: index % this.cols,
    };
  }

  getDistance(indexA, indexB) {
    const posA = this.getPosition(indexA);
    const posB = this.getPosition(indexB);
    return Math.abs(posA.row - posB.row) + Math.abs(posA.col - posB.col);
  }

  isAdjacent(indexA, indexB) {
    return this.getDistance(indexA, indexB) === 1;
  }

  getAdjacentPairs() {
    const pairs = [];
    for (let i = 0; i < this.totalSlots; i++) {
      for (let j = i + 1; j < this.totalSlots; j++) {
        if (this.isAdjacent(i, j)) {
          pairs.push([i, j]);
        }
      }
    }
    return pairs;
  }

  validateLayout(layout, options = {}) {
    const allowPartial = Boolean(options.allowPartial);

    if (!Array.isArray(layout) || layout.length !== this.totalSlots) {
      return {
        valid: false,
        message: `Layout harus berisi tepat ${this.totalSlots} slot area.`,
      };
    }

    const seen = new Set();
    for (const deptId of layout) {
      if (deptId === null || deptId === undefined) {
        if (allowPartial) continue;
        return {
          valid: false,
          message: `Semua ${this.totalSlots} slot area harus diisi terlebih dahulu.`,
        };
      }

      if (!this.validDeptIds.includes(deptId)) {
        return {
          valid: false,
          message: `Area "${deptId}" tidak terdaftar pada mission ini.`,
        };
      }

      if (seen.has(deptId)) {
        return {
          valid: false,
          message: `Area "${deptId}" tidak boleh ganda (duplikat).`,
        };
      }

      seen.add(deptId);
    }

    return { valid: true, message: "Layout valid." };
  }
}

module.exports = LayoutEngine;