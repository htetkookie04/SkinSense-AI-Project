require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const analysisRoutes = require("./routes/analysisRoutes");
const ingredientRoutes = require("./routes/ingredientRoutes");

const app = express();

// 1. Middleware
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  }),
);

app.use(express.json());

// 2. Static uploaded images
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// 3. API routes
app.use("/api/analysis", analysisRoutes);
app.use("/api/ingredients", ingredientRoutes);

// 4. Home route
app.get("/", (req, res) => {
  res.send("Welcome to SkinSense API!");
});

// 5. Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "SkinSense backend is running!",
  });
});

// 6. Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`SkinSense server running on port ${PORT}`);
});
