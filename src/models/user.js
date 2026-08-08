const mongoose = require("mongoose");

const validator = require("validator");

const jwt = require("jsonwebtoken");

const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      minLength: 3,
    },
    lastName: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      validate(value) {
        if (!validator.isEmail(value)) {
          throw new Error("Please enter a valid email address");
        }
      },
    },
    password: {
      type: String,
      validate(value) {
        if (!validator.isStrongPassword(value)) {
          throw new Error("Please enter a Strong password");
        }
      },
      required: true,
      // never comes back from a query unless we ask for it with select("+password"),
      // that way the hash cant accidentally get sent to the browser
      select: false,
    },
    age: {
      type: Number,
      min: 18,
      max: 90,
    },
    gender: {
      type: String,
      trim: true,
      lowercase: true,
      required: true,
      // validate(value){
      //   if(!["male","female","others"].includes(value)){
      //     throw err("Not valid gender"+err.message)
      //   }
      // }

      // You can use both these methods

      enum: ["male", "female", "other"],
    },
    isPremium: {
      type: Boolean,
      default: false,
    },
    membershipType: {
      type: String,
    },
    photoUrl: {
      type: String,
      default:
        "https://static01.nyt.com/images/2023/05/30/well/30WELL-ART-BRAIN/30WELL-ART-BRAIN-superJumbo.jpg?quality=75&auto=webp",
      validate(value) {
        if (!validator.isURL(value)) {
          throw new Error("Please enter a valid Photo URL");
        }
      },
    },
    skills: {
      type: [String],
      set: (arr) => arr.map((s) => s.toLowerCase()),
    },
    about: {
      type: String,
      maxLength: 250,
      default: "",
    },
  },
  { timestamps: true },
);

// Timestamps true option will create timestamps at the time of creating the user and also keeps track of the updations as well.

// Always use these methods as a normal function never us this as arrow function becuase this keyword doesnt work as expected in arrow function.
userSchema.methods.createJWTToken = async function () {
  const user = this;
  const token = await jwt.sign({ _id: user._id }, process.env.JWT_SECRET_KEY, {
    expiresIn: "1D",
    // Token expiration of a day
  });
  return token;
};

userSchema.methods.compareHashPassword = async function (passwordByUser) {
  const user = this;
  const isPass = await bcrypt.compare(passwordByUser, user.password);
  return isPass;
};
const User = mongoose.model("User", userSchema);

// The User is a model/collection so we capitalize the variable name to differentiate from the others.

module.exports = User;
