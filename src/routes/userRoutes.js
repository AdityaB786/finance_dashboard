const express = require("express");
const { createUser, getUsers } = require("../controllers/userController");
const roleMiddleware = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", roleMiddleware, createUser);
router.get("/", roleMiddleware, getUsers);

module.exports = router;
