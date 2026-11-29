export interface SimulatedPassport {
  network: 'simulation';
  issuer: string;
  recipient: string;
  address: string;
  signature: string;
  rank: 55;
}

// Node 24 runs the same ESM verifier as the independent Club B example.
export function passportChain() {
  return require('../chain/passport.mjs') as {
    readPassport(): SimulatedPassport | Promise<SimulatedPassport>;
    verifyPassport(proof: SimulatedPassport): Promise<unknown>;
  };
}
