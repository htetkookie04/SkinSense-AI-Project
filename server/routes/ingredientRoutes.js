const express = require("express");
const router = express.Router();

const { checkIngredientList } = require("../controllers/ingredientController");

// Check pasted skincare ingredients
router.post("/check", checkIngredientList);

module.exports = router;
