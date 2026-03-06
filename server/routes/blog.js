const express = require("express");
const router = express.Router();

const authenticate = require("../middlewears/authentication");
const {
  createBlog,
  listBlogs,
  getBlogById,
  toggleLike,
  addComment,
  deleteBlog,
  updateBlog,
} = require("../controllers/blog");

// Public
router.get("/", listBlogs);

// Auth required for writes
router.post("/", authenticate, createBlog);
router.post("/:id/like", authenticate, toggleLike);
router.post("/:id/comments", authenticate, addComment);
router.patch("/:id", authenticate, updateBlog);
router.delete("/:id", authenticate, deleteBlog);

// Public detail (kept last to avoid swallowing /like, /comments)
router.get("/:id", getBlogById);

module.exports = router;
