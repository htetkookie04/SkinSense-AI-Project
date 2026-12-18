require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const connectDB = require("./config/db");
const analysisRoutes = require("./routes/analysisRoutes");

const app = express();

// ===============================
// 1. Middleware
// ===============================

// Enable CORS for React frontend
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  }),
);

// Parse incoming JSON data
app.use(express.json());

// ===============================
// 2. Static Files
// ===============================

// Make uploaded images accessible through URLs

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ===============================
// 3. API Routes
// ===============================

// Analysis routes (upload, save, and retrieve)
app.use("/api/analysis", analysisRoutes);

// ===============================
// 4. Home Route
// ===============================

app.get("/", (req, res) => {
  res.send("Welcome to SkinSense API!");
});

// ===============================
// 5. Health Check
// ===============================

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "SkinSense backend is running!",
  });
});

// ===============================
// 6. Start Server
// ===============================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MongoDB before starting the server
    await connectDB();

    app.listen(PORT, () => {
      console.log(`SkinSense server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
