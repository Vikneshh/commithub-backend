const validator = require("validator");

// errors that are fine to show the user as is. the route checks for `expose`, anything
// without it gets swapped for a generic message
const userError = (message) => Object.assign(new Error(message), { expose: true });

// checks everything up front so the user gets a plain sentence back, instead of
// mongoose's "Path `email` is required" leaking out of save()
const validateSignUpData = (req) => {
  const { firstName, email, password, gender } = req.body;
  if (!firstName || firstName.trim().length < 3) {
    throw userError("Please enter a first name with at least 3 letters.");
  } else if (!email || !validator.isEmail(email)) {
    throw userError("Please enter a valid email address.");
  } else if (!["male", "female", "other"].includes(gender)) {
    throw userError("Please select your gender.");
  } else if (!password || !validator.isStrongPassword(password)) {
    throw userError(
      "Please create a strong password: at least 8 characters with an uppercase letter, a lowercase letter, a number and a symbol.",
    );
  }
};

const validateProfileEdit = (req) => {
  const allowedkeys = [
    "firstName",
    "lastName",
    "skills",
    "gender",
    "photoUrl",
    "about",
    "age",
  ];

  const isValidData = Object.keys(req.body).every((key) =>
    allowedkeys.includes(key),
  );
  return isValidData;
};

module.exports = {
  validateSignUpData,
  validateProfileEdit,
};
