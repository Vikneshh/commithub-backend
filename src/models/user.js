const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required:true,
    trim:true,
    minLength:3 
  },
  lastName: {
    type: String,
    trim:true
  },
  email: {
    type: String,
    required:true,
    unique:true,
    trim:true,
    lowercase:true
  },
  password: {
    type: String,
  },
  age: {
    type: Number,
    min:18,
    max:90,
  },
  gender: {
    type: String,
    trim:true,
    lowercase:true,
    required:true,
    // validate(value){
    //   if(!["male","female","others"].includes(value)){
    //     throw err("Not valid gender"+err.message)
    //   }
    // }

    // You can use both these methods

    enum:["male","female","other"]
  },
  photoUrl:{
    type:String,
    default:"https://static01.nyt.com/images/2023/05/30/well/30WELL-ART-BRAIN/30WELL-ART-BRAIN-superJumbo.jpg?quality=75&auto=webp"
  },
  skills:{
    type:[String],
    set: arr => arr.map(s => s.toLowerCase()),
  }
},{timestamps:true});

// Timestamps true option will create timestamps at the time of creating the user and also keeps track of the updations as well.

const User = mongoose.model("User", userSchema);

// The User is a model/collection so we capitalize the variable name to differentiate from the others.

module.exports = User;
