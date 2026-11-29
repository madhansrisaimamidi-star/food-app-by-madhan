const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  foodItemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "FoodItem",
  },
  name: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1,
  },
  subtotal: {
    type: Number,
  },
});

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
    },
    customerEmail: {
      type: String,
      required: true,
      trim: true,
    },
    customerPhone: {
      type: String,
      default: "",
    },
    deliveryAddress: {
      type: String,
      required: true,
      trim: true,
    },
    items: [orderItemSchema],
    itemsSummary: {
      type: String,
      default: "",
    },
    subtotal: {
      type: Number,
      required: true,
      default: 0,
    },
    deliveryFee: {
      type: Number,
      default: 0,
    },
    tax: {
      type: Number,
      default: 0,
    },
    discount: {
      type: Number,
      default: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    couponCode: {
      type: String,
      default: "",
    },
    paymentMethod: {
      type: String,
      enum: ["COD", "UPI", "CARD", "NET_BANKING"],
      default: "COD",
    },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "COMPLETED", "FAILED"],
      default: "PENDING",
    },
    orderStatus: {
      type: String,
      enum: ["Placed", "Confirmed", "Preparing", "Out for delivery", "Delivered", "Cancelled"],
      default: "Placed",
      index: true,
    },
    etaMinutes: {
      type: Number,
      default: 20,
    },
    orderedAt: {
      type: Date,
      default: Date.now,
    },
    deliveredAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-generate orderId if not provided (e.g. FE-XXXX)
orderSchema.pre("save", async function () {
  if (!this.orderId) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    this.orderId = `FE-${randomSuffix}`;
  }
  if (!this.itemsSummary && this.items && this.items.length) {
    this.itemsSummary = this.items.map((i) => `${i.name} × ${i.quantity}`).join(", ");
  }
});

module.exports = mongoose.model("Order", orderSchema);
