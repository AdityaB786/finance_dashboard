const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");
const AuthToken = require("../models/AuthToken");

const makeToken = (user) => {
  const jti = crypto.randomUUID();
  const expiresIn = "1d";
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const token = jwt.sign(
    {
      userId: user._id,
      jti,
    },
    process.env.JWT_SECRET || "simple_secret",
    { expiresIn },
  );

  return { token, jti, expiresAt };
};

const saveSession = async (userId, jti, expiresAt) => {
  await AuthToken.create({
    userId,
    jti,
    expiresAt,
  });
};

const cleanUser = (user) => {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
  };
};

const signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const nameVal = String(name || "").trim();
    const emailVal = String(email || "")
      .trim()
      .toLowerCase();

    if (!nameVal) {
      return res.status(400).json({ message: "name is required" });
    }

    if (nameVal.length < 2) {
      return res.status(400).json({ message: "name too short" });
    }

    if (!emailVal) {
      return res.status(400).json({ message: "email is required" });
    }

    if (!password) {
      return res.status(400).json({ message: "password is required" });
    }

    const pass = String(password);

    if (pass.length < 6) {
      return res
        .status(400)
        .json({ message: "password must be at least 6 characters" });
    }

    let hasLetter = false;
    let hasNumber = false;

    for (let ch of pass) {
      if (ch >= "a" && ch <= "z") hasLetter = true;
      if (ch >= "A" && ch <= "Z") hasLetter = true;
      if (ch >= "0" && ch <= "9") hasNumber = true;
    }

    if (!hasLetter || !hasNumber) {
      return res.status(400).json({
        message: "password should contain number and alpha",
      });
    }

    const cleanEmail = emailVal;

    if (!cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      return res.status(400).json({ message: "invalid email" });
    }

    const allowedRoles = ["admin", "analyst", "viewer"];

    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({ message: "invalid role" });
    }

    const exists = await User.findOne({ email: cleanEmail });
    if (exists) {
      return res.status(409).json({ message: "email already exists" });
    }

    const total = await User.countDocuments();
    let userRole = "viewer";

    if (total === 0) {
      userRole = "admin";
    } else if (role === "analyst" || role === "viewer") {
      userRole = role;
    }

    const hash = await bcrypt.hash(String(password), 10);

    const user = await User.create({
      name: nameVal,
      email: cleanEmail,
      password: hash,
      role: userRole,
      status: "active",
    });

    const { token, jti, expiresAt } = makeToken(user);
    await saveSession(user._id, jti, expiresAt);

    return res.status(201).json({ token, user: cleanUser(user) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "server error" });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const emailVal = String(email || "")
      .trim()
      .toLowerCase();

    if (!emailVal) {
      return res.status(400).json({ message: "email is required" });
    }

    if (!password) {
      return res.status(400).json({ message: "password is required" });
    }

    const cleanEmail = emailVal;

    const user = await User.findOne({ email: cleanEmail }).select("+password");

    if (!user) {
      return res.status(401).json({ message: "invalid credentials" });
    }

    if (user.status !== "active") {
      return res.status(403).json({ message: "inactive user" });
    }

    const ok = await bcrypt.compare(String(password), user.password || "");

    if (!ok) {
      return res.status(401).json({ message: "invalid credentials" });
    }

    const { token, jti, expiresAt } = makeToken(user);
    await saveSession(user._id, jti, expiresAt);

    return res.json({ token, user: cleanUser(user) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "server error" });
  }
};

const logout = async (req, res) => {
  try {
    if (!req.user || !req.user.jti) {
      return res.status(401).json({ message: "unauthorized" });
    }

    const session = await AuthToken.findOne({ jti: req.user.jti });

    if (!session) {
      return res.status(401).json({ message: "invalid session" });
    }

    if (session.isRevoked) {
      return res.status(400).json({ message: "already logged out" });
    }

    session.isRevoked = true;
    await session.save();

    return res.json({ message: "logout successful" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "server error" });
  }
};

const me = async (req, res) => {
  try {
    return res.json({ user: req.user });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "server error" });
  }
};

const setupAdmin = async (req, res) => {
  return signup(req, res);
};

module.exports = { signup, login, logout, me, setupAdmin };
