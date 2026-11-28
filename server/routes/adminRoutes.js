
const express = require("express");
const bcrypt = require("bcrypt");
const pool = require("../db");
const verifyAdmin = require("../middleware/authMiddleware");
const multer = require("multer");
const cloudinary = require("../cloudinary");

const router = express.Router();

// IMAGE UPLOAD CONFIGURATION
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 8 * 1024 * 1024,
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only image files are allowed."));
        }
    },
});

// CATEGORY IMAGE UPLOAD
router.post(
    "/categories/upload-image",
    verifyAdmin,
    upload.single("image"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please select an image",
                });
            }

            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: "365-days/categories",
                    resource_type: "image",
                },
                (error, result) => {
                    if (error) {
                        return res.status(500).json({
                            success: false,
                            message: "Image upload failed",
                        });
                    }

                    return res.json({
                        success: true,
                        image_url: result.secure_url,
                    });
                }
            );

            stream.end(req.file.buffer);
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error",
            });
        }
    }
);

// CREATE NEW ADMIN — SUPER ADMIN ONLY
router.post("/create", verifyAdmin, async (req, res) => {
    try {
        if (req.admin.role !== "super_admin") {
            return res.status(403).json({
                success: false,
                message: "Only Super Admin can create admin accounts.",
            });
        }

        const { name, email, password, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required.",
            });
        }

        if (password.length < 12) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 12 characters.",
            });
        }

        const assignedRole = role || "admin";

        if (!["admin", "staff"].includes(assignedRole)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role.",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const result = await pool.query(
            `INSERT INTO admins (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, is_active`,
            [
                name.trim(),
                email.trim().toLowerCase(),
                hashedPassword,
                assignedRole,
            ]
        );

        res.status(201).json({
            success: true,
            message: "New admin created successfully!",
            admin: result.rows[0],
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "This email already exists.",
            });
        }

        console.error("ADMIN CREATE ERROR:", error.message);
        res.status(500).json({
            success: false,
            message: "Internal server error.",
        });
    }
});


// GET ALL ADMINS
router.get("/admins", verifyAdmin, async (req, res) => {
  try {
    if (req.admin.role !== "super_admin") {
      return res.status(403).json({
        success: false,
        message: "Only Super Admin can manage admins.",
      });
    }

    const result = await pool.query(`
      SELECT id, name, email, role, is_active, created_at
      FROM admins
      ORDER BY created_at DESC
    `);

    res.json({ success: true, admins: result.rows });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch admins.",
    });
  }
});

// ACTIVATE / DEACTIVATE ADMIN
router.patch("/admins/:id/status", verifyAdmin, async (req, res) => {
  try {
    if (req.admin.role !== "super_admin") {
      return res.status(403).json({
        success: false,
        message: "Only Super Admin can manage admins.",
      });
    }

    const { is_active } = req.body;
    const adminId = Number(req.params.id);

    if (!Number.isInteger(adminId) || adminId <= 0 ||
        typeof is_active !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Invalid admin or status.",
      });
    }

    if (adminId === Number(req.admin.id)) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own account.",
      });
    }

    const result = await pool.query(
      `UPDATE admins
       SET is_active = $1
       WHERE id = $2 AND role != 'super_admin'
       RETURNING id, name, email, role, is_active`,
      [is_active, adminId]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Admin not found or cannot be modified.",
      });
    }

    res.json({
      success: true,
      admin: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update admin status.",
    });
  }
});


// DASHBOARD STATISTICS — ADMIN ONLY
router.get("/stats", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM products) AS total_products,
        (SELECT COUNT(*) FROM orders) AS total_orders,
        (SELECT COUNT(*) FROM customers) AS total_customers,
        (SELECT COUNT(*) FROM enquiries) AS total_enquiries
    `);

        const stats = result.rows[0];

        res.json({
            success: true,
            stats: {
                totalProducts: Number(stats.total_products),
                totalOrders: Number(stats.total_orders),
                totalCustomers: Number(stats.total_customers),
                totalEnquiries: Number(stats.total_enquiries),
            },
        });

    } catch (error) {
        console.error("DASHBOARD STATS ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch dashboard statistics.",
        });
    }
});


// GET ALL PRODUCTS
router.get("/products", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM products ORDER BY id DESC`
        );

        res.json({
            success: true,
            products: result.rows,
        });
    } catch (error) {
        console.error("FETCH PRODUCTS ERROR:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to fetch products.",
        });
    }
});


