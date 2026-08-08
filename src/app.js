// Did this two lines to overcome a error.Refer to "Login Page in React" chat in CHATGPT
const dns = require("node:dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);

require("dotenv").config();
const express = require("express");
const app = express();
const { connectDb } = require("./config/database");
app.use(express.json());

// Installing CORS to bypass origin errors

const cors = require("cors");
// Whitelisting the origin address of FrontEnd
app.use(cors({ origin: "http://localhost:5173", credentials: true }));

// Cookie Parser to parse the cookies
const cookieParser = require("cookie-parser");
app.use(cookieParser());

const http = require("http"); //socket

const authRouter = require("./routers/authRouter");
const profileRouter = require("./routers/profileRouter");
const requestRouter = require("./routers/requestRouter");
const userRouter = require("./routers/userRouter");
const paymentRouter = require("./routers/paymentRouter");
const initializeSocket = require("./utils/socket"); //socket
const { chatRouter } = require("./routers/chat");

app.use("/", authRouter);
app.use("/", profileRouter);
app.use("/", requestRouter);
app.use("/", userRouter);
app.use("/", paymentRouter);
app.use("/", chatRouter);

const server = http.createServer(app); //socket
initializeSocket(server); //socket

connectDb()
  .then(() => {
    console.log("Database Connected Successfully");
    server.listen(7777);  //changed from app to server for socket
  })
  .catch((err) => {
    console.log(err, "An error occured");
  });
