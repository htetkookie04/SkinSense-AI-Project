const { checkIngredients } = require("../services/ingredientService");

// POST /api/ingredients/check
const checkIngredientList = async (req, res) => {
  try {
    // Get information from the request body
    const { ingredients, skinType, isSensitive } = req.body;

    // Validate ingredient text
    if (
      !ingredients ||
      typeof ingredients !== "string" ||
      !ingredients.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide an ingredient list.",
      });
    }

    // Validate skin type
    const allowedSkinTypes = ["dry", "normal", "oily", "combination"];

    if (!skinType || !allowedSkinTypes.includes(skinType.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid skin type.",
      });
    }

    // Validate sensitivity selection
    if (typeof isSensitive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please specify whether your skin is sensitive.",
      });
    }

    // Check ingredients using the service
    const results = await checkIngredients(ingredients, skinType, isSensitive);

    // Return checking results
    return res.status(200).json({
      success: true,
      message: "Ingredients checked successfully.",
      data: {
        skinType,
        isSensitive,
        totalIngredients: results.length,
        results,
        disclaimer:
          "Results are informational only. They do not guarantee safety or suitability and are not medical advice.",
      },
    });
  } catch (error) {
    console.error("Ingredient checker error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to check ingredients.",
    });
  }
};

module.exports = {
  checkIngredientList,
};
