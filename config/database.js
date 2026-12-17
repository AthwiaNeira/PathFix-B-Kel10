const { Sequelize } = require("sequelize");
const path = require("path");

const sequelize = new Sequelize({
  dialect: "sqlite",
  // File database otomatis dibuat di folder utama proyek dengan nama pathfix.sqlite
  storage: path.join(__dirname, "..", "pathfix.sqlite"),
  logging: false, // supaya terminal tetap bersih, tidak penuh teks SQL
});

module.exports = sequelize;