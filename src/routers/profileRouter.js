const express = require("express");
const profileRouter = express.Router();
const { userAuth } = require("../middlewares/auth.js");

// Profile API
profileRouter.get("/profile", userAuth, async (req, res) => {
  try {
    res.send(req.user);
  } catch (err) {
    res.status(400).send("Please try again later " + err.message);
  }
});
module.exports = profileRouter;
