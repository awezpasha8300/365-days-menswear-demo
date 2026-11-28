
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const productRoutes = require("./routes/productRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const homepageRoutes = require("./routes/homepageRoutes");
const storeSettingsRoutes = require("./routes/storeSettingsRoutes");

const app = express();
const PORT = process.env.PORT || 5000;
const categoryRoutes = require("./routes/categoryRoutes");

// Middleware
app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://365-days-menswear-demo-nlsy-rosy.vercel.app",
    "https://365-days-menswear-demo.vercel.app",
  ],
}));

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/homepage", homepageRoutes);
app.use("/api/store-settings", storeSettingsRoutes);

// Test route
app.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      success: true,
      message: "365 DAYS Backend and Database connected!",
      databaseTime: result.rows[0].now,
    });
  } catch (error) {
    console.error("DATABASE ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Server
app.listen(PORT, () => {
  console.log(`365 DAYS Backend running on port ${PORT}`);
});
