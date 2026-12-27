# 예제 서버

[English](README.md) | **한국어**

`@nitro-device-integrity/react-native`의 결과를 검증하고, 실패하면 앱이 할 일을 알려 주는 작은 Node.js 서버입니다. Play Integrity(Standard, Classic)와 App Attest를 다룹니다.

예제이므로 challenge와 키를 메모리에 보관합니다. 서버를 멈추면 사라집니다.

자동 테스트는 실제 Apple attestation과 모의 Google 응답을 사용합니다. Google 서버나 실제 기기로는 아직 확인하지 않았습니다.

## 실행

```sh
yarn install
yarn test

GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json \
ANDROID_PACKAGE_NAME=com.example.app \
APPLE_TEAM_ID=ABCDE12345 \
IOS_BUNDLE_ID=com.example.app \
yarn start
```

| 변수 | 의미 |
| --- | --- |
| `GOOGLE_APPLICATION_CREDENTIALS` | 앱이 쓰는 Google Cloud 프로젝트의 서비스 계정 키 파일 |
| `ANDROID_PACKAGE_NAME`, `IOS_BUNDLE_ID`, `APPLE_TEAM_ID` | 검증할 앱 |
| `APP_ATTEST_ENVIRONMENT` | `production`(기본값) 또는 `development`. Xcode로 설치한 앱은 `development`를 씁니다. |
| `REQUIRE_PLAY_LICENSE` | `true`면 Google Play에서 앱을 받지 않은 계정도 거절합니다. |
| `HOST`, `PORT` | 기본값은 `127.0.0.1`과 `8787` |

## 요청

모든 요청은 JSON 본문을 담은 `POST`입니다.

| 경로 | 본문 | 응답 |
| --- | --- | --- |
| `/challenge` | `{}` | 요청 하나에 쓰는 `{ challenge }`. 5분 동안 유효 |
| `/app-attest/challenge` | `{}` | 새 키 하나에 쓰는 `{ challenge }`. 하루 동안 유효 |
| `/app-attest/keys` | `{ keyId, attestation, challenge }` | `{ ok: true }` 또는 실패 |
| `/protected` | `{ clientData, proof }` | `{ ok: true, result }` 또는 실패 |

`clientData`는 앱이 해시한 JSON 문자열 `{ challenge, payload }` 그대로입니다. 실패는 `{ ok: false, action, reason? }`입니다. [실패 목록](https://l2hyunwoo.github.io/react-native-nitro-device-integrity/next/ko/guide/server-verification#failures)을 참고하세요.

앱 쪽 코드는 [`example/src/protectedRequest.ts`](../example/src/protectedRequest.ts)에 있습니다.

## 실제 계정과 기기로 확인하기

`src/verify.mjs`는 실제 기기에서 데모 앱을 확인합니다. 비밀 값은 내 컴퓨터에서만 읽고, 토큰과 키는 출력하지 않습니다.

아래 파일을 `~/.config/nitro-device-integrity`에 넣고 나만 읽을 수 있게 합니다(`chmod 600`).

- `play-service-account.json`: 서비스 계정 키 파일
- `upload.jks`: alias가 `upload`인 Android 업로드 키. 비밀번호는 macOS 키체인 항목 `nitro-device-integrity-upload`에 넣습니다.

### Android

1. 번들을 만들어 내부 테스트 트랙에 올리고, Google Play에서 앱을 설치합니다. 다시 올릴 때는 version code를 높입니다.

   ```sh
   node src/verify.mjs bundle --version-code 1
   ```

2. 기기를 USB로 연결하고 포트를 연결한 뒤 서버를 켭니다.

   ```sh
   adb reverse tcp:8787 tcp:8787
   node src/verify.mjs android
   ```

3. 앱의 _With a server_ 영역에 Cloud 프로젝트 번호를 넣고 _Run all checks_를 누릅니다.
4. Google이 Classic 요청 수를 제한하므로 1분 기다립니다. 비행기 모드를 켜고 _Run offline check_를 누른 뒤, 몇 초 뒤에 비행기 모드를 끕니다.
5. 앱을 지웁니다. `node src/verify.mjs apk`로 같은 앱을 만들어 `adb install`로 설치하고, `node src/verify.mjs android --sideloaded`로 서버를 켠 뒤 _Run all checks_를 누릅니다.

### iOS

1. Xcode에서 Release 구성으로 iPhone에 데모 앱을 설치합니다.
2. 팀 ID를 넣어 서버를 켭니다. 멈출 때까지 로컬 네트워크의 연결을 받습니다.

   ```sh
   node src/verify.mjs ios --team-id ABCDE12345
   ```

3. 출력된 URL을 앱에 넣고 _Run all checks_를 누릅니다. 이어서 Android처럼 오프라인 확인을 합니다.

TestFlight로 설치한 앱은 `--distributed`를 붙입니다.

실행할 때마다 표를 출력하고 비밀 값과 같은 폴더에 `report-*.json`으로 저장합니다. `FAIL`은 실제 결과가 문서와 다르다는 뜻입니다.
