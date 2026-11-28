
require("dotenv").config();

const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT) || 5500,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

pool.on("connect", () => {
  console.log("365 DAYS PostgreSQL connected!");
});

pool.on("error", (err) => {
  console.error("PostgreSQL error:", err.message);
});

module.exports = pool;
