const socket = require("socket.io");
const crypto = require("crypto");
const cookie = require("cookie");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { Chat } = require("../models/chat");
const ConnectionRequest = require("../models/connectionRequest");
const User = require("../models/user");

const MAX_MESSAGE_LENGTH = 1000;

const getSecretRoomId = (userId, toUserId) => {
  return crypto
    .createHash("sha256")
    .update([userId, toUserId].sort().join("_"))
    .digest("hex");
};

// only people who accepted each others request are allowed to chat
const areConnected = async (userId, toUserId) => {
  const connection = await ConnectionRequest.findOne({
    status: "accepted",
    $or: [
      { fromUserId: userId, toUserId: toUserId },
      { fromUserId: toUserId, toUserId: userId },
    ],
  });
  return Boolean(connection);
};

function initializeSocket(server) {
  const io = socket(server, {
    cors: {
      origin: "http://localhost:5173",
      credentials: true, // needed so the browser sends the cookie along
    },
  });

  // Same idea as the userAuth middleware but for sockets. We read the token
  // from the handshake cookie so we never have to trust a userId from the client.
  io.use(async (socket, next) => {
    try {
      const { token } = cookie.parse(socket.handshake.headers.cookie || "");
      if (!token) return next(new Error("Please Login"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

      // pull the name from the db too, that way the name on a message
      // is the real one and not whatever the client felt like sending
      const user = await User.findById(decoded._id).select("firstName lastName");
      if (!user) return next(new Error("User Not Found"));

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (err) {
      next(new Error("Please Login"));
    }
  });

  io.on("connection", (socket) => {
    // Handle Events
    socket.on("joinChat", async ({ toUserId }) => {
      try {
        if (!mongoose.isValidObjectId(toUserId)) return;
        if (!(await areConnected(socket.userId, toUserId))) return;

        const privateRoom = getSecretRoomId(socket.userId, toUserId);
        socket.join(privateRoom);
      } catch (err) {
        console.error(err);
      }
    });

    socket.on("sendMessage", async ({ toUserId, text }) => {
      try {
        // the sender is whoever the cookie says it is, not whatever was sent up
        const userId = socket.userId;

        if (!mongoose.isValidObjectId(toUserId)) return;

        // could be an object or array coming off the wire, so check the type first
        if (typeof text !== "string") return;

        const cleanText = text.trim();
        if (!cleanText || cleanText.length > MAX_MESSAGE_LENGTH) return;

        if (!(await areConnected(userId, toUserId))) return;

        const privateRoom = getSecretRoomId(userId, toUserId);

        // Save  messages to DB
        // if chat exists pull that and if not create one.

        let chat = await Chat.findOne({
          participants: { $all: [userId, toUserId] },
        });

        if (!chat) {
          chat = new Chat({
            participants: [userId, toUserId],
            messages: [],
          });
        }

        chat.messages.push({
          senderId: userId,
          text: cleanText,
        });

        await chat.save();

        // grab the message we just saved, it has the createdAt on it
        const savedMessage = chat.messages[chat.messages.length - 1];

        io.to(privateRoom).emit("messageReceived", {
          firstName: socket.user.firstName,
          lastName: socket.user.lastName,
          text: cleanText,
          createdAt: savedMessage.createdAt,
        });
      } catch (err) {
        console.error(err);
      }
    });
    socket.on("disconnect", () => {});
  });
}

module.exports = initializeSocket;
