const mongoose = require("mongoose");

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, default: "", trim: true },
    imageUrl: { type: String, default: "" }, // optional image
    tags: { type: [String], default: [] },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [
      {
        author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
        text: { type: String, required: true, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  }, 
  {
    timestamps: true, // createdAt & updatedAt
  }
);

blogSchema.set("toJSON", { virtuals: true });
blogSchema.set("toObject", { virtuals: true });
blogSchema.index({ createdAt: -1 });
blogSchema.index({ likesCount: -1, createdAt: -1 });

module.exports = mongoose.model("Blog", blogSchema);
