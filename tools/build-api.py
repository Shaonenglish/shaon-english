"""api.src.js → api.js 빌드 (Apps Script 부트스트랩용 압축본)

라이브 Apps Script 의 Code.gs 는 https://shaonenglish.github.io/shaon-english/api.js 를
받아 CacheService 에 300초 캐시한 뒤 실행합니다. CacheService 한 칸 한도가 100KB 라
주석·들여쓰기를 뺀 압축본을 api.js 로 내보냅니다(2026-12-13, api.js 122KB 초과로
'Argument too large: value' 오류가 났던 것을 고침).

2026-12-14: 102KB → 94KB. 강사 알림 메일을 넣자 한도(102,400바이트)에 닿아서,
같은 줄 안의 불필요한 공백까지 지우는 단계를 더했습니다.
  · 토큰 단위(esprima)로 판단하므로 문자열·정규식·주석 안의 공백은 건드리지 않습니다.
  · 줄바꿈은 그대로 둡니다 — 자동 세미콜론 삽입(ASI)이 바뀌지 않게 하기 위해서입니다.
  · 압축 뒤 토큰 목록이 원본과 완전히 같은지 확인하고, 다르면 빌드를 멈춥니다.

2026-12-18: 99.9KB → 99.7KB. 중복 신청 정리 코드를 넣자 다시 100KB 에 닿아서,
  · // 한줄 주석을 버리고,
  · 줄 끝이 ( [ { , = && || ? : + . * % < > ! | & ^ 일 때만 다음 줄을 붙입니다
    (그 자리에서는 문장이 끝날 수 없어 ASI 가 일어나지 않습니다).
  두 단계 모두 뒤에 토큰 목록이 그대로인지 확인합니다.
  · esprima 가 없으면 예전 방식(주석·들여쓰기만 제거)으로 빌드하고 경고합니다.
    `pip install esprima` 를 하면 공백 압축까지 됩니다.

2026-12-20: 99.9KB → 98KB 대. 줄바꿈·세미콜론까지 줄이는 squeeze_lines 단계를 더했습니다.
  · 줄 끝이 ; 이고 다음 줄이 문장 시작(식별자·키워드)이면 줄바꿈을 지우고(;var …),
    다음 줄이 } 이면 ; 와 줄바꿈을 함께 지웁니다(;}).
  · 줄 끝이 } 이고 다음 줄이 문장 시작이면 줄바꿈을 지웁니다(}function …).
  · 세미콜론(;) 토큰은 비교에서 빼고 토큰 목록이 같은지 확인하며, esprima 로 파싱해 문법도 확인합니다.

사용법:  python3 tools/build-api.py
  · 소스는 api.src.js 입니다. api.js 는 손으로 고치지 마세요(다음 빌드에서 덮어씁니다).
"""
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "backend", "api.src.js")
OUT = os.path.join(ROOT, "api.js")
BANNER = "/* 자동 생성 — 원본 backend/api.src.js · python3 tools/build-api.py */\n"


def strip_comments(text: str) -> str:
    # 주석(/* ... */) 제거 — 문자열 안에 '/*' 가 들어간 곳은 없음을 확인했습니다.
    body = re.sub(r"/\*[\s\S]*?\*/", "", text)
    body = re.sub(r"(?m)[ \t]+$", "", body)
    body = re.sub(r"\n{2,}", "\n", body)   # 빈 줄 제거 — 줄바꿈 자체는 문장 구분에 필요하므로 하나는 남깁니다
    # 줄 앞 들여쓰기 제거(문자열 안 줄바꿈은 없으므로 안전)
    body = re.sub(r"(?m)^[ \t]+", "", body)
    return body.strip() + "\n"


def _ident_char(ch: str) -> bool:
    return ch.isalnum() or ch in "_$"


def _needs_space(prev_value: str, next_value: str) -> bool:
    """두 토큰을 붙여 썼을 때 하나의 토큰으로 합쳐지는 경우만 True."""
    a = prev_value[-1:]
    b = next_value[:1]
    if not a or not b:
        return False
    if _ident_char(a) and _ident_char(b):
        return True          # var x / 1 in / typeof x 처럼 붙으면 안 되는 자리
    if a in "+-" and b in "+-":
        return True          # a + +b 가 a++b 로 보이지 않게
    if a == "/" and b in "/*":
        return True          # 나눗셈 뒤가 주석 시작으로 보이지 않게
    return False


