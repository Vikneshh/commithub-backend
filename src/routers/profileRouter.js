const express = require("express");
const profileRouter = express.Router();
const { userAuth } = require("../middlewares/auth.js");
const { validateProfileEdit } = require("../utils/validator.js");
const bcrypt = require("bcrypt");

// Profile API
profileRouter.get("/profile/view", userAuth, async (req, res) => {
  try {
    res.send(req.user);
  } catch (err) {
    res.status(400).send("Please try again later " + err.message);
  }
});

profileRouter.patch("/profile/edit", userAuth, async (req, res) => {
  try {
    if (!validateProfileEdit) {
      throw new Error("User not allowed to change this");
    }

    const loggedInUser = req.user;
    Object.keys(req.body).forEach((key) => {
      loggedInUser[key] = req.body[key];
    });
    // Without saving ther user it doesnt get updated in the database
    await loggedInUser.save();
    res.json({
      message: `${loggedInUser.firstName} your profile edited successfully`,
      data: loggedInUser,
    });
  } catch (err) {
    res.status(400).send("Something went wrong" + err.message);
  }
});

profileRouter.patch("/profile/passwordReset", userAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;
    const isUserPassValid = await bcrypt.compare(
      req.body.password,
      loggedInUser.password,
    );
    if (!isUserPassValid) throw new Error("Invalid Credentials");

    const hashedPassword = await bcrypt.hash(req.body.newPassword, 10);
    loggedInUser.password = hashedPassword;
    await loggedInUser.save();
    res.send("Successfully changed the password");
  } catch (err) {
    res.status(400).send("Something went wrong" + err.message);
  }
});
module.exports = profileRouter;
