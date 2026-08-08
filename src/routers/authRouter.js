const express = require("express");
const authRouter = express.Router();
const { validateSignUpData } = require("../utils/validator.js");
const bcrypt = require("bcrypt");
const User = require("../models/user");
// JsonWebToken to sign and verify cookies
const jwt = require("jsonwebtoken");
const { sendWelcomeEmail } = require("../utils/sendEmail.js");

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
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    // the hash is on the doc we just built, so strip it out of the reply
    const safeUser = data.toObject();
    delete safeUser.password;

    res.json({ message: "User saved successfully to the database", data: safeUser });
  } catch (err) {
    res
      .status(400)
      .send("Unable to save the user to the database " + err.message);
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
          expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          // Have set the cookie expiration for 7 days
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
  res.cookie("token", null, {
    expires: new Date(Date.now()),
  });
  res.send("Logged Out Successfully");
});

module.exports = authRouter;
