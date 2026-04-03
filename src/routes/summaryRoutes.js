const express = require("express");
const { getSummary } = require("../controllers/summaryController");
const roleMiddleware = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", roleMiddleware, getSummary);

module.exports = router;
