const express = require("express");
const router = express.Router();

const authenticate = require("../middlewears/authentication");
const {
  createSocietyUpdate,
  listSocietyUpdates,
  getSocietyUpdateById,
  toggleLike,
  addComment,
  deleteSocietyUpdate,
} = require("../controllers/societyUpdate");

// Public
router.get("/", listSocietyUpdates);
router.get("/:id", getSocietyUpdateById);

// Auth required for writes
router.post("/", authenticate, createSocietyUpdate);
router.post("/:id/like", authenticate, toggleLike);
router.post("/:id/comments", authenticate, addComment);
router.delete("/:id", authenticate, deleteSocietyUpdate);

module.exports = router;
