
const express = require("express");
const pool = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        store_name,
        whatsapp_number,
        store_email,
        store_address,
        announcement_text,
        shipping_charge,
        free_shipping_minimum
       FROM store_settings
       ORDER BY id ASC
       LIMIT 1`
    );

    res.json({
      success: true,
      settings: result.rows[0] || null,
    });
  } catch (error) {
    console.error("PUBLIC STORE SETTINGS ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch store settings.",
    });
  }
});

module.exports = router;
