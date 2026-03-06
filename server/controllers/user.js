const User = require("../models/user");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { generateToken } = require("../utils/generateToken");
const { sendOtpEmail } = require("../services/sendgrid");
const Otp = require("../models/otp");

const CAMPUS_EMAIL_DOMAIN = "kgpian.iitkgp.ac.in";
const isCampusEmail = (email = "") =>
  email.toLowerCase().endsWith(`@${CAMPUS_EMAIL_DOMAIN}`);

const createUser = async (req, res) => {
  try {
    const { email, password, otp, gender } = req.body;
    const cleanEmail = (email || "").trim();
    const normalizedGender = (gender || "").toString().trim().toLowerCase();

    if (!cleanEmail) {
      return res.status(400).json({ message: "Email is required" });
    }
    if (!isCampusEmail(cleanEmail)) {
      return res
        .status(400)
        .json({ message: `Use your campus email (@${CAMPUS_EMAIL_DOMAIN})` });
    }

    if (!otp) {
      return res.status(400).json({ message: "OTP is required" });
    }
    if (!["male", "female"].includes(normalizedGender)) {
      return res.status(400).json({ message: "Gender must be male or female" });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const signupOtp = await Otp.findOne({ email: cleanEmail, purpose: "signup" });
    if (!signupOtp || signupOtp.expiresAt < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }
    const hashedOtp = crypto
      .createHash("sha256")
      .update(otp.toString())
      .digest("hex");
    if (hashedOtp !== signupOtp.otpHash) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }
    await signupOtp.deleteOne();

    // Auto-generate username: kgpian01, kgpian02, ...
    const count = await User.countDocuments();
    let nextNumber = count + 1;
    let username = `kgpian${String(nextNumber).padStart(2, "0")}`;
    while (await User.exists({ username })) {
      nextNumber += 1;
      username = `kgpian${String(nextNumber).padStart(2, "0")}`;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const profilePic =
      normalizedGender === "female"
        ? "/female%20default%20pic.png"
        : "/male%20default%20pic.png";
    const user = await User.create({
      username,
      email: cleanEmail,
      password: hashedPassword,
      gender: normalizedGender,
      profilePic,
    });

    const token = generateToken({
      id: user._id,
      username: user.username,
      email: user.email,
      profilePic: user.profilePic,
      gender: user.gender,
    });

    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      message: "Signup successful",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        profilePic: user.profilePic,
        gender: user.gender,
      },
    });
  } catch (err) {
    console.error("Signup error", err);
    res.status(500).json({ message: "Internal server error" });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = generateToken({
      id: user._id,
      username: user.username,
      email: user.email,
      profilePic: user.profilePic,
      gender: user.gender,
    });

    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 24 * 60 * 60 * 1000
    });

    res.json({
      message: "Login successful",
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        profilePic: user.profilePic,
        gender: user.gender,
      }
    });

  } catch (err) {
    res.status(500).json({ message: "Internal server error" });
  }
};

// ✅ CHECK LOGIN STATUS
const getMe = (req, res) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ loggedIn: false });

  try {
    const decoded = jwt.verify(token, process.env.SECRET_KEY);
    res.json({
      loggedIn: true,
      user: {
        id: decoded.id,
        username: decoded.username,
        email: decoded.email,
        profilePic: decoded.profilePic,
        gender: decoded.gender,
      },
    });
  } catch {
    res.status(401).json({ loggedIn: false });
  }
};

// ✅ LOGOUT: clear httpOnly auth cookie
const logoutUser = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return res.json({ message: "Logout successful" });
};

const forgetPasswordSendOTP = async (req, res) => {
  // Implementation for sending OTP for password reset
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const otp = Math.floor(100000 + Math.random() * 900000);
    const hashedOtp = crypto
      .createHash("sha256")
      .update(otp.toString())
      .digest("hex");

    user.otp = hashedOtp;
    user.otpExpires = Date.now() + 5 * 60 * 1000; // 5 minutes
    await user.save({ validateModifiedOnly: true });

    if (process.env.NODE_ENV !== "production") {
      console.log("OTP for testing:", otp);
    }

    await sendOtpEmail({ to: email, otp, expiresMinutes: 5 });

    res.json({ message: "OTP sent to email", expiresIn: 300 });
  } catch (err) {
    res.status(500).json({ message: "Internal server error" });
    console.error(err);
  }
}

const signupSendOTP = async (req, res) => {
  try {
    const { email } = req.body;
    const cleanEmail = (email || "").trim();
    if (!cleanEmail) return res.status(400).json({ message: "Email is required" });
    if (!isCampusEmail(cleanEmail)) {
      return res
        .status(400)
        .json({ message: `Use your campus email (@${CAMPUS_EMAIL_DOMAIN})` });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res.status(400).json({ message: "Email already exists" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000);
    const otpHash = crypto
      .createHash("sha256")
      .update(otp.toString())
      .digest("hex");

    await Otp.findOneAndUpdate(
      { email: cleanEmail, purpose: "signup" },
      { otpHash, expiresAt: Date.now() + 5 * 60 * 1000 },
      { upsert: true, new: true }
    );

    if (process.env.NODE_ENV !== "production") {
      console.log("Signup OTP for testing:", otp);
    }

    await sendOtpEmail({ to: cleanEmail, otp, expiresMinutes: 5 });

    return res.json({ message: "OTP sent to email", expiresIn: 300 });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const signupVerifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const cleanEmail = (email || "").trim();
    if (!cleanEmail || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const record = await Otp.findOne({ email: cleanEmail, purpose: "signup" });
    if (!record || record.expiresAt < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const hashedOtp = crypto
      .createHash("sha256")
      .update(otp.toString())
      .digest("hex");

    if (hashedOtp !== record.otpHash) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    return res.json({ valid: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const verifyOTP = async (req, res) => {
  const { email, otp } = req.body;
  try {
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const hashedOtp = crypto.createHash('sha256').update(otp.toString()).digest('hex');
    if (user.otp !== hashedOtp || user.otpExpires < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    return res.json({ valid: true });
  } catch (err) {
    res.status(500).json({ message: "Internal server error" });
  }

}

const resetPassword = async (req, res) => {
  const { email, otp, newPassword } = req.body;
  try {
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: "Email, OTP and new password are required" });
    }
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const hashedOtp = crypto.createHash("sha256").update(otp.toString()).digest("hex");
    if (user.otp !== hashedOtp || user.otpExpires < Date.now()) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save({ validateModifiedOnly: true });
    res.json({ message: "Password reset successful" });


  } catch (err) {
    res.status(500).json({ message: "Internal server error" });
    console.error(err);

  }
}

// GET /api/users/search?q=term
const searchUsers = async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q) return res.json({ users: [] });

    const regex = new RegExp(q, "i");
    const users = await User.find({
      _id: { $ne: req.user.id },
      $or: [{ username: regex }, { email: regex }],
    })
      .select("username email profilePic")
      .limit(8);

    const results = users.map((u) => ({
      id: u._id,
      username: u.username,
      email: u.email,
      profilePic: u.profilePic,
    }));

    return res.json({ users: results });
  } catch (err) {
    console.error("searchUsers error", err);
    return res.status(500).json({ message: "Unable to search users" });
  }
};

module.exports = {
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
};
