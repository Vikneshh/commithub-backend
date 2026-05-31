const validator = require("validator");

const validateSignUpData = (req) => {
  const { firstName, lastName, email, password, gender } = req.body;
  if (firstName?.length < 3) {
    throw new Error("Gimme a valid name bro");
  }
  else if (password && !validator.isStrongPassword(password)) {
    throw new Error("Gimme a strong password");
  }
};

module.exports = {
  validateSignUpData,
};
