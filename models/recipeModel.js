const mongoose = require("mongoose");
const slugify = require("slugify");

const recipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Recipe must have a title"],
      unique: true,
      trim: true,
      maxLength: [100, "Title must have at most 100 characters"],
    },
    slug: String,
    description: {
      type: String,
      required: [true, "Recipe must have a description"],
      trim: true,
    },
    cuisine: {
      type: String,
      required: [true, "Recipe must have a cuisine"],
      trim: true,
    },
    cookTime: {
      type: Number,
      required: [true, "Recipe must have a cook time"],
    },
    prepTime: {
      type: Number,
      required: [true, "Recipe must have a prep time"],
    },
    difficulty: {
      type: String,
      required: [true, "Recipe must have a difficulty"],
      enum: {
        values: ["easy", "medium", "hard"],
        message: "Difficulty is either easy, medium or hard",
      },
    },
    ingredients: {
      type: [String],
      required: [true, "Recipe must have ingredients"],
    },
    steps: {
      type: [String],
      required: [true, "Recipe must have steps"],
    },
    ratingsAverage: {
      type: Number,
      default: 0,
      min: [0, "Rating must be above 0"],
      max: [5, "Rating must be below 5"],
      set: (val) => Math.round(val * 10) / 10,
    },
    ratingsCount: {
      type: Number,
      default: 0,
    },
    likes: [
      {
        type: mongoose.Schema.ObjectId,
        ref: "User",
      },
    ],
    likesCount: {
      type: Number,
      default: 0,
    },
    image: {
      type: String,
      default: "default-recipe.jpg",
    },
    author: {
      type: mongoose.Schema.ObjectId,
      ref: "User",
      required: [true, "Recipe must belong to an author"],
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

recipeSchema.virtual("totalTime").get(function () {
  return this.cookTime + this.prepTime;
});

recipeSchema.virtual("reviews", {
  ref: "Review",
  foreignField: "recipe",
  localField: "_id",
});

recipeSchema.pre("save", async function () {
  this.slug = slugify(this.title, { lower: true });
});

recipeSchema.post("findOneAndDelete", async function (doc) {
  if (doc) {
    await mongoose.model("Review").deleteMany({ recipe: doc._id });
  }
});

const Recipe = mongoose.model("Recipe", recipeSchema);
module.exports = Recipe;
