require("dotenv").config();

const fs = require("fs");
const express = require("express");
const cors = require("cors");
const path = require("path");

const analysisRoutes = require("./routes/analysisRoutes");
const ingredientRoutes = require("./routes/ingredientRoutes");

const app = express();

// Behind a reverse proxy (nginx, a hosting platform), trust its headers
app.set("trust proxy", true);

// 1. Middleware
// CLIENT_ORIGIN may list several origins, separated by commas. Not needed
// when this server also serves the website (same origin).
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins }));

app.use(express.json());

// 2. Static uploaded images
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// 3. API routes
app.use("/api/analysis", analysisRoutes);
app.use("/api/ingredients", ingredientRoutes);

// 4. Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "SkinSense backend is running!",
  });
});

// 5. Website: serve the built React app (client/dist) when it exists,
// so the whole site needs only this one port in production
const CLIENT_DIST =
  process.env.CLIENT_DIST || path.join(__dirname, "..", "client", "dist");

if (fs.existsSync(path.join(CLIENT_DIST, "index.html"))) {
  app.use(express.static(CLIENT_DIST));

  // React Router pages (/analysis, /about, ...) all load index.html.
  // Paths with a file extension (a missing .js or .png) still get a 404.
  app.get(/^\/(?!api\/|uploads\/)(?!.*\.[^/]+$).*/, (req, res) => {
    res.sendFile(path.join(CLIENT_DIST, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.send("Welcome to SkinSense API!");
  });
}

// 6. Start server
const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || "0.0.0.0";

const server = app.listen(PORT, HOST, () => {
  console.log(`SkinSense server running on http://${HOST}:${PORT}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use. Set another PORT in server/.env ` +
        "(run scripts/check-ports.sh to find a free one).",
    );
    process.exit(1);
  }
  throw error;
});
