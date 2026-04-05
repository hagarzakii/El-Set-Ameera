const mongoose = require("mongoose");
const Recipe = require("../models/recipeModel");

const reviewSchema = new mongoose.Schema(
  {
    review: {
      type: String,
      required: [true, "You must write the review body"],
      trim: true,
    },
    rating: {
      type: Number,
      required: [true, "You must enter the rating"],
      min: [1, "Rating must be above 1"],
      max: [5, "Rating must be below 5"],
    },
    recipe: {
      type: mongoose.Schema.ObjectId,
      ref: "Recipe",
      required: [true, "A review must be belong to a certain recipe"],
    },
    user: {
      type: mongoose.Schema.ObjectId,
      ref: "User",
      required: [true, "A review must belong to a certain user"],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete ret._id;
        delete ret.__v;
      },
    },
    toObject: { virtuals: true },
  },
);

reviewSchema.index({ recipe: 1, user: 1 }, { unique: true });

reviewSchema.pre(/^find/, function () {
  this.populate({
    path: "user",
    select: "name photo",
  });
});

reviewSchema.statics.calcAvgRating = async function (recipeId) {
  const stats = await this.aggregate([
    {
      $match: { recipe: recipeId },
    },
    {
      $group: {
        _id: "$recipe",
        nRating: { $sum: 1 },
        avgRating: { $avg: "$rating" },
      },
    },
  ]);

  if (stats.length > 0) {
    await Recipe.findByIdAndUpdate(recipeId, {
      ratingsCount: stats[0].nRating,
      ratingsAverage: stats[0].avgRating,
    });
  } else {
    await Recipe.findByIdAndUpdate(recipeId, {
      ratingsCount: 0,
      ratingsAverage: 0,
    });
  }
};

reviewSchema.post("save", function () {
  this.constructor.calcAvgRating(this.recipe);
});

reviewSchema.post(/^findOneAnd/, async function (doc) {
  if (doc) {
    await doc.constructor.calcAvgRating(doc.recipe);
  }
});

const Review = mongoose.model("Review", reviewSchema);

module.exports = Review;
