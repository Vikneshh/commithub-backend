require("dotenv").config();

const express = require("express");
const app = express();

const { connectDb } = require("./config/database");

const User = require("./models/user");

app.use(express.json());

// Create user
app.post("/signup", async (req, res) => {
  const userobject = new User(req.body);
  try {
    const savedUser = await userobject.save();
    res.send("User saved successfully to the database");
  } catch (err) {
    res.status(400)
      .send("Unable to save the user to the database", err.message);
  }
});

// Update user
app.patch("/signup", async (req, res) => {
  try {
    const savedUser = await User.findByIdAndUpdate(req.body.email,{firstName:req.body.firstName});
    res.send("User updated successfully to the database");
  } catch (err) {
    res.status(400)
      .send("Unable to save the user to the database", err.message);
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
