const express = require("express");

const app = express();
app.get("/testpage", (req, res) => {
  res.send("GET MESSAGE");
});
app.post("/testpage", (req, res) => {
  res.send("POST MESSAGE");
});
app.put("/testpage", (req, res) => {
  res.send("PUT MESSAGE");
});
app.patch("/testpage", (req, res) => {
  res.send("PATCH MESSAGE");
});
app.delete("/testpage", (req, res) => {
  res.send("DELETE MESSAGE");
});
app.use("/testpage", (req, res) => {
  res.send("NORMAL MESSAGE");
});

// Example of getting DYNAMIC PARAMS
// Colon means dynamic
//localhost:7777/user/945/vikneshh/siva
app.get("/user/:userId/:name/:referral", (req, res) => {
  console.log(req.params);
  res.send("hey hi");
});

// Not only that you can also get the query params too
// Example of getting QUERY PARAMS
//localhost:7777/about?referral=red&name=krishna
app.get("/about", (req, res) => {
  console.log(req.query);
  res.send("This is the about page");
});

// Using Middlewares

app.use(
  "/user",
  (req, res, next) => {
    console.log("1st response");
    // res.send('RESPONSE 1 ')
    next();
  },
  (req, res,next) => {
    console.log("2nd response");
    // res.send("RESPONSE 2 ");
    next()
  },
  [(req, res,next) => {
    console.log("3rd response");
    res.send("RESPONSE 3 ");
    next()
  },
  (req, res,next) => {
    console.log("4th response");
    // res.send("RESPONSE 4 ");
  }],
);

app.listen(7777);
