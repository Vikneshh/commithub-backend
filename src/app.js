require("dotenv").config();

const express = require("express");
const app = express();
const { connectDb } = require("./config/database");
app.use(express.json());

// Cookie Parser to parse the cookies
const cookieParser = require("cookie-parser");
app.use(cookieParser());

const authRouter = require("./routers/authRouter");
const profileRouter = require("./routers/profileRouter");
const requestRouter = require("./routers/requestRouter");
const userRouter = require("./routers/userRouter");

app.use("/", authRouter);
app.use("/", profileRouter);
app.use("/", requestRouter);
app.use("/", userRouter);

connectDb()
  .then(() => {
    console.log("Database Connected Successfully");
    app.listen(7777);
  })
  .catch((err) => {
    console.log(err, "An error occured");
  });
