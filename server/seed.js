// npm run seed  -> deletes everything and loads the FYMCA 2026-27 class (see seedData.js)
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Hackathon = require("./models/Hackathon");
const Team = require("./models/Team");
const JoinRequest = require("./models/JoinRequest");
const Review = require("./models/Review");
const { buildSeed } = require("./seedData");

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Hackathon, Team, JoinRequest, Review].map((M) => M.deleteMany()));
  const data = buildSeed();

  await User.create({ name: "Admin", email: "admin@hackmate.com", password: await bcrypt.hash("admin123", 10), role: "admin" });
  const password = await bcrypt.hash("password123", 10);
  const users = await User.insertMany(data.students.map((s) => ({ ...s, password })));

  const hackathons = {};
  for (const [key, h] of Object.entries(data.hackathons)) hackathons[key] = await Hackathon.create(h);

  const teams = {};
  for (const t of data.teams) {
    teams[t.key] = await Team.create({
      name: t.name, description: t.description, hackathon: hackathons[t.hk]._id, leader: users[t.leader]._id,
      maxSize: t.maxSize, positions: t.positions, requiredSkills: t.requiredSkills, isPublic: t.isPublic,
      members: t.members.map((m) => ({ user: users[m.user]._id, role: m.role })),
    });
  }

  await JoinRequest.insertMany(data.requests.map((r) => ({
    team: teams[r.team]._id, user: users[r.user]._id, type: r.type, role: r.role, message: r.message, status: r.status,
    invitedBy: r.invitedBy !== undefined ? users[r.invitedBy]._id : undefined,
  })));

  await Review.insertMany(data.reviews.map((r) => ({
    team: teams[r.team]._id, hackathon: hackathons[r.hk]._id, reviewer: users[r.reviewer]._id, reviewee: users[r.reviewee]._id,
    rating: r.rating, comment: r.comment,
  })));

  console.log(`Seeded ${users.length} students, ${data.teams.length} teams, ${data.requests.length} requests, ${data.reviews.length} reviews.`);
  console.log("Demo logins (password123):");
  data.demo.forEach((d) => console.log(`  ${d.label.padEnd(36)} ${d.email}`));
  console.log("  Admin".padEnd(38) + " admin@hackmate.com / admin123");
  process.exit();
}
run().catch((e) => { console.error(e.message); process.exit(1); });
