const express = require("express");
const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middlewares/auth.middleware");

const router = express.Router();

// User auth APIs
router.post("/user/register", authController.registerUser);
router.post("/user/login", authController.loginUser);
router.get("/user/logout", authController.logoutUser);
router.get("/user/me", authMiddleware.authUserMiddleware, authController.getCurrentUser);
router.post("/user/forgot-password", authController.forgotUserPassword);
router.post("/user/reset-password/:token", authController.resetUserPassword);

// Food Partner auth APIs
router.post("/food-partner/register", authController.registerFoodPartner);
router.post("/food-partner/login", authController.loginFoodPartner);
router.get("/food-partner/logout", authController.logoutFoodPartner);
router.get("/food-partner/profile", authMiddleware.authFoodPartnerMiddleware, authController.getFoodPartnerProfile);
router.post("/food-partner/forgot-password", authController.forgotFoodPartnerPassword);
router.post("/food-partner/reset-password/:token", authController.resetFoodPartnerPassword);

// Common: works for both users and food-partners
router.get("/me", authMiddleware.authAnyMiddleware, authController.getCurrentUser);

module.exports = router;
