const express = require("express");
const router = express.Router();
const FoodItem = require("../models/FoodItem");

// @route   GET /api/foods
// @desc    Retrieve all food items from MongoDB Atlas
router.get("/", async (req, res) => {
  try {
    const { category, diet, region, search } = req.query;
    const filter = { available: true };

    if (category && category !== "All") filter.category = category;
    if (diet && diet !== "All") filter.diet = diet;
    if (region && region !== "All") filter.region = region;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { country: { $regex: search, $options: "i" } },
      ];
    }

    const foods = await FoodItem.find(filter).sort({ rating: -1 });
    res.json({ success: true, count: foods.length, foods });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching food items.", error: err.message });
  }
});

// @route   GET /api/foods/:id
// @desc    Retrieve single food item
router.get("/:id", async (req, res) => {
  try {
    const food = await FoodItem.findById(req.params.id);
    if (!food) {
      return res.status(404).json({ success: false, message: "Food item not found." });
    }
    res.json({ success: true, food });
  } catch (err) {
    res.status(500).json({ success: false, message: "Error fetching food item.", error: err.message });
  }
});

module.exports = router;
