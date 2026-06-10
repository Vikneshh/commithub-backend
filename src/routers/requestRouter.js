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
      const fromUserId = req.user._id;
      const allowedStatus = ["interested", "ignored"];
      if (!allowedStatus.includes(status)) {
        throw new Error("This status is not allowed");
      }
      const toUser = await User.findById(toUserId);
      if (!toUser) {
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
        fromUserId,
        toUserId,
        status,
      });

      await request.save();
      res.json({
        message: `${req.user.firstName} sent ${status} to ${toUser.firstName}`,
      });
    } catch (err) {
      res.status(400).send("Request Failed.Please try later. " + err.message);
    }
  },
);
module.exports = requestRouter;
