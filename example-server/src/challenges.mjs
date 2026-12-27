import { randomBytes } from 'node:crypto';

/**
 * An app that cannot reach Apple must try again later with the same key and the
 * same challenge, so the challenge of a key lives longer than one of a request.
 */
export const KEY_CHALLENGE_TTL_MS = 24 * 60 * 60_000;

/**
 * One-time challenges, kept in memory.
 *
 * With more than one server process, use a shared store with an atomic
 * "delete and return" operation. Otherwise, a challenge can be used once per process.
 */
export function createChallenges({ ttlMs = 5 * 60_000, now = Date.now } = {}) {
  /** @type {Map<string, number>} */
  const expiry = new Map();

  return {
    issue() {
      // The oldest entries come first, because every entry has the same lifetime.
      for (const [challenge, expiresAt] of expiry) {
        if (expiresAt > now()) break;
        expiry.delete(challenge);
      }
      const challenge = randomBytes(32).toString('base64url');
      expiry.set(challenge, now() + ttlMs);
      return challenge;
    },

    /** Returns true once per challenge, and only before it expires. */
    consume(challenge) {
      const expiresAt = expiry.get(challenge);
      expiry.delete(challenge);
      return expiresAt !== undefined && expiresAt > now();
    },
  };
}