def compress_spaces(text: str) -> str:
    """같은 줄 안의 불필요한 공백과 // 한줄 주석을 지웁니다(줄바꿈은 그대로)."""
    import esprima

    tokens = esprima.tokenize(text, {"range": True, "comment": True})
    out = []
    prev = None
    prev_end = 0
    for tok in tokens:
        if tok.type == "LineComment":
            # 주석은 통째로 버립니다(토큰이 늘던 자리만 남김) — 문자열 안의 // 는 건드리지 않습니다.
            prev_end = tok.range[1]
            continue
        gap = text[prev_end:tok.range[0]]
        keep_gap = (
            prev is None
            or "\n" in gap
            or prev.type in ("LineComment", "BlockComment")
            or tok.type in ("LineComment", "BlockComment")
        )
        if keep_gap:
            out.append(gap)
        elif _needs_space(prev.value, tok.value):
            out.append(" ")
        out.append(text[tok.range[0]:tok.range[1]])
        prev_end = tok.range[1]
        prev = tok
    out.append(text[prev_end:])
    packed = "".join(out)

    # 압축이 코드를 바꾸지 않았는지 토큰 목록으로 확인합니다(주석은 빼고 비교).
    def code_tokens(t): return [(x.type, x.value) for x in t if not x.type.endswith("Comment")]
    before = code_tokens(tokens)
    after = code_tokens(esprima.tokenize(packed, {"comment": True}))
    if before != after:
        raise SystemExit("FAIL: 공백 압축이 토큰을 바꿨습니다 — 빌드를 멈춥니다.")
    return packed


def _protected_names(src_text: str) -> set:
    """이름을 바꾸면 안 되는 것 — Apps Script 편집기에서 부르는 setup() 과
    객체 키·속성으로 나오는 이름. (2026-12-26: 끝에 _ 가 없는 안쪽 상수·함수도 줄입니다.)"""
    import esprima
    keep = {"setup"}
    try:
        ast = esprima.parseScript("var __API=(" + src_text + ");")
    except Exception:
        return keep
    def walk(n):
        if isinstance(n, list):
            for x in n:
                walk(x)
        elif isinstance(n, esprima.nodes.Node):
            if type(n).__name__ == "Property":
                k = getattr(getattr(n, "key", None), "name", None)
                if k:
                    keep.add(k)
            if type(n).__name__ == "MemberExpression" and not n.computed:
                p = getattr(n, "property", None)
                if getattr(p, "name", None):
                    keep.add(p.name)
            for k, v in vars(n).items():
                if k in ("type", "range", "loc"):
                    continue
                walk(v)
    walk(ast)
    return keep


def mangle_names(text: str) -> str:
    """안쪽 이름을 짧게 바꿔 api.js 크기를 줄입니다 (2026-12-22 · 2026-12-26 확장).

    코드 전체가 function(e){...} 한 덩어리라 안쪽 이름은 파일 밖으로 나가지 않습니다.
    · 1차: 끝에 _ 가 붙은 함수·상수.
    · 2차(2026-12-26): 파일 곳곳에 선언한 안쪽 var·function 중 크기 부담이 큰 이름
      (BRAND·SITE_URL·SHEETS 같은 것)도 함께 줄입니다 — 단 setup() 과
      객체 키·속성(.이름, {이름})으로도 쓰이는 이름은 건드리지 않습니다.
    · 토큰 목록과 esprima 파싱으로 결과를 다시 확인합니다.
    """
    import esprima
    import itertools
    import re as _re
    protected = _protected_names(text)
    declared = set(_re.findall(r"(?m)^(?:function|var|const|let)\s+([A-Za-z0-9_$]+)", text))
    declared -= protected
    toks = esprima.tokenize(text, {"range": True, "comment": True})
    bad = set()
    cnt = {}
    used = set()
    for i, tok in enumerate(toks):
        if tok.type != "Identifier":
            continue
        used.add(tok.value)
        name = tok.value
        if name in protected:
            continue
        if not ((name.endswith("_") and len(name) > 3) or (name in declared and len(name) > 2)):
            continue
        prev = toks[i - 1].value if i > 0 else ""
        nxt = toks[i + 1].value if i + 1 < len(toks) else ""
        if prev == "." or nxt == ":":
            bad.add(name)
        cnt[name] = cnt.get(name, 0) + 1
    names = [n for n in cnt if n not in bad]
    names.sort(key=lambda n: (-(len(n) * cnt[n]), n))
    reserved = {"break", "case", "catch", "class", "const", "continue", "debugger", "default", "delete", "do", "else", "enum", "export", "extends", "false", "finally", "for", "function", "if", "implements", "import", "in", "instanceof", "interface", "let", "new", "null", "package", "private", "protected", "public", "return", "static", "super", "switch", "this", "throw", "true", "try", "typeof", "var", "void", "while", "with", "yield"}
    alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ$"
    pool = itertools.chain(alphabet, ("".join(p) for p in itertools.product(alphabet + "0123456789", repeat=2)))
    mapping = {}
    for n in names:
        for cand in pool:
            if cand not in used and cand not in reserved:
                mapping[n] = cand
                used.add(cand)
                break
    out = []
    prev_end = 0
    for tok in toks:
        if tok.type == "Identifier" and tok.value in mapping:
            out.append(text[prev_end:tok.range[0]])
            out.append(mapping[tok.value])
            prev_end = tok.range[1]
    out.append(text[prev_end:])
    res = "".join(out)

    # 이름을 바꿨을 뿐 코드가 그대로인지 토큰으로 확인합니다.
    def code_tokens(t):
        return [(x.type, mapping.get(x.value, x.value) if x.type == "Identifier" else x.value)
                for x in t if not x.type.endswith("Comment")]
    before = code_tokens(toks)
    after = [(x.type, x.value) for x in esprima.tokenize(res, {"comment": True})
             if not x.type.endswith("Comment")]
    if before != after:
        raise SystemExit("FAIL: 이름 줄이기가 토큰을 바꿨습니다 — 빌드를 멈춥니다.")
    esprima.parseScript("var __API=(" + res + ");")
    return res


