const roleMiddleware = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "unauthorized" });
  }

  const role = req.user.role;
  const status = req.user.status;

  if (!["viewer", "analyst", "admin"].includes(role)) {
    return res.status(400).json({ message: "invalid role" });
  }
  if (status !== "active") {
    return res.status(403).json({ message: "inactive user" });
  }

  if (role === "admin") {
    return next();
  }

  const method = req.method;
  const basePath = req.baseUrl;

  if (role === "analyst") {
    if (basePath === "/records") {
      return next();
    }
    if (method === "GET" && ["/summary", "/users"].includes(basePath)) {
      return next();
    }
    return res.status(403).json({ message: "forbidden" });
  }

  if (role === "viewer") {
    if (method === "GET" && ["/records", "/summary"].includes(basePath)) {
      return next();
    }
    return res.status(403).json({ message: "forbidden" });
  }

  return res.status(403).json({ message: "forbidden" });
};

module.exports = roleMiddleware;
