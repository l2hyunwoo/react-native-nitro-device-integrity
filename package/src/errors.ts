import { withAction } from './actions';
import type { DeviceIntegrity } from './DeviceIntegrity.nitro';

const METHODS = [
  'prepareStandardProvider',
  'requestIntegrityToken',
  'requestClassicIntegrityToken',
  'generateKey',
  'attestKey',
  'generateAssertion',
  'getDeviceCheckToken',
] as const satisfies readonly (keyof DeviceIntegrity)[];

// Nitro passes native errors to JS as text: `Error Domain=... "<message>" UserInfo=...`
// on iOS, and `<Java class>: <message>` followed by the Java stack trace on Android.
const NATIVE_ERROR =
  /^(?:DeviceIntegrity\.\w+\(\.\.\.\): )?(?:java\.lang\.RuntimeException: |Error Domain=DeviceIntegrity Code=-?\d+ ")?((UNSUPPORTED_PLATFORM|CLOUD_PROJECT_NUMBER_IS_INVALID|PROVIDER_NOT_PREPARED|(?:STANDARD|CLASSIC)_INTEGRITY_ERROR_-?\d+|INVALID_BASE64|INVALID_INPUT|INVALID_KEY|SERVER_UNAVAILABLE|FEATURE_UNSUPPORTED|UNKNOWN_SYSTEM_FAILURE|UNKNOWN): [\s\S]*)$/;

/** Errors without a documented code keep their identity and message. */
export function normalizeIntegrityError(
  cause: unknown,
  method: (typeof METHODS)[number]
): unknown {
  if (!(cause instanceof Error)) return cause;
  const [, text, code] = NATIVE_ERROR.exec(cause.message) ?? [];
  if (text === undefined) return withAction(cause, method, cause.message);
  const message = cause.message.includes('Error Domain=')
    ? text.replace(/"(?: UserInfo=[\s\S]*)?$/, '')
    : text.replace(/\n\s+at [\s\S]*$/, '');
  return withAction(
    Object.assign(new Error(message), { code, cause }),
    method,
    cause.message
  );
}

/**
 * Shadows the native methods on the HybridObject itself, so it stays a real
 * HybridObject. Its prototype is frozen, which rules out plain assignment.
 */
export function withErrorCodes(integrity: DeviceIntegrity): DeviceIntegrity {
  for (const name of METHODS) {
    const native = integrity[name] as (...args: unknown[]) => Promise<unknown>;
    Object.defineProperty(integrity, name, {
      configurable: true,
      writable: true,
      value(this: unknown, ...args: unknown[]) {
        try {
          return native.apply(this, args).catch((error: unknown) => {
            throw normalizeIntegrityError(error, name);
          });
        } catch (error) {
          throw normalizeIntegrityError(error, name);
        }
      },
    });
  }
  return integrity;
}
