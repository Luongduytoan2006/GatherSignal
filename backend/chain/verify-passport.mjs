import { readFile } from 'node:fs/promises';
import { readPassport, verifyPassport } from './passport.mjs';

const proof = process.argv[2] ? JSON.parse(await readFile(process.argv[2], 'utf8')) : readPassport();
await verifyPassport(proof);
console.log('PASS: simulated SAS workshop credential signed by', proof.issuer);
console.log('Recipient:', proof.recipient, '| Rank:', proof.rank, '| Contribution:', proof.contribution);
