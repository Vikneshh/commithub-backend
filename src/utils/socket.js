const socket = require("socket.io");
const crypto = require("crypto");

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
    socket.on("sendMessage", ({ firstName, userId, toUserId, text }) => {
      // two params are from frontend
      const privateRoom = getSecretRoomId(userId, toUserId);
      io.to(privateRoom).emit("messageReceived", { firstName, text });
    });
    socket.on("disconnect", () => {});
  });
}

module.exports = initializeSocket;
