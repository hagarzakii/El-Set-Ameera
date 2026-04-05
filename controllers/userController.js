const User = require("./../models/userModel");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/appError");
const { checkInvalidFields } = require("../utils/checkInvalidFields");
const { filterObj } = require("../utils/filterBody");
const APIFeatures = require("../utils/apiFeatures");

exports.getProfile = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id).populate({
    path: "recipes",
    select: "title description image ratingsAverage cookTime prepTime",
  });

  res.status(200).json({
    status: "success",
    data: { user },
  });
});

exports.updateProfile = catchAsync(async (req, res, next) => {
  const invalidFields = checkInvalidFields(req.body, "name", "photo");
  if (invalidFields.length > 0) {
    return next(
      new AppError(
        `You can only change name and photo if you want to change your password please submit a patch request to: ${req.protocol}://${req.get("host")}/api/v1/users/updatePassword with currentPassword, password and passwordConfirm`,
        403,
      ),
    );
  }

  const filteredBody = filterObj(req.body, "name");

  if (req.file) filteredBody.photo = req.file.filename;

  const updatedUser = await User.findByIdAndUpdate(req.user.id, filteredBody, {
    returnDocument: "after",
    runValidators: true,
  });

  res.status(200).json({
    status: "success",
    data: { updatedUser },
  });
});

exports.deleteProfile = catchAsync(async (req, res, next) => {
  const user = await User.findByIdAndUpdate(req.user.id, { active: false });

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  res.status(204).json({
    status: "success",
    data: null,
  });
});

exports.getAllUsers = catchAsync(async (req, res, next) => {
  const features = new APIFeatures(User.find(), req.query)
    .filter()
    .sort()
    .limitFields()
    .paginate();

  const users = await features.query;

  res.status(200).json({
    status: "success",
    results: users.length,
    data: { users },
  });
});

exports.getUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id).populate("recipes");

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  res.status(200).json({
    status: "success",
    data: { user },
  });
});

exports.deleteUser = catchAsync(async (req, res, next) => {
  const user = await User.findByIdAndDelete(req.params.id);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  res.status(204).json({
    status: "success",
    data: null,
  });
});
