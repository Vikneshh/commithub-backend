require("dotenv").config();

const express = require("express");
const app = express();

const { connectDb } = require("./config/database");

const User = require("./models/user");

app.use(express.json());
const { validateSignUpData } = require("./utils/validator.js");
const bcrypt = require("bcrypt");

// Cookie Parser to parse the cookies
const cookieParser = require("cookie-parser");
app.use(cookieParser());

// JsonWebToken to sign and verify cookies
const jwt = require("jsonwebtoken");
// Create user
app.post("/signup", async (req, res) => {
  try {
    // Validate the data
    validateSignUpData(req);
    const { firstName, lastName, password, email, gender } = req.body;

    // Encrypt the data
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save the data
    const userobject = new User({
      firstName,
      lastName,
      email,
      password: hashedPassword,
      gender,
    });
    const savedUser = await userobject.save();
    res.send("User saved successfully to the database");
  } catch (err) {
    res
      .status(400)
      .send("Unable to save the user to the database " + err.message);
  }
});

// Login API
app.post("/login", async (req, res) => {
  try {
    const { email: emailId, password } = req.body;
    // Finding the user
    const user = await User.findOne({ email: emailId });

    if (!user) {
      res.send("Invalid Credentials");
    } else {
      // Checking the user password
      const isPass = await bcrypt.compare(password, user.password);
      if (isPass) {
        const token = jwt.sign({ _id: user._id }, "MyNameIsVikneshh");
        res.cookie("token", token);
        res.send("Logged In Successfully");
      } else {
        res.send("Invalid Credentials");
      }
    }
  } catch (err) {
    res.status(500).send("Please try again later" + err.message);
  }
});

// Profile API
app.get("/profile", async (req, res) => {
  try {
    const cookies = req.cookies;
    // Extracting the tokens
    const { token } = cookies;
    if (!token) throw new Error("Invalid Tokens");
    // Verfiying token
    const decoded = jwt.verify(token, "MyNameIsVikneshh");
    const { _id: id } = decoded;
    // Finding the user by id
    const user = await User.findById(id);
    if (!user) throw new Error("User Not Found");
    res.send("The logged in user is " + user);
  } catch (err) {
    res.status(400).send("Please try again later " + err.message);
  }
});

connectDb()
  .then(() => {
    console.log("Database Connected Successfully");
    app.listen(7777);
  })
  .catch((err) => {
    console.log(err, "An error occured");
  });
