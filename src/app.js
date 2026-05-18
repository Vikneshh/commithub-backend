const express= require("express");

const app=express();

app.use("/skfn",(req,res)=>{
    res.send("hrllo")
})
app.use("/red",(req,res)=>{
    res.send("red")
})
app.use("/",(req,res)=>{
    res.send("show the homepage")
})
app.use("/",(req,res)=>{
    res.send("show the nakku")
})


app.listen(7777)