
require("dotenv").config();

const bcrypt = require("bcrypt");
const pool = require("./db");

async function createAdmin() {
  try {
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error("Admin details missing in .env");
    }

    if (password.length < 12) {
      throw new Error("Admin password must be at least 12 characters.");
    }

    const existing = await pool.query(
      "SELECT id FROM admins WHERE email = $1",
      [email.trim().toLowerCase()]
    );

    if (existing.rows.length > 0) {
      console.log("Admin account already exists.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await pool.query(
      `INSERT INTO admins (name, email, password_hash)
       VALUES ($1, $2, $3)`,
      [name.trim(), email.trim().toLowerCase(), hashedPassword]
    );

    console.log("365 DAYS Admin account created successfully!");

  } catch (error) {
    console.error("ADMIN CREATION ERROR:", error.message);
  } finally {
    await pool.end();
  }
}

createAdmin();
