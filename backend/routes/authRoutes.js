const express = require("express");
const jwt = require("jsonwebtoken");
const passport = require("passport");
const { UsersModel } = require("../model/UsersModel");
const { requireAuth } = require("../middleware/authMiddleware");
const { ROLES } = require("../config/rbac");
const { sanitizeUser } = require("../utils/sanitizeUser");

const router = express.Router();

const isProduction =
  process.env.NODE_ENV === "production" || process.env.RENDER === "true";

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: isProduction ? "none" : "lax",
  secure: isProduction,
};

function issueTokenCookie(res, user) {
  const role = user.role || ROLES.USER;
  const token = jwt.sign(
    { id: user._id, email: user.email, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );

  res.cookie("token", token, {
    ...COOKIE_OPTIONS,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return token;
}

router.post("/signup", async (req, res, next) => {
  try {
    const username = req.body?.username?.trim();
    const email = req.body?.email?.trim().toLowerCase();
    const password = req.body?.password;

    if (!username || !email || !password) {
      return res.status(400).json({
        message: "Username, email, and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long",
      });
    }

    // Always assign the default role server-side; ignore any client-provided role.
    const newUser = new UsersModel({ username, email, role: ROLES.USER });
    const registeredUser = await UsersModel.register(newUser, password);

    const token = issueTokenCookie(res, registeredUser);

    return res.status(201).json({
      message: "Signup successful",
      token,
      user: sanitizeUser(registeredUser),
    });
  } catch (err) {
    if (err.name === "UserExistsError" || err.code === 11000) {
      return res.status(409).json({
        message: "An account with this email already exists",
      });
    }
    return next(err);
  }
});

router.post("/login", (req, res, next) => {
  const email = req.body?.email?.trim().toLowerCase();
  const password = req.body?.password;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  req.body.email = email;

  passport.authenticate("local", { session: false }, (err, user, info) => {
    if (err) {
      return next(err);
    }
    if (!user) {
      return res.status(401).json({
        message: info?.message || "Invalid email or password",
      });
    }

    const token = issueTokenCookie(res, user);

    return res.status(200).json({
      message: "Login successful",
      token,
      user: sanitizeUser(user),
    });
  })(req, res, next);
});

router.post("/logout", (req, res) => {
  res.clearCookie("token", COOKIE_OPTIONS);
  return res.status(200).json({ message: "Logged out successfully" });
});

router.get("/me", requireAuth, (req, res) => {
  return res.status(200).json({ user: sanitizeUser(req.user) });
});

module.exports = router;
