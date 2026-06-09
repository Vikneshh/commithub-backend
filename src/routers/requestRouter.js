const express = require("express");
const requestRouter = express.Router();
const { userAuth } = require("../middlewares/auth.js");
const ConnectionRequest = require("../models/connectionRequest.js");
const User = require("../models/user.js");

// Send Connection Request
requestRouter.post(
  "/request/send/:status/:toUserId",
  userAuth,
  async (req, res) => {
    try {
      const { status, toUserId } = req.params;
      const { fromUserId } = req.body;
      const allowedStatus = ["interested", "ignored"];
      if (!allowedStatus.includes(status)) {
        throw new Error("This status is not allowed");
      }
      if (!(await User.findById(fromUserId))) {
        throw new Error("The User does not exist");
      }

      const existingConnection = await ConnectionRequest.findOne({
        $or: [
          { fromUserId, toUserId },
          { fromUserId: toUserId, toUserId: fromUserId },
        ],
      });
      if (existingConnection) {
        throw new Error("Already connected to the person");
      }
      const request = new ConnectionRequest({
        fromUserId: req.body.fromUserId,
        toUserId,
        status,
      });
      const requestSender = await User.findById(fromUserId);
      const requestReceiver = await User.findById(toUserId);

      await request.save();
      res.json({
        message: `${requestSender.firstName} sent ${status} to ${requestReceiver.firstName}`,
      });
    } catch (err) {
      res.status(400).send("Request Failed.Please try later. " + err.message);
    }
  },
);
module.exports = requestRouter;
