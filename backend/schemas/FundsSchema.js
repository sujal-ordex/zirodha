const { Schema } = require("mongoose");

const FundsSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
      unique: true,
      index: true,
    },
    availableBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
    usedMargin: {
      type: Number,
      default: 0,
      min: 0,
    },
    openingBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalPayin: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalPayout: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

module.exports = { FundsSchema };
