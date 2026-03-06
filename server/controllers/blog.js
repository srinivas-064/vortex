const mongoose = require("mongoose");
const Blog = require("../models/blog");

const sanitizeTags = (tags) => {
  if (!Array.isArray(tags)) return [];
  return tags
    .map((t) => (t || "").trim())
    .filter(Boolean)
    .slice(0, 12);
};

const getAuthorName = (author) => {
  if (!author) return "Anonymous";
  if (typeof author === "string") return author;
  return (
    author.username ||
    author.email ||
    author._id?.toString?.() ||
    "Anonymous"
  );
};

const withDerivedCounts = (doc = {}) => {
  const likes = Array.isArray(doc.likes) ? doc.likes : [];
  const comments = Array.isArray(doc.comments) ? doc.comments : [];
  return {
    ...doc,
    likesCount:
      typeof doc.likesCount === "number" ? doc.likesCount : likes.length,
    commentsCount:
      typeof doc.commentsCount === "number"
        ? doc.commentsCount
        : comments.length,
  };
};

const formatAuthor = (blog) => {
  if (!blog) return blog;
  const plain =
    typeof blog.toObject === "function"
      ? blog.toObject({ virtuals: true })
      : blog;
  const withCounts = withDerivedCounts(plain);
  return {
    ...withCounts,
    id: withCounts.id || withCounts._id,
    authorName: getAuthorName(withCounts.author),
  };
};

const LIST_SELECT =
  "title content imageUrl tags createdAt updatedAt likesCount commentsCount author";

const LIST_POPULATE = {
  path: "author",
  select: "username email profilePic",
  options: { lean: true },
};

const encodeCursor = (payload) =>
  Buffer.from(JSON.stringify(payload)).toString("base64url");

const decodeCursor = (cursorRaw, { includeLikesCount = false } = {}) => {
  if (!cursorRaw) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(String(cursorRaw), "base64url").toString("utf8")
    );
    if (!parsed?.id || !parsed?.createdAt) return null;
    if (!mongoose.Types.ObjectId.isValid(parsed.id)) return null;
    const createdAt = new Date(parsed.createdAt);
    if (Number.isNaN(createdAt.getTime())) return null;

    const cursor = {
      id: new mongoose.Types.ObjectId(parsed.id),
      createdAt,
    };

    if (includeLikesCount) {
      if (typeof parsed.likesCount !== "number") return null;
      cursor.likesCount = parsed.likesCount;
    }

    return cursor;
  } catch {
    return null;
  }
};

const buildLatestCursorQuery = (cursor) => {
  if (!cursor) return {};
  return {
    $or: [
      { createdAt: { $lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
    ],
  };
};

const buildLikesCursorQuery = (cursor) => {
  if (!cursor) return {};
  return {
    $or: [
      { likesCount: { $lt: cursor.likesCount } },
      { likesCount: cursor.likesCount, createdAt: { $lt: cursor.createdAt } },
      {
        likesCount: cursor.likesCount,
        createdAt: cursor.createdAt,
        _id: { $lt: cursor.id },
      },
    ],
  };
};

// POST /api/blogs
const createBlog = async (req, res) => {
  try {
    const { title, content = "", imageUrl = "", tags = [] } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }

    const blog = await Blog.create({
      title: title.trim(),
      content,
      imageUrl,
      tags: sanitizeTags(tags),
      author: req.user.id,
    });

    const populated = await blog.populate("author", "username email profilePic");
    return res.status(201).json({ blog: formatAuthor(populated) });
  } catch (err) {
    console.error("createBlog error", err);
    return res.status(500).json({ message: "Unable to create blog" });
  }
};

// GET /api/blogs
const listBlogs = async (req, res) => {
  try {
    const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 8));
    const sort = req.query.sort === "likes" ? "likes" : "latest";
    const cursorRaw =
      typeof req.query.cursor === "string" ? req.query.cursor.trim() : "";
    const pageCandidate = parseInt(req.query.page, 10);
    const usePageMode = Number.isFinite(pageCandidate) && pageCandidate > 0 && !cursorRaw;

    let cursor = null;
    if (cursorRaw) {
      cursor = decodeCursor(cursorRaw, { includeLikesCount: sort === "likes" });
      if (!cursor) {
        return res.status(400).json({ message: "Invalid cursor" });
      }
    }

    const sortBy =
      sort === "likes"
        ? { likesCount: -1, createdAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };

    if (usePageMode) {
      const page = Math.max(1, pageCandidate);
      const skip = (page - 1) * limit;
      const [total, blogs] = await Promise.all([
        Blog.countDocuments(),
        Blog.find()
          .select(LIST_SELECT)
          .sort(sortBy)
          .skip(skip)
          .limit(limit)
          .populate(LIST_POPULATE)
          .lean(),
      ]);

      const totalPages = Math.max(1, Math.ceil(total / limit));
      return res.json({
        blogs: blogs.map(formatAuthor),
        page,
        total,
        totalPages,
        limit,
      });
    }

    const query =
      sort === "likes"
        ? buildLikesCursorQuery(cursor)
        : buildLatestCursorQuery(cursor);

    const docs = await Blog.find(query)
      .select(LIST_SELECT)
      .sort(sortBy)
      .limit(limit + 1)
      .populate(LIST_POPULATE)
      .lean();

    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    const last = items[items.length - 1];
    const nextCursor =
      hasMore && last
        ? encodeCursor({
            id: last._id?.toString(),
            createdAt: last.createdAt,
            ...(sort === "likes"
              ? { likesCount: Number(last.likesCount) || 0 }
              : {}),
          })
        : null;

    return res.json({
      blogs: items.map(formatAuthor),
      limit,
      hasMore,
      nextCursor,
    });
  } catch (err) {
    console.error("listBlogs error", err);
    return res.status(500).json({ message: "Unable to fetch blogs" });
  }
};

