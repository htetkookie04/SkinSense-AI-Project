const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

const concernMapping = require("./concernMapping");

const CSV_PATH = path.join(__dirname, "../data/ingredientsList.csv");

// Common ingredient aliases
const ingredientAliases = {
  niacinamide: ["nicotinamide", "vitamin b3"],
  glycerin: ["glycerine"],
  "salicylic acid": ["bha", "beta hydroxy acid"],
  "hyaluronic acid": ["sodium hyaluronate"],
  "vitamin c": ["ascorbic acid"],
};

// ==========================================
// 1. LOAD INGREDIENTS FROM CSV
// ==========================================

const loadIngredients = () => {
  return new Promise((resolve, reject) => {
    const ingredients = [];

    fs.createReadStream(CSV_PATH)
      .pipe(csv())
      .on("data", (row) => {
        ingredients.push(row);
      })
      .on("end", () => {
        console.log(`Loaded ${ingredients.length} ingredients`);
        resolve(ingredients);
      })
      .on("error", reject);
  });
};

// ==========================================
// 2. HELPER FUNCTIONS
// ==========================================

// Clean list-like CSV values into normal arrays
const cleanList = (value) => {
  return String(value || "")
    .replace(/[\[\]']/g, "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
};

// Normalize text for case-insensitive matching
const normalize = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();
// Find an ingredient using its name or an exact alias

const findIngredientByName = (ingredients, searchName) => {
  const normalizedName = normalize(searchName);

  return ingredients.find((ingredient) => {
    const actualName = normalize(ingredient.name);

    // Exact match
    if (actualName === normalizedName) {
      return true;
    }

    // Check aliases in both directions
    return Object.entries(ingredientAliases).some(
      ([preferredName, aliases]) => {
        const normalizedPreferred = normalize(preferredName);

        return (
          (actualName === normalizedPreferred &&
            aliases.some((alias) => normalize(alias) === normalizedName)) ||
          (aliases.some((alias) => normalize(alias) === actualName) &&
            normalizedPreferred === normalizedName)
        );
      },
    );
  });
};

// Convert CSV ingredient into a consistent response
const formatIngredient = (ingredient) => ({
  name: ingredient.name,
  scientificName: ingredient.scientific_name || "",
  description: ingredient.short_description || "",
  benefits: ingredient.what_does_it_do || "",
  suitableFor: cleanList(ingredient.who_is_it_good_for),
  whoShouldAvoid: cleanList(ingredient.who_should_avoid),
  sourceUrl: ingredient.url || "",
});

// ==========================================
// 3. EXISTING AI SKINCARE RECOMMENDATIONS
// ==========================================

const getRecommendedIngredients = async (predictedClass) => {
  // Get related concerns from AI prediction mapping
  const concerns = concernMapping[predictedClass];

  // Reject unknown AI prediction classes
  if (!concerns) {
    throw new Error("Unknown skin condition.");
  }

  // Load all ingredient records
  const ingredients = await loadIngredients();

  // Filter ingredients using suitability information
  return ingredients
    .filter((ingredient) => {
      const suitableFor = cleanList(ingredient.who_is_it_good_for).map(
        normalize,
      );

      return concerns.some((concern) =>
        suitableFor.includes(normalize(concern)),
      );
    })
    .map(formatIngredient);
};

// ==========================================
// 4. INGREDIENT CHECKER
// ==========================================

const checkIngredients = async (ingredientText, skinType, isSensitive) => {
  // Load ingredient knowledge base
  const allIngredients = await loadIngredients();

  // Split pasted ingredient text into individual names
  const pastedIngredients = ingredientText
    .split(/[,;\n]+/)
    .map((item) => normalize(item))
    .filter(Boolean);

  // Remove duplicate ingredient names
  const uniqueIngredients = [...new Set(pastedIngredients)];

  // Check each pasted ingredient
  return uniqueIngredients.map((name) => {
    // Find ingredient in our CSV
    const match = findIngredientByName(allIngredients, name);

    // Ingredient not found
    if (!match) {
      return {
        name,
        status: "Unknown",
        message: "This ingredient was not found in our knowledge base.",
      };
    }

    // Get suitability information
    const suitableFor = cleanList(match.who_is_it_good_for);

    const whoShouldAvoid = cleanList(match.who_should_avoid);

    const profile = normalize(skinType);

    // Check whether the selected skin type is mentioned
    const isSuitable = suitableFor.some((item) =>
      normalize(item).includes(profile),
    );

    const shouldAvoid = whoShouldAvoid.some((item) =>
      normalize(item).includes(profile),
    );

    // Determine result
    let status = "Suitable";
    let message = "No matching caution was found in our dataset.";
    const sensitiveWarnings = whoShouldAvoid.some((item) =>
      /sensitive|impaired skin barrier/i.test(item),
    );

    if (shouldAvoid) {
      status = "Caution";
      message = "Our dataset lists this skin profile under who should avoid.";
    } else if (isSensitive && sensitiveWarnings) {
      status = "Caution";
      message =
        "Our dataset lists a caution related to sensitive skin or an impaired skin barrier.";
    } else if (!isSuitable) {
      status = "Unknown";
      message =
        "Our dataset does not provide enough information to confirm suitability for this skin type.";
    }

    return {
      ...formatIngredient(match),
      status,
      message,
    };
  });
};

// ==========================================
// 5. EXPORT FUNCTIONS
// ==========================================

module.exports = {
  loadIngredients,
  getRecommendedIngredients,
  checkIngredients,
  cleanList,
};