// UPLOAD PRODUCT IMAGES — ADMIN ONLY
router.post(
    "/products/upload-images",
    verifyAdmin,
    upload.array("images", 8),
    async (req, res) => {
        try {
            if (!req.files || req.files.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Please select at least one image.",
                });
            }

            const uploadedImages = await Promise.all(
                req.files.map((file) => {
                    return new Promise((resolve, reject) => {
                        const stream = cloudinary.uploader.upload_stream(
                            {
                                folder: "365-days/products",
                                resource_type: "image",
                            },
                            (error, result) => {
                                if (error) return reject(error);

                                resolve({
                                    url: result.secure_url,
                                    publicId: result.public_id,
                                });
                            }
                        );

                        stream.end(file.buffer);
                    });
                })
            );

            res.status(200).json({
                success: true,
                message: "Product images uploaded successfully!",
                images: uploadedImages,
            });

        } catch (error) {
            console.error("IMAGE UPLOAD ERROR:", error.message);

            res.status(500).json({
                success: false,
                message: "Image upload failed.",
            });
        }
    }
);

// CREATE NEW PRODUCT
router.post("/products", verifyAdmin, async (req, res) => {
    try {
        const {
            name,
            category,
            product_type,
            description,
            retail_price,
            wholesale_price,
            images,
            sizes,
            stock,
        } = req.body;

        if (!["retail", "wholesale"].includes(product_type)) {
            return res.status(400).json({
                success: false,
                message: "Select Retail or Wholesale.",
            });
        }

        if (!name || !category) {
            return res.status(400).json({
                success: false,
                message: "Name and category are required.",
            });
        }

        if (product_type === "retail" && Number(retail_price) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid retail price is required.",
            });
        }

        if (product_type === "wholesale" && Number(wholesale_price) <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid wholesale price is required.",
            });
        }
        const result = await pool.query(
            `INSERT INTO products
  (name, category, product_type, description, retail_price,
   wholesale_price, images, sizes, stock, is_active)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE)
  RETURNING *`,
            [
                name,
                category,
                product_type,
                description || "",
                product_type === "retail" ? Number(retail_price) : 0,
                product_type === "wholesale" ? Number(wholesale_price) : 0,
                JSON.stringify(images || []),
                JSON.stringify(sizes || []),
                JSON.stringify(stock || {}),
            ]
        );

        res.status(201).json({
            success: true,
            message: "Product created successfully!",
            product: result.rows[0],
        });
    } catch (error) {
        console.error("CREATE PRODUCT ERROR:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to create product.",
        });
    }
});

// EDIT PRODUCT
router.put("/products/:id", verifyAdmin, async (req, res) => {
    try {
        const {
            name,
            category,
            product_type,
            description,
            retail_price,
            wholesale_price,
            images,
            sizes,
        } = req.body;

        if (!name || !category || !["retail", "wholesale"].includes(product_type)) {
            return res.status(400).json({
                success: false,
                message: "Valid name, category and product type are required.",
            });
        }

        if (
            product_type === "retail" &&
            (!Number.isFinite(Number(retail_price)) || Number(retail_price) <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid retail price is required.",
            });
        }

        if (
            product_type === "wholesale" &&
            (!Number.isFinite(Number(wholesale_price)) || Number(wholesale_price) <= 0)
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid wholesale price is required.",
            });
        }

        const result = await pool.query(
            `UPDATE products
             SET name = $1,
                 category = $2,
                 product_type = $3,
                 description = $4,
                 retail_price = $5,
                 wholesale_price = $6,
                 images = $7,
                 sizes = $8
             WHERE id = $9
             RETURNING *`,
            [
                name,
                category,
                product_type,
                description || "",
                product_type === "retail" ? Number(retail_price) : 0,
                product_type === "wholesale" ? Number(wholesale_price) : 0,
                JSON.stringify(images || []),
                JSON.stringify(sizes || []),
                req.params.id,
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        res.json({
            success: true,
            message: "Product updated successfully!",
            product: result.rows[0],
        });
    } catch (error) {
        console.error("EDIT PRODUCT ERROR:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to update product.",
        });
    }
});


