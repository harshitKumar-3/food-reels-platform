const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const foodPartnerModel = require("../models/foodpartner.model");
function getCookieOptions(req) {
  const isHttps =
    process.env.NODE_ENV === "production" ||
    Boolean(req?.secure) ||
    req?.headers?.["x-forwarded-proto"] === "https";

  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

function getClearCookieOptions(req) {
  const { httpOnly, secure, sameSite } = getCookieOptions(req);
  return { httpOnly, secure, sameSite };
}

async function registerUser(req, res) {
  try {
    const { fullName, email, password } = req.body;

    const isUserAlreadyExists = await userModel.findOne({ email });
    if (isUserAlreadyExists) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await userModel.create({
      fullName,
      email,
      password: hashedPassword,
    });

    const token = jwt.sign(
      { id: user._id, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, getCookieOptions(req));

    return res.status(201).json({
      message: "User registered successfully",
      token,
      user: {
        _id: user._id,
        email: user.email,
        fullName: user.fullName,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}

async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(400).json({
        message: "Incorrect email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({
        message: "Incorrect email or password",
      });
    }

    const token = jwt.sign(
      { id: user._id, role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, getCookieOptions(req));

    res.status(200).json({
      message: "User logged in successfully",
      token,
      user: {
        _id: user._id,
        email: user.email,
        fullName: user.fullName,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}

function logoutUser(req, res) {
  res.clearCookie("token", getClearCookieOptions(req));
  res.status(200).json({
    message: "User logout successfully",
  });
}
async function registerFoodPartner(req, res) {
  try {
    const { name, email, password, phone, address, contactName } = req.body;

    const isAccountAlreadyExists = await foodPartnerModel.findOne({ email });
    if (isAccountAlreadyExists) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const foodPartner = await foodPartnerModel.create({
      name,
      email,
      password: hashedPassword,
      phone,
      address,
      contactName,
    });

    const token = jwt.sign(
      { id: foodPartner._id, role: "food-partner" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, getCookieOptions(req));

    res.status(201).json({
      message: "Food partner registered successfully",
      token,
      foodPartner: {
        _id: foodPartner._id,
        email: foodPartner.email,
        name: foodPartner.name,
        phone: foodPartner.phone,
        address: foodPartner.address,
        contactName: foodPartner.contactName,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}

async function loginFoodPartner(req, res) {
  try {
    const { email, password } = req.body;

    const foodPartner = await foodPartnerModel.findOne({ email });
    if (!foodPartner) {
      return res.status(400).json({
        message: "Incorrect email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, foodPartner.password);
    if (!isPasswordValid) {
      return res.status(400).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      { id: foodPartner._id, role: "food-partner" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie("token", token, getCookieOptions(req));

    res.status(200).json({
      message: "Food partner logged in successfully",
      token,
      foodPartner: {
        _id: foodPartner._id,
        email: foodPartner.email,
        name: foodPartner.name,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}

function logoutFoodPartner(req, res) {
  res.clearCookie("token", getClearCookieOptions(req));
  res.status(200).json({
    message: "Food Partner logged out successfully",
  });
}


async function getFoodPartnerProfile(req, res) {
  try {
    const foodPartner = req.foodPartner;

    res.status(200).json({
      message: "Food partner profile fetched successfully",
      foodPartner: {
        _id: foodPartner._id,
        name: foodPartner.name,
        contactName: foodPartner.contactName,
        phone: foodPartner.phone,
        email: foodPartner.email,
        address: foodPartner.address,
      },
    });
  } catch (error) {
    console.error("Error fetching food partner profile:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
}

async function getCurrentUser(req, res) {
  try {
    const user = req.user;

    // authAnyMiddleware sets req.user for both user and food-partner tokens.
    // For food-partners: user.fullName is undefined, user.name is the business name.
    // We need to return the role so frontend can distinguish.
    const isFoodPartner = !!req.foodPartner; // authAnyMiddleware sets this for partners

    res.status(200).json({
      message: "Current user profile fetched successfully",
      user: {
        _id: user._id,
        email: user.email,
        fullName: user.fullName || null,       // null for food-partners
        name: user.name || null,               // business name for food-partners
        role: isFoodPartner ? "food-partner" : "user",
      },
    });
  } catch (error) {
    console.error("Error fetching current user:", error);
    res.status(500).json({
      message: "Server error",
    });
  }
}

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  registerFoodPartner,
  loginFoodPartner,
  logoutFoodPartner,
  getFoodPartnerProfile,
};