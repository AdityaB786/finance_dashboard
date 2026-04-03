const express = require("express");
const {
  createRecord,
  getRecords,
  updateRecord,
  deleteRecord,
  restoreRecord,
} = require("../controllers/recordController");
const roleMiddleware = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/", roleMiddleware, createRecord);
router.get("/", roleMiddleware, getRecords);
router.put("/:id", roleMiddleware, updateRecord);
router.delete("/:id", roleMiddleware, deleteRecord);
router.put("/:id/restore", roleMiddleware, restoreRecord);

module.exports = router;
