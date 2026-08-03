const express = require("express");
const { userAuth } = require("../middlewares/auth");
const paymentRouter = express.Router();
const razorpayInstance = require("../utils/razorpay");
const Payment = require("../models/payment");
const User = require("../models/user");
const { membershipAmount } = require("../utils/constants");
const {
  validateWebhookSignature,
} = require("razorpay/dist/utils/razorpay-utils");

paymentRouter.post("/payment/create", userAuth, async (req, res) => {
  try {
    // Prevent premium users from creating another order
    if (req.user.isPremium) {
      return res.status(400).json({
        msg: "You already have an active membership.",
      });
    }
    const { membershipType } = req.body;
    const { firstName, lastName, email } = req.user;
    const order = await razorpayInstance.orders.create({
      amount: membershipAmount[membershipType], // 800 rupees the suffix 00 are paise.
      currency: "INR",
      receipt: "receipt#1",
      notes: {
        firstName,
        lastName,
        email,
        membershipType,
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

    const savedPayment = await payment.save();

    res.json({ ...savedPayment.toJSON(), keyId: process.env.RAZORPAY_API_KEY });
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
});

paymentRouter.post("/payment/webhook", async (req, res) => {
  try {
    const webhookSignature = req.get("X-Razorpay-Signature");
    const isWebhookValid = validateWebhookSignature(
      JSON.stringify(req.body),
      webhookSignature,
      process.env.RAZORPAY_WEBHOOK_SECRET,
    );

    if (!isWebhookValid) {
      return res.status(400).json({ msg: "Webhook signature is invalid" });
    }
    // if webhook valid do the following
    // Update payment status in DB
    const paymentDetails = req.body.payload.payment.entity;
    const payment = await Payment.findOne({ orderId: paymentDetails.order_id });

    if (!payment) {
      // Unknown order, nothing to update. Return 200 so razorpay stops retrying.
      return res.status(200).json({ msg: "Payment not found for this order" });
    }

    payment.status = paymentDetails.status;
    await payment.save();

    // Only a captured payment makes the user premium. payment.failed and payment.authorized hit this same endpoint.
    if (req.body.event === "payment.captured") {
      const user = await User.findOne({ _id: payment.userId });

      if (!user) {
        return res.status(200).json({ msg: "User not found for this payment" });
      }

      user.isPremium = true;
      user.membershipType = payment.notes.membershipType;
      await user.save();
    }

    // Return success message to the polling or else the razorpay will keep polling your API non stop.
    return res.status(200).json({ msg: "Webhook received successfully" });
  } catch (err) {
    return res.status(500).json({ msg: err.message });
  }
});

paymentRouter.get("/payment/verify", userAuth, async (req, res) => {
  const user = req.user;

  if (user.isPremium) {
    return res.json({ isPremium: true, membershipType: user.membershipType });
  } else {
    return res.json({ isPremium: false, membershipType: null });
  }
});

module.exports = paymentRouter;
