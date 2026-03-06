const mongoose = require("mongoose");
const SocietyUpdate = require("../models/societyUpdate");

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
  "title club imageUrl tags createdAt updatedAt likesCount commentsCount author";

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

// POST /api/society-updates
const createSocietyUpdate = async (req, res) => {
  try {
    const { title, club = "Society", imageUrl = "", tags = [] } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Title is required" });
    }

    const update = await SocietyUpdate.create({
      title: title.trim(),
      club: club?.trim() || "Society",
      imageUrl,
      tags: sanitizeTags(tags),
      author: req.user.id,
    });

    const populated = await update.populate("author", "username email profilePic");
    return res.status(201).json({ update: formatAuthor(populated) });
  } catch (err) {
    console.error("createSocietyUpdate error", err);
    return res.status(500).json({ message: "Unable to create update" });
  }
};

// GET /api/society-updates
const listSocietyUpdates = async (req, res) => {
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
      const [total, updates] = await Promise.all([
        SocietyUpdate.countDocuments(),
        SocietyUpdate.find()
          .select(LIST_SELECT)
          .sort({ createdAt: -1, _id: -1 })
          .skip(skip)
          .limit(limit)
          .populate(LIST_POPULATE)
          .lean(),
      ]);

      const totalPages = Math.max(1, Math.ceil(total / limit));
      return res.json({
        updates: updates.map(formatAuthor),
        page,
        total,
        totalPages,
        limit,
      });
    }

    const docs = await SocietyUpdate.find(buildCursorQuery(cursor))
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
      updates: items.map(formatAuthor),
      limit,
      hasMore,
      nextCursor,
    });
  } catch (err) {
    console.error("listSocietyUpdates error", err);
    return res.status(500).json({ message: "Unable to fetch updates" });
  }
};

// GET /api/society-updates/:id
const getSocietyUpdateById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Update not found" });
    }

    const update = await SocietyUpdate.findById(id).populate(
      "author comments.author",
      "username email profilePic"
    );
    if (!update) return res.status(404).json({ message: "Update not found" });

    return res.json({ update: formatAuthor(update) });
  } catch (err) {
    console.error("getSocietyUpdateById error", err);
    return res.status(500).json({ message: "Unable to fetch update" });
  }
};

// POST /api/society-updates/:id/like
const toggleLike = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Update not found" });
    }

    const update = await SocietyUpdate.findById(id);
    if (!update) return res.status(404).json({ message: "Update not found" });

    const userId = req.user.id;
    const alreadyLiked = update.likes.some(
      (uid) => uid.toString() === userId.toString()
    );

    if (alreadyLiked) {
      update.likes = update.likes.filter(
        (uid) => uid.toString() !== userId.toString()
      );
    } else {
      update.likes.push(userId);
    }

    update.likesCount = update.likes.length;
    await update.save();
    return res.json({
      liked: !alreadyLiked,
      likesCount: update.likesCount,
    });
  } catch (err) {
    console.error("toggleLike (society) error", err);
    return res.status(500).json({ message: "Unable to update like" });
  }
};

// POST /api/society-updates/:id/comments
const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Update not found" });
    }

    const update = await SocietyUpdate.findById(id);
    if (!update) return res.status(404).json({ message: "Update not found" });

    update.comments.push({
      author: req.user.id,
      text: text.trim(),
      createdAt: new Date(),
    });

    update.commentsCount = update.comments.length;
    await update.save();

    const comment = update.comments[update.comments.length - 1];
    return res.status(201).json({
      comment,
      commentsCount: update.commentsCount,
    });
  } catch (err) {
    console.error("addComment (society) error", err);
    return res.status(500).json({ message: "Unable to add comment" });
  }
};

// DELETE /api/society-updates/:id
const deleteSocietyUpdate = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Update not found" });
    }

    const update = await SocietyUpdate.findById(id);
    if (!update) return res.status(404).json({ message: "Update not found" });

    if (update.author.toString() !== req.user.id.toString()) {
      return res.status(403).json({ message: "Not allowed to delete this update" });
    }

    await update.deleteOne();
    return res.json({ message: "Update deleted" });
  } catch (err) {
    console.error("deleteSocietyUpdate error", err);
    return res.status(500).json({ message: "Unable to delete update" });
  }
};

module.exports = {
  createSocietyUpdate,
  listSocietyUpdates,
  getSocietyUpdateById,
  toggleLike,
  addComment,
  deleteSocietyUpdate,
};
