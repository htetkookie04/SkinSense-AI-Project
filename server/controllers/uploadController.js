const fs = require("fs");
const axios = require("axios");
const FormData = require("form-data");

const { getRecommendedIngredients } = require("../services/ingredientService");

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an image.",
      });
    }

    const selectedModel = (req.body.model || "m3").toLowerCase();

    if (!["m1", "m2", "m3"].includes(selectedModel)) {
      return res.status(400).json({
        success: false,
        message: "Invalid model. Choose m1, m2, or m3.",
      });
    }

    const formData = new FormData();

    formData.append("model", selectedModel);

    formData.append("file", fs.createReadStream(req.file.path), {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });

    const aiResponse = await axios.post(`${AI_SERVICE_URL}/predict`, formData, {
      headers: formData.getHeaders(),
      maxBodyLength: Infinity,
    });

    const prediction = aiResponse.data.prediction;

    let recommendations = [];

    try {
      recommendations = await getRecommendedIngredients(
        prediction.predicted_class,
      );
    } catch (error) {
      console.error("Ingredient recommendation error:", error.message);
    }

    // Relative, so it works on any domain or port (and through the dev proxy)
    const imageUrl = `/uploads/${req.file.filename}`;

    return res.status(200).json({
      success: true,
      message: prediction.is_uncertain
        ? "Image analyzed, but the prediction is uncertain."
        : "Image analyzed successfully!",
      data: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        imageUrl,
        selectedModel,
        faceDetected: aiResponse.data.face_detected,
        prediction,
        recommendations,
      },
    });
  } catch (error) {
    console.error("Image analysis error:", error.message);

    if (req.file) {
      try {
        await fs.promises.unlink(req.file.path);
      } catch (deleteError) {
        console.error("Image cleanup error:", deleteError.message);
      }
    }

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        message: error.response.data.detail || "Image analysis failed.",
      });
    }

    return res.status(502).json({
      success: false,
      message: "Unable to connect to the AI service.",
    });
  }
};

module.exports = { uploadImage };
