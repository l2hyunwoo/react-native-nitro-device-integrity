/**
 * React Native Nitro Device Integrity
 *
 * Opt-in hardware-backed device attestation through Nitro's zero-overhead JSI
 * bindings. Android uses the Play Integrity API; iOS uses App Attest
 * (DCAppAttestService) and DeviceCheck (DCDevice).
 *
 * This package is a **token-issuing client only**. Tokens are opaque and must
 * be verified by your own backend — see the package README for the server-side
 * verification guide.
 */

import './host';
import { DeviceIntegrity as DeviceIntegrityHybridObject } from './DeviceIntegrity.nitro';
import type {
  DeviceIntegrity,
  IntegrityProviderType,
} from './DeviceIntegrity.nitro';
import { withErrorCodes } from './errors';

export { isIntegrityError } from './actions';
export type { IntegrityAction, IntegrityError } from './actions';

/**
 * Create the DeviceIntegrity HybridObject instance.
 *
 * Library errors carry the documented code in `error.code`, and `error.message`
 * starts with the same code. `error.cause` is the original native error. Errors
 * without a documented code keep their own message. Every rejected error has an
 * `error.action` that tells what to do next. Use `isIntegrityError` to read it.
 *
 * @example
 * ```typescript
 * import { createDeviceIntegrity } from '@nitro-device-integrity/react-native'
 *
 * const integrity = createDeviceIntegrity()
 * if (integrity.providerType === 'playIntegrity') {
 *   await integrity.prepareStandardProvider(myCloudProjectNumber)
 *   const token = await integrity.requestIntegrityToken(requestHashB64)
 * }
 * ```
 */
export function createDeviceIntegrity(): DeviceIntegrity {
  return withErrorCodes(new DeviceIntegrityHybridObject());
}

/**
 * Pre-created singleton instance for convenience.
 *
 * @example
 * ```typescript
 * import { DeviceIntegrityModule } from '@nitro-device-integrity/react-native'
 *
 * console.log(DeviceIntegrityModule.providerType)
 * ```
 */
export const DeviceIntegrityModule: DeviceIntegrity = createDeviceIntegrity();

// Re-export types for convenience
export type { DeviceIntegrity, IntegrityProviderType };
