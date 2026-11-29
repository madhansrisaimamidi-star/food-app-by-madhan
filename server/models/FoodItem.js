const mongoose = require("mongoose");

const foodItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Food name is required"],
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: 0,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    region: {
      type: String,
      default: "Global",
      trim: true,
    },
    country: {
      type: String,
      default: "",
      trim: true,
    },
    countryFlag: {
      type: String,
      default: "🌍",
    },
    diet: {
      type: String,
      enum: ["veg", "nonveg", "vegan"],
      default: "veg",
    },
    spiceLevel: {
      type: Number,
      default: 0,
      min: 0,
      max: 3,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    imageUrl: {
      type: String,
      default: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80",
    },
    restaurantName: {
      type: String,
      default: "FoodieExpress Kitchen",
      trim: true,
    },
    available: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("FoodItem", foodItemSchema);
