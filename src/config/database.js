const mongoose=require("mongoose");

const connectDb=mongoose.connect("mongodb+srv://namaste-nodejs:cKi2C56dh1NwQ5x5@namaste-node.jgjnh1n.mongodb.net/devTinder");

module.exports={connectDb}