const membershipAmount={
    "gold":89900,
    "silver":49900
}

// the only fields we hand out when showing a user to somebody else.
// keep this in sync with whatever UserCard needs on the frontend.
const USER_SAFE_DATA = "firstName lastName photoUrl age gender about";

module.exports={membershipAmount,USER_SAFE_DATA}
