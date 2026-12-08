import { PublicKey } from "@solana/web3.js";

export const RPC = process.env.NEXT_PUBLIC_SOLANA_RPC || "https://api.devnet.solana.com";
export const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
export const USDC_MINT = new PublicKey("BBooKMzKgi7aKe78Tz7Jaw7aeWs44fscDuAsQNkfGtAp");
export const FAUCET_URL = "https://pm-amm-devnet.vercel.app/api/faucet";
export const REFERENCE_APP = "https://pm-amm-devnet.vercel.app";
export const EXPLORER = "https://explorer.solana.com";
export const DEVNET_QUERY = "?cluster=devnet";
