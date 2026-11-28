
const express = require("express");
const pool = require("../db");

const router = express.Router();

// TRACK WEBSITE VISITOR ACTIVITY
router.post("/track", async (req, res) => {
  try {
    const {
      event_type,
      session_id,
      product_id,
      category,
      metadata,
    } = req.body;

    const allowedEvents = [
      "page_view",
      "product_view",
      "add_to_cart",
      "whatsapp_click",
      "community_signup",
    ];

    if (
      !allowedEvents.includes(event_type) ||
      !session_id ||
      typeof session_id !== "string" ||
      session_id.length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid analytics event.",
      });
    }

    await pool.query(
      `INSERT INTO analytics
       (event_type, product_id, category, session_id, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        event_type,
        product_id || null,
        category || null,
        session_id,
        JSON.stringify(metadata || {}),
      ]
    );

    res.status(201).json({
      success: true,
    });
  } catch (error) {
    console.error("ANALYTICS TRACKING:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to track activity.",
    });
  }
});

module.exports = router;