// GET /api/blogs/:id
const getBlogById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const blog = await Blog.findById(id).populate(
      "author comments.author",
      "username email profilePic"
    );
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    return res.json({ blog: formatAuthor(blog) });
  } catch (err) {
    console.error("getBlogById error", err);
    return res.status(500).json({ message: "Unable to fetch blog" });
  }
};

// POST /api/blogs/:id/like
const toggleLike = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const blog = await Blog.findById(id);
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    const userId = req.user.id;
    const alreadyLiked = blog.likes.some(
      (uid) => uid.toString() === userId.toString()
    );

    if (alreadyLiked) {
      blog.likes = blog.likes.filter(
        (uid) => uid.toString() !== userId.toString()
      );
    } else {
      blog.likes.push(userId);
    }

    blog.likesCount = blog.likes.length;
    await blog.save();
    return res.json({
      liked: !alreadyLiked,
      likesCount: blog.likesCount,
    });
  } catch (err) {
    console.error("toggleLike error", err);
    return res.status(500).json({ message: "Unable to update like" });
  }
};

// POST /api/blogs/:id/comments
const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const blog = await Blog.findById(id);
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    blog.comments.push({
      author: req.user.id,
      text: text.trim(),
      createdAt: new Date(),
    });

    blog.commentsCount = blog.comments.length;
    await blog.save();

    const comment = blog.comments[blog.comments.length - 1];
    return res.status(201).json({
      comment,
      commentsCount: blog.commentsCount,
    });
  } catch (err) {
    console.error("addComment error", err);
    return res.status(500).json({ message: "Unable to add comment" });
  }
};

// DELETE /api/blogs/:id
const deleteBlog = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const blog = await Blog.findById(id);
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    if (blog.author.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: "Not allowed to delete this blog" });
    }

    await blog.deleteOne();
    return res.json({ message: "Blog deleted" });
  } catch (err) {
    console.error("deleteBlog error", err);
    return res.status(500).json({ message: "Unable to delete blog" });
  }
};

// PATCH /api/blogs/:id
const updateBlog = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, imageUrl, tags } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Blog not found" });
    }

    const blog = await Blog.findById(id);
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    if (blog.author.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: "Not allowed to edit this blog" });
    }

    if (typeof title === "string" && title.trim()) blog.title = title.trim();
    if (typeof content === "string") blog.content = content;
    if (typeof imageUrl === "string") blog.imageUrl = imageUrl;
    if (Array.isArray(tags)) blog.tags = sanitizeTags(tags);

    await blog.save();
    const populated = await blog.populate("author", "username email profilePic");
    return res.json({ blog: formatAuthor(populated) });
  } catch (err) {
    console.error("updateBlog error", err);
    return res.status(500).json({ message: "Unable to update blog" });
  }
};

module.exports = {
  createBlog,
  listBlogs,
  getBlogById,
  toggleLike,
  addComment,
  deleteBlog,
  updateBlog,
};
