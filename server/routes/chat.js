const express = require("express");
const router = express.Router();

const authenticate = require("../middlewears/authentication");
const {
  listChats,
  getChatById,
  sendMessage,
  startRandomChat,
  startFriendChat,
} = require("../controllers/chat");

router.use(authenticate);

router.get("/", listChats);
router.post("/friend/:friendId", startFriendChat);
router.get("/:id", getChatById);
router.post("/:id/messages", sendMessage);
router.post("/random", startRandomChat);

module.exports = router;
