const express = require("express");
const { userAuth } = require("../middlewares/auth");
const paymentRouter = express.Router();
const razorpayInstance = require("../utils/razorpay");

paymentRouter.use("/payment/create", userAuth, async (req, res) => {
  try {
    const order = await razorpayInstance.orders.create({
      amount: 80000, // 800 rupees the suffix 00 are paise.
      currency: "INR",
      receipt: "receipt#1",
      notes: {
        firstName: "Vikneshh",
        lastName: "N",
        membershipType: "gold",
      },
    });
    res.json({ order });
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
});

module.exports = paymentRouter;
