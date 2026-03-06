const Chat = require("../models/chat");
const User = require("../models/user");
const mongoose = require("mongoose");

const listChats = async (req, res) => {
  try {
    const userId = req.user.id.toString();
    const type = (req.query.type || "").toLowerCase();
    const filter = { participants: req.user.id };
    if (type === "friend" || type === "random") {
      filter.type = type;
    }

    const chats = await Chat.find(filter)
      .sort({ updatedAt: -1 })
      .limit(100)
      .populate("participants", "username email profilePic");

    const formatted = chats.map((c) => {
      const lastReadAt =
        (c.lastRead && c.lastRead.get && c.lastRead.get(userId)) ||
        (c.lastRead ? c.lastRead[userId] : null);
      const lastReadTime = lastReadAt ? new Date(lastReadAt).getTime() : 0;
      const lastMessageTime = c.updatedAt ? new Date(c.updatedAt).getTime() : 0;
      const hasUnread =
        Boolean(c.lastMessage) &&
        c.lastMessageSender &&
        c.lastMessageSender.toString() !== userId &&
        lastMessageTime > lastReadTime;

      if (c.type === "friend") {
        const other = (c.participants || []).find(
          (p) => p?._id?.toString?.() !== userId
        );
        return {
          id: c._id,
          persona: other?.username || other?.email || "Friend",
          avatar:
            other?.profilePic ||
            "https://api.dicebear.com/9.x/bottts/svg?seed=ChatWeb",
          lastMessage: c.lastMessage || "",
          updatedAt: c.updatedAt,
          unread: hasUnread,
        };
      }

      return {
        id: c._id,
        persona: c.persona,
        avatar: c.avatar,
        lastMessage: c.lastMessage || "",
        updatedAt: c.updatedAt,
        unread: hasUnread,
      };
    });

    return res.json({ chats: formatted });
  } catch (err) {
    console.error("listChats error", err);
    return res.status(500).json({ message: "Unable to list chats" });
  }
};

const getChatById = async (req, res) => {
  try {
    const userId = req.user.id.toString();
    const chat = await Chat.findOne({
      _id: req.params.id,
      participants: req.user.id,
    }).populate("participants", "username email profilePic");
    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    const other =
      chat.type === "friend"
        ? (chat.participants || []).find(
          (p) => p?._id?.toString?.() !== userId
        )
        : null;

    const messages = (chat.messages || []).map((m) => ({
      id: m._id,
      from: m.sender?.toString() === userId ? "me" : "them",
      text: m.text,
      createdAt: m.createdAt,
    }));

    await Chat.updateOne(
      { _id: chat._id },
      { $set: { [`lastRead.${userId}`]: new Date() } },
      { timestamps: false }
    );

    return res.json({
      chat: {
        id: chat._id,
        persona:
          chat.type === "friend"
            ? other?.username || other?.email || "Friend"
            : chat.persona,
        avatar:
          chat.type === "friend"
            ? other?.profilePic ||
              "https://api.dicebear.com/9.x/bottts/svg?seed=ChatWeb"
            : chat.avatar,
        messages,
      },
    });
  } catch (err) {
    console.error("getChatById error", err);
    return res.status(500).json({ message: "Unable to get chat" });
  }
};

const sendMessage = async (req, res) => {
  try {
    const userId = req.user.id.toString();
    const text = (req.body?.text || "").trim();
    if (!text) {
      return res.status(400).json({ message: "Message text is required" });
    }

    const chat = await Chat.findOne({
      _id: req.params.id,
      participants: req.user.id,
    });
    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    chat.messages.push({ sender: req.user.id, text, createdAt: new Date() });
    chat.lastMessage = text;
    chat.lastMessageSender = req.user.id;
    chat.lastRead.set(userId, new Date());
    chat.updatedAt = new Date();
    await chat.save();

    const saved = chat.messages[chat.messages.length - 1];
    return res.status(201).json({
      message: {
        id: saved._id,
        from: "me",
        text: saved.text,
        createdAt: saved.createdAt,
      },
    });
  } catch (err) {
    console.error("sendMessage error", err);
    return res.status(500).json({ message: "Unable to send message" });
  }
};

const startRandomChat = async (req, res) => {
  return res.status(409).json({
    message: "Random chat is socket-only. Use the socket randomChat event.",
  });
};

const startFriendChat = async (req, res) => {
  try {
    const { friendId } = req.params;
    const userId = req.user.id;

    if (!mongoose.Types.ObjectId.isValid(friendId)) {
      return res.status(400).json({ message: "Invalid friend id" });
    }

    const user = await User.findById(userId).select("friends");
    const isFriend = user?.friends?.some(
      (id) => id.toString() === friendId.toString()
    );
    if (!isFriend) {
      return res.status(403).json({ message: "Not friends" });
    }

    const existing = await Chat.findOne({
      type: "friend",
      participants: { $all: [userId, friendId] },
    });
    if (existing) {
      return res.json({ chatId: existing._id });
    }

    const friend = await User.findById(friendId).select(
      "username email profilePic"
    );
    if (!friend) {
      return res.status(404).json({ message: "Friend not found" });
    }

    const now = new Date();
    const chat = await Chat.create({
      type: "friend",
      participants: [userId, friendId],
      persona: friend.username || friend.email || "Friend",
      avatar:
        friend.profilePic ||
        "https://api.dicebear.com/9.x/bottts/svg?seed=ChatWeb",
      lastMessage: "",
      lastRead: {
        [userId.toString()]: now,
        [friendId.toString()]: now,
      },
      messages: [],
    });

    return res.status(201).json({ chatId: chat._id });
  } catch (err) {
    console.error("startFriendChat error", err);
    return res.status(500).json({ message: "Unable to start friend chat" });
  }
};

module.exports = {
  listChats,
  getChatById,
  sendMessage,
  startRandomChat,
  startFriendChat,
};
