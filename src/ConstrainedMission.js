const Mission = require("./Mission");

class ConstrainedMission extends Mission {
  constructor(missionData, masterDeptList) {
    super(missionData, masterDeptList);
    this.constraint = {
      ...missionData.constraint,
      requiredDeptName: this.getDeptName(missionData.constraint.requiredDept),
    };
    this._requiredDeptIdx = this.validIds.indexOf(this.constraint.requiredDept);
  }

  checkConstraintFast(permIdx) {
    return permIdx[this.constraint.positionIndex] === this._requiredDeptIdx;
  }

  validate(layout, options = {}) {
    const allowPartial = Boolean(options.allowPartial);
    const baseCheck = super.validate(layout, options);
    if (!baseCheck.valid) {
      return {
        ...baseCheck,
        constraintSatisfied: false,
        constraintStatus: "Not Met",
      };
    }

    const { requiredDept, requiredDeptName, positionIndex, positionLabel } = this.constraint;
    const currentAtSlot = layout[positionIndex];

    if (currentAtSlot !== requiredDept) {
      if (allowPartial && (currentAtSlot === null || currentAtSlot === undefined)) {
        return {
          valid: true,
          constraintSatisfied: false,
          constraintStatus: "Not Met",
          message: `Ingat syarat Mission ${this.id}: ${requiredDeptName} (${requiredDept}) wajib ditempatkan di ${positionLabel}.`,
        };
      }

      return {
        valid: false,
        constraintSatisfied: false,
        constraintStatus: "Not Met",
        message: `Management Requirement Not Met: ${requiredDeptName} (${requiredDept}) wajib ditempatkan di ${positionLabel}.`,
      };
    }

    return {
      valid: true,
      constraintSatisfied: true,
      constraintStatus: "Management Requirement Met",
      message: `Management Requirement Met: ${requiredDeptName} (${requiredDept}) sudah berada di ${positionLabel}.`,
    };
  }

  evaluate(layout, options = {}) {
    const structuralCheck = super.validate(layout, options);
    if (!structuralCheck.valid) {
      return {
        valid: false,
        structuralValid: false,
        missionId: this.id,
        title: this.title,
        story: this.story,
        constraint: this.constraint,
        constraintSatisfied: false,
        constraintStatus: "Not Met",
        message: structuralCheck.message,
      };
    }

    const constraintCheck = this.validate(layout, options);
    const result = this.buildEvaluation(layout, constraintCheck);

    if (!constraintCheck.constraintSatisfied && result.isComplete) {
      const { requiredDept, requiredDeptName, positionLabel } = this.constraint;
      result.smartFeedback =
        `Permintaan manajemen belum terpenuhi: ${requiredDeptName} (${requiredDept}) wajib di ${positionLabel}. ` +
        `Meski Load-Distance Score kamu ${result.loadDistanceScore} (nonadjacent: ${result.nonadjacentLoad}), status tetap "Not Met" sampai syarat posisi dipenuhi.`;
    } else if (constraintCheck.constraintSatisfied && result.isComplete) {
      result.smartFeedback =
        `Management Requirement Met! ${this.constraint.requiredDeptName} sudah berada di Front Center. ${result.smartFeedback}`;
    }

    return result;
  }
}

module.exports = ConstrainedMission;