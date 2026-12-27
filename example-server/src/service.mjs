import { Rejection } from './reply.mjs';
import { verifyPlayToken } from './play-integrity.mjs';

/** @typedef {import('./reply.mjs').Reply} Reply */

const text = (value) => typeof value === 'string' && value.length > 0;

/** The three operations of this example, without HTTP. */
export function createService({
  challenges,
  keyChallenges,
  appAttest,
  play,
  log = console.warn,
}) {
  /** @returns {Promise<Reply>} */
  async function answer(work) {
    try {
      return { ok: true, result: await work() };
    } catch (error) {
      if (!(error instanceof Rejection)) throw error;
      log(`Rejected (${error.action}): ${error.message}`);
      return error.toReply();
    }
  }

  return {
    issueChallenge: () => ({ challenge: challenges.issue() }),

    issueKeyChallenge: () => ({ challenge: keyChallenges.issue() }),

    registerKey: ({ keyId, attestation, challenge }) =>
      answer(async () => {
        if (!text(keyId) || !text(attestation)) {
          throw new Rejection(
            'fix-integration',
            'keyId or attestation is missing'
          );
        }
        // The app sends the key again when it did not get the first answer.
        // A real server also checks that the key belongs to the same user.
        if (appAttest.isRegistered(keyId)) return keyId;
        // A key can be attested only once, so an old challenge needs a new key.
        if (!keyChallenges.consume(challenge)) {
          throw new Rejection(
            'new-key',
            'The challenge is unknown, used, or old'
          );
        }
        appAttest.register({ keyId, attestation, challenge });
        return keyId;
      }),

    /** `clientData` is `{ challenge, payload }` as JSON text. */
    protectedRequest: ({ clientData, proof }) =>
      answer(async () => {
        if (!proof) throw new Rejection('stop', 'The request has no proof');
        if (!text(clientData)) {
          throw new Rejection('fix-integration', 'clientData is not text');
        }
        let request;
        try {
          request = JSON.parse(clientData);
        } catch {
          throw new Rejection('fix-integration', 'clientData is not JSON');
        }
        const isAppAttest = proof.type === 'app-attest';
        if (isAppAttest && !appAttest.isRegistered(proof.keyId)) {
          throw new Rejection('new-key', 'The key is not registered');
        }
        if (!challenges.consume(request?.challenge)) {
          throw new Rejection(
            'new-request',
            'The challenge is unknown, used, or old'
          );
        }
        if (isAppAttest && text(proof.assertion)) {
          appAttest.verify({ ...proof, clientData });
        } else if (
          (proof.type === 'play-standard' || proof.type === 'play-classic') &&
          text(proof.token)
        ) {
          await verifyPlayToken({ ...proof, clientData }, play);
        } else {
          throw new Rejection(
            'fix-integration',
            'The proof has a wrong format'
          );
        }
        // The request is genuine. Do the protected work here.
        return `Accepted: ${request.payload}`;
      }),
  };
}
