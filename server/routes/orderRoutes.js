const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const { protect } = require("../middleware/auth");

// @route   POST /api/orders
// @desc    Place a new food order in MongoDB Atlas
router.post("/", protect, async (req, res) => {
  try {
    const { items, deliveryAddress, paymentMethod, couponCode, subtotal, totalAmount } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ success: false, message: "Order must contain at least one food item." });
    }

    const calculatedSubtotal =
      subtotal ||
      items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 1), 0);

    const deliveryFee = calculatedSubtotal > 300 ? 0 : 40;
    const tax = Math.round(calculatedSubtotal * 0.05);
    let discount = 0;

    if (couponCode) {
      const code = String(couponCode).toUpperCase().trim();
      if (code === "WELCOME50" || code === "FOODIE50") discount = Math.min(100, Math.round(calculatedSubtotal * 0.5));
      else if (code === "TASTY30") discount = Math.min(150, Math.round(calculatedSubtotal * 0.3));
      else if (code === "FLAT100") discount = 100;
    }

    const calculatedTotal = totalAmount || Math.max(0, calculatedSubtotal + deliveryFee + tax - discount);
    const orderItems = items.map((it) => ({
      name: it.name,
      price: Number(it.price) || 0,
      quantity: Number(it.quantity) || 1,
      subtotal: (Number(it.price) || 0) * (Number(it.quantity) || 1),
    }));

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderId = `FE-${randomSuffix}`;

    const order = await Order.create({
      orderId,
      user: req.user._id,
      customerName: req.user.name,
      customerEmail: req.user.email,
      customerPhone: req.user.phone || "",
      deliveryAddress: deliveryAddress || req.user.address || "Koramangala, Bengaluru",
      items: orderItems,
      subtotal: calculatedSubtotal,
      deliveryFee,
      tax,
      discount,
      totalAmount: calculatedTotal,
      couponCode: couponCode || "",
      paymentMethod: paymentMethod || "COD",
      paymentStatus: paymentMethod === "COD" ? "PENDING" : "COMPLETED",
      orderStatus: "Placed",
      etaMinutes: 20,
    });

    // Create payment entry
    await Payment.create({
      order: order._id,
      user: req.user._id,
      amount: calculatedTotal,
      paymentMethod: paymentMethod || "COD",
      status: paymentMethod === "COD" ? "PENDING" : "COMPLETED",
    });

    // Emit Real-time event via Socket.IO
    const io = req.app.get("io");
    if (io) {
      io.emit("order:created", order);
      io.to(`user_${req.user._id}`).emit("order:updated", order);
    }

    res.status(201).json({
      success: true,
      message: `🎉 Order placed successfully! Live delivery tracking started 🛵`,
      order,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Could not create order.", error: err.message });
  }
});

// @route   GET /api/orders/my
// @desc    Retrieve customer previous orders from MongoDB Atlas
router.get("/my", protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Could not retrieve your orders.", error: err.message });
  }
});

// @route   GET /api/orders/:id
// @desc    Get order by ID
router.get("/:id", protect, async (req, res) => {
  try {
    const param = req.params.id;
    const query = param.startsWith("FE-") ? { orderId: param } : { _id: param };
    const order = await Order.findOne(query);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    // Ensure customer can only view their own order (unless admin)
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== "ADMIN") {
      return res.status(403).json({ success: false, message: "Access denied to this order." });
    }

    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error retrieving order.", error: err.message });
  }
});

// @route   PATCH /api/orders/:id/cancel
// @desc    Cancel order (if not delivered)
router.patch("/:id/cancel", protect, async (req, res) => {
  try {
    const param = req.params.id;
    const query = param.startsWith("FE-") ? { orderId: param } : { _id: param };
    const order = await Order.findOne(query);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (order.user.toString() !== req.user._id.toString() && req.user.role !== "ADMIN") {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    if (order.orderStatus === "Delivered") {
      return res.status(400).json({ success: false, message: "Delivered orders cannot be cancelled." });
    }

    order.orderStatus = "Cancelled";
    order.etaMinutes = 0;
    await order.save();

    const io = req.app.get("io");
    if (io) {
      io.emit("order:updated", order);
    }

    res.json({ success: true, message: "Order cancelled successfully.", order });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error cancelling order.", error: err.message });
  }
});

module.exports = router;
