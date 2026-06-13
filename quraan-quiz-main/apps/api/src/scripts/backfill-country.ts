/**
 * One-off backfill: populate `country` for existing users who have a phone
 * but no country. Uses libphonenumber-js to extract the ISO 3166-1 alpha-2
 * country code from the E.164 phone number.
 *
 * Run inside the API container:
 *   node -r tsconfig-paths/register dist/scripts/backfill-country.js
 *
 * Or via ts-node (dev):
 *   ts-node -r tsconfig-paths/register src/scripts/backfill-country.ts
 */

import mongoose from 'mongoose';
import { parsePhoneNumber } from 'libphonenumber-js/min';

async function run() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI env var is required');

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  const collection = mongoose.connection.collection('users');

  // Only target users that have a phone but no country yet
  const cursor = collection.find({
    phone: { $type: 'string', $ne: null },
    $or: [{ country: null }, { country: { $exists: false } }],
  });

  let updated = 0;
  let skipped = 0;

  for await (const user of cursor) {
    const phone = user.phone as string;
    try {
      const parsed = parsePhoneNumber(phone);
      const country = parsed?.country ?? null;
      if (country) {
        await collection.updateOne({ _id: user._id }, { $set: { country } });
        updated++;
        console.log(`  ✓ ${user.name} (${phone}) → ${country}`);
      } else {
        skipped++;
        console.log(`  - ${user.name} (${phone}) → unparseable, skipped`);
      }
    } catch {
      skipped++;
      console.log(`  - ${user.name} (${phone}) → parse error, skipped`);
    }
  }

  console.log(`\nDone: ${updated} updated, ${skipped} skipped`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
