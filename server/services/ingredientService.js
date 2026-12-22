const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");

// Curated, ranked ingredients for each predicted concern (max 6)
const recommendedIngredients = require("../data/recommendedIngredients.json");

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
  // In the CSV, "Pregnancy" under good-for means safe during pregnancy
  suitableFor: cleanList(ingredient.who_is_it_good_for).map((item) =>
    item === "Pregnancy" ? "Pregnancy-safe" : item,
  ),
  whoShouldAvoid: cleanList(ingredient.who_should_avoid),
  sourceUrl: ingredient.url || "",
});

// ==========================================
// 3. EXISTING AI SKINCARE RECOMMENDATIONS
// ==========================================

// Returns the key ingredients for the predicted concern, most important
// first. The list is hand-curated (data/recommendedIngredients.json) rather
// than filtered from the CSV, which returned 30 to 66 unranked matches.
const getRecommendedIngredients = async (predictedClass) => {
  const ingredients = recommendedIngredients.concerns[predictedClass];

  // Reject unknown AI prediction classes
  if (!ingredients) {
    throw new Error("Unknown skin condition.");
  }

  return ingredients.map((ingredient) => ({
    scientificName: "",
    ...ingredient,
  }));
};

// ==========================================
// 4. INGREDIENT CHECKER
// ==========================================

// Ingredient profiles tagged by skin type (checked before the CSV)
const ingredientProfiles =
  require("../data/ingredientProfiles.json").ingredients;

// CSV tags are skin concerns, not skin types, so map each skin type to the
// concern tags that mean "good for this skin type"
const csvTagsForSkinType = {
  dry: ["dry and dehydrated skin", "impaired skin barrier"],
  oily: ["oily", "acne", "blackheads", "enlarged pores"],
  combination: ["oily", "enlarged pores", "dry and dehydrated skin"],
  normal: ["anyone"],
};

// Ways a pasted name can be written: "Water (Aqua)", "Aqua/Water",
// "Centella Asiatica Leaf Extract" -> also try "Centella Asiatica"
const nameVariants = (name) => {
  const base = normalize(name).replace(/\s+/g, " ").replace(/\.$/, "");
  const variants = new Set([base]);

  base
    .split(/[()/]/)
    .map((part) => part.trim())
    .filter(Boolean)
    .forEach((part) => variants.add(part));

  [...variants].forEach((variant) => {
    const stripped = variant
      .replace(
        /\s+(leaf|root|flower|seed|fruit|bark|stem|callus)?\s*(extract|oil|powder|water)$/,
        "",
      )
      .trim();
    if (stripped && stripped !== variant) variants.add(stripped);
  });

  return [...variants];
};

const findProfile = (variants) =>
  ingredientProfiles.find((profile) =>
    [profile.name, ...profile.aliases]
      .map((item) => normalize(item).replace(/\.$/, ""))
      .some((item) => variants.includes(item)),
  );

// Result for an ingredient found in ingredientProfiles.json
const checkProfile = (profile, skinType, isSensitive) => {
  const type = normalize(skinType);
  const goodFor = profile.goodFor.map(normalize);
  const cautionFor = profile.cautionFor.map(normalize);

  let status = "Suitable";
  let message;

  if (cautionFor.includes(type)) {
    status = "Caution";
    message = `Use with care on ${type} skin.`;
  } else if (isSensitive && cautionFor.includes("sensitive")) {
    status = "Caution";
    message = "Use with care on sensitive skin.";
  } else if (goodFor.includes("all")) {
    message = "Generally suitable for all skin types.";
  } else if (goodFor.includes(type)) {
    message = `Generally suitable for ${type} skin.`;
  } else {
    message = `No caution for ${type} skin in our knowledge base.`;
  }

  return {
    name: profile.name,
    scientificName: "",
    description: profile.description,
    benefits: "",
    suitableFor: goodFor.includes("all")
      ? ["All skin types"]
      : profile.goodFor.map((item) =>
          item === "Sensitive" ? "Sensitive skin" : `${item} skin`,
        ),
    whoShouldAvoid: profile.cautionNote ? [profile.cautionNote] : [],
    sourceUrl: profile.sourceUrl,
    status,
    message,
  };
};

// Result for an ingredient found only in the CSV
const checkCsvIngredient = (match, skinType, isSensitive) => {
  const type = normalize(skinType);
  const suitableFor = cleanList(match.who_is_it_good_for).map(normalize);
  const whoShouldAvoid = cleanList(match.who_should_avoid);

  const shouldAvoid = whoShouldAvoid.some((item) =>
    normalize(item).includes(type),
  );
  const sensitiveWarning = whoShouldAvoid.some((item) =>
    /sensitive|impaired skin barrier/i.test(item),
  );
  const goodForType = (csvTagsForSkinType[type] || []).some((tag) =>
    suitableFor.includes(tag),
  );

  let status = "Suitable";
  let message = `No caution for ${type} skin in our dataset.`;

  if (shouldAvoid) {
    status = "Caution";
    message = `Our dataset lists ${type} skin under who should avoid.`;
  } else if (isSensitive && sensitiveWarning) {
    status = "Caution";
    message =
      "Our dataset lists a caution for sensitive skin or an impaired skin barrier.";
  } else if (goodForType) {
    message = `Our dataset lists this as good for ${type} skin.`;
  }

  return { ...formatIngredient(match), status, message };
};

const checkIngredients = async (ingredientText, skinType, isSensitive) => {
  // Load ingredient knowledge base
  const allIngredients = await loadIngredients();

  // Split pasted ingredient text into individual names
  const pastedIngredients = ingredientText
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);

  // Remove duplicates (case-insensitive), keeping the first spelling
  const seen = new Set();
  const uniqueIngredients = pastedIngredients.filter((name) => {
    const key = normalize(name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const results = uniqueIngredients.map((name) => {
    const variants = nameVariants(name);

    // 1. Curated profiles (tagged by skin type)
    const profile = findProfile(variants);
    if (profile) {
      return checkProfile(profile, skinType, isSensitive);
    }

    // 2. The larger CSV knowledge base
    const match = variants
      .map((variant) => findIngredientByName(allIngredients, variant))
      .find(Boolean);
    if (match) return checkCsvIngredient(match, skinType, isSensitive);

    // 3. Not found
    return {
      name,
      status: "Unknown",
      message: "This ingredient was not found in our knowledge base.",
    };
  });

  // "Water" and "Aqua (Water)" resolve to the same ingredient: show it once
  const shown = new Set();
  return results.filter((result) => {
    const key = normalize(result.name);
    if (shown.has(key)) return false;
    shown.add(key);
    return true;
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
