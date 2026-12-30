// npm run add-repo -w server -- owner/name
// Prints the token to use in that repository's workflow. Running it again replaces the token.
import { randomBytes } from 'node:crypto';
import { hashToken } from './app.js';
import { db } from './db.js';

const name = process.argv[2];
if (!name) {
  console.error('Usage: npm run add-repo -w server -- owner/name');
  process.exit(1);
}

const token = randomBytes(24).toString('base64url');
const tokenHash = hashToken(token);
await db.repo.upsert({ where: { name }, create: { name, tokenHash }, update: { tokenHash } });
await db.$disconnect();
console.log(token);
