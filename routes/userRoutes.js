const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { getProfile, insertEntries, getEntries} = require("../controllers/userController");

// Protected route
router.get("/profile", authMiddleware, getProfile);

router.post("/insertEntries", insertEntries);
router.post("/getEntries", getEntries);

module.exports = router;