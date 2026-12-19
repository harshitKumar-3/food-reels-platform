const crypto = require("crypto");
const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const foodPartnerModel = require("../models/foodpartner.model");
const { sendEmail } = require("../services/email.service");

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const GENERIC_FORGOT_PASSWORD_MESSAGE =
  "If an account exists with this email, a password reset link has been sent.";

function isValidEmailFormat(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getClientBaseUrl() {
  const raw = typeof process.env.CLIENT_URL === "string" ? process.env.CLIENT_URL : "";
  const firstUrl = raw.split(",").map((u) => u.trim()).find(Boolean);
  return (firstUrl || "http://localhost:5173").replace(/\/+$/, "");
}

function hashResetToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildResetEmailContent({ recipientName, accountLabel, resetUrl }) {
  const safeName = escapeHtml(recipientName || "there");
  const safeRole = escapeHtml(accountLabel);
  const safeUrl = escapeHtml(resetUrl);

  const subject = `FoodFeed ${accountLabel} Password Reset`;
  const text = [
    `Hi ${recipientName || "there"},`,
    "",
    `We received a request to reset the password for your FoodFeed ${accountLabel} account.`,
    "",
    `Reset your password using the link below (valid for 15 minutes):`,
    resetUrl,
    "",
    "Security notice: If you did not request a password reset, please ignore this email. Your password will remain unchanged.",
    "",
    "— FoodFeed Team",
  ].join("\n");

  const html = `
    <div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #0f172a; color: #f1f5f9; border-radius: 10px; border: 1px solid #334155;">
      <h2 style="margin: 0 0 12px; color: #f1f5f9; font-size: 20px;">FoodFeed Password Reset</h2>
      <p style="margin: 0 0 12px; color: #cbd5e1; line-height: 1.5;">Hi ${safeName},</p>
      <p style="margin: 0 0 18px; color: #cbd5e1; line-height: 1.5;">
        We received a request to reset the password for your FoodFeed <strong>${safeRole}</strong> account.
      </p>
      <p style="margin: 0 0 22px;">
        <a href="${safeUrl}" style="display: inline-block; padding: 12px 20px; background: #3b82f6; color: #ffffff; text-decoration: none; font-weight: 600; border-radius: 6px;">
          Reset Password
        </a>
      </p>
      <p style="margin: 0 0 12px; color: #94a3b8; font-size: 13px; line-height: 1.5;">
        This link will expire in <strong>15 minutes</strong> and can only be used once. If the button does not work, copy and paste this URL into your browser:
      </p>
      <p style="margin: 0 0 18px; word-break: break-all; font-size: 12px; color: #60a5fa;">${safeUrl}</p>
      <hr style="border: none; border-top: 1px solid #334155; margin: 18px 0;" />
      <p style="margin: 0; color: #94a3b8; font-size: 12px; line-height: 1.5;">
        <strong>Security notice:</strong> If you did not request this password reset, you can safely ignore this email. Your account password will not be changed.
      </p>
    </div>
  `.trim();

  return { subject, text, html };
}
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

async function handleForgotPassword(Model, accountType, req, res) {
  try {
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    if (!rawEmail || !isValidEmailFormat(rawEmail)) {
      return res.status(400).json({
        message: "Please provide a valid email address",
      });
    }

    const escapedEmail = rawEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const account = await Model.findOne({
      email: new RegExp(`^${escapedEmail}$`, "i"),
    });

    if (!account) {
      return res.status(200).json({
        message: GENERIC_FORGOT_PASSWORD_MESSAGE,
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    account.resetPasswordToken = hashResetToken(rawToken);
    account.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await account.save();

    const resetUrl = `${getClientBaseUrl()}/reset-password/${accountType}/${rawToken}`;
    const accountLabel = accountType === "food-partner" ? "Food Partner" : "Customer";
    const recipientName = account.fullName || account.contactName || account.name;
    const emailContent = buildResetEmailContent({
      recipientName,
      accountLabel,
      resetUrl,
    });

    try {
      await sendEmail({
        to: account.email,
        ...emailContent,
      });
    } catch (error) {
      console.error("Forgot password email delivery failed:", error?.code || "EMAIL_SEND_FAILED");
      account.resetPasswordToken = null;
      account.resetPasswordExpires = null;
      await account.save();

      return res.status(200).json({
        message: GENERIC_FORGOT_PASSWORD_MESSAGE,
      });
    }

    return res.status(200).json({
      message: GENERIC_FORGOT_PASSWORD_MESSAGE,
    });
  } catch {
    console.error("Error processing forgot password request");
    return res.status(500).json({ message: "Server error" });
  }
}

async function handleResetPassword(Model, req, res) {
  try {
    const rawToken = typeof req.params?.token === "string" ? req.params.token.trim() : "";
    if (!rawToken || !/^[a-f0-9]{64}$/i.test(rawToken)) {
      return res.status(400).json({
        message: "Invalid or expired password reset token",
      });
    }

    const newPassword = typeof req.body?.password === "string" ? req.body.password.trim() : "";
    if (!newPassword) {
      return res.status(400).json({
        message: "Password is required",
      });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    if (req.body?.confirmPassword !== undefined) {
      const confirmPassword =
        typeof req.body.confirmPassword === "string" ? req.body.confirmPassword.trim() : "";
      if (confirmPassword !== newPassword) {
        return res.status(400).json({
          message: "Passwords do not match",
        });
      }
    }

    const hashedToken = hashResetToken(rawToken);
    const existingAccount = await Model.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!existingAccount) {
      return res.status(400).json({
        message: "Invalid or expired password reset token",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    const updatedAccount = await Model.findOneAndUpdate(
      {
        _id: existingAccount._id,
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: new Date() },
      },
      {
        $set: {
          password: hashedPassword,
          resetPasswordToken: null,
          resetPasswordExpires: null,
        },
      },
      { new: true }
    );

    if (!updatedAccount) {
      return res.status(400).json({
        message: "Invalid or expired password reset token",
      });
    }

    return res.status(200).json({
      message: "Password reset successful. You can now sign in with your new password.",
    });
  } catch {
    console.error("Error processing password reset");
    return res.status(500).json({ message: "Server error" });
  }
}

const forgotUserPassword = (req, res) =>
  handleForgotPassword(userModel, "user", req, res);

const resetUserPassword = (req, res) =>
  handleResetPassword(userModel, req, res);

const forgotFoodPartnerPassword = (req, res) =>
  handleForgotPassword(foodPartnerModel, "food-partner", req, res);

const resetFoodPartnerPassword = (req, res) =>
  handleResetPassword(foodPartnerModel, req, res);

module.exports = {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  registerFoodPartner,
  loginFoodPartner,
  logoutFoodPartner,
  getFoodPartnerProfile,
  forgotUserPassword,
  resetUserPassword,
  forgotFoodPartnerPassword,
  resetFoodPartnerPassword,
};