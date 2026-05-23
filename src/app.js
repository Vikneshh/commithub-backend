const express = require("express");

const app = express();

// Auths
const {adminAuth,userAuth}=require("./middlewares/auth")

//Admin Auth

app.use("/admin",adminAuth)

app.use("/admin/name",(req,res)=>{
  res.send('Display adminname')
})
app.use("/admin/role",(req,res)=>{
  res.send('Display adminrole')
})

// User Auth
app.use("/user/login",(req,res)=>{ //Login page dont need auth
  res.send('Users login page')
}) 

app.use("/user",userAuth)

app.use("/user/name",(req,res)=>{
  res.send('Display username')
})


app.listen(7777);
