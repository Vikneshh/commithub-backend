const express = require("express");
const { userAuth } = require("../middlewares/auth");
const ConnectionRequest = require("../models/connectionRequest");
const User = require("../models/user");
const userRouter = express.Router();

// Received Request
userRouter.get("/user/requests/received", userAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const connection = await ConnectionRequest.find({
      toUserId: loggedInUser._id,
      status: "interested",
    }).populate("fromUserId", "firstName lastName photoUrl gender");
    res.json({ message: "Requests of yours", connection });
  } catch (err) {
    res.status(400).send("Request Failed.Please try later. " + err.message);
  }
});

// User Connections
userRouter.get("/user/connections", userAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const connections = await ConnectionRequest.find({
      $or: [
        // If either of the user contains this loggedInUser id ,status as accepted then populate it
        { fromUserId: loggedInUser._id, status: "accepted" },
        { toUserId: loggedInUser._id, status: "accepted" },
      ],
    })
      .populate("fromUserId", "firstName lastName photoUrl gender")
      .populate("toUserId", "firstName lastName photoUrl gender");

    //   We dont know the connection id of loggedInUser id is fromUser or toUser so we populate two of them here.

    //   This below check is to only show the toUser if the loggedInUser is fromUser and vice versa,bcoz there is no pointing in showing the loggedInUser name here right.
    const data = connections.map((row) => {
      if (loggedInUser._id.toString() === row.fromUserId._id.toString()) {
        return row.toUserId;
      }
      return row.fromUserId;
    });

    res.json(data);
  } catch (err) {
    res.status(400).send("Request Failed.Please try later. " + err.message);
  }
});

// User Feed
userRouter.get("/feed", userAuth, async (req, res) => {
  try {
    const loggedInUser = req.user;

    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 50); //Set max to 50 or else if user request million records your DB will fail.

    const skip = (page - 1) * limit; // Suppose page 5 means skip from 4*10 =40 and start from 41 and limit 10 stops at 50

    const existingConnections = await ConnectionRequest.find({
      $or: [{ fromUserId: loggedInUser._id }, { toUserId: loggedInUser._id }],
    }).select("fromUserId toUserId");
    // Selects only the specific things we mention here

    // To get rid of duplicate Id
    const notInFeed = new Set();

    existingConnections.forEach((connection) => {
      notInFeed.add(connection.fromUserId.toString()); //Converting to String because it is an ObjectId
      notInFeed.add(connection.toUserId.toString());
    });

    const showUsersInFeed = await User.find({
      // Excluding user itself and Array of ids extracted from connections
      $and: [
        { _id: { $ne: loggedInUser._id } },
        { _id: { $nin: Array.from(notInFeed) } }, //Here, Array.from converts set to array
      ],
    })
      .select("firstName lastName photoUrl gender")
      .skip(skip) //Chained skip and limit to fetch only required details
      .limit(limit);

    res.json({ message: "Got the feed", data: showUsersInFeed });
  } catch (err) {
    res.status(400).send("Request Failed.Please try later. " + err.message);
  }
});

module.exports = userRouter;
