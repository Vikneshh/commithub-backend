const mongoose = require("mongoose");

const connectionRequest = new mongoose.Schema(
  {
    fromUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:"User", //Referencing to the User Collection
      required: true,
    },
    toUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref:"User", //Referencing to the User Collection
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ["interested", "ignored", "accepted", "rejected",],
        message: `{VALUE} is not allowed`,
      },
    },
  },
  { timestamps: true },
);

// Compound Indexing

connectionRequest.index({
  fromUserId: 1,
  toUserId: 1,
});

connectionRequest.pre("save", async function () {
  const connectionRequest = this;
  if (connectionRequest.fromUserId.equals(connectionRequest.toUserId)) {
    throw new Error("You cant send request to yourself");
  }
});

const ConnectionRequest = mongoose.model(
  "ConnectionRequest",
  connectionRequest,
);

// The User is a model/collection so we capitalize the variable name to differentiate from the others.

module.exports = ConnectionRequest;
