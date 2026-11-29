export interface SimulatedPassport {
  network: 'simulation';
  issuer: string;
  recipient: string;
  address: string;
  signature: string;
  rank: 55;
}

export function passportChain(): Promise<{
  readPassport(): SimulatedPassport;
  verifyPassport(proof: SimulatedPassport): Promise<unknown>;
}> {
  return require('../chain/load.cjs').passport();
}
