const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const recordRoutes = require("./routes/recordRoutes");
const summaryRoutes = require("./routes/summaryRoutes");
const authMiddleware = require("./middleware/authMiddleware");

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;
const mongoUrl = process.env.MONGO_URL;

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: "too many auth requests" },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { message: "too many requests" },
});

app.get("/health", (req, res) => {
  res.json({ message: "ok" });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "login.html"));
});

app.use("/auth", authLimiter, authRoutes);
app.use("/users", apiLimiter, authMiddleware, userRoutes);
app.use("/records", apiLimiter, authMiddleware, recordRoutes);
app.use("/summary", apiLimiter, authMiddleware, summaryRoutes);

const start = async () => {
  try {
    await mongoose.connect(mongoUrl);
    console.log("MongoDB connected");
    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.log("DB connection failed:", error.message);
    process.exit(1);
  }
};

start();
