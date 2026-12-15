const express = require("express");
const { FundsModel } = require("../model/FundsModel");
const {
  requireAuth,
  requirePermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { InsufficientFundsError } = require("../utils/errors");
const { formatFunds, getOrCreateUserFunds } = require("../utils/fundsHelper");

const router = express.Router();

const MAX_TRANSFER_AMOUNT = 10000000;
const SUPPORTED_PAYMENT_METHODS = Object.freeze(["upi", "manual", "razorpay"]);

router.use(requireAuth);

function validateAmount(rawAmount) {
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: "Amount must be greater than 0" };
  }
  if (amount > MAX_TRANSFER_AMOUNT) {
    return { error: `Amount cannot exceed ₹${MAX_TRANSFER_AMOUNT.toLocaleString("en-IN")}` };
  }
  return { value: Number(amount.toFixed(2)) };
}

router.get(
  "/",
  requirePermission(PERMISSIONS.FUNDS_READ),
  async (req, res, next) => {
    try {
      const funds = await FundsModel.findOne({ user: req.user._id });
      return res.status(200).json({ funds: formatFunds(funds) });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  "/add",
  requirePermission(PERMISSIONS.FUNDS_MANAGE),
  async (req, res, next) => {
    try {
      const { error, value: amount } = validateAmount(req.body?.amount);
      if (error) {
        return res.status(400).json({ message: error });
      }

      const paymentMethod =
        typeof req.body?.paymentMethod === "string"
          ? req.body.paymentMethod.trim().toLowerCase()
          : "upi";

      if (!SUPPORTED_PAYMENT_METHODS.includes(paymentMethod)) {
        return res.status(400).json({ message: "Unsupported payment method" });
      }

      // Future Razorpay checkout verification hook
      if (paymentMethod === "razorpay") {
        return res.status(501).json({
          message:
            "Razorpay payment gateway integration is coming soon. Please use Instant UPI / Direct Credit for now.",
          code: "PAYMENT_METHOD_UNAVAILABLE",
        });
      }

      const funds = await getOrCreateUserFunds(req.user._id);
      funds.availableBalance = Number((funds.availableBalance + amount).toFixed(2));
      funds.totalPayin = Number((funds.totalPayin + amount).toFixed(2));
      await funds.save();

      return res.status(200).json({
        message: `₹${amount.toFixed(2)} added to your account`,
        funds: formatFunds(funds),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  "/withdraw",
  requirePermission(PERMISSIONS.FUNDS_MANAGE),
  async (req, res, next) => {
    try {
      const { error, value: amount } = validateAmount(req.body?.amount);
      if (error) {
        return res.status(400).json({ message: error });
      }

      const funds = await getOrCreateUserFunds(req.user._id);
      if (funds.availableBalance < amount) {
        throw new InsufficientFundsError(
          amount,
          funds.availableBalance,
          "withdraw funds"
        );
      }

      funds.availableBalance = Number((funds.availableBalance - amount).toFixed(2));
      funds.totalPayout = Number((funds.totalPayout + amount).toFixed(2));
      await funds.save();

      return res.status(200).json({
        message: `₹${amount.toFixed(2)} withdrawn from your account`,
        funds: formatFunds(funds),
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
