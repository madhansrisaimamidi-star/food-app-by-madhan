const mongoose = require("mongoose");

const adminDetailSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    department: {
      type: String,
      default: "Operations & Fulfillment",
    },
    permissions: {
      type: [String],
      default: ["manage_orders", "manage_foods", "manage_users", "manage_payments"],
    },
    notes: {
      type: String,
      default: "Primary System Administrator",
    },
    lastLogin: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("AdminDetail", adminDetailSchema);
