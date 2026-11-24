// fills the db with 50 made up indian developers, wired up with connections and premium.
//
//   node scripts/seedUsers.js           adds the 50 seeded users
//   node scripts/seedUsers.js --clean   removes every seeded user, plus their requests and chats
//
// faces: AI generated headshots listed in scripts/faces.json, sitting in the frontend's
// public/seed-faces folder (prompts for them are in scripts/FACE-PROMPTS.md). each face
// carries its gender and age, so a user always gets a face that matches both.
//
// every seeded account has an email on SEED_DOMAIN, that's how --clean finds them
// without ever touching a real user. they all share SEED_PASSWORD so you can log in as one.
require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const { connectDb } = require("../src/config/database");
const User = require("../src/models/user");
const ConnectionRequest = require("../src/models/connectionRequest");
const { Chat } = require("../src/models/chat");
const faces = require("./faces.json");

const SEED_DOMAIN = "seed.commithub.test";
// lives in .env and not here, the repo is on github and this unlocks every seeded account
const SEED_PASSWORD = process.env.SEED_PASSWORD;
const FACES_DIR =
  process.env.SEED_FACES_DIR ||
  path.join(__dirname, "..", "..", "CommitHub Frontend", "commithub-frontend", "public", "seed-faces");
const IMAGE_EXTS = [".jpg", ".jpeg", ".png", ".webp"];

// all 3+ letters, the schema has minLength 3 on firstName
const maleNames = [
  "Aarav", "Arjun", "Vihaan", "Aditya", "Rohan", "Karthik", "Siddharth", "Rahul",
  "Pranav", "Nikhil", "Varun", "Harsh", "Abhishek", "Akash", "Manoj", "Suresh",
  "Vignesh", "Arvind", "Kiran", "Dhruv", "Ishaan", "Yash", "Tejas", "Sanjay",
  "Naveen", "Ravi", "Gautam", "Rajat", "Ankit", "Mohit", "Deepak", "Harpreet",
];
const femaleNames = [
  "Ananya", "Priya", "Diya", "Kavya", "Sneha", "Meera", "Aishwarya", "Pooja",
  "Nandini", "Ishita", "Riya", "Shruti", "Divya", "Lakshmi", "Neha", "Swathi",
  "Harini", "Tanvi", "Aditi", "Keerthana", "Shreya", "Anjali", "Bhavana", "Nithya",
  "Sanjana", "Pallavi", "Revathi", "Megha", "Kritika", "Simran", "Gayathri", "Ayesha",
];
const lastNames = [
  "Sharma", "Iyer", "Reddy", "Nair", "Patel", "Gupta", "Menon", "Rao", "Singh",
  "Krishnan", "Mukherjee", "Banerjee", "Joshi", "Kulkarni", "Deshpande", "Pillai",
  "Chatterjee", "Verma", "Agarwal", "Subramanian", "Shetty", "Naidu", "Bhat",
  "Mehta", "Kapoor", "Das", "Ghosh", "Venkatesh", "Ramanathan", "Chopra", "Shah",
];
const cities = [
  "Bengaluru", "Chennai", "Hyderabad", "Pune", "Mumbai", "Delhi", "Gurugram",
  "Noida", "Kochi", "Coimbatore", "Kolkata", "Ahmedabad", "Jaipur", "Indore",
];

