const mongoose = require("mongoose");
const Confession = require("../models/confession");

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

const formatAuthor = (doc) => {
  if (!doc) return doc;
  const plain =
    typeof doc.toObject === "function"
      ? doc.toObject({ virtuals: true })
      : doc;
  const withCounts = withDerivedCounts(plain);
  return {
    ...withCounts,
    id: withCounts.id || withCounts._id,
    authorName: getAuthorName(withCounts.author),
  };
};

const LIST_SELECT =
  "title content imageUrl tags isAnonymous mood allowDMs createdAt updatedAt likesCount commentsCount author";

const LIST_POPULATE = {
  path: "author",
  select: "username email profilePic",
  options: { lean: true },
};

const encodeCursor = (payload) =>
  Buffer.from(JSON.stringify(payload)).toString("base64url");

const decodeCursor = (cursorRaw) => {
  if (!cursorRaw) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(String(cursorRaw), "base64url").toString("utf8")
    );
    if (!parsed?.id || !parsed?.createdAt) return null;
    if (!mongoose.Types.ObjectId.isValid(parsed.id)) return null;
    const createdAt = new Date(parsed.createdAt);
    if (Number.isNaN(createdAt.getTime())) return null;
    return {
      id: new mongoose.Types.ObjectId(parsed.id),
      createdAt,
    };
  } catch {
    return null;
  }
};

const buildCursorQuery = (cursor) => {
  if (!cursor) return {};
  return {
    $or: [
      { createdAt: { $lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
    ],
  };
};

// POST /api/confessions
const createConfession = async (req, res) => {
  try {
    const {
      title,
      content = "",
      imageUrl = "",
      tags = [],
      isAnonymous = false,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }

    const confession = await Confession.create({
      title: title.trim(),
      content,
      imageUrl,
      tags: sanitizeTags(tags),
      isAnonymous,
      author: req.user.id,
    });

    const populated = await confession.populate(
      "author",
      "username email profilePic"
    );
    return res.status(201).json({ confession: formatAuthor(populated) });
  } catch (err) {
    console.error("createConfession error", err);
    return res.status(500).json({ message: "Unable to create confession" });
  }
};

// GET /api/confessions
const listConfessions = async (req, res) => {
  try {
    const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 8));
    const cursorRaw =
      typeof req.query.cursor === "string" ? req.query.cursor.trim() : "";
    const pageCandidate = parseInt(req.query.page, 10);
    const usePageMode = Number.isFinite(pageCandidate) && pageCandidate > 0 && !cursorRaw;

    let cursor = null;
    if (cursorRaw) {
      cursor = decodeCursor(cursorRaw);
      if (!cursor) {
        return res.status(400).json({ message: "Invalid cursor" });
      }
    }

    if (usePageMode) {
      const page = Math.max(1, pageCandidate);
      const skip = (page - 1) * limit;
      const [total, confessions] = await Promise.all([
        Confession.countDocuments(),
        Confession.find()
          .select(LIST_SELECT)
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(limit)
          .populate(LIST_POPULATE)
          .lean(),
      ]);

      const totalPages = Math.max(1, Math.ceil(total / limit));
      return res.json({
        confessions: confessions.map(formatAuthor),
        page,
        total,
        totalPages,
        limit,
      });
    }

    const docs = await Confession.find(buildCursorQuery(cursor))
      .select(LIST_SELECT)
      .sort({ createdAt: -1, _id: -1 })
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
          })
        : null;

    return res.json({
      confessions: items.map(formatAuthor),
      limit,
      hasMore,
      nextCursor,
    });
  } catch (err) {
    console.error("listConfessions error", err);
    return res.status(500).json({ message: "Unable to fetch confessions" });
  }
};

// GET /api/confessions/:id
const getConfessionById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Confession not found" });
    }

    const confession = await Confession.findById(id).populate(
      "author comments.author",
      "username email profilePic"
    );
    if (!confession) {
      return res.status(404).json({ message: "Confession not found" });
    }

    return res.json({ confession: formatAuthor(confession) });
  } catch (err) {
    console.error("getConfessionById error", err);
    return res.status(500).json({ message: "Unable to fetch confession" });
  }
};

// POST /api/confessions/:id/like
const toggleLike = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Confession not found" });
    }

    const confession = await Confession.findById(id);
    if (!confession) {
      return res.status(404).json({ message: "Confession not found" });
    }

    const userId = req.user.id;
    const alreadyLiked = confession.likes.some(
      (uid) => uid.toString() === userId.toString()
    );

    if (alreadyLiked) {
      confession.likes = confession.likes.filter(
        (uid) => uid.toString() !== userId.toString()
      );
    } else {
      confession.likes.push(userId);
    }

    confession.likesCount = confession.likes.length;
    await confession.save();
    return res.json({
      liked: !alreadyLiked,
      likesCount: confession.likesCount,
    });
  } catch (err) {
    console.error("toggleLike (confession) error", err);
    return res.status(500).json({ message: "Unable to update like" });
  }
};

// POST /api/confessions/:id/comments
const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Confession not found" });
    }

    const confession = await Confession.findById(id);
    if (!confession) {
      return res.status(404).json({ message: "Confession not found" });
    }

    confession.comments.push({
      author: req.user.id,
      text: text.trim(),
      createdAt: new Date(),
    });

    confession.commentsCount = confession.comments.length;
    await confession.save();

    const comment = confession.comments[confession.comments.length - 1];
    return res.status(201).json({
      comment,
      commentsCount: confession.commentsCount,
    });
  } catch (err) {
    console.error("addComment (confession) error", err);
    return res.status(500).json({ message: "Unable to add comment" });
  }
};

// DELETE /api/confessions/:id
const deleteConfession = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Confession not found" });
    }

    const confession = await Confession.findById(id);
    if (!confession) {
      return res.status(404).json({ message: "Confession not found" });
    }

    if (confession.author.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: "Not allowed to delete this confession" });
    }

    await confession.deleteOne();
    return res.json({ message: "Confession deleted" });
  } catch (err) {
    console.error("deleteConfession error", err);
    return res.status(500).json({ message: "Unable to delete confession" });
  }
};

// PATCH /api/confessions/:id
const updateConfession = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, imageUrl, tags, mood, allowDMs } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Confession not found" });
    }

    const confession = await Confession.findById(id);
    if (!confession) return res.status(404).json({ message: "Confession not found" });

    if (confession.author.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: "Not allowed to edit this confession" });
    }

    if (typeof title === "string" && title.trim()) confession.title = title.trim();
    if (typeof content === "string") confession.content = content;
    if (typeof imageUrl === "string") confession.imageUrl = imageUrl;
    if (Array.isArray(tags)) confession.tags = sanitizeTags(tags);
    if (typeof mood === "string") confession.mood = mood;
    if (typeof allowDMs === "boolean") confession.allowDMs = allowDMs;

    await confession.save();
    const populated = await confession.populate("author", "username email profilePic");
    return res.json({ confession: formatAuthor(populated) });
  } catch (err) {
    console.error("updateConfession error", err);
    return res.status(500).json({ message: "Unable to update confession" });
  }
};

module.exports = {
  createConfession,
  listConfessions,
  getConfessionById,
  toggleLike,
  addComment,
  deleteConfession,
  updateConfession,
};
