const membershipAmount = {
  gold: 89900, //this is in paise .00
  silver: 49900,
};

// these arethe only fields we hand out when showing a user to somebody else.
// in sync with whatever UserCard needs on the frontend.
const USER_SAFE_DATA = "firstName lastName photoUrl age gender about";

// same as the token expiry in createJWTToken
const TOKEN_LIFETIME_MS = 24 * 60 * 60 * 1000;

// httpOnly so scripts cant read the token. secure only in prod, http would drop it.
const authCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};

module.exports = {
  membershipAmount,
  USER_SAFE_DATA,
  TOKEN_LIFETIME_MS,
  authCookieOptions,
};
