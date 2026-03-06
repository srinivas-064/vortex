const mongoose = require("mongoose");

const societyUpdateSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    club: { type: String, default: "Society", trim: true },
    imageUrl: { type: String, default: "" },
    tags: { type: [String], default: [] },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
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

societyUpdateSchema.set("toJSON", { virtuals: true });
societyUpdateSchema.set("toObject", { virtuals: true });
societyUpdateSchema.index({ createdAt: -1 });

module.exports = mongoose.model("SocietyUpdate", societyUpdateSchema);
