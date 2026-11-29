const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const User = require("../models/User");
const FoodItem = require("../models/FoodItem");
const Payment = require("../models/Payment");
const AdminDetail = require("../models/AdminDetail");
const { protect, requireAdmin } = require("../middleware/auth");

// Apply authentication & admin authorization to all admin routes
router.use(protect, requireAdmin);

// @route   GET /api/admin/orders
// @desc    Retrieve all customer orders from MongoDB Atlas
router.get("/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching admin orders.", error: err.message });
  }
});

// @route   PATCH /api/admin/orders/:id/status
// @desc    Update order status in MongoDB Atlas & broadcast real-time update
router.patch("/orders/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, message: "Status is required." });
    }

    const param = req.params.id;
    const query = param.startsWith("FE-") ? { orderId: param } : { _id: param };
    const order = await Order.findOne(query);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    order.orderStatus = status;
    if (status === "Delivered") {
      order.deliveredAt = new Date();
      order.etaMinutes = 0;
      order.paymentStatus = "COMPLETED";

      // Also update associated payment if pending
      await Payment.updateOne({ order: order._id }, { status: "COMPLETED" });
    } else if (status === "Cancelled") {
      order.etaMinutes = 0;
    }

    const updated = await order.save();

    // Broadcast Real-time update via Socket.IO
    const io = req.app.get("io");
    if (io) {
      io.emit("order:updated", updated);
      if (updated.orderStatus === "Delivered") {
        io.emit("order:delivered", updated);
      }
    }

    res.json({
      success: true,
      message: `Order ${updated.orderId} status updated to "${updated.orderStatus}".`,
      order: updated,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Could not update order status.", error: err.message });
  }
});

// @route   DELETE /api/admin/orders/:id
// @desc    Delete order record
router.delete("/orders/:id", async (req, res) => {
  try {
    const param = req.params.id;
    const query = param.startsWith("FE-") ? { orderId: param } : { _id: param };
    const order = await Order.findOneAndDelete(query);

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    await Payment.deleteMany({ order: order._id });

    const io = req.app.get("io");
    if (io) {
      io.emit("order:deleted", { id: order._id, orderId: order.orderId });
    }

    res.json({ success: true, message: `Order ${order.orderId} deleted permanently.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error deleting order.", error: err.message });
  }
});

// @route   GET /api/admin/users
// @desc    Retrieve all registered users (Admin view)
router.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json({
      success: true,
      count: users.length,
      users,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching registered users.", error: err.message });
  }
});

// @route   PATCH /api/admin/users/:id/role
// @desc    Promote/demote user role (CUSTOMER <-> ADMIN)
router.patch("/users/:id/role", async (req, res) => {
  try {
    const { role } = req.body;
    if (!["CUSTOMER", "ADMIN"].includes(role)) {
      return res.status(400).json({ success: false, message: "Role must be CUSTOMER or ADMIN." });
    }

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("user:updated", user);
    }

    res.json({ success: true, message: `User role updated to ${role}.`, user });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error updating user role.", error: err.message });
  }
});

// @route   GET /api/admin/stats
// @desc    Dashboard KPI Metrics
router.get("/stats", async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const activeOrders = await Order.countDocuments({
      orderStatus: { $in: ["Placed", "Confirmed", "Preparing", "Out for delivery"] },
    });
    const deliveredOrders = await Order.countDocuments({ orderStatus: "Delivered" });
    const totalUsers = await User.countDocuments();
    const totalFoodItems = await FoodItem.countDocuments();

    const revenueResult = await Order.aggregate([
      { $match: { orderStatus: { $ne: "Cancelled" } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]);
    const totalRevenue = revenueResult.length ? revenueResult[0].total : 0;

    res.json({
      success: true,
      stats: {
        totalOrders,
        activeOrders,
        deliveredOrders,
        totalUsers,
        totalFoodItems,
        totalRevenue: `₹${totalRevenue.toLocaleString()}`,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error calculating stats.", error: err.message });
  }
});

// ════════════ FOOD ITEM MANAGEMENT (ADD / EDIT / DELETE) ════════════

// @route   POST /api/admin/foods
// @desc    Admin adds a new food item to MongoDB Atlas
router.post("/foods", async (req, res) => {
  try {
    const { name, description, price, category, region, country, countryFlag, diet, spiceLevel, imageUrl, restaurantName } =
      req.body;

    if (!name || !price || !category) {
      return res.status(400).json({ success: false, message: "Name, price, and category are required." });
    }

    const food = await FoodItem.create({
      name,
      description: description || "",
      price: Number(price),
      category,
      region: region || "Global",
      country: country || "",
      countryFlag: countryFlag || "🌍",
      diet: diet || "veg",
      spiceLevel: Number(spiceLevel) || 0,
      imageUrl: imageUrl || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80",
      restaurantName: restaurantName || "FoodieExpress Kitchen",
    });

    const io = req.app.get("io");
    if (io) {
      io.emit("food:created", food);
    }

    res.status(201).json({ success: true, message: "Food item added successfully.", food });
  } catch (err) {
    res.status(500).json({ success: false, message: "Could not add food item.", error: err.message });
  }
});

// @route   PUT /api/admin/foods/:id
// @desc    Admin edits an existing food item
router.put("/foods/:id", async (req, res) => {
  try {
    const food = await FoodItem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!food) {
      return res.status(404).json({ success: false, message: "Food item not found." });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("food:updated", food);
    }

    res.json({ success: true, message: "Food item updated successfully.", food });
  } catch (err) {
    res.status(500).json({ success: false, message: "Could not update food item.", error: err.message });
  }
});

// @route   DELETE /api/admin/foods/:id
// @desc    Admin deletes a food item
router.delete("/foods/:id", async (req, res) => {
  try {
    const food = await FoodItem.findByIdAndDelete(req.params.id);
    if (!food) {
      return res.status(404).json({ success: false, message: "Food item not found." });
    }

    const io = req.app.get("io");
    if (io) {
      io.emit("food:deleted", { id: req.params.id });
    }

    res.json({ success: true, message: "Food item deleted successfully." });
  } catch (err) {
    res.status(500).json({ success: false, message: "Could not delete food item.", error: err.message });
  }
});

module.exports = router;