// DELETE PRODUCT — SAFE ARCHIVE
router.delete("/products/:id", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE products
             SET is_active = FALSE
             WHERE id = $1
             RETURNING id`,
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        res.json({
            success: true,
            message: "Product removed from the active catalogue.",
        });
    } catch (error) {
        console.error("DELETE PRODUCT ERROR:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to remove product.",
        });
    }
});


// ACTIVATE / DEACTIVATE PRODUCT
router.patch("/products/:id/status", verifyAdmin, async (req, res) => {
    try {
        const { is_active } = req.body;

        if (typeof is_active !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Valid product status is required.",
            });
        }

        const result = await pool.query(
            `UPDATE products
             SET is_active = $1
             WHERE id = $2
             RETURNING id, is_active`,
            [is_active, req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        res.json({
            success: true,
            message: "Product status updated.",
            product: result.rows[0],
        });
    } catch (error) {
        console.error("PRODUCT STATUS ERROR:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to update product status.",
        });
    }
});

// GET ALL CATEGORIES
router.get("/categories", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM categories ORDER BY id ASC"
        );

        res.json({ success: true, categories: result.rows });
    } catch (error) {
        console.error("GET CATEGORIES:", error.message);
        res.status(500).json({ success: false, message: "Unable to load categories." });
    }
});


// ADD CATEGORY
router.post("/categories", verifyAdmin, async (req, res) => {
    try {
        const { name, sizes, image_url } = req.body;

        if (!name?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category name is required."
            });
        }

        const result = await pool.query(
            `INSERT INTO categories (name, sizes, image_url)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [
                name.trim(),
                JSON.stringify(sizes || []),
                image_url || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Category added successfully!",
            category: result.rows[0]
        });

    } catch (error) {
        console.error("ADD CATEGORY:", error.message);

        res.status(error.code === "23505" ? 409 : 500).json({
            success: false,
            message: error.code === "23505"
                ? "Category already exists."
                : "Unable to add category."
        });
    }
});


// EDIT CATEGORY
router.put("/categories/:id", verifyAdmin, async (req, res) => {
    const client = await pool.connect();

    try {
        const { name, sizes, image_url, oldName } = req.body;

        if (!name?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category name is required."
            });
        }

        await client.query("BEGIN");

        const result = await client.query(
            `UPDATE categories
             SET name = $1, sizes = $2, image_url = $3
             WHERE id = $4
             RETURNING *`,
            [
                name.trim(),
                JSON.stringify(sizes || []),
                image_url || null,
                req.params.id
            ]
        );

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Category not found."
            });
        }

        if (oldName && oldName !== name.trim()) {
            await client.query(
                "UPDATE products SET category = $1 WHERE category = $2",
                [name.trim(), oldName]
            );
        }

        await client.query("COMMIT");

        res.json({
            success: true,
            message: "Category updated successfully!",
            category: result.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("EDIT CATEGORY:", error.message);

        res.status(error.code === "23505" ? 409 : 500).json({
            success: false,
            message: error.code === "23505"
                ? "Category already exists."
                : "Unable to update category."
        });

    } finally {
        client.release();
    }
});


// DELETE CATEGORY — SAFE ARCHIVE
router.delete("/categories/:id", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            `UPDATE categories
             SET is_active = FALSE
             WHERE id = $1
             RETURNING id`,
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Category not found." });
        }

        res.json({ success: true, message: "Category removed successfully." });
    } catch (error) {
        console.error("DELETE CATEGORY:", error.message);
        res.status(500).json({ success: false, message: "Unable to remove category." });
    }
});


// ================= ORDERS MANAGEMENT =================

// GET ALL ORDERS
router.get("/orders", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM orders ORDER BY created_at DESC"
        );

        res.json({
            success: true,
            orders: result.rows,
        });
    } catch (error) {
        console.error("FETCH ORDERS:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to fetch orders.",
        });
    }
});

// UPDATE ORDER STATUS
router.patch("/orders/:id/status", verifyAdmin, async (req, res) => {
    try {
        const { order_status } = req.body;

        const allowedStatuses = [
            "pending",
            "confirmed",
            "processing",
            "shipped",
            "delivered",
            "cancelled",
        ];

        if (!allowedStatuses.includes(order_status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status.",
            });
        }

        const result = await pool.query(
            `UPDATE orders
       SET order_status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
            [order_status, req.params.id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Order not found.",
            });
        }

        res.json({
            success: true,
            message: "Order status updated!",
            order: result.rows[0],
        });
    } catch (error) {
        console.error("UPDATE ORDER:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to update order.",
        });
    }
});


// ================= CUSTOMERS MANAGEMENT =================

// GET ALL CUSTOMERS WITH ORDER HISTORY
router.get("/customers", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT
        c.id,
        c.name,
        c.whatsapp_number,
        c.marketing_consent,
        c.created_at,
        COUNT(o.id)::int AS total_orders,
        COALESCE(SUM(o.total_amount), 0) AS total_spent,
        MAX(o.created_at) AS last_order
      FROM customers c
      LEFT JOIN orders o
        ON c.whatsapp_number = o.whatsapp_number
      GROUP BY c.id
      ORDER BY c.created_at DESC
    `);

        res.json({
            success: true,
            customers: result.rows,
        });
    } catch (error) {
        console.error("FETCH CUSTOMERS:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to fetch customers.",
        });
    }
});


