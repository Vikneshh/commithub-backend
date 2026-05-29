require("dotenv").config();

const express = require("express");
const app = express();

const { connectDb } = require("./config/database");

const User = require("./models/user");

app.use(express.json());


// Updating a user in Feed API
app.get("/feed",async (req,res)=>{
  try{
    const emailId=req.body.id
    // Just add the email you wanna check in the postman request and thats it.
    const users=await User.findByIdAndUpdate(emailId,{firstName:"ravi",lastName:"kumar"},{returnDocument:"after"})
    if(users.length<1|| !users) res.send("No users found")
    else res.send("Users Found");
    console.log(users);
  }
  catch(err){
    res.status(400).send("Try again later")
  }
})

connectDb()
  .then(() => {
    console.log("Database Connected Successfully");
    app.listen(7777);
  })
  .catch((err) => {
    console.log(err, "An error occured");
  });
