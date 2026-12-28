import { slug } from 'github-slugger';

// Site-specific values. Everything else in .vitepress is shared by the Nitro library sites.
export const name = 'Nitro Device Integrity';
export const repository =
  'https://github.com/l2hyunwoo/react-native-nitro-device-integrity';
export const siteUrl =
  'https://l2hyunwoo.github.io/react-native-nitro-device-integrity/';
/** Folders, relative to this project. */
export const content = 'docs';
export const output = 'doc_build';
/** The package whose version the AI exports name. */
export const manifest = '../package/package.json';
export const anchor = { slugify: (text: string) => slug(text) };
/** True on the branch that builds the docs for the next major version. */
export const prerelease = false;
// This project does not install the Node.js types.
declare const process: { env: Record<string, string | undefined> };
/** The deploy workflow sets NEXT_DOCS when it also publishes the prerelease docs. */
export const versions = [
  { name: '0.x', url: siteUrl },
  ...(process.env.NEXT_DOCS === 'true'
    ? [{ name: '2.x (next)', url: `${siteUrl}next/` }]
    : []),
];
export const editPattern = `${repository}/edit/main/docs/docs/:path`;
export const description = {
  en: 'Issue Play Integrity, App Attest, and DeviceCheck tokens in React Native with Nitro Modules.',
  ko: 'Nitro Modules로 React Native에서 Play Integrity, App Attest, DeviceCheck 토큰을 발급합니다.',
};
export const nav = {
  docs: 'guide/how-it-works',
  reference: 'api/',
};

type Page = readonly [english: string, korean: string, path: string];
type Group = readonly [english: string, korean: string, pages: readonly Page[]];

export const groups: readonly Group[] = [
  [
    'Get started',
    '시작하기',
    [
      ['How attestation works', 'Attestation 동작 방식', 'guide/how-it-works'],
      ['Installation', '설치', 'guide/installation'],
      ['Google and Apple setup', 'Google과 Apple 설정', 'guide/platform-setup'],
      ['Expo setup', 'Expo 설정', 'guide/expo-setup'],
    ],
  ],
  [
    'Guides',
    '가이드',
    [
      ['Protect a request on Android', 'Android에서 요청 보호하기', 'guide/play-integrity'],
      ['Protect a request on iOS', 'iOS에서 요청 보호하기', 'guide/app-attest'],
      ['Verify on your server', '서버에서 검증하기', 'guide/server-verification'],
    ],
  ],
  [
    'Reference',
    'API 레퍼런스',
    [
      ['Overview and availability', '개요와 지원 여부', 'api/'],
      ['Play Integrity', 'Play Integrity', 'api/play-integrity'],
      ['App Attest', 'App Attest', 'api/app-attest'],
      ['DeviceCheck', 'DeviceCheck', 'api/device-check'],
      ['Errors', '오류', 'api/errors'],
    ],
  ],
];