// ================= ENQUIRIES MANAGEMENT =================

// GET ALL ENQUIRIES
router.get("/enquiries", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT
        e.*,
        p.name AS product_name
      FROM enquiries e
      LEFT JOIN products p ON e.product_id = p.id
      ORDER BY e.created_at DESC
    `);

        res.json({
            success: true,
            enquiries: result.rows,
        });
    } catch (error) {
        console.error("FETCH ENQUIRIES:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to fetch enquiries.",
        });
    }
});

// UPDATE ENQUIRY STATUS
router.patch("/enquiries/:id/status", verifyAdmin, async (req, res) => {
    try {
        const { enquiry_status } = req.body;

        if (!enquiry_status?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Enquiry status is required.",
            });
        }

        const result = await pool.query(
            `UPDATE enquiries
       SET enquiry_status = $1
       WHERE id = $2
       RETURNING *`,
            [enquiry_status.trim(), req.params.id]
        );

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Enquiry not found.",
            });
        }

        res.json({
            success: true,
            message: "Enquiry status updated!",
            enquiry: result.rows[0],
        });
    } catch (error) {
        console.error("UPDATE ENQUIRY:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to update enquiry.",
        });
    }
});

// ANALYTICS OVERVIEW
router.get("/analytics/overview", verifyAdmin, async (req, res) => {
    try {
        const [stats, topProducts, dailyVisits] = await Promise.all([
            pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE event_type = 'page_view') AS total_visits,
          COUNT(DISTINCT session_id) FILTER (WHERE event_type = 'page_view') AS unique_visitors,
          COUNT(*) FILTER (WHERE event_type = 'product_view') AS product_views,
          COUNT(*) FILTER (WHERE event_type = 'add_to_cart') AS add_to_cart,
          COUNT(*) FILTER (WHERE event_type = 'whatsapp_click') AS whatsapp_clicks,
          COUNT(*) FILTER (WHERE event_type = 'community_signup') AS community_interest
        FROM analytics
      `),

            pool.query(`
        SELECT
          p.name,
          COUNT(a.id) AS views
        FROM analytics a
        JOIN products p ON p.id = a.product_id
        WHERE a.event_type = 'product_view'
        GROUP BY p.id, p.name
        ORDER BY views DESC
        LIMIT 5
      `),

            pool.query(`
        SELECT
          TO_CHAR(days.day, 'DD Mon') AS date,
          COUNT(a.id) AS visits
        FROM generate_series(
          CURRENT_DATE - INTERVAL '6 days',
          CURRENT_DATE,
          INTERVAL '1 day'
        ) AS days(day)
        LEFT JOIN analytics a
          ON DATE(a.created_at) = DATE(days.day)
          AND a.event_type = 'page_view'
        GROUP BY days.day
        ORDER BY days.day
      `),
        ]);

        const customers = await pool.query(
            "SELECT COUNT(*) FROM customers"
        );

        res.json({
            success: true,
            stats: {
                ...stats.rows[0],
                total_customers: customers.rows[0].count,
            },
            topProducts: topProducts.rows,
            dailyVisits: dailyVisits.rows,
        });
    } catch (error) {
        console.error("ANALYTICS OVERVIEW ERROR:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to fetch analytics.",
        });
    }
});


// HOMEPAGE CONTENT MANAGEMENT

router.get("/homepage", verifyAdmin, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM homepage_content ORDER BY display_order ASC, id ASC"
        );
        res.json({ success: true, sections: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, message: "Unable to fetch homepage content." });
    }
});

