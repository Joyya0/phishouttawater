// Seed script: npm run seed (from this folder). Clears the tables and loads demo data.
// Demo login for the README: username "demo", password "demo1234".
require('dotenv').config();
const db = require('./db');

db.clearAll();

const users = [
  { id: 'user-demo', username: 'demo', password: 'demo1234' },
  { id: 'user-alex', username: 'alex', password: 'alex1234' },
  { id: 'user-sam', username: 'sam', password: 'sam12345' },
];

const U = 'urgent_language';
const P = 'personal_info_request';
const L = 'suspicious_link';

// [user, riskLevel, score, indicators, note, daysAgo]
const scans = [
  ['demo', 'High', 11, [U, P, L], 'Fake bank security alert', 1],
  ['demo', 'High', 8, [U, L], 'Package delivery scam', 2],
  ['demo', 'Medium', 4, [U, P], 'Account verification request', 3],
  ['demo', 'Medium', 3, [L], 'Shortened link in newsletter', 4],
  ['demo', 'Low', 0, [], 'Lunch plans from a coworker', 5],
  ['demo', 'Low', 1, [U], 'Class reminder', 6],
  ['demo', 'High', 7, [U, P, L], 'Prize winner email', 8],
  ['demo', 'Medium', 5, [U, P], 'Unexpected password reset', 9],
  ['demo', 'Low', 0, [], 'Campus event invite', 11],
  ['demo', 'Medium', 3, [L], 'Survey link from unknown sender', 13],
  ['alex', 'High', 9, [U, P, L], 'Fake payroll update', 1],
  ['alex', 'Low', 0, [], 'Group project meeting', 2],
  ['alex', 'Medium', 4, [U, P], 'Request to confirm SSN', 4],
  ['alex', 'High', 6, [U, L], 'Streaming account suspended', 5],
  ['alex', 'Low', 2, [U, U], 'Order shipped notice', 7],
  ['alex', 'Medium', 3, [L], 'Free gift card link', 9],
  ['alex', 'Low', 0, [], 'Scholarship newsletter', 12],
  ['alex', 'High', 10, [U, P, L], 'Tax refund claim', 14],
  ['sam', 'Medium', 5, [U, P], 'Bank asks to verify card number', 2],
  ['sam', 'Low', 0, [], 'Roommate rent reminder', 3],
  ['sam', 'High', 8, [U, L], 'Parcel fee payment link', 6],
  ['sam', 'Low', 1, [U], 'Library due date', 8],
  ['sam', 'Medium', 3, [L], 'Job offer with shortened link', 10],
  ['sam', 'High', 7, [P, L, U], 'Crypto wallet verification', 15],
];

const idByName = {};
for (const u of users) {
  db.createUser(u.username, u.password, u.id);
  idByName[u.username] = u.id;
}

scans.forEach(([name, riskLevel, score, indicators, note, daysAgo], i) => {
  const createdAt = new Date(Date.now() - daysAgo * 86400000 - i * 60000).toISOString();
  db.createScan(
    { userId: idByName[name], riskLevel, score, indicators: [...new Set(indicators)], note },
    `scan-${String(i + 1).padStart(3, '0')}`,
    createdAt
  );
});

console.log(`Seeded ${users.length} users and ${scans.length} scans.`);
