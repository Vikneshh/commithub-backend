const nodemailer = require("nodemailer");

// reusable transporter using gmail and the app password
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// parties details
const sendEmail = async ({ to, subject, html }) => {
  return transporter.sendMail({
    from: `"CommitHub" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
};

// Welcome message for signup users
const sendWelcomeEmail = async (user) => {
  return sendEmail({
    to: user.email,
    subject: "Welcome to CommitHub! 🎉",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
        <h2>Hey ${user.firstName}, welcome to CommitHub! 👋</h2>
        <p>Your account has been created successfully.</p>
        <p>Start connecting with fellow developers and build something great.</p>
        <br/>
        <p>Happy committing,<br/>The CommitHub Team</p>
      </div>
    `,
  });
};

module.exports = { sendEmail, sendWelcomeEmail };
