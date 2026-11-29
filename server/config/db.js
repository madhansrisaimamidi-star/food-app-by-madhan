const mongoose = require("mongoose");

const connectDB = async () => {
  const connUri = process.env.MONGODB_URI;
  if (!connUri || connUri.includes("<password>")) {
    console.warn("⚠️ MONGODB_URI is not configured yet or contains placeholders in .env.");
    console.warn("👉 Please set your MongoDB Atlas connection string in .env: MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/foodie_express");
    return false;
  }

  try {
    const conn = await mongoose.connect(connUri, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`🍃 MongoDB Atlas Connected: ${conn.connection.host} (Database: ${conn.connection.name})`);
    return true;
  } catch (error) {
    console.error(`❌ MongoDB Atlas Connection Notice: ${error.message}`);
    console.warn("👉 Make sure your IP is whitelisted (0.0.0.0/0) in MongoDB Atlas Network Access and credentials are correct.");
    return false;
  }
};

module.exports = connectDB;

module.exports = connectDB;
