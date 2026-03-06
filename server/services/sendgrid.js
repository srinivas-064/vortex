const sgMail = require("@sendgrid/mail");
const ejs = require("ejs");
const path = require("path");

const getApiKey = () => (process.env.SENDGRID_API_KEY || "").trim();
const getFromEmail = () => (process.env.SENDGRID_FROM_EMAIL || "").trim();

const renderTemplate = (name, data) => {
  const templatePath = path.join(__dirname, "..", "views", "emails", `${name}.ejs`);
  return ejs.renderFile(templatePath, data);
};

const sendOtpEmail = async ({ to, otp, expiresMinutes = 5 }) => {
  const apiKey = getApiKey();
  const fromEmail = getFromEmail();
  if (!apiKey) throw new Error("SENDGRID_API_KEY is not set");
  if (!fromEmail) throw new Error("SENDGRID_FROM_EMAIL is not set");
  sgMail.setApiKey(apiKey);

  const html = await renderTemplate("otp", { otp, expiresMinutes });
  const text = `Your OTP is ${otp}. It expires in ${expiresMinutes} minutes.`;

  return sgMail.send({
    to,
    from: fromEmail,
    subject: "Your Chat Web OTP",
    text,
    html,
  });
};

module.exports = { sendOtpEmail };
