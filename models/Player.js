const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Player = sequelize.define(
  "Player",
  {
    name: {
      type: DataTypes.STRING,
      allowNull: false, // nama wajib diisi
    },
    note: {
      type: DataTypes.STRING,
      allowNull: true, // catatan/kelas/NIM boleh kosong
      defaultValue: "",
    },
  },
  {
    tableName: "Players",
  }
);

module.exports = Player;