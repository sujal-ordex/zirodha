const express = require("express");
const mongoose = require("mongoose");
const { UsersModel } = require("../model/UsersModel");
const { HoldingsModel } = require("../model/HoldingsModel");
const { PositionsModel } = require("../model/PositionsModel");
const {
  requireAuth,
  requireRole,
  requirePermission,
} = require("../middleware/authMiddleware");
const {
  ROLES,
  PERMISSIONS,
  VALID_ROLES,
  isValidRole,
} = require("../config/rbac");
const { sanitizeUser } = require("../utils/sanitizeUser");

const router = express.Router();

router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get(
  "/users",
  requirePermission(PERMISSIONS.USERS_READ),
  async (req, res, next) => {
    try {
      const users = await UsersModel.find({})
        .select("_id username email role createdAt")
        .sort({ createdAt: -1 });

      return res.status(200).json({
        users: users.map((user) =>
          sanitizeUser(user, { includeTimestamps: true })
        ),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  "/users/:id/role",
  requirePermission(PERMISSIONS.USERS_MANAGE),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { role } = req.body || {};

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      if (!isValidRole(role)) {
        return res.status(400).json({
          message: `Invalid role. Allowed roles: ${VALID_ROLES.join(", ")}`,
        });
      }

      if (String(req.user._id) === String(id) && role !== ROLES.ADMIN) {
        return res.status(400).json({
          message: "Admins cannot demote their own account",
        });
      }

      const updatedUser = await UsersModel.findByIdAndUpdate(
        id,
        { role },
        { new: true, runValidators: true }
      ).select("_id username email role createdAt");

      if (!updatedUser) {
        return res.status(404).json({ message: "User not found" });
      }

      return res.status(200).json({
        message: "User role updated successfully",
        user: sanitizeUser(updatedUser, { includeTimestamps: true }),
      });
    } catch (err) {
      return next(err);
    }
  }
);

async function resolveTargetUser(userId, res) {
  if (!userId || !mongoose.isValidObjectId(userId)) {
    res.status(400).json({ message: "Valid userId is required" });
    return null;
  }

  const targetUser = await UsersModel.findById(userId).select("_id");
  if (!targetUser) {
    res.status(404).json({ message: "Target user not found" });
    return null;
  }

  return targetUser;
}

router.post(
  "/holdings",
  requirePermission(PERMISSIONS.PORTFOLIO_MANAGE),
  async (req, res, next) => {
    try {
      const { userId, name, qty, avg, price, net, day } = req.body || {};
      if (!name || qty === undefined || avg === undefined || price === undefined) {
        return res.status(400).json({
          message: "Holding name, qty, avg, and price are required",
        });
      }

      const targetUser = await resolveTargetUser(userId, res);
      if (!targetUser) return;

      const holding = new HoldingsModel({
        user: targetUser._id,
        name,
        qty: Number(qty),
        avg: Number(avg),
        price: Number(price),
        net,
        day,
      });

      await holding.save();
      return res.status(201).json({
        message: "Holding assigned to user",
        holding,
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  "/positions",
  requirePermission(PERMISSIONS.PORTFOLIO_MANAGE),
  async (req, res, next) => {
    try {
      const { userId, product, name, qty, avg, price, net, day, isLoss } =
        req.body || {};
      if (!name || qty === undefined || avg === undefined || price === undefined) {
        return res.status(400).json({
          message: "Position name, qty, avg, and price are required",
        });
      }

      const targetUser = await resolveTargetUser(userId, res);
      if (!targetUser) return;

      const position = new PositionsModel({
        user: targetUser._id,
        product,
        name,
        qty: Number(qty),
        avg: Number(avg),
        price: Number(price),
        net,
        day,
        isLoss: Boolean(isLoss),
      });

      await position.save();
      return res.status(201).json({
        message: "Position assigned to user",
        position,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
