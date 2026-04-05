const Recipe = require("./../models/recipeModel");
const AppError = require("./../utils/appError");
const catchAsync = require("./../utils/catchAsync");
const APIFeatures = require("./../utils/apiFeatures");
const { checkInvalidFields } = require("../utils/checkInvalidFields");
const { filterObj } = require("../utils/filterBody");

exports.getAllRecipes = catchAsync(async (req, res, next) => {
  const features = new APIFeatures(
    Recipe.find().populate({ path: "author", select: "name" }),
    req.query,
  )
    .filter()
    .sort()
    .limitFields()
    .paginate();

  const recipes = await features.query;

  res.status(200).json({
    status: "success",
    results: recipes.length,
    data: {
      recipes,
    },
  });
});

exports.getRecipe = catchAsync(async (req, res, next) => {
  const recipe = await Recipe.findById(req.params.id).populate("reviews");
  if (!recipe) {
    return next(new AppError("Recipe not found", 404));
  }

  res.status(200).json({
    status: "success",
    data: { recipe },
  });
});

exports.createRecipe = catchAsync(async (req, res, next) => {
  const invalidFields = checkInvalidFields(
    req.body,
    "title",
    "description",
    "cookTime",
    "prepTime",
    "difficulty",
    "cuisine",
    "ingredients",
    "steps",
  );

  if (invalidFields.length > 0) {
    return next(
      new AppError(
        "You can only add title, description, cookTime, prepTime, difficulty, cuisine, ingredients and steps",
        400,
      ),
    );
  }

  req.body.author = req.user.id;

  const filteredBody = filterObj(
    req.body,
    "title",
    "description",
    "cookTime",
    "prepTime",
    "difficulty",
    "cuisine",
    "ingredients",
    "steps",
    "author",
  );

  if (req.file) filteredBody.image = req.file.filename;

  const newRecipe = await Recipe.create(filteredBody);

  res.status(201).json({
    status: "success",
    data: { newRecipe },
  });
});

exports.updateRecipe = catchAsync(async (req, res, next) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) {
    return next(new AppError("Recipe not found", 404));
  }

  if (recipe.author.toString() !== req.user.id) {
    return next(new AppError("You are not allowed to update this recipe", 403));
  }
  const invalidFields = checkInvalidFields(
    req.body,
    "title",
    "description",
    "cookTime",
    "prepTime",
    "difficulty",
    "cuisine",
    "ingredients",
    "steps",
  );

  if (invalidFields.length > 0) {
    return next(
      new AppError(
        "You can only edit title, description, cookTime, prepTime, difficulty, cuisine, ingredients and steps",
        400,
      ),
    );
  }

  const filteredBody = filterObj(
    req.body,
    "title",
    "description",
    "cookTime",
    "prepTime",
    "difficulty",
    "cuisine",
    "ingredients",
    "steps",
  );

  if (req.file) filteredBody.image = req.file.filename;

  const updatedRecipe = await Recipe.findByIdAndUpdate(
    req.params.id,
    filteredBody,
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  res.status(200).json({
    status: "success",
    data: { updatedRecipe },
  });
});

exports.deleteRecipe = catchAsync(async (req, res, next) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) {
    return next(new AppError("Recipe not found", 404));
  }

  if (recipe.author.toString() !== req.user.id) {
    return next(new AppError("You are not allowed to delete this recipe", 403));
  }

  await Recipe.findByIdAndDelete(req.params.id);

  res.status(204).json({
    status: "success",
    data: null,
  });
});

exports.likeRecipe = catchAsync(async (req, res, next) => {
  const recipe = await Recipe.findById(req.params.id);

  if (!recipe) {
    return next(new AppError("Recipe not found", 404));
  }

  const alreadyLiked = recipe.likes.includes(req.user.id);

  if (alreadyLiked) {
    recipe.likes = recipe.likes.filter((id) => id.toString() !== req.user.id);
  } else {
    recipe.likes.push(req.user.id);
  }

  recipe.likesCount = recipe.likes.length;

  await recipe.save();

  res.status(200).json({
    status: "success",
    liked: !alreadyLiked,
    likesCount: recipe.likesCount,
  });
});
