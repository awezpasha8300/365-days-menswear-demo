
const express = require("express");
const pool = require("../db");

const router = express.Router();

// GET ACTIVE CATEGORIES FOR STOREFRONT
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, sizes, image_url
       FROM categories
       WHERE is_active = TRUE
       ORDER BY id ASC`
    );

    res.json({
      success: true,
      categories: result.rows,
    });
  } catch (error) {
    console.error("PUBLIC CATEGORIES ERROR:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch categories.",
    });
  }
});

module.exports = router;
