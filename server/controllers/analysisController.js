const Analysis = require("../models/Analysis");

// Create a new analysis
const createAnalysis = async (req, res) => {
  try {
    const { imageUrl, predictedClass, confidence } = req.body;

    if (!imageUrl || !predictedClass || confidence === undefined) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    const analysis = await Analysis.create({
      imageUrl,
      predictedClass,
      confidence,
    });

    res.status(201).json({
      success: true,
      message: "Analysis saved successfully!",
      data: analysis,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all analyses
const getAnalyses = async (req, res) => {
  try {
    const analyses = await Analysis.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: analyses.length,
      data: analyses,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Export both functions
module.exports = {
  createAnalysis,
  getAnalyses,
};