def tighten_lines(text: str) -> str:
    """줄 끝이 ‘아직 식이 끝나지 않은’ 토큰일 때 다음 줄을 붙입다(2026-12-18).

    ( [ { , = && || ? : + . * % < > ! | & ^ 로 끝나는 줄은 그 자리에서 문장이 끝날 수 없어
    자동 세미콜론 삽입(ASI)이 일어나지 않습니다. ++/-- 로 끝나는 줄은 뺍니다.
    다음 줄이 // 주석이면 붙이지 않습니다 — 뒤 문장이 주석에 먹힐 수 있습니다.
    """
    lines = text.split("\n")
    out = []
    for i, line in enumerate(lines):
        out.append(line)
        if i == len(lines) - 1:
            break
        tail = line.rstrip()
        nxt = lines[i + 1].lstrip()
        joinable = (
            tail.endswith(("(", "[", "{", ",", "=", "&&", "||", "?", ":", "+",
                           ".", "*", "%", "<", ">", "!", "|", "&", "^"))
            and not tail.endswith(("++", "--"))
            and not nxt.startswith("//")
        )
        if not joinable:
            out.append("\n")
    return "".join(out)


def _safe_stmt_start(b: str) -> bool:
    """다음 줄이 새 문장을 시작하는 글자인지 — 식별자·키워드·닫는 중괄호만.
    (`in`·`instanceof` 는 앞 식을 이어 갈 수 있어 뺍니다. ( [ + - / . 등은 당연히 뺍니다.)"""
    if re.match(r"^(?:in|instanceof)\b", b):
        return False
    return bool(re.match(r"^(?:var|function|if|for|while|return|try|switch|throw|else|do|break|continue|const|let|typeof|[A-Za-z_$]|\})", b))


def squeeze_lines(text: str) -> str:
    """줄바꿈·세미콜론을 더 줄입니다 (2026-12-20 · 토큰 목록과 파싱으로 안전 확인).
    · 줄 끝 ; + 다음 줄이 문장 시작 → 줄바꿈만 지웁니다. (; 유지 → ASI 그대로)
    · 줄 끝 ; + 다음 줄이 } → ; 와 줄바꿈을 함께 지웁니다.
    · 줄 끝 } + 다음 줄이 문장 시작 → 줄바꿈만 지웁니다.
    """
    lines = text.split("\n")
    out = [lines[0]]
    for nxt in lines[1:]:
        b = nxt.lstrip()
        prev = out[-1].rstrip()
        if b == "":
            out.append(nxt)
            continue
        if prev.endswith(";") and b.startswith("}"):
            out[-1] = prev[:-1] + b
        elif prev.endswith(";") and _safe_stmt_start(b):
            out[-1] = prev + b
        elif prev.endswith("}") and _safe_stmt_start(b):
            out[-1] = prev + b
        else:
            out.append(nxt)
    return "\n".join(out)


def build(src_text: str) -> str:
    body = strip_comments(src_text)
    try:
        body = compress_spaces(body)
        body = mangle_names(body)
    except ImportError:
        print("경고: esprima 가 없어 공백 압축을 건너뜁니다(pip install esprima).")
    body = tighten_lines(body)
    try:
        import esprima
        squeezed = squeeze_lines(body)
        # 줄 정리 단계가 코드를 바꾸지 않았는지 확인합니다. 세미콜론(;)은 토큰 비교에서 뺍니다.
        def code_tokens(t):
            return [(x.type, x.value) for x in t
                    if not x.type.endswith("Comment") and not (x.type == "Punctuator" and x.value == ";")]
        before = code_tokens(esprima.tokenize(body, {"comment": True}))
        after = code_tokens(esprima.tokenize(squeezed, {"comment": True}))
        if before != after:
            raise SystemExit("FAIL: 줄 정리가 토큰을 바꿨습니다 — 빌드를 멈춥니다.")
        esprima.parseScript("var __API=(" + squeezed + ");")   # 문법(ASI 경계 포함) 확인
        body = squeezed
    except ImportError:
        pass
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
