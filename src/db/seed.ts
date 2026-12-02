import "reflect-metadata";
import { connectDB } from "../config/sequelize";
import { User } from "../models/User";

async function seed() {
  await connectDB();

  const users = await User.bulkCreate(
    [
      { id: "11111111-1111-1111-1111-111111111111", username: "alice", email: "alice@example.com" },
      { id: "22222222-2222-2222-2222-222222222222", username: "bob", email: "bob@example.com" },
      { id: "33333333-3333-3333-3333-333333333333", username: "carol", email: "carol@example.com" },
    ],
    { ignoreDuplicates: true }
  );

  console.log("Seeded users:");
  users.forEach((u) => console.log(` - ${u.username}: ${u.id}`));
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
