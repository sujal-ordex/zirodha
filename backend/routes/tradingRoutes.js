const express = require("express");
const mongoose = require("mongoose");
const { HoldingsModel } = require("../model/HoldingsModel");
const { PositionsModel } = require("../model/PositionsModel");
const { OrdersModel } = require("../model/OrdersModel");
const {
  requireAuth,
  requirePermission,
  canAccessUserResource,
  scopeToOwnerOrPermission,
} = require("../middleware/authMiddleware");
const { PERMISSIONS } = require("../config/rbac");
const { InsufficientFundsError } = require("../utils/errors");
const { getOrCreateUserFunds, formatFunds } = require("../utils/fundsHelper");

const router = express.Router();

// Protect all trading endpoints with Passport JWT authentication
router.use(requireAuth);

function validateOptionalUserIdFilter(req, res, next) {
  if (req.ownerFilter?.user && !mongoose.isValidObjectId(req.ownerFilter.user)) {
    return res.status(400).json({ message: "Invalid userId filter" });
  }
  return next();
}

router.get(
  "/allHoldings",
  requirePermission(PERMISSIONS.PORTFOLIO_READ),
  scopeToOwnerOrPermission(PERMISSIONS.PORTFOLIO_READ_ALL),
  validateOptionalUserIdFilter,
  async (req, res, next) => {
    try {
      const allHoldings = await HoldingsModel.find(req.ownerFilter);
      return res.json(allHoldings);
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  "/allPositions",
  requirePermission(PERMISSIONS.PORTFOLIO_READ),
  scopeToOwnerOrPermission(PERMISSIONS.PORTFOLIO_READ_ALL),
  validateOptionalUserIdFilter,
  async (req, res, next) => {
    try {
      const allPositions = await PositionsModel.find(req.ownerFilter);
      return res.json(allPositions);
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  "/allOrders",
  requirePermission(PERMISSIONS.ORDERS_READ),
  scopeToOwnerOrPermission(PERMISSIONS.ORDERS_READ_ALL),
  validateOptionalUserIdFilter,
  async (req, res, next) => {
    try {
      const allOrders = await OrdersModel.find(req.ownerFilter).sort({
        _id: -1,
      });
      return res.json(allOrders);
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  "/orders/:id",
  requirePermission(PERMISSIONS.ORDERS_READ),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid order ID" });
      }

      const order = await OrdersModel.findById(id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      if (
        !canAccessUserResource(
          req.user,
          order.user,
          PERMISSIONS.ORDERS_READ_ALL
        )
      ) {
        return res.status(403).json({
          message: "Forbidden: you do not have access to this order",
        });
      }

      return res.json(order);
    } catch (err) {
      return next(err);
    }
  }
);

function validateOrderPayload(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const mode = typeof body?.mode === "string" ? body.mode.trim().toUpperCase() : "";
  const qty = Number(body?.qty);
  const price = Number(body?.price);

  if (!name) {
    return { error: "Instrument name is required" };
  }
  if (mode !== "BUY" && mode !== "SELL") {
    return { error: "Order mode must be BUY or SELL" };
  }
  if (!Number.isInteger(qty) || qty < 1) {
    return { error: "Quantity must be a whole number of at least 1" };
  }
  if (!Number.isFinite(price) || price <= 0) {
    return { error: "Price / amount must be greater than 0" };
  }

  return { value: { name, mode, qty, price: Number(price.toFixed(2)) } };
}

function formatPctChange(currentPrice, basePrice) {
  if (!basePrice || basePrice <= 0) return "+0.00%";
  const pct = ((currentPrice - basePrice) / basePrice) * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`;
}

async function syncHoldingForOrder(userId, { name, mode, qty, price }) {
  const existing = await HoldingsModel.findOne({ user: userId, name });

  if (mode === "BUY") {
    if (!existing) {
      const holding = new HoldingsModel({
        user: userId,
        name,
        qty,
        avg: price,
        price,
        net: "+0.00%",
        day: "+0.00%",
      });
      await holding.save();
      return { holding };
    }

    const totalQty = existing.qty + qty;
    const weightedAvg = (existing.avg * existing.qty + price * qty) / totalQty;
    existing.qty = totalQty;
    existing.avg = Number(weightedAvg.toFixed(2));
    existing.price = price;
    existing.net = formatPctChange(existing.price, existing.avg);
    await existing.save();
    return { holding: existing };
  }

  if (!existing || existing.qty < qty) {
    return {
      error: `Insufficient holdings to sell ${qty} of ${name}`,
      status: 400,
    };
  }

  if (existing.qty === qty) {
    await HoldingsModel.findByIdAndDelete(existing._id);
    return { holding: null };
  }

  existing.qty -= qty;
  existing.price = price;
  existing.net = formatPctChange(existing.price, existing.avg);
  await existing.save();
  return { holding: existing };
}

router.post(
  "/addOrder",
  requirePermission(PERMISSIONS.ORDERS_CREATE),
  async (req, res, next) => {
    try {
      const { error, value } = validateOrderPayload(req.body);
      if (error) {
        return res.status(400).json({ message: error });
      }

      const orderAmount = Number((value.qty * value.price).toFixed(2));
      const funds = await getOrCreateUserFunds(req.user._id);

      if (value.mode === "BUY" && funds.availableBalance < orderAmount) {
        throw new InsufficientFundsError(
          orderAmount,
          funds.availableBalance,
          `buy ${value.qty} ${value.name}`
        );
      }

      const holdingResult = await syncHoldingForOrder(req.user._id, value);
      if (holdingResult.error) {
        return res
          .status(holdingResult.status || 400)
          .json({ message: holdingResult.error });
      }

      if (value.mode === "BUY") {
        funds.availableBalance = Number(
          (funds.availableBalance - orderAmount).toFixed(2)
        );
        funds.usedMargin = Number((funds.usedMargin + orderAmount).toFixed(2));
      } else {
        funds.availableBalance = Number(
          (funds.availableBalance + orderAmount).toFixed(2)
        );
        funds.usedMargin = Math.max(
          0,
          Number((funds.usedMargin - orderAmount).toFixed(2))
        );
      }
      await funds.save();

      // Bind order ownership strictly to the authenticated user (never req.body.user)
      const newOrder = new OrdersModel({
        user: req.user._id,
        ...value,
      });

      await newOrder.save();
      return res.status(201).json({
        message: "Order Saved!",
        order: newOrder,
        funds: formatFunds(funds),
      });
    } catch (err) {
      return next(err);
    }
  }
);

router.delete(
  "/orders/:id",
  requirePermission(PERMISSIONS.ORDERS_DELETE),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "Invalid order ID" });
      }

      const order = await OrdersModel.findById(id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      if (
        !canAccessUserResource(
          req.user,
          order.user,
          PERMISSIONS.ORDERS_DELETE_ALL
        )
      ) {
        return res.status(403).json({
          message: "Forbidden: you can only delete your own orders",
        });
      }

      await OrdersModel.findByIdAndDelete(id);
      return res.status(200).json({
        message: "Order deleted successfully",
        order,
      });
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
