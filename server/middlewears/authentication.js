const { verifyToken } = require("../utils/generateToken");

// Basic auth middleware using JWT stored in an httpOnly cookie
const authenticate = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  req.user = payload; // Attach user info to request object
  next();
};

module.exports = authenticate;
