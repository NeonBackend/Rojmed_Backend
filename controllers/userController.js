const pool = require("../config/db");
const bcrypt = require("bcrypt");

// GET PROFILE (Protected)
exports.getProfile = async (req, res) => {
    try {
        const user = await pool.query(
            "SELECT id, name, email FROM users WHERE email=$1",
            [req.body.email]
        );

        if (user.rows.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json({
            message: "Profile fetched successfully",
            user: user.rows[0],
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// OPEN API
exports.insertEntries = async (req, res) => {
    try {
        const { email, password, google_pay, phone_pay, cash, other } = req.body;

        const userData = await pool.query(
            "SELECT * FROM users WHERE email=$1",
            [email]
        )

        if (userData.rows.length == 0) {
            return res.status(400).json({ message: "User not found" });
        }

        const user = userData.rows[0];

        const isPassMatch = await bcrypt.compare(password, user.password);

        if (!isPassMatch) {
            return res.status(400).json({ message: "Invalid credentials found" });
        }

        await pool.query(
            "INSERT INTO user_entries (user_id, google_pay, phone_pay, cash, other) VALUES ($1,$2,$3,$4,$5) RETURNING *",
            [user.id, google_pay, phone_pay, cash, other]
        )

        res.status(201).json({ message: "Entry added successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}

exports.getEntries = async (req, res) => {
    try {
        const { email, password } = req.body;

        const userData = await pool.query(
            "SELECT * FROM users WHERE email=$1",
            [email]
        )

        if (userData.rows.length == 0) {
            return res.status(400).json({ message: "User not found" });
        }

        const user = userData.rows[0];

        const isPassMatch = await bcrypt.compare(password, user.password);

        if (!isPassMatch) {
            return res.status(400).json({ message: "Invalid credentials found" });
        }

        const result = await pool.query(
            "SELECT * FROM user_entries WHERE user_id=$1",
            [user.id]
        )

        res.status(200).json({ message: "Data fetched successfully", result: result.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}