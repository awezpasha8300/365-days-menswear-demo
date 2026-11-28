
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../db");
const verifyAdmin = require("../middleware/authMiddleware");

const router = express.Router();

// ADMIN LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required.",
            });
        }

        const result = await pool.query(
            "SELECT * FROM admins WHERE email = $1",
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password.",
            });
        }

        const admin = result.rows[0];

        const passwordMatch = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password.",
            });
        }

        const token = jwt.sign(
            {
                id: admin.id,
                email: admin.email,
                role: admin.role,
            },
            process.env.JWT_SECRET,
            { expiresIn: "8h" }
        );

        res.json({
            success: true,
            message: "Admin login successful!",
            token,
            admin: {
                id: admin.id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
            },
        });

    } catch (error) {
        console.error("LOGIN ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Internal server error.",
        });
    }
});

router.get("/me", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, email, role
       FROM admins
       WHERE id = $1 AND is_active = TRUE`,
            [req.admin.id]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Admin account is inactive or does not exist.",
            });
        }

        res.json({
            success: true,
            admin: result.rows[0],
        });
    } catch (error) {
        console.error("ADMIN VERIFICATION ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Admin verification failed.",
        });
    }
});

module.exports = router;
