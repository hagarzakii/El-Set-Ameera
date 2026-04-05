const express = require("express");

const recipeController = require("./../controllers/recipeController");
const { protect } = require("../middlewares/authMiddleware");
const {
  uploadRecipeImage,
  resizeRecipeImage,
} = require("../middlewares/uploadMiddleware");
const reviewRouter = require("./reviewRoutes");

const router = express.Router();

router.use("/:recipeId/reviews", reviewRouter);

router
  .route("/")
  .get(recipeController.getAllRecipes)
  .post(
    protect,
    uploadRecipeImage,
    resizeRecipeImage,
    recipeController.createRecipe,
  );

router
  .route("/:id")
  .get(recipeController.getRecipe)
  .patch(
    protect,
    uploadRecipeImage,
    resizeRecipeImage,
    recipeController.updateRecipe,
  )
  .delete(protect, recipeController.deleteRecipe);

router.post("/:id/like", protect, recipeController.likeRecipe);

module.exports = router;
