
const express = require("express");
const pool = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, section_name, heading, description,
              image_url, button_text, button_link, display_order
       FROM homepage_content
       WHERE is_active = TRUE
       ORDER BY display_order ASC, id ASC`
    );

    res.json({
      success: true,
      sections: result.rows,
    });
  } catch (error) {
    console.error("HOMEPAGE ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load homepage content.",
    });
  }
});

module.exports = router;
