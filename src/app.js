const express = require("express");

const app = express();

const { connectDb } = require("./config/database");

const User = require("./models/user");

// Creating a new user with user schema model

app.post("/signup", (req, res) => {
  const userobject = new User({
    firstName: "Vikneshh",
    lastName: "Nagarajan",
    email: "vicky@gmail.com",
    password: "ironfist",
  });
  // The important point here to note is if you try to give other keys which are not defined in the user model it wont get saved.
  // Also if you change the order here and expect the same no it wont gets saved like this .It gets saved like how you defined that in the schema model.

  userobject.save();
  res.send("User saved successfully to the database");
});

connectDb
  .then(() => {
    console.log("Database Connected Successfully");
    app.listen(7777);
  })
  .catch((err) => {
    console.log(err, "An error occured");
  });
