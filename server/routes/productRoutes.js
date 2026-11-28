
const express = require("express");
const pool = require("../db");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, category, product_type, description,
              retail_price, wholesale_price, images, sizes
       FROM products
       WHERE is_active = TRUE
       ORDER BY id DESC`
    );

    res.json({
      success: true,
      products: result.rows,
    });
  } catch (error) {
    console.error("Public products error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load products.",
    });
  }
});

module.exports = router;