router.post("/homepage", verifyAdmin, async (req, res) => {
    try {
        const {
            section_name, heading, description,
            image_url, button_text, button_link, display_order
        } = req.body;

        if (!section_name?.trim()) {
            return res.status(400).json({ success: false, message: "Section name is required." });
        }

        const result = await pool.query(
            `INSERT INTO homepage_content
       (section_name, heading, description, image_url, button_text, button_link, display_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
            [
                section_name, heading || null, description || null,
                image_url || null, button_text || null, button_link || null,
                Number(display_order) || 0
            ]
        );

        res.status(201).json({ success: true, section: result.rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, message: "Unable to add section." });
    }
});

router.put("/homepage/:id", verifyAdmin, async (req, res) => {
    try {
        const {
            section_name, heading, description,
            image_url, button_text, button_link, display_order, is_active
        } = req.body;

        const result = await pool.query(
            `UPDATE homepage_content SET
       section_name=$1, heading=$2, description=$3, image_url=$4,
       button_text=$5, button_link=$6, display_order=$7,
       is_active=$8, updated_at=CURRENT_TIMESTAMP
       WHERE id=$9 RETURNING *`,
            [
                section_name, heading || null, description || null,
                image_url || null, button_text || null, button_link || null,
                Number(display_order) || 0, is_active, req.params.id
            ]
        );

        if (!result.rowCount) {
            return res.status(404).json({ success: false, message: "Section not found." });
        }

        res.json({ success: true, section: result.rows[0] });
    } catch (error) {
        res.status(500).json({ success: false, message: "Unable to update section." });
    }
});

router.delete("/homepage/:id", verifyAdmin, async (req, res) => {
    try {
        await pool.query(
            "DELETE FROM homepage_content WHERE id=$1",
            [req.params.id]
        );
        res.json({ success: true, message: "Section deleted." });
    } catch (error) {
        res.status(500).json({ success: false, message: "Unable to delete section." });
    }
});

// HOMEPAGE IMAGE UPLOAD
router.post(
    "/homepage/upload-image",
    verifyAdmin,
    upload.single("image"),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please select an image.",
                });
            }

            cloudinary.uploader
                .upload_stream(
                    { folder: "365-days/homepage" },
                    (error, result) => {
                        if (error) {
                            return res.status(500).json({
                                success: false,
                                message: "Image upload failed.",
                            });
                        }

                        res.json({
                            success: true,
                            image_url: result.secure_url,
                        });
                    }
                )
                .end(req.file.buffer);
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Unable to upload image.",
            });
        }
    }
);


// REVIEWS MANAGEMENT

router.get("/reviews", verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, p.name AS product_name
      FROM reviews r
      LEFT JOIN products p ON p.id = r.product_id
      ORDER BY r.created_at DESC
    `);

    res.json({ success: true, reviews: result.rows });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch reviews.",
    });
  }
});

// APPROVE / HIDE REVIEW
router.patch("/reviews/:id/approval", verifyAdmin, async (req, res) => {
  try {
    const { is_approved } = req.body;

    if (typeof is_approved !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Invalid approval status.",
      });
    }

    const result = await pool.query(
      `UPDATE reviews
       SET is_approved = $1
       WHERE id = $2
       RETURNING *`,
      [is_approved, req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    res.json({ success: true, review: result.rows[0] });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update review.",
    });
  }
});

// DELETE REVIEW
router.delete("/reviews/:id", verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM reviews WHERE id = $1 RETURNING id",
      [req.params.id]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    res.json({ success: true, message: "Review deleted." });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to delete review.",
    });
  }
});


// STORE SETTINGS - GET
router.get("/store-settings", verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM store_settings ORDER BY id ASC LIMIT 1"
    );

    res.json({
      success: true,
      settings: result.rows[0] || null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch store settings.",
    });
  }
});

// STORE SETTINGS - UPDATE
router.put("/store-settings", verifyAdmin, async (req, res) => {
  try {
    const {
      store_name,
      whatsapp_number,
      store_email,
      store_address,
      announcement_text,
      shipping_charge,
      free_shipping_minimum,
    } = req.body;

    if (!store_name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Store name is required.",
      });
    }

    const shipping = Number(shipping_charge);
    const minimum = Number(free_shipping_minimum);

    if (
      !Number.isFinite(shipping) || shipping < 0 ||
      !Number.isFinite(minimum) || minimum < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipping amount.",
      });
    }

    const existing = await pool.query(
      "SELECT id FROM store_settings ORDER BY id ASC LIMIT 1"
    );

    let result;

    const values = [
      store_name.trim(),
      whatsapp_number || null,
      store_email || null,
      store_address || null,
      announcement_text || null,
      shipping,
      minimum,
    ];

    if (existing.rows.length) {
      result = await pool.query(
        `UPDATE store_settings SET
          store_name=$1, whatsapp_number=$2, store_email=$3,
          store_address=$4, announcement_text=$5,
          shipping_charge=$6, free_shipping_minimum=$7,
          updated_at=CURRENT_TIMESTAMP
         WHERE id=$8 RETURNING *`,
        [...values, existing.rows[0].id]
      );
    } else {
      result = await pool.query(
        `INSERT INTO store_settings
          (store_name, whatsapp_number, store_email, store_address,
           announcement_text, shipping_charge, free_shipping_minimum)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        values
      );
    }

    res.json({
      success: true,
      message: "Store settings saved successfully.",
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("STORE SETTINGS ERROR:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to save store settings.",
    });
  }
});

module.exports = router;
