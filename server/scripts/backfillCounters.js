const dotenv = require("dotenv");
const mongoose = require("mongoose");
const connectToDatabase = require("../connections/connection");
const Blog = require("../models/blog");
const Confession = require("../models/confession");
const SocietyUpdate = require("../models/societyUpdate");

dotenv.config();

const counterPipeline = [
  {
    $set: {
      likesCount: { $size: { $ifNull: ["$likes", []] } },
      commentsCount: { $size: { $ifNull: ["$comments", []] } },
    },
  },
];

const run = async () => {
  try {
    await connectToDatabase();

    const [blogResult, confessionResult, updateResult] = await Promise.all([
      Blog.updateMany({}, counterPipeline),
      Confession.updateMany({}, counterPipeline),
      SocietyUpdate.updateMany({}, counterPipeline),
    ]);

    console.log("Backfill complete");
    console.log(`blogs matched=${blogResult.matchedCount} modified=${blogResult.modifiedCount}`);
    console.log(
      `confessions matched=${confessionResult.matchedCount} modified=${confessionResult.modifiedCount}`
    );
    console.log(
      `societyUpdates matched=${updateResult.matchedCount} modified=${updateResult.modifiedCount}`
    );
  } catch (err) {
    console.error("Counter backfill failed", err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect().catch(() => undefined);
  }
};

run();
