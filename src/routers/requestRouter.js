const express = require("express");
const requestRouter = express.Router();
const { userAuth } = require("../middlewares/auth.js");
const ConnectionRequest = require("../models/connectionRequest.js");
const User = require("../models/user.js");

// Send Connection Request
requestRouter.post("/sendConnectionRequest", userAuth, async (req, res) => {
  try {
    const { fromUserId, toUserId, status } = req.body;

    const requestSender = await User.findById(fromUserId);
    const requestReceiver = await User.findById(toUserId);

    const request = new ConnectionRequest({ fromUserId, toUserId, status });

    await request.save();
    res.json({
      message: `${requestSender.firstName} sent ${status} to ${requestReceiver.firstName}`,
    });
  } catch (err) {
    res.status(400).send("Request Failed.Please try later. " + err.message);
  }
});
module.exports = requestRouter;
