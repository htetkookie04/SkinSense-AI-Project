const express = require("express");
const router = express.Router();

const {
  createAnalysis,
  getAnalyses,
} = require("../controllers/analysisController");

const { uploadImage } = require("../controllers/uploadController");

const upload = require("../middleware/uploadMiddleware");

// Save analysis result
router.post("/", createAnalysis);

// Retrieve analysis history
router.get("/", getAnalyses);

// Upload image using Multer
router.post("/upload", upload.single("image"), uploadImage);

module.exports = router;
