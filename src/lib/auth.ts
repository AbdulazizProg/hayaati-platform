// Auth helpers - uses crypto-js for browser compatibility
// (Node.js crypto.pbkdf2Sync doesn't work in browser/static export)
import CryptoJS from "crypto-js";
import { getUser, createUser, updateUser } from "./firestore-data";

const PIN_SALT = "hayaati-salt-v1-secure";

export function hashPin(pin: string): string {
  // crypto-js works in both Node.js and browser
  return CryptoJS.PBKDF2(pin, PIN_SALT, {
    keySize: 512 / 32, // 64 bytes = 512 bits
    iterations: 10000,
    hasher: CryptoJS.algo.SHA512,
  }).toString(CryptoJS.enc.Hex);
}

export function verifyPin(pin: string, hash: string): boolean {
  if (!hash || !pin) return false;
  try {
    return hashPin(pin) === hash;
  } catch {
    return false;
  }
}
