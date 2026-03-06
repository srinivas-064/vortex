const mongoose = require("mongoose");
const FriendRequest = require("../models/friendRequest");
const User = require("../models/user");

const sendRequest = async (req, res) => {
  try {
    const { toUserId } = req.body;
    const fromUserId = req.user.id;

    if (!toUserId) {
      return res.status(400).json({ message: "toUserId is required" });
    }
    if (!mongoose.Types.ObjectId.isValid(toUserId)) {
      return res.status(400).json({ message: "Invalid user id" });
    }
    if (toUserId.toString() === fromUserId.toString()) {
      return res.status(400).json({ message: "Cannot send request to yourself" });
    }

    const target = await User.findById(toUserId);
    if (!target) {
      return res.status(404).json({ message: "User not found" });
    }

    // Already friends?
    const sender = await User.findById(fromUserId).select("friends");
    if (sender?.friends?.some((id) => id.toString() === toUserId.toString())) {
      return res.status(400).json({ message: "Already friends" });
    }

    // Existing pending request in either direction
    const existing = await FriendRequest.findOne({
      $or: [
        { fromUser: fromUserId, toUser: toUserId, status: "pending" },
        { fromUser: toUserId, toUser: fromUserId, status: "pending" },
      ],
    });
    if (existing) {
      return res.status(400).json({ message: "Request already pending" });
    }

    const reqDoc = await FriendRequest.create({
      fromUser: fromUserId,
      toUser: toUserId,
      status: "pending",
    });

    return res.status(201).json({ request: reqDoc });
  } catch (err) {
    console.error("sendRequest error", err);
    return res.status(500).json({ message: "Unable to send request" });
  }
};

const listIncoming = async (req, res) => {
  try {
    const userId = req.user.id;
    const requests = await FriendRequest.find({ toUser: userId })
      .populate("fromUser", "username email profilePic")
      .sort({ createdAt: -1 });
    return res.json({ requests });
  } catch (err) {
    console.error("listIncoming error", err);
    return res.status(500).json({ message: "Unable to fetch requests" });
  }
};

const acceptRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Request not found" });
    }

    const request = await FriendRequest.findById(id);
    if (!request || request.toUser.toString() !== userId.toString()) {
      return res.status(404).json({ message: "Request not found" });
    }

    request.status = "accepted";
    await request.save();

    await User.updateOne(
      { _id: request.fromUser },
      { $addToSet: { friends: request.toUser } }
    );
    await User.updateOne(
      { _id: request.toUser },
      { $addToSet: { friends: request.fromUser } }
    );

    return res.json({ request });
  } catch (err) {
    console.error("acceptRequest error", err);
    return res.status(500).json({ message: "Unable to accept request" });
  }
};

const rejectRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Request not found" });
    }

    const request = await FriendRequest.findById(id);
    if (!request || request.toUser.toString() !== userId.toString()) {
      return res.status(404).json({ message: "Request not found" });
    }

    request.status = "rejected";
    await request.save();

    return res.json({ request });
  } catch (err) {
    console.error("rejectRequest error", err);
    return res.status(500).json({ message: "Unable to reject request" });
  }
};

const listFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate(
      "friends",
      "username email profilePic"
    );
    return res.json({ friends: user?.friends || [] });
  } catch (err) {
    console.error("listFriends error", err);
    return res.status(500).json({ message: "Unable to fetch friends" });
  }
};

module.exports = {
  sendRequest,
  listIncoming,
  acceptRequest,
  rejectRequest,
  listFriends,
};