// a role and the skills that usually come with it, so nobody ends up a "Flutter dev" who only knows Kafka
const roles = [
  { title: "Frontend dev", skills: ["react", "typescript", "next.js", "tailwind", "redux", "vite"] },
  { title: "Backend dev", skills: ["node.js", "express", "mongodb", "postgres", "redis", "docker"] },
  { title: "Full stack dev", skills: ["react", "node.js", "mongodb", "typescript", "aws", "graphql"] },
  { title: "Java developer", skills: ["java", "spring boot", "kafka", "mysql", "microservices"] },
  { title: "Android dev", skills: ["kotlin", "jetpack compose", "android", "firebase"] },
  { title: "Flutter dev", skills: ["flutter", "dart", "firebase", "riverpod"] },
  { title: "ML engineer", skills: ["python", "pytorch", "pandas", "scikit-learn", "llms"] },
  { title: "Data engineer", skills: ["python", "spark", "airflow", "sql", "bigquery"] },
  { title: "DevOps engineer", skills: ["kubernetes", "terraform", "aws", "docker", "ci/cd"] },
  { title: "Go developer", skills: ["go", "grpc", "postgres", "kubernetes"] },
  { title: "SDET", skills: ["playwright", "selenium", "java", "cypress"] },
];
const lookingFor = [
  "Looking for someone to build a side project with on weekends.",
  "Hunting for a co-founder for a dev tools idea.",
  "Want to contribute to open source, happy to pair.",
  "Prepping for interviews, would love a DSA buddy.",
  "Open to mentoring juniors, ping me.",
  "Trying to ship a SaaS before the end of the year, need a partner.",
  "Up for hackathons, always short of a teammate.",
  "Just here to meet devs who like what they build.",
];
const hobbies = [
  "Filter coffee addict.",
  "Weekend trekker.",
  "Plays cricket every Sunday.",
  "Mechanical keyboard collector.",
  "Learning Carnatic music, badly.",
  "Will talk about F1 for hours.",
  "Reads sci-fi on the metro.",
  "Amateur street photographer.",
  "Biryani over everything.",
  "",
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

// experience that makes sense for the age on the face, nobody 23 with 10 years in
const experienceFor = (age) => {
  const years = Math.max(0, Math.min(age - 22, randInt(age - 26, age - 22)));
  if (years === 0) return "Fresher";
  return `${years} yr${years > 1 ? "s" : ""} exp`;
};

// finds the actual file for each face, whatever extension it was saved with, and stops
// the whole run if any are missing instead of seeding people with broken photos
const resolveFaces = () => {
  const missing = [];
  const resolved = faces.map((face) => {
    const ext = IMAGE_EXTS.find((e) => fs.existsSync(path.join(FACES_DIR, face.file + e)));
    if (!ext) missing.push(face.file);
    // site relative, the browser loads it from whichever host the frontend is on
    return { ...face, photoUrl: `/seed-faces/${face.file}${ext}` };
  });

  if (missing.length) {
    throw new Error(
      `${missing.length} of ${faces.length} faces are missing from ${FACES_DIR}:\n  ${missing.join(", ")}\n` +
        "Generate them with the prompts in scripts/FACE-PROMPTS.md first.",
    );
  }
  return resolved;
};

const buildUsers = (resolvedFaces, hashedPassword) => {
  // no repeated first names within a gender, and no repeated full names at all
  const firstNames = { male: shuffle(maleNames), female: shuffle(femaleNames) };
  const usedEmails = new Set();

  return resolvedFaces.map((face) => {
    const firstName = firstNames[face.gender].pop();
    let lastName = pick(lastNames);
    let email = `${firstName}.${lastName}@${SEED_DOMAIN}`.toLowerCase();
    while (usedEmails.has(email)) {
      lastName = pick(lastNames);
      email = `${firstName}.${lastName}@${SEED_DOMAIN}`.toLowerCase();
    }
    usedEmails.add(email);

    const role = pick(roles);
    const about = [
      `${role.title} from ${pick(cities)}, ${experienceFor(face.age)}.`,
      pick(lookingFor),
      pick(hobbies),
    ]
      .filter(Boolean)
      .join(" ");

    return {
      firstName,
      lastName,
      email,
      password: hashedPassword,
      age: face.age,
      gender: face.gender,
      photoUrl: face.photoUrl,
      skills: shuffle(role.skills).slice(0, randInt(2, 4)),
      about: about.slice(0, 250),
    };
  });
};

// exactly half premium, split evenly between gold and silver
const assignMemberships = (users) => {
  const order = shuffle(users.map((_, i) => i));
  const goldCount = Math.round(users.length * 0.25);
  const silverCount = Math.round(users.length * 0.5) - goldCount;

  order.forEach((idx, rank) => {
    const type = rank < goldCount ? "gold" : rank < goldCount + silverCount ? "silver" : null;
    users[idx].isPremium = Boolean(type);
    if (type) users[idx].membershipType = type;
  });
  return { gold: goldCount, silver: silverCount };
};

// 3-6 accepted connections each, plus a couple of pending "interested" requests so the
// requests page has something in it. one request per pair, either direction, same as the
// real send route enforces. whoever isn't linked to you stays in your feed
const buildRequests = (ids) => {
  const pairKey = (a, b) => [a, b].sort().join(":");
  const taken = new Set();
  const accepted = new Map(ids.map((id) => [id, 0]));
  const requests = [];

  const tryAdd = (from, to, status) => {
    if (from === to || taken.has(pairKey(from, to))) return false;
    taken.add(pairKey(from, to));
    requests.push({ fromUserId: from, toUserId: to, status });
    return true;
  };

  for (const id of ids) {
    const target = randInt(3, 6);
    for (const other of shuffle(ids)) {
      if (accepted.get(id) >= target) break;
      // don't pile connections onto someone who already has plenty
      if (accepted.get(other) >= 6) continue;
      if (tryAdd(id, other, "accepted")) {
        accepted.set(id, accepted.get(id) + 1);
        accepted.set(other, accepted.get(other) + 1);
      }
    }
  }

  for (const id of ids) {
    let incoming = 0;
    for (const other of shuffle(ids)) {
      if (incoming >= 2) break;
      if (tryAdd(other, id, "interested")) incoming++;
    }
  }

  return requests;
};

const seed = async () => {
  const resolvedFaces = resolveFaces();

  const already = await User.countDocuments({ email: { $regex: `@${SEED_DOMAIN}$` } });
  if (already) {
    throw new Error(`There are already ${already} seeded users. Run with --clean first.`);
  }

  const hashedPassword = await bcrypt.hash(SEED_PASSWORD, 10);
  const users = buildUsers(resolvedFaces, hashedPassword);
  const tiers = assignMemberships(users);
  const created = await User.create(users);

  const ids = created.map((u) => u._id.toString());
  const requests = await ConnectionRequest.create(buildRequests(ids));
  const acceptedCount = requests.filter((r) => r.status === "accepted").length;

  console.log(`Added ${created.length} users: ${tiers.gold} gold, ${tiers.silver} silver, ${created.length - tiers.gold - tiers.silver} free.`);
  console.log(`Added ${acceptedCount} connections and ${requests.length - acceptedCount} pending requests.`);
  console.log(`Log in as any of them with password ${SEED_PASSWORD}, e.g. ${created[0].email}`);
};

const clean = async () => {
  const seeded = await User.find({ email: { $regex: `@${SEED_DOMAIN}$` } }).select("_id");
  const ids = seeded.map((u) => u._id);

  const requests = await ConnectionRequest.deleteMany({
    $or: [{ fromUserId: { $in: ids } }, { toUserId: { $in: ids } }],
  });
  const chats = await Chat.deleteMany({ participants: { $in: ids } });
  const users = await User.deleteMany({ _id: { $in: ids } });

  console.log(
    `Removed ${users.deletedCount} seeded users, ${requests.deletedCount} requests, ${chats.deletedCount} chats.`,
  );
};

const main = async () => {
  const arg = process.argv[2];
  if (arg && arg !== "--clean") throw new Error(`Unknown option: ${arg}`);

  // check the faces before connecting, no point opening a db connection just to bail
  if (!arg) {
    if (!SEED_PASSWORD) throw new Error("Set SEED_PASSWORD in .env first.");
    resolveFaces();
  }

  await connectDb();
  try {
    if (arg === "--clean") await clean();
    else await seed();
  } finally {
    await mongoose.disconnect();
  }
};

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
