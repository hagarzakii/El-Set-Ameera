const Review = require("../models/reviewModel");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const APIFeatures = require("../utils/apiFeatures");
const Recipe = require("../models/recipeModel");
const { checkInvalidFields } = require("../utils/checkInvalidFields");
const { filterObj } = require("../utils/filterBody");

exports.getAllReviews = catchAsync(async (req, res, next) => {
  let filter = {};
  if (req.params.recipeId) {
    filter = { recipe: req.params.recipeId };
  }

  const features = new APIFeatures(Review.find(filter), req.query)
    .filter()
    .sort()
    .limitFields()
    .paginate();

  const reviews = await features.query;

  res.status(200).json({
    status: "success",
    results: reviews.length,
    data: { reviews },
  });
});

exports.getReview = catchAsync(async (req, res, next) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return next(new AppError("Review not found", 404));
  }

  res.status(200).json({
    status: "success",
    data: { review },
  });
});

exports.createReview = catchAsync(async (req, res, next) => {
  if (!req.params.recipeId) {
    return next(new AppError("Recipe must be specified for the review", 400));
  }

  const recipe = await Recipe.findById(req.params.recipeId);

  if (!recipe) {
    return next(new AppError("Recipe not found", 404));
  }

  if (recipe.author.toString() === req.user.id) {
    return next(new AppError("You cannot review a recipe you created", 403));
  }

  req.body.user = req.user.id;
  req.body.recipe = req.params.recipeId;

  const filteredBody = filterObj(
    req.body,
    "review",
    "rating",
    "recipe",
    "user",
  );

  const review = await Review.create(filteredBody);

  res.status(201).json({
    status: "success",
    data: { review },
  });
});

exports.updateReview = catchAsync(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return next(new AppError("Review not found", 404));
  }

  if (review.user.id.toString() !== req.user.id) {
    return next(new AppError("You can only edit a review you created", 403));
  }

  const invalidFields = checkInvalidFields(req.body, "review", "rating");

  if (invalidFields.length > 0) {
    return next(new AppError("You can only update review and rating", 400));
  }

  const filteredBody = filterObj(req.body, "review", "rating");

  const updatedReview = await Review.findByIdAndUpdate(
    req.params.id,
    filteredBody,
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  res.status(200).json({
    status: "success",
    data: { updatedReview },
  });
});

exports.deleteReview = catchAsync(async (req, res, next) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return next(new AppError("Review not found", 404));
  }

  if (review.user.id.toString() !== req.user.id) {
    return next(new AppError("You can only delete a review you created", 403));
  }

  await Review.findByIdAndDelete(req.params.id);

  res.status(204).json({
    status: "success",
    data: null,
  });
});
