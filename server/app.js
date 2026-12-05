const express = require("express");
const cors = require("cors");
const User = require("./models/User");
const Team = require("./models/Team");
const Hackathon = require("./models/Hackathon");

const app = express();
app.use(cors());
app.use(express.json());

// Public stats for the landing page (real database counts)
app.get("/api/stats", async (req, res) => {
  const [users, teams, hackathons] = await Promise.all([
    User.countDocuments({ role: "user" }),
    Team.countDocuments(),
    Hackathon.countDocuments(),
  ]);
  res.json({ users, teams, hackathons });
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/hackathons", require("./routes/hackathons"));
app.use("/api/teams", require("./routes/teams"));
app.use("/api/requests", require("./routes/requests"));
app.use("/api/reviews", require("./routes/reviews"));

app.use("/api", (req, res) => res.status(404).json({ message: "Route not found" }));

// Central error handler: turns database errors into clear 400 messages instead of crashing
app.use((err, req, res, next) => {
  if (err.name === "ValidationError") return res.status(400).json({ message: Object.values(err.errors)[0].message });
  if (err.name === "CastError" || err.name === "BSONError") return res.status(400).json({ message: "Invalid id or value" });
  if (err.code === 11000)
    return res.status(400).json({ message: err.keyPattern?.email ? "Email already registered" : "You have already rated this teammate for this team" });
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Request body is not valid JSON" });
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

module.exports = app;
