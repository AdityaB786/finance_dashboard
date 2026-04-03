const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AuthToken = require("../models/AuthToken");

const authMiddleware = async (req, res, next) => {
  const tokenHeader = req.headers.authorization;
  if (!tokenHeader || !tokenHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "token is required" });
  }

  const token = tokenHeader.split(" ")[1];

  try {
    const data = jwt.verify(token, process.env.JWT_SECRET || "simple_secret");
    const session = await AuthToken.findOne({ jti: data.jti, isRevoked: false });
    if (!session) {
      return res.status(401).json({ message: "session expired or revoked" });
    }
    if (new Date(session.expiresAt).getTime() < Date.now()) {
      return res.status(401).json({ message: "session expired or revoked" });
    }

    const user = await User.findById(data.userId);
    if (!user) {
      return res.status(401).json({ message: "invalid user" });
    }

    req.user = {
      userId: user._id,
      email: user.email,
      role: user.role,
      status: user.status,
      name: user.name,
      jti: data.jti,
    };
    return next();
  } catch (error) {
    return res.status(401).json({ message: "invalid token" });
  }
};

module.exports = authMiddleware;
