# Contributing

[English](CONTRIBUTING.md) | [한국어](CONTRIBUTING-ko.md)

Contributions of any size are welcome. Before you contribute, read the [code of conduct](./CODE_OF_CONDUCT.md).

## Development workflow

This repository is a [Yarn workspaces](https://yarnpkg.com/features/workspaces) monorepo:

- `package/`: the `react-native-nitro-device-integrity` library.
- `example/`: the Integrity Demo app. It uses the local library.
- `example-server/`: an example server that verifies the tokens of the demo app. It has its own `yarn.lock`.
- `docs/`: the [documentation site](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/). It has its own `yarn.lock`.

Use the Node.js version in [`.nvmrc`](./.nvmrc). Install the dependencies from the repository root:

```sh
yarn
```

The library uses [Nitro Modules](https://nitro.margelo.com/). Run [Nitrogen](https://nitro.margelo.com/docs/nitrogen) after you change `*.nitro.ts` and before the first build, because the generated files are not committed:

```sh
yarn nitrogen
```

To build the library (Nitrogen, JavaScript, types, and the Expo config plugin):

```sh
yarn prepare
```

To run the demo, install the iOS pods with `yarn pod`, then run `yarn example ios` or `yarn example android`. JavaScript changes reload without a rebuild. Native changes need a rebuild.

## Tests

| Command | Coverage | Requirements |
| --- | --- | --- |
| `yarn lint` | oxlint | Workspace dependencies |
| `yarn typecheck` | TypeScript | Workspace dependencies |
| `yarn test` | Android runtime dependency, native error codes and actions, Expo plugin idempotence, demo SHA-256 vectors and stale key results | Workspace dependencies |
| `yarn test:android` | Provider refresh races, retry limits, invalid project numbers | JDK 17 and the demo's Android SDK setup |
| `yarn test:ios` | Base64 decoding and 32-byte hash validation | macOS and Xcode's `swiftc` with Foundation |
| `yarn test` in `example-server/` | Server checks, and the demo app's request flow against them | `yarn install` in `example-server/` |
| `yarn test:security` | Patched transitive dependencies (see [`.yarn/patches`](.yarn/patches/README.md)) | Workspace dependencies |

Android tests live in `package/android/src/test` and run with JUnit and Google SDK mocks through the demo's Gradle project. The iOS suite compiles production Swift with small platform doubles. These suites do not call Google or Apple servers.

For native-to-JavaScript rejection tests on a device, follow the [Integrity Demo harness instructions](example/README.md#device-tests).

## Documentation

The pages are in `docs/docs/`, and the Korean pages are in `docs/docs/ko/` with the same paths. To add a page, also add it to the menu in `docs/.vitepress/site.mts`.

```sh
cd docs
yarn install
yarn dev
```

`yarn build` fails when a translation, link, or heading anchor is missing. A merge does not publish the site. When npm accepts a version from `v2`, its docs are published under `/next/`. To publish a docs fix before the next release, follow [Publishing the site](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/CONTRIBUTING.md#publishing-the-site) on `main`.

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/en): `fix`, `feat`, `refactor`, `docs`, `test`, `chore`. A commit hook checks the message.

## Releases

Add a changeset to every pull request that changes the published package:

```sh
yarn changeset
```

When changes land on `main`, the Publish workflow opens a Version PR. Merging it publishes the new version to npm with provenance and creates the `react-native-nitro-device-integrity@<version>` tag and GitHub release.

On `v2`, the Publish next workflow publishes prereleases with the `next` tag. It then moves `latest` to the new version while `latest` is an older prerelease. For this step, the trusted publisher of each package must have **Allow npm dist-tag**. If npm refuses it, the job prints a warning with the command to run by hand.

## Pull requests

Keep pull requests focused on one change. Make sure lint, type check and tests pass, and describe how you verified the change.
