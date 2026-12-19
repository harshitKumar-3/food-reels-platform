const nodemailer = require("nodemailer");

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";
const BREVO_TIMEOUT_MS = 15000;

const PLACEHOLDER_PASS_VALUES = new Set([
  "your_smtp_password_or_key",
  "your_brevo_smtp_key_here",
]);

const PLACEHOLDER_API_KEY_VALUES = new Set([
  "your_brevo_api_key_here",
]);

function getSenderConfig() {
  const fromEmail = typeof process.env.EMAIL_FROM === "string" ? process.env.EMAIL_FROM.trim() : "";
  const fromName =
    typeof process.env.EMAIL_FROM_NAME === "string" && process.env.EMAIL_FROM_NAME.trim()
      ? process.env.EMAIL_FROM_NAME.trim()
      : "FoodFeed";

  if (!fromEmail) {
    throw new Error("Missing or invalid email configuration: EMAIL_FROM");
  }

  return { fromEmail, fromName };
}

function getBrevoApiKey() {
  const raw = typeof process.env.BREVO_API_KEY === "string" ? process.env.BREVO_API_KEY.trim() : "";
  if (!raw) return null;
  if (PLACEHOLDER_API_KEY_VALUES.has(raw)) {
    throw new Error("Email service is not configured: replace the BREVO_API_KEY placeholder");
  }
  return raw;
}

function getSmtpConfig() {
  const host = typeof process.env.SMTP_HOST === "string" ? process.env.SMTP_HOST.trim() : "";
  const rawPort = typeof process.env.SMTP_PORT === "string" ? process.env.SMTP_PORT.trim() : "587";
  const port = Number(rawPort);
  const user = typeof process.env.SMTP_USER === "string" ? process.env.SMTP_USER.trim() : "";
  const pass = typeof process.env.SMTP_PASS === "string" ? process.env.SMTP_PASS.trim() : "";
  const { fromEmail, fromName } = getSenderConfig();

  const missing = [];
  if (!host) missing.push("SMTP_HOST");
  if (!rawPort || !Number.isInteger(port) || port < 1 || port > 65535) missing.push("SMTP_PORT");
  if (!user) missing.push("SMTP_USER");
  if (!pass) missing.push("SMTP_PASS");

  if (missing.length > 0) {
    throw new Error(`Missing or invalid email configuration: ${missing.join(", ")}`);
  }

  return {
    host,
    port,
    secure: port === 465,
    user,
    pass,
    fromEmail,
    fromName,
  };
}

function assertRealSmtpPass(pass) {
  if (PLACEHOLDER_PASS_VALUES.has(pass)) {
    throw new Error("Email service is not configured: replace the SMTP_PASS placeholder in Backend/.env");
  }
}

function createTransporter() {
  const { host, port, secure, user, pass } = getSmtpConfig();

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass,
    },
  });
}

async function verifyEmailTransporter() {
  const config = getSmtpConfig();
  assertRealSmtpPass(config.pass);

  const transporter = createTransporter();
  try {
    await transporter.verify();
    return true;
  } catch (error) {
    console.error("Email transporter verification failed:", error?.code || "SMTP_VERIFY_ERROR");
    throw new Error("Unable to verify SMTP email transporter");
  }
}

async function sendViaBrevoApi({ apiKey, to, subject, text, html }) {
  if (typeof fetch !== "function") {
    const err = new Error("Built-in fetch is not available in this Node.js runtime");
    err.code = "FETCH_UNAVAILABLE";
    throw err;
  }

  const { fromEmail, fromName } = getSenderConfig();
  const hasHtml = typeof html === "string" && html.trim().length > 0;
  const hasText = typeof text === "string" && text.trim().length > 0;

  const payload = {
    sender: {
      name: fromName,
      email: fromEmail,
    },
    to: [{ email: to }],
    subject,
    ...(hasHtml ? { htmlContent: html } : hasText ? { textContent: text } : {}),
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), BREVO_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(BREVO_API_URL, {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (error) {
    const safeCode = error?.name === "AbortError" ? "BREVO_TIMEOUT" : (error?.code || "BREVO_NETWORK_ERROR");
    console.error("Brevo API request error:", safeCode);
    const wrapped = new Error("Failed to send email via Brevo API");
    wrapped.code = safeCode;
    throw wrapped;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    let brevoCode = null;
    try {
      const errBody = await response.json();
      if (typeof errBody?.code === "string") {
        brevoCode = errBody.code;
      }
    } catch {
      // Ignore non-JSON error bodies
    }
    const safeCode = `BREVO_HTTP_${response.status}`;
    console.error("Brevo API email request failed:", safeCode, brevoCode || "UNKNOWN");
    const wrapped = new Error("Failed to send email via Brevo API");
    wrapped.code = safeCode;
    throw wrapped;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return {
    messageId: data?.messageId || null,
    accepted: [to],
  };
}

async function sendViaSmtp({ to, subject, text, html }) {
  const config = getSmtpConfig();
  assertRealSmtpPass(config.pass);

  const transporter = createTransporter();
  const formattedFrom = `"${config.fromName.replace(/"/g, "")}" <${config.fromEmail}>`;

  try {
    const info = await transporter.sendMail({
      from: formattedFrom,
      to,
      subject,
      text,
      html,
    });

    return {
      messageId: info.messageId,
      accepted: info.accepted,
    };
  } catch (error) {
    const safeCode = error?.code || "SMTP_SEND_ERROR";
    console.error("Failed to send email:", safeCode);
    const wrapped = new Error("Failed to send email via SMTP");
    wrapped.code = safeCode;
    throw wrapped;
  }
}

async function sendEmail({ to, subject, text, html }) {
  if (!to || typeof to !== "string" || !to.trim()) {
    throw new Error("Recipient email address is required");
  }
  if (!subject || typeof subject !== "string" || !subject.trim()) {
    throw new Error("Email subject is required");
  }
  const hasHtml = typeof html === "string" && html.trim().length > 0;
  const hasText = typeof text === "string" && text.trim().length > 0;
  if (!hasText && !hasHtml) {
    throw new Error("Email content (text or html) is required");
  }

  const emailParams = {
    to: to.trim(),
    subject: subject.trim(),
    text,
    html,
  };

  const brevoApiKey = getBrevoApiKey();
  if (brevoApiKey) {
    return sendViaBrevoApi({ apiKey: brevoApiKey, ...emailParams });
  }

  return sendViaSmtp(emailParams);
}

module.exports = {
  createTransporter,
  verifyEmailTransporter,
  sendEmail,
};
