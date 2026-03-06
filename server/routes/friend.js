const express = require("express");
const router = express.Router();

const authenticate = require("../middlewears/authentication");
const {
  sendRequest,
  listIncoming,
  acceptRequest,
  rejectRequest,
  listFriends,
} = require("../controllers/friend");

router.post("/requests", authenticate, sendRequest);
router.get("/requests/incoming", authenticate, listIncoming);
router.post("/requests/:id/accept", authenticate, acceptRequest);
router.post("/requests/:id/reject", authenticate, rejectRequest);
router.get("/", authenticate, listFriends);

module.exports = router;
