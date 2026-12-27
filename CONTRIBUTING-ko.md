# 기여 안내

[English](CONTRIBUTING.md) | [한국어](CONTRIBUTING-ko.md)

크기와 관계없이 기여를 환영합니다. 기여하기 전에 [행동 강령](./CODE_OF_CONDUCT.md)을 읽어 주세요.

## 개발 절차

이 저장소는 [Yarn workspaces](https://yarnpkg.com/features/workspaces) 모노레포입니다.

- `package/`: `react-native-nitro-device-integrity` 라이브러리
- `example/`: Integrity Demo 앱. 로컬 라이브러리를 사용합니다.
- `example-server/`: 데모 앱의 토큰을 검증하는 예제 서버. `yarn.lock`을 따로 사용합니다.
- `docs/`: [문서 사이트](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/ko/). `yarn.lock`을 따로 사용합니다.

Node.js는 [`.nvmrc`](./.nvmrc)의 버전을 사용합니다. 저장소 루트에서 의존성을 설치합니다.

```sh
yarn
```

라이브러리는 [Nitro Modules](https://nitro.margelo.com/)를 사용합니다. 생성 파일은 커밋하지 않으므로 처음 빌드하기 전과 `*.nitro.ts`를 고친 뒤에 [Nitrogen](https://nitro.margelo.com/docs/nitrogen)을 실행합니다.

```sh
yarn nitrogen
```

라이브러리 빌드(Nitrogen, JavaScript, 타입, Expo config plugin):

```sh
yarn prepare
```

데모를 실행하려면 `yarn pod`로 iOS pod를 설치한 뒤 `yarn example ios` 또는 `yarn example android`를 실행합니다. JavaScript 변경은 다시 빌드하지 않아도 반영되고, 네이티브 변경은 다시 빌드해야 합니다.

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

Android 테스트는 `package/android/src/test`에 있고, 데모의 Gradle 프로젝트에서 JUnit과 Google SDK mock으로 실행합니다. iOS 테스트는 실제 Swift 코드를 작은 플랫폼 대역과 함께 컴파일합니다. 두 테스트 모두 Google·Apple 서버를 호출하지 않습니다.

기기에서 네이티브 거부가 JavaScript로 전달되는지 확인하려면 [Integrity Demo harness 안내](example/README-ko.md#기기-테스트)를 따르세요.

## 문서

문서는 `docs/docs/`에 있고, 한국어 문서는 `docs/docs/ko/`에 같은 경로로 있습니다. 페이지를 추가할 때는 `docs/.vitepress/site.mts`의 메뉴에도 추가합니다.

```sh
cd docs
yarn install
yarn dev
```

번역, 링크, 제목 앵커가 빠지면 `yarn build`가 실패합니다.

### 사이트 공개

PR과 병합에서는 사이트를 빌드하고 검사하기만 합니다. 공개 사이트는 npm에 버전을 배포할 때 바뀝니다.

- `/react-native-nitro-device-integrity/`에는 `react-native-nitro-device-integrity`의 `latest` 버전 문서가 표시됩니다.
- `/react-native-nitro-device-integrity/next/`에는 `@nitro-device-integrity/react-native`의 `next` 버전 문서가 표시됩니다.

npm 배포가 성공하면 릴리스 워크플로가 `main`의 `docs.yml`을 시작합니다. 두 문서를 각각의 릴리스 태그에서 빌드하므로, 릴리스 뒤에 병합한 문서는 다음 릴리스 때 공개됩니다. 배포에 실패하면 사이트는 바뀌지 않습니다.

다음 릴리스 전에 문서 수정을 공개하려면 다음과 같이 합니다.

1. 수정을 `main`에 병합합니다. 사전 배포판 문서는 `v2`에 병합합니다. 그래야 다음 버전에도 수정이 남습니다.
2. 해당 커밋만 배포된 버전의 `docs/v<버전>` 브랜치로 옮깁니다. GitHub에 브랜치가 이미 있으면 새로 만들지 말고 `git switch "docs/v$version"`을 사용합니다.

   ```sh
   git fetch origin --tags
   version=$(npm view react-native-nitro-device-integrity dist-tags.latest)
   git switch --no-track -c "docs/v$version" "react-native-nitro-device-integrity@$version"
   git cherry-pick -x <커밋>
   git push origin "docs/v$version"
   ```

   사전 배포판 문서는 사전 배포 버전과 그 태그를 사용합니다.

   ```sh
   version=$(npm view @nitro-device-integrity/react-native dist-tags.next)
   git switch --no-track -c "docs/v$version" "@nitro-device-integrity/react-native@$version"
   ```

3. 워크플로를 시작합니다. 태그 대신 `docs/v<버전>` 브랜치를 사용합니다.

   ```sh
   gh workflow run docs.yml --ref main
   ```

이 브랜치에서는 `docs/`만 바꿀 수 있습니다. 다른 파일이 바뀌면 워크플로가 중단됩니다. 다음 릴리스에는 새 태그가 있으므로 이 브랜치는 더 이상 쓰이지 않습니다.

## 커밋 메시지

[Conventional Commits](https://www.conventionalcommits.org/ko)를 따릅니다(`fix`, `feat`, `refactor`, `docs`, `test`, `chore`). 커밋 훅이 메시지를 검사합니다.

## 배포

배포되는 패키지를 바꾸는 PR에는 changeset을 넣습니다.

```sh
yarn changeset
```

변경이 `main`에 들어가면 Publish 워크플로가 Version PR을 엽니다. 이 PR을 merge하면 새 버전이 provenance와 함께 npm에 배포되고 `react-native-nitro-device-integrity@<version>` 태그와 GitHub Release가 만들어집니다.

## PR

PR 하나에는 변경 하나만 담습니다. 린트·타입 검사·테스트를 통과시키고 확인 방법을 적어 주세요.
