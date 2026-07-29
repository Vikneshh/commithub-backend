const express = require("express");
const { userAuth } = require("../middlewares/auth");
const paymentRouter = express.Router();
const razorpayInstance = require("../utils/razorpay");
const Payment = require("../models/payment");
const {membershipAmount}=require("../utils/constants")

paymentRouter.use("/payment/create", userAuth, async (req, res) => {
  try {
    const {membershipType}=req.body;
    const {firstName,lastName,email}=req.user;
    const order = await razorpayInstance.orders.create({
      amount: membershipAmount[membershipType], // 800 rupees the suffix 00 are paise.
      currency: "INR",
      receipt: "receipt#1",
      notes: {
        firstName,
        lastName,
        email,
        membershipType
      },
    });

    const payment = new Payment({
      userId: req.user._id,
      // paymentId:
      orderId: order.id,
      status: order.status,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      notes: order.notes,
    });

    const savedPayment=await payment.save();

    res.json({ ...savedPayment.toJSON(),keyId:process.env.RAZORPAY_API_KEY });
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
});

module.exports = paymentRouter;
