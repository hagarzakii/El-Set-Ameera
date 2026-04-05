const jwt = require("jsonwebtoken");
const { promisify } = require("util");
const catchAsync = require("./../utils/catchAsync");
const User = require("../models/userModel");
const AppError = require("./../utils/appError");
const sendEmail = require("../utils/email");
const crypto = require("crypto");

const signAccessToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES_IN,
  });
};

const signRefreshToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN,
  });
};

const createAndSendToken = async (user, statusCode, res) => {
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);

  user.refreshToken = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  await user.save({ validateBeforeSave: false });

  const cookieOptions = {
    expires: new Date(
      Date.now() +
        Number(process.env.JWT_COOKIE_EXPIRES_IN) * 24 * 60 * 60 * 1000,
    ),
    httpOnly: true,
  };

  if (process.env.NODE_ENV === "production") {
    cookieOptions.secure = true;
  }

  res.cookie("refreshToken", refreshToken, cookieOptions);

  user.password = undefined;
  user.active = undefined;
  user.refreshToken = undefined;

  res.status(statusCode).json({
    status: "success",
    accessToken,
    data: {
      user,
    },
  });
};

exports.refreshToken = catchAsync(async (req, res, next) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return next(new AppError("Please log in again", 401));
  }

  const decoded = await promisify(jwt.verify)(
    refreshToken,
    process.env.JWT_REFRESH_SECRET,
  );

  const hashedToken = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const user = await User.findOne({
    _id: decoded.id,
    refreshToken: hashedToken,
  }).select("+refreshToken");

  if (!user) {
    return next(
      new AppError("Invalid refresh token, please log in again", 401),
    );
  }

  const accessToken = signAccessToken(user._id);

  res.status(200).json({
    status: "success",
    accessToken,
  });
});

exports.signUp = catchAsync(async (req, res, next) => {
  const newUser = await User.create({
    name: req.body.name,
    email: req.body.email,
    photo: req.body.photo,
    password: req.body.password,
    passwordConfirm: req.body.passwordConfirm,
  });

  const otp = newUser.createOTP();
  await newUser.save({ validateBeforeSave: false });

  await sendEmail({
    email: newUser.email,
    subject: "Your email verification OTP (Valid for 10 minutes)",
    message: `Your otp is: ${otp}`,
  });

  res.status(201).json({
    status: "success",
    message: "OTP sent to your email, please verify your account",
  });

  // createAndSendToken(newUser, 201, res);
});

exports.verifyEmail = catchAsync(async (req, res, next) => {
  const hashedOTP = crypto
    .createHash("sha256")
    .update(req.body.otp)
    .digest("hex");

  const user = await User.findOne({
    otp: hashedOTP,
    otpExpires: { $gt: Date.now() },
  }).select("+otp +otpExpires +isVerified");

  if (!user) {
    return next(new AppError("OTP is invalid or expired", 400));
  }

  user.isVerified = true;
  user.otp = undefined;
  user.otpExpires = undefined;
  await user.save({ validateBeforeSave: false });

  createAndSendToken(user, 200, res);
});

exports.resendOTP = catchAsync(async (req, res, next) => {
  const user = await User.findOne({ email: req.body.email }).select(
    "+isVerified +otp +otpExpires",
  );

  if (!user) {
    return next(new AppError("No user found with that email", 404));
  }

  if (user.isVerified) {
    return next(new AppError("The account is already verified", 400));
  }

  const otp = user.createOTP();
  await user.save({ validateBeforeSave: false });

  await sendEmail({
    email: user.email,
    subject: "Your new OTP (valid for 10 minutes)",
    message: `Your new OTP is: ${otp}`,
  });

  res.status(200).json({
    status: "success",
    message: "New OTP sent to email",
  });
});

exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError("Please Provide your email and password", 400));
  }

  const user = await User.findOne({ email }).select("+password +isVerified");

  if (!user || !(await user.isCorrectPassword(password))) {
    return next(new AppError("Wrong email or password", 401));
  }

  if (user.active === false) {
    return next(new AppError("Your account has been deactivated", 401));
  }

  if (!user.isVerified) {
    return next(new AppError("Please verify your email first", 401));
  }

  createAndSendToken(user, 200, res);
});

exports.logout = catchAsync(async (req, res, next) => {
  await User.findByIdAndUpdate(req.user.id, { refreshToken: undefined });
  res.cookie("refreshToken", "loggedout", {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });

  res.status(200).json({
    status: "success",
    message: "Logged out successfully",
  });
});

exports.forgotPassword = catchAsync(async (req, res, next) => {
  const user = await User.findOne({ email: req.body.email });

  if (!user) {
    return next(new AppError("There is no user with that email", 404));
  }

  if (!user.isVerified) {
    return next(new AppError("Please verify your email first", 401));
  }

  const resetToken = user.createPasswordResetToken();

  await user.save({ validateBeforeSave: false });

  const resetURL = `${req.protocol}://${req.get("host")}/api/v1/users/resetPassword/${resetToken}`;

  const message = `Forgot your password? Submit a patch request with your new password and confirm it to ${resetURL} and if you did not forget your password please ignore this email`;

  try {
    await sendEmail({
      email: user.email,
      subject: "Your password reset token (valid for 10 mins)",
      message,
    });

    res.status(200).json({
      status: "success",
      message: "Token sent to email !",
    });
  } catch (error) {
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save({ validateBeforeSave: false });

    return next(
      new AppError("There was an error sending the email try again later", 500),
    );
  }
});

exports.resetPassword = catchAsync(async (req, res, next) => {
  const hashedToken = crypto
    .createHash("sha256")
    .update(req.params.token)
    .digest("hex");

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });

  if (!user) {
    return next(new AppError("Token is invalid or has expired", 400));
  }

  user.password = req.body.password;
  user.passwordConfirm = req.body.passwordConfirm;

  user.passwordResetExpires = undefined;
  user.passwordResetToken = undefined;

  await user.save();

  createAndSendToken(user, 200, res);
});

exports.updatePassword = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id).select("+password");

  if (!(await user.isCorrectPassword(req.body.currentPassword))) {
    return next(new AppError("Your current password is wrong", 401));
  }

  user.password = req.body.password;
  user.passwordConfirm = req.body.passwordConfirm;

  await user.save();

  createAndSendToken(user, 200, res);
});
