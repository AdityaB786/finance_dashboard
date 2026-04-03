const User = require("../models/User");
const bcrypt = require("bcryptjs");

const createUser = async (req, res) => {
  try {
    const { name, email, role, status, password } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "name is required" });
    }
    if (!email || !String(email).trim()) {
      return res.status(400).json({ message: "email is required" });
    }
    if (!role) {
      return res.status(400).json({ message: "role is required" });
    }
    if (!status) {
      return res.status(400).json({ message: "status is required" });
    }
    if (!password) {
      return res.status(400).json({ message: "password is required" });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "password must be at least 6 characters" });
    }

    if (!["viewer", "analyst", "admin"].includes(role)) {
      return res.status(400).json({ message: "invalid role" });
    }
    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({ message: "invalid status" });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!cleanEmail.includes("@")) {
      return res.status(400).json({ message: "invalid email" });
    }

    const exists = await User.findOne({ email: cleanEmail });
    if (exists) {
      return res.status(409).json({ message: "email already exists" });
    }

    // Optional rule for assignment demos where only one admin should exist.
    if (process.env.SINGLE_ADMIN === "true" && role === "admin") {
      const adminUser = await User.findOne({ role: "admin" });
      if (adminUser) {
        return res.status(400).json({ message: "only one admin is allowed" });
      }
    }

    const hash = await bcrypt.hash(String(password), 10);
    const user = new User({
      name: String(name).trim(),
      email: cleanEmail,
      role,
      status,
      password: hash,
    });
    const data = await user.save();
    return res.status(201).json({
      _id: data._id,
      name: data.name,
      email: data.email,
      role: data.role,
      status: data.status,
      createdAt: data.createdAt,
    });
  } catch (error) {
    return res.status(500).json({ message: "server error" });
  }
};

const getUsers = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) {
      if (!["active", "inactive"].includes(req.query.status)) {
        return res.status(400).json({ message: "invalid status" });
      }
      filter.status = req.query.status;
    }
    if (req.query.role) {
      if (!["viewer", "analyst", "admin"].includes(req.query.role)) {
        return res.status(400).json({ message: "invalid role" });
      }
      filter.role = req.query.role;
    }

    const list = await User.find(filter).select("-password").sort({ createdAt: -1 });
    return res.json(list);
  } catch (error) {
    return res.status(500).json({ message: "server error" });
  }
};

module.exports = { createUser, getUsers };
