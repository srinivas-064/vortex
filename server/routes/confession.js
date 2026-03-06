const express = require("express");
const router = express.Router();

const authenticate = require("../middlewears/authentication");
const {
  createConfession,
  listConfessions,
  getConfessionById,
  toggleLike,
  addComment,
  deleteConfession,
  updateConfession,
} = require("../controllers/confession");

// Public
router.get("/", listConfessions);

// Auth required for writes
router.post("/", authenticate, createConfession);
router.post("/:id/like", authenticate, toggleLike);
router.post("/:id/comments", authenticate, addComment);
router.patch("/:id", authenticate, updateConfession);
router.delete("/:id", authenticate, deleteConfession);

// Public detail
router.get("/:id", getConfessionById);

module.exports = router;
