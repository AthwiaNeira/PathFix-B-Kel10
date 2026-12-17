const sequelize = require("../config/database");
const Player = require("./Player");
const MissionAttempt = require("./MissionAttempt");

// Relasi One-to-Many
Player.hasMany(MissionAttempt, {
  foreignKey: "playerId",
  as: "attempts",
  onDelete: "CASCADE",
});

MissionAttempt.belongsTo(Player, {
  foreignKey: "playerId",
  as: "player",
});

module.exports = {
  sequelize,
  Player,
  MissionAttempt,
};