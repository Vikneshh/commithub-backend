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

// Notify a user they received a new connection request
const sendConnectionRequestEmail = async (toUser, fromUser) => {
  return sendEmail({
    to: toUser.email,
    subject: `${fromUser.firstName} is interested in connecting with you on CommitHub`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
        <h2>Hi ${toUser.firstName}, you have a new connection request! 🔔</h2>
        <p><strong>${fromUser.firstName} ${fromUser.lastName || ""}</strong> is interested in connecting with you.</p>
        <p>Log in to CommitHub to accept or ignore the request.</p>
        <br/>
        <p>Happy committing,<br/>The CommitHub Team</p>
      </div>
    `,
  });
};

// Notify the original sender that their request was accepted
const sendRequestAcceptedEmail = async (toUser, byUser) => {
  return sendEmail({
    to: toUser.email,
    subject: `${byUser.firstName} accepted your connection request on CommitHub 🎉`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
        <h2>Great news, ${toUser.firstName}! ✅</h2>
        <p><strong>${byUser.firstName} ${byUser.lastName || ""}</strong> accepted your connection request.</p>
        <p>You're now connected. Log in to CommitHub to start collaborating.</p>
        <br/>
        <p>Happy committing,<br/>The CommitHub Team</p>
      </div>
    `,
  });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendConnectionRequestEmail,
  sendRequestAcceptedEmail,
};
