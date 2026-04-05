# 🍽️ El Set Ameera

A fully featured RESTful API for a recipe sharing platform built with Node.js, Express, and MongoDB. It includes authentication, authorization, image uploads, email verification, and much more.

---

## Features

- **Authentication** — Signup, login, logout with JWT access & refresh tokens
- **Email Verification** — OTP-based email verification on signup
- **Password Management** — Forgot password, reset password, update password
- **Recipe Management** — Full CRUD with filtering, sorting, pagination, and image upload
- **Reviews** — Nested reviews on recipes with automatic ratings calculation
- **Likes** — Users can like/unlike recipes
- **User Profiles** — View and update profile with photo upload
- **Admin Panel** — Admin can manage all users and recipes
- **Security** — Helmet, rate limiting, XSS protection, NoSQL injection prevention, HPP
- **Image Processing** — Multer + Sharp for image upload and resizing

---

## 🛠️ Tech Stack

| Technology         | Purpose          |
| ------------------ | ---------------- |
| Node.js            | Runtime          |
| Express 4          | Web framework    |
| MongoDB            | Database         |
| Mongoose           | ODM              |
| JWT                | Authentication   |
| Bcryptjs           | Password hashing |
| Nodemailer         | Emails           |
| Multer             | File uploads     |
| Sharp              | Image processing |
| Helmet             | Security headers |
| Express Rate Limit | Rate limiting    |

---

## 📁 Project Structure

```
El-Set-Ameera-api/
├── controllers/
│   ├── authController.js
│   ├── recipeController.js
│   ├── reviewController.js
│   ├── userController.js
│   └── errorController.js
├── models/
│   ├── userModel.js
│   ├── recipeModel.js
│   └── reviewModel.js
├── routes/
│   ├── userRoutes.js
│   ├── recipeRoutes.js
│   └── reviewRoutes.js
├── middlewares/
│   ├── authMiddleware.js
│   └── uploadMiddleware.js
├── utils/
│   ├── appError.js
│   ├── catchAsync.js
│   ├── email.js
│   └── apiFeatures.js
├── public/
│   └── img/
│       ├── users/
│       └── recipes/
├── app.js
├── server.js
└── config.env
```
