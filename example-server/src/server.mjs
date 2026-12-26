import { createAppAttest } from './app-attest.mjs';
import { createChallenges, KEY_CHALLENGE_TTL_MS } from './challenges.mjs';
import { createHttpServer, routesOf } from './http.mjs';
import { createDecoder } from './play-integrity.mjs';
import { createService } from './service.mjs';

const {
  HOST = '127.0.0.1',
  PORT = '8787',
  ANDROID_PACKAGE_NAME = '',
  APPLE_TEAM_ID = '',
  IOS_BUNDLE_ID = '',
  APP_ATTEST_ENVIRONMENT = 'production',
  REQUIRE_PLAY_LICENSE = 'false',
} = process.env;

if (!['production', 'development'].includes(APP_ATTEST_ENVIRONMENT)) {
  throw new Error('APP_ATTEST_ENVIRONMENT must be production or development');
}

const service = createService({
  challenges: createChallenges(),
  keyChallenges: createChallenges({ ttlMs: KEY_CHALLENGE_TTL_MS }),
  appAttest: createAppAttest({
    teamIdentifier: APPLE_TEAM_ID,
    bundleIdentifier: IOS_BUNDLE_ID,
    environment: APP_ATTEST_ENVIRONMENT,
  }),
  play: {
    packageName: ANDROID_PACKAGE_NAME,
    decode: createDecoder(ANDROID_PACKAGE_NAME),
    requireLicense: REQUIRE_PLAY_LICENSE === 'true',
  },
});

createHttpServer(routesOf(service)).listen(Number(PORT), HOST, () => {
  console.log(`Listening on http://${HOST}:${PORT}`);
});
