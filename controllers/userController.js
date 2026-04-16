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
        const { email, password, google_pay, phone_pay, cash, other, total_expense, entry_date } = req.body;

        // 1. Find user by email
        const userData = await pool.query(
            "SELECT * FROM users WHERE email=$1",
            [email]
        );

        if (userData.rows.length === 0) {
            return res.status(400).json({ message: "User not found" });
        }

        const user = userData.rows[0];

        // 2. Check password
        const isPassMatch = await bcrypt.compare(password, user.password);
        if (!isPassMatch) {
            return res.status(400).json({ message: "User not found" });
        }

        // 3. Extract only date part (YYYY-MM-DD) from entry_date
        const entryDateOnly = entry_date.split(' ')[0]; // "2026-04-03 13:05:16" -> "2026-04-03"

        // 4. Check if entry exists for that user and date
        const existingEntry = await pool.query(
            `SELECT * FROM user_entries 
         WHERE user_id = $1 AND DATE(entry_date) = $2`,
            [user.id, entryDateOnly]
        );

        if (existingEntry.rows.length > 0) {
            // 5a. Update existing record
            await pool.query(
                `UPDATE user_entries
             SET google_pay = $1,
                 phone_pay = $2,
                 cash = $3,
                 other = $4,
                 total_expense = $5
             WHERE user_id = $6 AND DATE(entry_date) = $7`,
                [google_pay || '0', phone_pay || '0', cash || '0', other || '0', total_expense || '0', user.id, entryDateOnly]
            );
            res.status(200).json({ message: "Entry updated successfully" });
        } else {
            // 5b. Insert new record
            await pool.query(
                `INSERT INTO user_entries (user_id, google_pay, phone_pay, cash, other, total_expense, entry_date)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [user.id, google_pay || '0', phone_pay || '0', cash || '0', other || '0', total_expense || '0', entry_date]
            );
            res.status(201).json({ message: "Entry added successfully" });
        }

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
}

exports.getEntries = async (req, res) => {
    try {
        const { email, password, startDate, endDate } = req.body;

        const userData = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        if (userData.rows.length === 0) {
            return res.status(400).json({ message: "User not found" });
        }

        const user = userData.rows[0];

        const isPassMatch = await bcrypt.compare(password, user.password);

        if (!isPassMatch) {
            return res.status(400).json({ message: "Invalid credentials found" });
        }

        const formatDate = (date) => {
            return date.getFullYear() + "-" +
                String(date.getMonth() + 1).padStart(2, '0') + "-" +
                String(date.getDate()).padStart(2, '0') + " " +
                String(date.getHours()).padStart(2, '0') + ":" +
                String(date.getMinutes()).padStart(2, '0') + ":" +
                String(date.getSeconds()).padStart(2, '0');
        };

        let start = startDate;
        let end = endDate;

        if (!start && !end) {
            const now = new Date();

            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
            const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

            start = formatDate(firstDay);
            end = formatDate(lastDay);
        }

        let query = `
        SELECT * FROM user_entries 
        WHERE user_id = $1
    `;
        let values = [user.id];

        if (start && end) {
            query += ` AND entry_date BETWEEN $2 AND $3`;
            values.push(start, end);
        } else if (start) {
            query += ` AND entry_date >= $2`;
            values.push(start);
        } else if (end) {
            query += ` AND entry_date <= $2`;
            values.push(end);
        }

        query += ` ORDER BY entry_date DESC`;

        const result = await pool.query(query, values);

        res.status(200).json({
            message: "Data fetched successfully",
            result: result.rows
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}