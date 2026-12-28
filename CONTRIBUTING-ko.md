# 기여 안내

[English](CONTRIBUTING.md) | [한국어](CONTRIBUTING-ko.md)

크기와 관계없이 기여를 환영합니다. 기여하기 전에 [행동 강령](./CODE_OF_CONDUCT.md)을 읽어 주세요.

## 개발 절차

이 저장소는 [Yarn workspaces](https://yarnpkg.com/features/workspaces) 모노레포입니다.

- `packages/core/`: 배포하는 두 패키지가 함께 쓰는 소스
- `packages/react-native/`: `@nitro-device-integrity/react-native` 패키지
- `packages/nitro-ui/`: `@nitro-device-integrity/nitro-ui` 패키지. Bun을 쓰고 `bun.lock`을 따로 사용합니다.
- `example/`: React Native용 Integrity Demo 앱. 로컬 패키지를 사용합니다.
- `example-nitro-ui/`: NitroUI용 예제 앱. Bun을 쓰고 `bun.lock`을 따로 사용합니다.
- `example-server/`: 데모 앱의 토큰을 검증하는 예제 서버. `yarn.lock`을 따로 사용합니다.
- `docs/`: [문서 사이트](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/). `yarn.lock`을 따로 사용합니다.

Node.js는 [`.nvmrc`](./.nvmrc)의 버전을 사용합니다. 저장소 루트에서 의존성을 설치합니다.

```sh
yarn
```

라이브러리는 [Nitro Modules](https://nitro.margelo.com/)를 사용합니다. 생성 파일은 커밋하지 않으므로 처음 빌드하기 전과 `*.nitro.ts`를 고친 뒤에 [Nitrogen](https://nitro.margelo.com/docs/nitrogen)을 실행합니다.

```sh
yarn nitrogen
```

두 패키지가 함께 쓰는 코드는 `packages/core/`에서만 고칩니다. 고친 뒤에는 다음 명령으로 두 패키지에 복사합니다. 복사본이 다르면 CI가 실패합니다.

```sh
yarn materialize
```

React Native 패키지 빌드(Nitrogen, JavaScript, 타입, Expo config plugin):

```sh
yarn prepare
```

데모는 `yarn example android` 또는 `yarn example ios`로 실행합니다. iOS는 처음 빌드하기 전에 `yarn example spm`으로 Swift 패키지를 설정합니다. 데모는 CocoaPods를 쓰지 않습니다. JavaScript 변경은 다시 빌드하지 않아도 반영되고, 네이티브 변경은 다시 빌드해야 합니다.

## 테스트

| 명령 | 범위 | 필요 조건 |
| --- | --- | --- |
| `yarn lint` | oxlint | workspace 의존성 |
| `yarn typecheck` | TypeScript | workspace 의존성 |
| `yarn test` | 네이티브 오류 코드와 action, Android 런타임 의존성, Expo plugin 멱등성, 데모 SHA-256 벡터, 오래된 키 결과 | workspace 의존성 |
| `yarn test:android` | provider 갱신 경쟁, 재시도 한도, 잘못된 프로젝트 번호 | JDK 17과 데모의 Android SDK 설정 |
| `yarn test:ios` | Base64 디코딩과 32바이트 해시 검증 | macOS와 Foundation이 있는 Xcode `swiftc` |
| `example-server/`에서 `yarn test` | 서버 검증과 데모 앱의 요청 흐름 | `example-server/`에서 `yarn install` |
| `yarn test:security` | 패치한 간접 의존성([`.yarn/patches`](.yarn/patches/README.md)) | workspace 의존성 |

Android 테스트는 `packages/react-native/android/src/test`에 있고, 데모의 Gradle 프로젝트에서 JUnit과 Google SDK mock으로 실행합니다. iOS 테스트는 실제 Swift 코드를 작은 플랫폼 대역과 함께 컴파일합니다. 두 테스트 모두 Google·Apple 서버를 호출하지 않습니다.

기기에서 네이티브 거부가 JavaScript로 전달되는지 확인하려면 [Integrity Demo harness 안내](example/README-ko.md#기기-테스트)를 따르세요.

## 문서

문서는 `docs/docs/`에 있고, 한국어 문서는 `docs/docs/ko/`에 같은 경로로 있습니다. 페이지를 추가할 때는 `docs/.vitepress/site.mts`의 메뉴에도 추가합니다.

```sh
cd docs
yarn install
yarn dev
```

번역, 링크, 제목 앵커가 빠지면 `yarn build`가 실패합니다. 병합만으로는 사이트가 공개되지 않습니다. `v2`의 버전이 npm에 배포되면 그 버전의 문서가 `/next/`에 공개됩니다. 다음 릴리스 전에 문서 수정을 공개하려면 `main`의 [사이트 공개](https://github.com/l2hyunwoo/react-native-nitro-device-integrity/blob/main/CONTRIBUTING-ko.md#사이트-공개)를 따르세요.

## 커밋 메시지

[Conventional Commits](https://www.conventionalcommits.org/ko)를 따릅니다(`fix`, `feat`, `refactor`, `docs`, `test`, `chore`). 커밋 훅이 메시지를 검사합니다.

## 배포

배포되는 패키지를 바꾸는 PR에는 changeset을 넣습니다. 두 패키지는 항상 같은 버전으로 배포하므로, NitroUI 패키지만 바꿨어도 `@nitro-device-integrity/react-native`를 고릅니다.

```sh
yarn changeset
```

변경이 `v2`에 들어가면 Publish next 워크플로가 Version PR을 엽니다. 이 PR을 병합하면 두 패키지가 provenance와 함께 `next` 태그로 npm에 배포되고, `@nitro-device-integrity/react-native@<version>` 태그와 GitHub 사전 배포 릴리스가 만들어집니다. 0.x 패키지는 `main`에서 배포합니다.

배포한 뒤 `latest`가 더 오래된 사전 배포 버전이면 워크플로가 `latest`를 새 버전으로 옮깁니다. 이 단계가 동작하려면 각 패키지의 trusted publisher에 **Allow npm dist-tag**가 켜져 있어야 합니다. npm이 거절하면 직접 실행할 명령을 경고로 보여 줍니다.

## PR

PR 하나에는 변경 하나만 담습니다. 린트·타입 검사·테스트를 통과시키고 확인 방법을 적어 주세요.
