# 샤온잉글리쉬 (ShaOn English)

1:1 화상 수업 사이트 — 영어·한국어 수업, 영어(EN) 화면, 사이트 내장 화상 수업방, 홈 화면 앱(PWA).
GitHub Pages: https://shaonenglish.github.io/shaon-english/

## 메모

- 라이브 기본 상태에는 수강생·예약·레벨테스트가 비어 있습니다(실제 신청만 표시).
  화면을 채워 보려면 주소 뒤에 `?demo=1` 을 붙이세요 — 샘플 데이터에 `[테스트 · 가상학생]` 배지가 붙습니다.
- 앱 쪽 저장소는 브라우저 localStorage(`talktalk.state.v1`)입니다.

## 백엔드(api.js) 수정 방법 — 2026-12-13

라이브 Apps Script 의 `Code.gs` 는 `https://shaonenglish.github.io/shaon-english/api.js` 를 받아
CacheService(100KB 한도)에 캐시한 뒤 실행합니다. 그래서 저장소의 `api.js` 는 **빌드 산출물**입니다.

- 소스는 **`backend/api.src.js`** 입니다. 여기를 고치고 `python3 tools/build-api.py` 로 `api.js` 를 다시 만드세요.
- `api.js` 는 주석·들여쓰기·불필요한 공백을 뺀 압축본(약 95KB)이라 직접 고치면 다음 빌드에서 사라집니다.
