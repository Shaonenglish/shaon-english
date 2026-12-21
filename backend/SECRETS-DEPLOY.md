# 비밀값(관리자 PIN · 초대코드) 배포 순서

샤온 사이트에는 **관리자 비밀번호**와 **강사 초대코드**가 코드에 적혀 있지 않습니다.
두 값은 **Apps Script 서버 속성(ScriptProperties)** 에만 있고, 사이트는 서버에 물어보고 확인합니다.

| 이름 | 무엇에 쓰나 | 형식 | 없으면 |
| --- | --- | --- | --- |
| `ADMIN_PIN` | 관리자(원장님) 로그인 · 관리자 화면의 모든 요청 | 숫자 4~12자리(6~8자리 권장, 앞뒤 공백 무시) | **관리자 로그인 자체가 안 됩니다** (대체값 없음) |
| `INVITE_CODE` | 지인 강사 ‘초대코드로 등록’ | 영문·숫자 4~24자(대문자로 저장, 공백 무시) | **초대 등록이 거절됩니다** (대체값 없음) |
| `SS_ID` | 운영 DB 시트 ID — **건드리지 마세요** | 시트 ID | 시트를 새로 만듭니다 |

강사 개인 PIN(클라라 포함)은 여기가 아니라 **구글 시트 `Teachers` 탭의 `pin` 열(I열)** 에만 있습니다.

## 1. 서버 속성 넣기 (코드 배포 전에 먼저)

1. https://script.google.com → 샤온 실시간 운영 DB 프로젝트 열기
2. 왼쪽 **프로젝트 설정(⚙️)** → 아래 **스크립트 속성**
3. **속성 추가**로 두 줄을 넣습니다( `SS_ID` 는 그대로 두기)
   - `ADMIN_PIN` = (새 관리자 비밀번호)
   - `INVITE_CODE` = (새 초대코드)
4. **속성 저장**

> 이 시점에는 예전 api.js(코드에 박힌 값)가 돌고 있으므로 사이트 동작은 아직 그대로입니다.
> 새 api.js 가 배포된 뒤부터 위 값이 실제로 쓰입니다.

## 2. 코드 배포 (GitHub)

```bash
# work/shaon-english 에서
git add api.js app.js config.js index.html sw.js backend/api.src.js
git commit -m "보안: 관리자 PIN·초대코드를 코드에서 제거 — Apps Script 속성(ADMIN_PIN·INVITE_CODE)으로 이전 · 관리자 로그인 서버 확인 · 캐시 j/v70"
git push origin main
```

## 3. 새 api.js 가 실제로 도는지 확인 (두 단계)

```bash
# ① GitHub Pages 가 새 파일을 주는지 (1분 안팎)
curl -s https://shaonenglish.github.io/shaon-english/api.js | grep -o "live-1[0-9]"
#    → live-18 이 나와야 합니다

# ② Apps Script 가 새 api.js 를 받아 실행하는지 (최대 5분 · CacheService 300초)
curl -sL "https://script.google.com/macros/s/AKfycbzp7wUxNPj27TvBhx0zoZMU0oBNlZNTixdjDEVQ5E30X3nBYekOuneuFR7BMZ83PaSn/exec?action=ping"
#    → "version":"2026-12-14-live-18" 이 나와야 합니다
```

②가 `live-17` 로 나오면 아직 예전 파일이 캐시에 남아 있는 것입니다. 5분 뒤 다시 확인하세요.
**이 사이(①~②)에는 관리자 로그인이 예전 비밀번호로만 됩니다** — 사이트는 예전 api.js 로 한 번 더 확인하는 안전장치가 들어 있지만, 새 비밀번호는 api.js 가 새로 올라온 뒤에야 통합니다.

## 4. 클라라 강사 PIN 바꾸기 (시트 — 배포 확인 후)

`Teachers` 탭 **2행(t_clara)**:

| 칸 | 값 |
| --- | --- |
| `I2` (pin) | 새 4자리 PIN |
| `Q2` (note) | 지금 문구에 `· PIN 2524` 가 들어 있습니다 — PIN 을 지우거나 새 값으로 (시트에 PIN 을 남기지 않는 편이 안전) |

강사 본인이 직접 바꾸려면 강사 포털 → **PIN 바꾸기**로도 됩니다(시트에 바로 저장).

## 5. 라이브 확인 체크리스트

- [ ] `?action=ping` → `live-18`
- [ ] 사이트 **강제 새로고침**(휴대폰은 앱을 닫았다 열기) → 아래 버전이 `?v=20261214j`
- [ ] 관리자 로그인: **새 PIN 통과 / 예전 1900 거절**
- [ ] 관리자 화면 🧑‍🏫 **강사 명부가 그대로 보임**(시트 읽기 정상)
- [ ] 🔑 초대코드 칸에 **새 코드**가 보임
- [ ] 클라라 강사 로그인: 새 PIN 통과 / 2524 거절
- [ ] (선택) 시험 강사 1명 초대코드로 등록 → [승인] → 삭제

## 6. 되돌리기(롤백)

- 코드: `git revert <커밋>` 후 다시 push. 예전 api.js 는 `ADMIN_PIN`/`INVITE_CODE` 속성을 무시하고 코드에 박힌 값을 씁니다.
- 서버 속성은 지우지 말고 그대로 두세요(되돌릴 때 다시 쓰지 않아도 됩니다).
- **주의**: `ADMIN_PIN` 을 비우면 관리자 로그인이 아예 막힙니다. 반드시 값을 넣은 채로 두세요.

## 7. 비밀번호를 잊었을 때

- 관리자 PIN: 위 1번 화면에서 `ADMIN_PIN` 값을 새로 고치면 바로 적용됩니다(api.js 가 매 요청마다 읽음).
  편집기 화면에 들어가지 못하면 서버 action `adminSetAdminPin` 에 `{ adminPin: 현재 PIN, newPin: 새 PIN(숫자 4~12자리) }` 을 보내도 됩니다 — 현재 PIN 이 맞아야 바뀌고, 새 값은 응답에 돌려주지 않습니다.
- 초대코드: 관리자 화면에서 바꾸거나, `INVITE_CODE` 속성을 고칩니다.
- 강사 PIN: 시트 `Teachers` 의 `pin` 열을 고칩니다.

## 8. 남은 개선 후보 (이번 배포에 넣지 않음)

- `config.js` 의 `media.roomSecret: 'shaon-room-1900'` — 공개 코드에 고정된 값입니다. 라이브 수업방 이름은 서버가 수업마다 새로 만들므로(live) 영향은 없지만, 로컬(데모) 수업방 이름이 예측 가능해집니다. 바꾸면 로컬 데모 수업방 이름이 바뀝니다.
- 관리자 요청은 지금도 GET(JSONP) 주소에 `adminPin` 이 실려 나갑니다. 서버 로그·브라우저 기록에 남지 않게 하려면 관리자 호출을 POST(`livePost`)로 옮기는 후속 작업이 좋습니다.
