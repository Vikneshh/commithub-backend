require("dotenv").config();

const express = require("express");
const app = express();

const { connectDb } = require("./config/database");

const User = require("./models/user");

// Express cant read req.body directly because it cant read jsons without a special function as below.

app.use(express.json());

// Creating a new user with user schema model

app.post("/signup", async (req, res) => {
  // Dynamically inserting data from postman
  const userobject = new User(req.body);

  try {
    const savedUser = await userobject.save();
    res.send("User saved successfully to the database");
  } catch (err) {
    res
      .status(400)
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
