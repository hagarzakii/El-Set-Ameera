const express = require("express");

const authController = require("../controllers/authController");
const userController = require("../controllers/userController");

const { protect, restrictTo } = require("../middlewares/authMiddleware");
const {
  uploadUserPhoto,
  resizeUserPhoto,
} = require("../middlewares/uploadMiddleware");

const router = express.Router();

router.post("/signUp", authController.signUp);
router.post("/login", authController.login);
router.post("/verifyEmail", authController.verifyEmail);
router.post("/resendOTP", authController.resendOTP);
router.post("/forgetPassword", authController.forgotPassword);
router.patch("/resetPassword/:token", authController.resetPassword);
router.post("/refreshToken", authController.refreshToken);

router.use(protect);

router.patch("/updatePassword", authController.updatePassword);
router.post("/logout", authController.logout);
router
  .route("/my-profile")
  .get(userController.getProfile)
  .patch(uploadUserPhoto, resizeUserPhoto, userController.updateProfile)
  .delete(userController.deleteProfile);

router.use(restrictTo("admin"));

router.route("/").get(userController.getAllUsers);

router
  .route("/:id")
  .get(userController.getUser)
  .delete(userController.deleteUser);

module.exports = router;
