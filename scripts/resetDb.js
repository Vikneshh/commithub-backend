// backs up every collection to backups/<timestamp>/ as json, then empties them.
//
//   node scripts/resetDb.js --yes
//
// the backup has password hashes and payment records in it, so backups/ is gitignored.
// to put things back, mongoimport --jsonArray each file into the matching collection.
require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const { connectDb } = require("../src/config/database");

const main = async () => {
  // this wipes the live db, so make whoever runs it say so
  if (process.argv[2] !== "--yes") {
    console.log("This deletes everything in the database. Run again with --yes to go ahead.");
    return;
  }

  await connectDb();
  try {
    const db = mongoose.connection.db;
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const dir = path.join(__dirname, "..", "backups", stamp);
    fs.mkdirSync(dir, { recursive: true });

    const collections = await db.listCollections().toArray();

    // back everything up first, and only start deleting once every file is written
    for (const { name } of collections) {
      const docs = await db.collection(name).find().toArray();
      fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(docs, null, 2));
      console.log(`Backed up ${docs.length} from ${name}`);
    }

    for (const { name } of collections) {
      const { deletedCount } = await db.collection(name).deleteMany({});
      console.log(`Deleted ${deletedCount} from ${name}`);
    }

    console.log(`Backup is in ${dir}`);
  } finally {
    await mongoose.disconnect();
  }
};

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
