const express = require("express");

const reviewController = require("../controllers/reviewController");

const { protect } = require("../middlewares/authMiddleware");

const router = express.Router({ mergeParams: true });

router
  .route("/")
  .get(reviewController.getAllReviews)
  .post(protect, reviewController.createReview);

router
  .route("/:id")
  .get(reviewController.getReview)
  .patch(protect, reviewController.updateReview)
  .delete(protect, reviewController.deleteReview);

module.exports = router;
