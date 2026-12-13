"""api.src.js → api.js 빌드 (Apps Script 부트스트랩용 압축본)

라이브 Apps Script 의 Code.gs 는 https://shaonenglish.github.io/shaon-english/api.js 를
받아 CacheService 에 300초 캐시한 뒤 실행합니다. CacheService 한 칸 한도가 100KB 라
주석·들여쓰기를 뺀 압축본을 api.js 로 내보냅니다(2026-12-13, api.js 122KB 초과로
'Argument too large: value' 오류가 났던 것을 고침).

사용법:  python3 tools/build-api.py
  · 소스는 api.src.js 입니다. api.js 는 손으로 고치지 마세요(다음 빌드에서 덮어씁니다).
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "backend", "api.src.js")
OUT = os.path.join(ROOT, "api.js")
BANNER = (
    "/* 자동 생성 파일 — 원본은 api.src.js 입니다. "
    "api.src.js 를 고친 뒤 python3 tools/build-api.py 로 다시 만드세요. */\n"
)


def build(src_text: str) -> str:
    # 주석(/* ... */) 제거 — 문자열 안에 '/*' 가 들어간 곳은 없음을 확인했습니다.
    body = re.sub(r"/\*[\s\S]*?\*/", "", src_text)
    body = re.sub(r"(?m)[ \t]+$", "", body)
    body = re.sub(r"\n{2,}", "\n", body)   # 빈 줄 제거 — 줄바꿈 자체는 문장 구분에 필요하므로 하나는 남깁니다
    # 줄 앞 들여쓰기 제거(문자열 안 줄바꿈은 없으므로 안전)
    body = re.sub(r"(?m)^[ \t]+", "", body)
    body = body.strip() + "\n"
    return BANNER + body


def main():
    src = open(SRC, encoding="utf-8").read()
    out = build(src)
    open(OUT, "w", encoding="utf-8").write(out)
    size = len(out.encode("utf-8"))
    print(f"api.js written: {len(out)} chars / {size} bytes (CacheService limit 102400)")
    if size >= 100_000:
        raise SystemExit("FAIL: api.js 가 100KB 에 너무 가깝습니다 — 주석/코드를 줄여 주세요.")


if __name__ == "__main__":
    main()
