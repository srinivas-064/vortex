const express = require("express");
const router = express.Router();

const {
  createUser,
  loginUser,
  getMe,
  logoutUser,
  forgetPasswordSendOTP,
  verifyOTP,
  resetPassword,
  signupSendOTP,
  signupVerifyOTP,
  searchUsers,
} = require("../controllers/user");
const authenticate = require("../middlewears/authentication");

// AUTH ROUTES
router.post("/signup", createUser);
router.post("/signup/send-otp", signupSendOTP);
router.post("/signup/verify-otp", signupVerifyOTP);
router.post("/signin", loginUser);
router.get("/me", getMe);
router.post("/logout", logoutUser);
router.post("/forgot/send-otp", forgetPasswordSendOTP);
router.post("/forgot/verify-otp", verifyOTP);
router.post("/forgot/reset", resetPassword);
router.get("/search", authenticate, searchUsers);

module.exports = router;
