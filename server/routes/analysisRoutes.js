const express = require("express");
const router = express.Router();

const { uploadImage } = require("../controllers/uploadController");
const upload = require("../middleware/uploadMiddleware");

// Upload image and get AI prediction
router.post("/upload", upload.single("image"), uploadImage);

module.exports = router;
