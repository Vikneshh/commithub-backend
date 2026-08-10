# CommitHub — Backend

REST API and websocket server for CommitHub, a developer matchmaking app: devs
browse a feed, send connection requests, and once both sides accept they can chat
in real time. The React client lives in
[CommitHub Frontend](https://github.com/Vikneshh/commithub-frontend).

## Features

- **Cookie based auth** — signup / login / logout with bcrypt hashed passwords and a JWT in an `httpOnly`, `sameSite=lax` cookie (`secure` in production). Cookie and token both expire after 1 day, and an expired token answers `401` so the client logs you out cleanly.
- **Profiles** — view, edit, and password reset. The password hash is `select: false` so it never leaves the database by accident.
- **Connection requests** — send `interested` / `ignored`, review as `accepted` / `rejected`, with duplicate and self-request guards.
- **Feed** — paginated list of users excluding yourself and anyone you've already interacted with; `limit` is capped at 50.
- **Real-time chat** — Socket.IO with cookie authenticated handshakes and per-pair private rooms derived from a SHA-256 hash of the two user ids.
- **Online presence** — a userId → socket-set map, so extra tabs don't flap your status; presence is only broadcast to accepted connections.
- **Premium memberships** — Razorpay orders for Silver / Gold, with a signature-verified webhook that flips `isPremium` only on `payment.captured`.
- **Transactional email** — Nodemailer for welcome, new connection request, and request accepted mails. Failures are logged, never blocking the request.

## Tech stack

Node.js · Express 5 · MongoDB + Mongoose 9 · Socket.IO 4 · JWT · bcrypt ·
validator · Razorpay · Nodemailer

## Getting started

Requires Node.js 20+ and a MongoDB connection string (Atlas or local).

```bash
git clone <this-repo>
cd "CommitHub Backend"
npm install
cp .env.example .env   # then fill it in, see below
npm run dev            # nodemon
```

The server listens on **port 7777** and only after the database connects. CORS and
the socket handshake are whitelisted to `http://localhost:5173`, the Vite dev
origin — change both in [src/app.js](src/app.js) and
[src/utils/socket.js](src/utils/socket.js) when you deploy.

### Environment variables

| Key | What it's for |
| --- | --- |
| `DB__CONNECTION__STRING` | MongoDB URI (note the double underscores) |
| `JWT_SECRET_KEY` | Secret used to sign auth tokens |
| `EMAIL_USER` / `EMAIL_PASS` | Nodemailer sender credentials (an app password, not your login) |
| `RAZORPAY_API_KEY` / `RAZORPAY_SECRET_KEY` | Razorpay API credentials |
| `RAZORPAY_WEBHOOK_SECRET` | Secret used to verify webhook signatures |

Never commit the real `.env`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start with nodemon (auto restart) |
| `npm start` | Start with plain node |

## API

All routes are mounted at the root. Everything marked 🔒 needs the auth cookie.

### Auth

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/signup` | Create a user, set the cookie, send the welcome email |
| `POST` | `/login` | Log in, set the cookie |
| `POST` | `/logout` | Clear the cookie |

### Profile 🔒

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/profile/view` | The logged in user |
| `PATCH` | `/profile/edit` | Update allowed fields only |
| `PATCH` | `/profile/passwordReset` | Change password, current one required |

### Connections 🔒

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/request/send/:status/:toUserId` | `status` ∈ `interested`, `ignored` |
| `POST` | `/request/review/:status/:requestId` | `status` ∈ `accepted`, `rejected` |
| `GET` | `/user/requests/received` | Pending requests sent to you |
| `GET` | `/user/connections` | Your accepted connections |
| `GET` | `/feed?page=1&limit=10` | Devs you haven't interacted with |

### Chat 🔒

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/chat/:toUserId` | Chat history; `403` if you aren't connected |

### Payments

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/payment/create` 🔒 | Create a Razorpay order (Silver ₹499 / Gold ₹899) |
| `GET` | `/payment/verify` 🔒 | Current membership status |
| `POST` | `/payment/webhook` | Razorpay callback, signature verified |

## Socket events

Auth happens in a handshake middleware that reads the `token` cookie, so the
client never gets to claim a user id.

**Client → server**

| Event | Payload | Notes |
| --- | --- | --- |
| `joinChat` | `{ toUserId }` | Joins the private room; ignored unless you're connected |
| `leaveChat` | `{ toUserId }` | Leaves it, so old chats stop leaking messages in |
| `sendMessage` | `{ toUserId, text }` | Validated and trimmed, max 1000 chars, persisted then broadcast |

**Server → client**

| Event | Payload |
| --- | --- |
| `messageReceived` | `{ firstName, lastName, text, createdAt }` |
| `onlineUsers` | `[userId]` — which of your connections are online right now |
| `userOnline` / `userOffline` | `{ userId }` |

## Data models

- **User** — name, email, bcrypt password (`select: false`), age, gender, photoUrl, skills, about, `isPremium`, `membershipType`. Instance methods `createJWTToken()` and `compareHashPassword()`.
- **ConnectionRequest** — `fromUserId`, `toUserId`, `status` enum, compound index on the pair, pre-save hook rejecting self-requests.
- **Chat** — `participants[]` plus embedded `messages[]` (`senderId`, `text`, timestamps).
- **Payment** — `userId`, `orderId`, `paymentId`, `status`, `amount`, `currency`, `receipt`, `notes`.

## Project structure

```
src/
├── app.js                  express setup, CORS, routers, socket + db bootstrap
├── config/database.js      mongoose connection
├── middlewares/auth.js     userAuth — verifies the JWT cookie
├── models/                 user, connectionRequest, chat, payment
├── routers/                auth, profile, request, user, chat, payment
└── utils/
    ├── socket.js           Socket.IO: auth, rooms, chat, presence
    ├── validator.js        signup + profile edit validation
    ├── sendEmail.js        nodemailer templates
    ├── razorpay.js         razorpay client
    └── constants.js        membership prices, USER_SAFE_DATA projection
```

## Notes

- `src/app.js` pins DNS to `1.1.1.1` / `8.8.8.8` up front — a workaround for local
  MongoDB Atlas SRV lookups failing on some networks.
- `USER_SAFE_DATA` in `src/utils/constants.js` is the only projection used when
  returning someone else's profile; keep it in sync with what the frontend's
  `UserCard` needs.
