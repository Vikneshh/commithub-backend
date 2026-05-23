const express = require("express");

const app = express();

app.use("/getAdmin", (req, res) => {
  throw new Error("There is an error"); //Creating a fake error
  res.send("Got Admin");
});

app.use("/", (err,req, res, next) => {
  res.status(500).send("Please contact our support team");
  console.log("Handled the error gracefully");
});

app.listen(7777);
