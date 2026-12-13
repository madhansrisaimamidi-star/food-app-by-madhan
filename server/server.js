const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const connectDB = require("./config/db");
const setupSocket = require("./sockets/socketHandler");
const User = require("./models/User");
const FoodItem = require("./models/FoodItem");
const AdminDetail = require("./models/AdminDetail");

const app = express();
const server = http.createServer(app);

// CORS configuration (allow requests from Netlify, Cloudflare Pages, Vercel, Render, and local dev)
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5000",
  "http://localhost:5500",
  "http://localhost:8080",
  "http://127.0.0.1:5000",
  "http://127.0.0.1:5500",
  "https://food-app-by-madhan.pages.dev",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
        /^https:\/\/[a-z0-9-]+\.(pages\.dev|netlify\.app|onrender\.com|vercel\.app)$/.test(origin)
      ) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-User-Id", "X-Auth-Token"],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Socket.IO Setup
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

setupSocket(io);
app.set("io", io);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "FoodieExpress Node.js Server",
    database: "MongoDB Atlas",
    socketIO: "connected",
    timestamp: new Date().toISOString(),
  });
});

// Backwards compatibility endpoint for restaurants
app.get("/api/restaurants", (req, res) => {
  res.json([
    { id: 1, name: "Crust & Craft", cuisine: "Italian / Pizza", rating: 4.9, deliveryTime: "25-30 min", price: "₹199" },
    { id: 2, name: "The Biryani House", cuisine: "Mughlai / Biryani", rating: 4.9, deliveryTime: "30-35 min", price: "₹259" },
    { id: 3, name: "Burger Singh", cuisine: "American / Fast Food", rating: 4.8, deliveryTime: "20-25 min", price: "₹149" },
    { id: 4, name: "Wok This Way", cuisine: "Asian / Chinese", rating: 4.7, deliveryTime: "25-35 min", price: "₹199" },
    { id: 5, name: "The Salad Lab", cuisine: "Healthy / Salads", rating: 4.8, deliveryTime: "20-25 min", price: "₹179" },
  ]);
});

// API Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/foods", require("./routes/foodRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

// Serve frontend static files so the full project runs on Render as well
const frontendPath = path.join(__dirname, "../frontend");
app.use(express.static(frontendPath));
app.get("/", (req, res) => {
  res.sendFile(path.join(frontendPath, "index.html"));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({
    success: false,
    message: err.message || "Internal server error.",
  });
});

// Default starter seeding
const seedInitialData = async () => {
  try {
    if (require("mongoose").connection.readyState !== 1) return;
    // 1. Ensure Default Admin Account exists
    const adminEmail = "admin@foodie.com";
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const newAdmin = await User.create({
        name: "Host Administrator",
        email: adminEmail,
        password: "admin123", // Will be hashed by User pre-save hook
        role: "ADMIN",
        phone: "+91 98765 43210",
        address: "FoodieExpress HQ, Koramangala, Bengaluru",
      });
      await AdminDetail.create({
        user: newAdmin._id,
        department: "Operations & Cloud Architecture",
        permissions: ["manage_orders", "manage_foods", "manage_users", "manage_payments"],
      });
      console.log(`🛡️ Created default Admin: ${adminEmail} (password: admin123)`);
    }

    // 2. Ensure Sample Customer Account exists
    const customerEmail = "alex@email.com";
    const existingCustomer = await User.findOne({ email: customerEmail });
    if (!existingCustomer) {
      await User.create({
        name: "Alex Smith",
        email: customerEmail,
        password: "user123",
        role: "CUSTOMER",
        phone: "+91 91234 56789",
        address: "42 Indiranagar 100ft Road, Bengaluru",
      });
      console.log(`👤 Created sample Customer: ${customerEmail} (password: user123)`);
    }

    // 3. Ensure Starter Food Items exist
    const count = await FoodItem.countDocuments();
    if (count === 0) {
      await FoodItem.insertMany([
        {
          name: "Margherita Supreme Pizza",
          description: "Fresh buffalo mozzarella, San Marzano tomatoes, and fragrant basil on hand-tossed dough.",
          price: 249,
          category: "Pizza",
          region: "Europe",
          country: "Italy",
          countryFlag: "🇮🇹",
          diet: "veg",
          spiceLevel: 0,
          rating: 4.9,
          imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=400&h=400&q=80",
          restaurantName: "Crust & Craft",
        },
        {
          name: "Smash Cheeseburger",
          description: "Double crispy-edge patties, aged cheddar cheese, secret house sauce, and caramelized onions on brioche.",
          price: 189,
          category: "Burgers",
          region: "Americas",
          country: "USA",
          countryFlag: "🇺🇸",
          diet: "nonveg",
          spiceLevel: 1,
          rating: 4.8,
          imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&h=400&q=80",
          restaurantName: "Burger Singh",
        },
        {
          name: "Hyderabadi Dum Biryani",
          description: "Aromatic long-grain basmati rice layered with tender marinated meat, saffron, and slow-cooked in dum style.",
          price: 299,
          category: "Biryani",
          region: "South Asia",
          country: "India",
          countryFlag: "🇮🇳",
          diet: "nonveg",
          spiceLevel: 2,
          rating: 4.9,
          imageUrl: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=400&h=400&q=80",
          restaurantName: "The Biryani House",
        },
        {
          name: "Steamed Dim Sum Dumplings",
          description: "Delicate crystal skin wrapped around seasoned vegetable and scallion filling, served with chili oil.",
          price: 199,
          category: "Asian",
          region: "East Asia",
          country: "China",
          countryFlag: "🇨🇳",
          diet: "veg",
          spiceLevel: 1,
          rating: 4.7,
          imageUrl: "https://images.unsplash.com/photo-1569718157624-e67bec5b5f17?auto=format&fit=crop&w=400&h=400&q=80",
          restaurantName: "Wok This Way",
        },
        {
          name: "Mediterranean Falafel Bowl",
          description: "Crispy golden falafels, roasted chickpeas, organic greens, tahini drizzle, and warm pita wedges.",
          price: 219,
          category: "Healthy",
          region: "Middle East",
          country: "Lebanon",
          countryFlag: "🇱🇧",
          diet: "vegan",
          spiceLevel: 1,
          rating: 4.8,
          imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=400&h=400&q=80",
          restaurantName: "The Salad Lab",
        },
        {
          name: "Belgian Chocolate Truffle Cake",
          description: "Decadent dark chocolate ganache layered with moist sponge and dusted with French cocoa.",
          price: 149,
          category: "Desserts",
          region: "Global",
          country: "Belgium",
          countryFlag: "🇧🇪",
          diet: "veg",
          spiceLevel: 0,
          rating: 4.9,
          imageUrl: "https://images.unsplash.com/photo-1563729784474-d77dde43e61d?auto=format&fit=crop&w=400&h=400&q=80",
          restaurantName: "Sugar Rush",
        },
      ]);
      console.log("🍽️ Seeded initial starter food catalog into MongoDB Atlas.");
    }
  } catch (err) {
    console.error("Seeding warning:", err.message);
  }
};

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  const isConnected = await connectDB();
  if (isConnected) {
    await seedInitialData();
  }

  server.listen(PORT, () => {
    console.log(`🚀 FoodieExpress Node.js Server running on port ${PORT}`);
    console.log(`🔗 API Base: http://localhost:${PORT}/api`);
    console.log(`⚡ Socket.IO Real-Time Sync: Active on port ${PORT}`);
  });
};

startServer();
