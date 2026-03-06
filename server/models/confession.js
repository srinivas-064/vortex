const mongoose = require("mongoose");

const confessionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, default: "", trim: true },
    imageUrl: { type: String, default: "" },
    tags: { type: [String], default: [] },
    isAnonymous: { type: Boolean, default: false },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [
      {
        author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        text: { type: String, required: true, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

confessionSchema.set("toJSON", { virtuals: true });
confessionSchema.set("toObject", { virtuals: true });
confessionSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Confession", confessionSchema);
