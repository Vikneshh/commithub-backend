const express = require("express");
const requestRouter = express.Router();
const { userAuth } = require("../middlewares/auth.js");

// Send Connection Request
requestRouter.post("/sendConnectionRequest", userAuth, async (req, res) => {
  res.send("Sent the Connection Request");
});
module.exports = requestRouter;
