const { Schema } = require("mongoose");

const OrderSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "user",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number",
      },
    },
    price: {
      type: Number,
      required: true,
      validate: {
        validator: (val) => Number.isFinite(val) && val > 0,
        message: "Price must be greater than 0",
      },
    },
    mode: {
      type: String,
      required: true,
      enum: ["BUY", "SELL"],
      uppercase: true,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = { OrderSchema };
