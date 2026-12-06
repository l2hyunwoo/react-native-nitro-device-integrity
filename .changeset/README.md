# Changesets

This branch publishes the 2.x prereleases with the `next` dist-tag. Changesets is in prerelease mode (`pre.json`), so every version is `2.0.0-next.N`.

Run `yarn changeset` and select `@nitro-device-integrity/react-native` for any change to either host package. `@nitro-device-integrity/nitro-ui` is built from the same sources and always gets the same version (`yarn version-packages` copies it). Examples and the private root are not released.

The 1.x package `react-native-nitro-device-integrity` is released from `main`.
