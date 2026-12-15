require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const passport = require("passport");

const { configurePassport } = require("./config/passport");
const authRoutes = require("./routes/authRoutes");
const tradingRoutes = require("./routes/tradingRoutes");
const adminRoutes = require("./routes/adminRoutes");
const fundsRoutes = require("./routes/fundsRoutes");

const PORT = process.env.PORT || 3002;
const MONGO_URI = process.env.MONGO_URL;

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is required in environment variables");
}

const allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:3000",
  process.env.DASHBOARD_URL || "http://localhost:3001",
];

const app = express();

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());
configurePassport();

app.use("/auth", authRoutes);
app.use("/admin", adminRoutes);
app.use("/funds", fundsRoutes);
app.use("/", tradingRoutes);

app.use((err, req, res, next) => {
  if (!err.status || err.status >= 500) {
    console.error(err);
  }
  const payload = {
    message: err.message || "Internal server error",
  };
  if (err.code) payload.code = err.code;
  if (err.requiredAmount !== undefined) payload.requiredAmount = err.requiredAmount;
  if (err.availableBalance !== undefined) {
    payload.availableBalance = err.availableBalance;
  }
  res.status(err.status || 500).json(payload);
});

async function startServer() {
  if (!MONGO_URI) {
    throw new Error("MONGO_URL is required in environment variables");
  }

  await mongoose.connect(MONGO_URI);
  console.log("DB connected !");

  return app.listen(PORT, () => {
    console.log(`App started on port ${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}

module.exports = { app, startServer };
