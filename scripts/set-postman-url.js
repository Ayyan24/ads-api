import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const inputUrl = process.argv[2];

if (!inputUrl || !/^https?:\/\/.+/i.test(inputUrl)) {
  console.error('Usage: npm run postman:url -- https://your-api-url.onrender.com');
  process.exit(1);
}

const cleanUrl = inputUrl.replace(/\/+$/, '');
if (/localhost|127\.0\.0\.1/i.test(cleanUrl)) {
  console.error('Pass your deployed public URL instead of localhost.');
  process.exit(1);
}

const collectionPath = path.resolve(
  __dirname,
  '../postman/Classified-Ads-API.postman_collection.json'
);

const collection = JSON.parse(fs.readFileSync(collectionPath, 'utf-8'));

const baseVar = collection.variable?.find((v) => v.key === 'baseUrl');
if (baseVar) {
  baseVar.value = cleanUrl;
} else {
  collection.variable = [...(collection.variable || []), { key: 'baseUrl', value: cleanUrl, type: 'string' }];
}

fs.writeFileSync(collectionPath, JSON.stringify(collection, null, 2) + '\n', 'utf-8');
console.log(`Updated baseUrl -> ${cleanUrl}`);
