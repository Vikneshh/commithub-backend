const socket = require("socket.io");
const crypto = require("crypto");
const { Chat } = require("../models/chat");

const getSecretRoomId = (userId, toUserId) => {
  return crypto
    .createHash("sha256")
    .update([userId, toUserId].sort().join("_"))
    .digest("hex");
};

function initializeSocket(server) {
  const io = socket(server, {
    cors: {
      origin: "http://localhost:5173",
    },
  });
  io.on("connection", (socket) => {
    // Handle Events
    socket.on("joinChat", ({ firstName, userId, toUserId }) => {
      // two params are from frontend
      const privateRoom = getSecretRoomId(userId, toUserId);
      socket.join(privateRoom);
    });
    socket.on("sendMessage", async ({ firstName, userId, toUserId, text }) => {
      try {
        // two params are from frontend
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
          text,
        });

        await chat.save();
        io.to(privateRoom).emit("messageReceived", { firstName, text });
      } catch (err) {
        console.error(err);
      }
    });
    socket.on("disconnect", () => {});
  });
}

module.exports = initializeSocket;
