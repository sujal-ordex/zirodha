const { Schema } = require("mongoose");
const passportLocalMongooseModule = require("passport-local-mongoose");
const { ROLES, VALID_ROLES } = require("../config/rbac");

const passportLocalMongoose =
  passportLocalMongooseModule.default || passportLocalMongooseModule;

const UserSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      enum: VALID_ROLES,
      default: ROLES.USER,
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

UserSchema.virtual("orders", {
  ref: "order",
  localField: "_id",
  foreignField: "user",
});

UserSchema.virtual("holdings", {
  ref: "holding",
  localField: "_id",
  foreignField: "user",
});

UserSchema.virtual("positions", {
  ref: "position",
  localField: "_id",
  foreignField: "user",
});

UserSchema.virtual("funds", {
  ref: "fund",
  localField: "_id",
  foreignField: "user",
  justOne: true,
});

UserSchema.plugin(passportLocalMongoose, {
  usernameField: "email",
  usernameLowerCase: true,
});

module.exports = { UserSchema };
