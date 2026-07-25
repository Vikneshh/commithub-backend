const express = require("express");
const requestRouter = express.Router();
const { userAuth } = require("../middlewares/auth.js");
const ConnectionRequest = require("../models/connectionRequest.js");
const User = require("../models/user.js");
const {
  sendConnectionRequestEmail,
  sendRequestAcceptedEmail,
} = require("../utils/sendEmail.js");

// Send/Ignore Connection Request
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

      // email the recipient only for "interested" request
      if (status === "interested") {
        sendConnectionRequestEmail(toUser, req.user).catch((e) =>
          console.error("Connection request email failed:", e.message)
        );
      }

      res.json({
        message: `${req.user.firstName} sent ${status} to ${toUser.firstName}`,
      });
    } catch (err) {
      res.status(400).send("Request Failed.Please try later. " + err.message);
    }
  },
);

// Accept/Reject Connection Request
requestRouter.post(
  "/request/review/:status/:requestId",
  userAuth,
  async (req, res) => {
    try {
      const { status, requestId } = req.params;
      const loggedInUser = req.user;
      const allowedStatus = ["accepted", "rejected"];
      if (!allowedStatus.includes(status)) {
        throw new Error("This status is not allowed");
      }
      const connection = await ConnectionRequest.findOne({
        _id: requestId,
        toUserId: loggedInUser._id,
        status: "interested",
      });
      if (!connection) {
        throw new Error("Cant find the Connection");
      }

      connection.status = status;
      await connection.save();

      // email the original sender when their request is accepted
      if (status === "accepted") {
        const fromUser = await User.findById(connection.fromUserId);
        if (fromUser) {
          sendRequestAcceptedEmail(fromUser, loggedInUser).catch((e) =>
            console.error("Request accepted email failed:", e.message)
          );
        }
      }

      res.json({
        message: `Connection Request ${status}`,
        connection,
      });
    } catch (err) {
      res.status(400).send("Request Failed.Please try later. " + err.message);
    }
  },
);

module.exports = requestRouter;
