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
    if (!user) return res.status(401).send("Please Login");
    req.user = user;
    next();
  } catch (err) {
    // 401 so the frontend interceptor sends them to /login
    if (
      err instanceof jwt.TokenExpiredError ||
      err instanceof jwt.JsonWebTokenError
    ) {
      return res.status(401).send("Please Login");
    }
    res.status(500).send("Please try again later " + err.message);
  }
};

module.exports = {
  userAuth,
};
