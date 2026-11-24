const express = require("express");
const authRouter = express.Router();
const { validateSignUpData } = require("../utils/validator.js");
const bcrypt = require("bcrypt");
const User = require("../models/user");
// JsonWebToken to sign and verify cookies
const jwt = require("jsonwebtoken");
const { sendWelcomeEmail } = require("../utils/sendEmail.js");
const { TOKEN_LIFETIME_MS, authCookieOptions } = require("../utils/constants.js");

// Sigup/Create user
authRouter.post("/signup", async (req, res) => {
  try {
    // Validate the data
    validateSignUpData(req);
    const { firstName, lastName, password, email, gender } = req.body;

    // Encrypt the data
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save the data
    const userobject = new User({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      gender,
    });
    const data = await userobject.save();

    // Failed email delivery
    sendWelcomeEmail(data).catch((e) =>
      console.error("Welcome email failed:", e.message)
    );

    const token = await data.createJWTToken();
    res.cookie("token", token, {
      ...authCookieOptions,
      expires: new Date(Date.now() + TOKEN_LIFETIME_MS),
    });
    // the hash is on the doc we just built, so strip it out of the reply
    const safeUser = data.toObject();
    delete safeUser.password;

    res.json({ message: "User saved successfully to the database", data: safeUser });
  } catch (err) {
    // our own checks from validateSignUpData, already worded for the user
    if (err.expose) {
      return res.status(400).json({ message: err.message });
    }
    // unique index on email, so they've signed up before
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists. Try logging in." });
    }
    // anything else (mongoose validation, db hiccup...) stays in the logs, the user
    // just gets something generic
    console.error("Signup failed:", err);
    res.status(400).json({
      message: "We couldn't create your account. Please check your details and try again.",
    });
  }
});

// Login API
authRouter.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    // Finding the user. password is select:false now so ask for it explicitly
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      res.status(400).send("Invalid Credentials");
    } else {
      // Checking the user password
      const isPass = await user.compareHashPassword(password);
      if (isPass) {
        const token = await user.createJWTToken();
        res.cookie("token", token, {
          ...authCookieOptions,
          expires: new Date(Date.now() + TOKEN_LIFETIME_MS),
        });
        // we pulled the hash in on purpose above, so drop it before replying
        const safeUser = user.toObject();
        delete safeUser.password;
        res.send(safeUser);
      } else {
        res.status(400).send("Invalid Credentials");
      }
    }
  } catch (err) {
    res.status(500).send("Please try again later" + err.message);
  }
});

// Logout API
authRouter.post("/logout", async (req, res) => {
  // options must match the ones we set it with, else it wont clear
  res.clearCookie("token", authCookieOptions);
  res.send("Logged Out Successfully");
});

module.exports = authRouter;
