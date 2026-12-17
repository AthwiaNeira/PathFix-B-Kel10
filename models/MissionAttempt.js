const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const MissionAttempt = sequelize.define(
  "MissionAttempt",
  {
    playerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    missionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    layoutJson: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    loadDistanceScore: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    optimalLoadDistance: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    nonadjacentLoad: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    optimalNonadjacent: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    efficiency: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    totalFlow: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    constraintSatisfied: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    constraintStatus: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "No Constraint",
    },
    smartFeedback: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    hintsUsed: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    tableName: "MissionAttempts",
  }
);

module.exports = MissionAttempt;