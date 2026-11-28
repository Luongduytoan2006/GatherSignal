import { readFile } from 'node:fs/promises';
import { address, createKeyPairSignerFromBytes, pipe, createTransactionMessage, setTransactionMessageFeePayerSigner, setTransactionMessageLifetimeUsingBlockhash, appendTransactionMessageInstructions, signTransactionMessageWithSigners, getBase64EncodedWireTransaction } from '@solana/kit';
import {issueInstructions} from './instructions.mjs';
import { rpc, addresses, verify } from './proof.mjs';

// Operator-provided local devnet key. The recipient's secret is never needed.
if (!process.env.GS_ISSUER_KEYFILE || !process.env.GS_BUILDER_WALLET || !process.env.GS_ISSUER_ADDRESS) {
  throw new Error('Set GS_ISSUER_KEYFILE, GS_ISSUER_ADDRESS and GS_BUILDER_WALLET in backend/.env.local.');
}
const issuer = await createKeyPairSignerFromBytes(Uint8Array.from(JSON.parse(await readFile(process.env.GS_ISSUER_KEYFILE, 'utf8'))));
if (issuer.address !== process.env.GS_ISSUER_ADDRESS) throw new Error('Issuer key does not match trusted address.');
const recipient = address(process.env.GS_BUILDER_WALLET);
const {credential, schema, proof} = await addresses(issuer.address, recipient);
const read = {commitment:'confirmed', encoding:'base64'};
const accounts = (await rpc.getMultipleAccounts([credential, schema, proof], read).send()).value;
const instructions = issueInstructions({issuer,recipient,credential,schema,proof,accounts});
if(instructions.length) {
  const block = (await rpc.getLatestBlockhash({commitment:'confirmed'}).send()).value;
  const message = pipe(createTransactionMessage({version:0}), m=>setTransactionMessageFeePayerSigner(issuer,m), m=>setTransactionMessageLifetimeUsingBlockhash(block,m), m=>appendTransactionMessageInstructions(instructions,m));
  const signed = await signTransactionMessageWithSigners(message);
  const sig = await rpc.sendTransaction(getBase64EncodedWireTransaction(signed),{encoding:'base64',preflightCommitment:'confirmed'}).send();
  let confirmed = false;
  for(let attempt=0;attempt<35;attempt++){
    const status = (await rpc.getSignatureStatuses([sig]).send()).value[0];
    if(status?.err) throw new Error('Devnet rejected transaction: '+JSON.stringify(status.err));
    if(status?.confirmationStatus==='confirmed'||status?.confirmationStatus==='finalized'){confirmed=true;break;}
    await new Promise(resolve=>setTimeout(resolve,1000));
  }
  if(!confirmed) throw new Error('Confirmation pending. Check signature '+sig);
  console.log('Confirmed devnet transaction',sig);
}
await verify('builder',proof,recipient);
console.log('Verified SAS attestation',proof);
console.log('https://explorer.solana.com/address/'+proof+'?cluster=devnet');
