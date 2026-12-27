import * as nodeAppAttest from 'node-app-attest';
import { Rejection } from './reply.mjs';

/**
 * Registered App Attest keys, kept in memory. A real server stores the public
 * key and the counter in its database, next to the user of the key.
 *
 * @param {object} config
 * @param {string} config.teamIdentifier
 * @param {string} config.bundleIdentifier
 * @param {'production' | 'development'} config.environment
 * @param {typeof nodeAppAttest.verifyAttestation} [config.verifyAttestation]
 */
export function createAppAttest({
  teamIdentifier,
  bundleIdentifier,
  environment,
  verifyAttestation = nodeAppAttest.verifyAttestation,
}) {
  /** @type {Map<string, { publicKey: string, signCount: number }>} */
  const keys = new Map();
  const app = { teamIdentifier, bundleIdentifier };

  return {
    /** Checks the attestation of a new key. Consume its challenge first. */
    register({ keyId, attestation, challenge }) {
      // Overwriting a key would reset its counter and let old assertions pass.
      if (keys.has(keyId)) {
        throw new Rejection('new-key', 'The key is already registered');
      }
      let verified;
      try {
        verified = verifyAttestation({
          ...app,
          keyId,
          challenge,
          attestation: Buffer.from(attestation, 'base64'),
          allowDevelopmentEnvironment: true,
        });
      } catch (error) {
        throw new Rejection('new-key', `Attestation failed: ${error.message}`);
      }
      if (verified.environment !== environment) {
        throw new Rejection(
          'fix-integration',
          `The key is for ${verified.environment}, but this server accepts ${environment}`
        );
      }
      keys.set(keyId, { publicKey: verified.publicKey, signCount: 0 });
    },

    isRegistered: (keyId) => keys.has(keyId),

    /** Checks one signed request and moves the counter forward. */
    verify({ keyId, assertion, clientData }) {
      const key = keys.get(keyId);
      if (!key) throw new Rejection('new-key', 'The key is not registered');
      let signCount;
      try {
        ({ signCount } = nodeAppAttest.verifyAssertion({
          ...app,
          assertion: Buffer.from(assertion, 'base64'),
          payload: clientData,
          publicKey: key.publicKey,
          // The counter is compared below, because it needs its own action.
          signCount: 0,
        }));
      } catch (error) {
        throw new Rejection('unknown', `Assertion failed: ${error.message}`);
      }
      if (signCount <= key.signCount) {
        throw new Rejection(
          'new-request',
          `Counter ${signCount} is not above ${key.signCount}`
        );
      }
      key.signCount = signCount;
    },
  };
}
