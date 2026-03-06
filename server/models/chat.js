const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  text: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now },
});

const chatSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["friend", "random"], default: "random" },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    persona: { type: String, required: true },
    avatar: { type: String, required: true },
    lastMessage: { type: String, default: "" },
    lastMessageSender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    lastRead: { type: Map, of: Date, default: {} },
    messages: [messageSchema],
  },
  { timestamps: true }
);

chatSchema.index({ participants: 1, updatedAt: -1 });

module.exports = mongoose.model("Chat", chatSchema);
