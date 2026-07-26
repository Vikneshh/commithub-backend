const jwt = require("jsonwebtoken");
const User = require("../models/user");
const userAuth = async (req, res, next) => {
  try {
    const cookies = req.cookies;
    // Extracting the tokens
    const { token } = cookies;
    if (!token) {
      return res.status(401).send("Please Login")
    }
    // Verfiying token
    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    const { _id: id } = decoded;
    // Finding the user by id
    const user = await User.findById(id);
    if (!user) throw new Error("User Not Found");
    req.user = user;
    next();
  } catch (err) {
    res.status(400).send("Please try again later " + err.message);
  }
};

module.exports = {
  userAuth,
};
