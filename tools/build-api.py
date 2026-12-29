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

2026-12-30: 99.5KB → 98KB 대. 확정 레테 시간 변경(rescheduleTest_)을 넣기 위해
  · string_fragments 가 글자 수가 아니라 UTF-8 바이트 수로 이득을 계산합니다(한글 3바이트).
  · drop_semis — 닫는 } 바로 앞의 ; 를 지웁니다(a();} → a()}).
  · join_gaps — 줄바꿈 뒤 첫 토큰이 } ) ] , ; : ? . 비교연산자일 때만 줄바꿈을 지웁니다.
  두 단계 모두 뒤에 토큰 목록이 그대로인지 확인하고 esprima 로 파싱합니다.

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
            if type(n).__name__ in ("MemberExpression", "StaticMemberExpression", "ComputedMemberExpression") and not n.computed:
                p = getattr(n, "property", None)
                if getattr(p, "name", None):
                    keep.add(p.name)
            if type(n).__name__ == "Property":
                k = getattr(getattr(n, "key", None), "name", None)
                if k:
                    keep.add(k)
            if type(n).__name__ in ("LabeledStatement", "BreakStatement", "ContinueStatement"):
                lab = getattr(n, "label", None)
                if getattr(lab, "name", None):
                    keep.add(lab.name)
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
        if prev == ".":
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


def alias_globals(text: str) -> str:
    """자주 쓰는 전역 이름(String·Number·Utilities 등)을 짧은 별칭으로 바꿉니다 (2026-12-28)."""
    import esprima
    import re as _re
    ALIAS = {
        'String':'S_A_','Number':'N_A_','undefined':'U_A_','Utilities':'UT_A_',
        'PropertiesService':'PR_A_','CacheService':'CA_A_','ContentService':'CO_A_','GmailApp':'GM_A_',
        'SpreadsheetApp':'SP_A_','Math':'MA_A_','Object':'OB_A_','Date':'DA_A_','JSON':'JS_A_',
        'isNaN':'IN_A_','Boolean':'BO_A_','MailApp':'ML_A_','LockService':'LK_A_','Array':'AR_A_'
    }
    toks = esprima.tokenize(text, {'range': True, 'comment': True})
    edits = []
    used = set()
    for i, tk in enumerate(toks):
        if tk.type == 'Identifier' and tk.value in ALIAS:
            prev = toks[i-1].value if i > 0 else ''
            nxt = toks[i+1].value if i+1 < len(toks) else ''
            if prev == '.' or nxt == ':':
                continue
            edits.append((tk.range[0], tk.range[1], ALIAS[tk.value]))
            used.add(tk.value)
    if not edits:
        return text
    out = []
    pos = 0
    for a, b, n in edits:
        out.append(text[pos:a]); out.append(n); pos = b
    out.append(text[pos:])
    res = ''.join(out)
    m = _re.search(r'function\s*\([^)]*\)\s*\{', res)
    decl = 'var ' + ','.join(ALIAS[v] + '=' + v for v in sorted(used)) + ';'
    res = res[:m.end()] + decl + res[m.end():]
    esprima.parseScript('var __API=(' + res + ');')
    return res


def arrow_callbacks(text: str) -> str:
    """콜백의 function(x){...} 를 x=>{...} 로 줄입니다 (this·arguments 를 쓰지 않는 것만, 2026-12-28)."""
    import esprima
    import re as _re
    full = 'var __API=(' + text + ');'
    off = len('var __API=(')
    ast = esprima.parseScript(full, {'range': True})
    allow = {'forEach', 'map', 'filter', 'some', 'every', 'sort', 'find'}
    edits = []

    def walk(n, pname=None, in_args=False):
        if isinstance(n, list):
            for x in n: walk(x, pname, in_args)
            return
        if not isinstance(n, esprima.nodes.Node):
            return
        t = type(n).__name__
        if t == 'CallExpression':
            cal = n.callee
            p2 = None
            if type(cal).__name__ in ('StaticMemberExpression', 'MemberExpression') and not getattr(cal, 'computed', False):
                p2 = getattr(cal.property, 'name', None)
            walk(n.callee, None, False)
            walk(n.arguments, p2, True)
            return
        if t == 'FunctionExpression' and in_args and n.id is None:
            ok = 0 < len(n.params) <= 3 and all(type(p).__name__ == 'Identifier' for p in n.params)
            if ok:
                body_text = text[n.body.range[0] - off:n.body.range[1] - off]
                if not _re.search(r'\b(this|arguments)\b', body_text):
                    params = [p.name for p in n.params]
                    head = params[0] + '=>' if len(params) == 1 else '(' + ','.join(params) + ')=>'
                    edits.append((n.range[0] - off, n.body.range[0] - off, head))
        for k, v in vars(n).items():
            if k in ('type', 'range', 'loc'):
                continue
            if isinstance(v, esprima.nodes.Node):
                walk(v, None, False)
            elif isinstance(v, list):
                for x in v: walk(x, None, False)

    walk(ast)
    if not edits:
        return text
    edits.sort()
    out = []
    pos = 0
    for a, b, n in edits:
        out.append(text[pos:a]); out.append(n); pos = b
    out.append(text[pos:])
    res = ''.join(out)
    esprima.parseScript('var __API=(' + res + ');')
    return res


def string_fragments(text: str) -> str:
    """문자열 리터럴 안에서 반복되는 조각을 변수로 묶습니다 (2026-12-28)."""
    import esprima
    import re as _re
    import collections
    full = 'var __API=(' + text + ');'
    off = len('var __API=(')
    ast = esprima.parseScript(full, {'range': True})
    key_pos = set()

    def walk(n):
        if isinstance(n, list):
            for x in n: walk(x)
            return
        if not isinstance(n, esprima.nodes.Node):
            return
        if type(n).__name__ == 'Property' and not getattr(n, 'computed', False):
            if type(n.key).__name__ == 'Literal':
                key_pos.add(n.key.range[0] - off)
        for k, v in vars(n).items():
            if k in ('type', 'range', 'loc'):
                continue
            walk(v)

    walk(ast)
    toks = esprima.tokenize(text, {'range': True, 'comment': True})
    strings = []
    for tk in toks:
        if tk.type == 'String':
            a, b = tk.range
            raw = text[a:b]
            strings.append({'a': a, 'b': b, 'q': raw[0], 'inner': raw[1:-1], 'skip': a in key_pos})
    SAFE = _re.compile(r"^[^'\"\\\n\r]+$")
    ng = collections.Counter()
    for s in strings:
        if s['skip']:
            continue
        v = s['inner']
        L = len(v)
        if L < 6:
            continue
        seen = set()
        for n in range(6, min(40, L) + 1):
            for i in range(L - n + 1):
                x = v[i:i+n]
                if x in seen:
                    continue
                seen.add(x)
                if SAFE.match(x):
                    ng[x] += 1
    items = sorted(ng.items(), key=lambda kv: -((kv[1]-1)*(len(kv[0].encode())-5) - (len(kv[0].encode()) + 12)))
    chosen = []
    assigned = {}
    for x, c in items:
        if c < 2:
            continue
        occ = []
        for si, s in enumerate(strings):
            if s['skip']:
                continue
            v = s['inner']
            st = 0
            while True:
                p = v.find(x, st)
                if p < 0:
                    break
                ok = True
                for a0, b0, _ in assigned.get(si, []):
                    if not (p + len(x) <= a0 or p >= b0):
                        ok = False; break
                if ok:
                    occ.append((si, p))
                st = p + 1
        if len(occ) < 2:
            continue
        net = len(occ) * (len(x.encode()) - 5) - (len(x.encode()) + 14)
        if net <= 2:
            continue
        idx = len(chosen)
        chosen.append(x)
        for si, p in occ:
            assigned.setdefault(si, []).append((p, p + len(x), idx))
        if len(chosen) >= 600:
            break
    if not chosen:
        return text

    def vname(i):
        return 'SG' + str(i) + '_'

    edits = []
    for si, s in enumerate(strings):
        parts = assigned.get(si)
        if not parts:
            continue
        v = s['inner']; q = s['q']
        parts.sort()
        segs = []
        pos = 0
        for a0, b0, idx in parts:
            if a0 > pos:
                segs.append(('str', v[pos:a0]))
            segs.append(('var', vname(idx)))
            pos = b0
        if pos < len(v):
            segs.append(('str', v[pos:]))
        expr = ''
        for kind, val in segs:
            if kind == 'var':
                expr += (val + '+')
            else:
                expr += q + val + q + '+'
        expr = expr.rstrip('+')
        if not expr:
            expr = q + q
        edits.append((s['a'], s['b'], expr))
    edits.sort()
    out = []
    pos = 0
    for a, b, e in edits:
        out.append(text[pos:a]); out.append(e); pos = b
    out.append(text[pos:])
    res = ''.join(out)
    decls = 'var ' + ','.join(vname(i) + "='" + f + "'" for i, f in enumerate(chosen)) + ';'
    m = _re.search(r'function\s*\([^)]*\)\s*\{', res)
    res = res[:m.end()] + decls + res[m.end():]
    esprima.parseScript('var __API=(' + res + ');')
    return res


def mangle_locals(text: str) -> str:
    """함수 안 지역 변수·매개변수 이름을 짧게 바꿉니다 (2026-12-28 · P0-4 여유 확보).

    · 스코프 분석(esprima AST)으로 지역 바인딩과 참조만 바꿉니다 — 객체 키·.속성은 건드리지 않습니다.
    · 새 이름은 그 범위에서 보이는 상위 바인딩·자유(전역) 이름과 겹치지 않게 고릅니다.
    · 이름 바꾸기 뒤 esprima 로 다시 파싱해 문법을 확인합니다.
    """
    import itertools
    import esprima
    from esprima import nodes as _N
    RESERVED = {"break","case","catch","class","const","continue","debugger","default","delete","do","else","enum","export","extends","false","finally","for","function","if","implements","import","in","instanceof","interface","let","new","null","package","private","protected","public","return","static","super","switch","this","throw","true","try","typeof","var","void","while","with","yield","arguments","eval","undefined","NaN","Infinity"}
    prefix = "var __API=("
    code = prefix + text + ");"
    ast = esprima.parseScript(code, {"range": True})
    bindings = []
    decl_ids = set()
    node_scope = {}

    class _Scope:
        __slots__ = ("parent", "func", "bind", "free")
        def __init__(self, parent=None):
            self.parent = parent
            self.func = self
            self.bind = {}
            self.free = set()

    root = _Scope(None)

    def add_bind(scope, name, node):
        b = scope.bind.get(name)
        if b is None:
            b = {"name": name, "decls": [], "refs": [], "scope": scope, "final": name}
            scope.bind[name] = b
            bindings.append(b)
        if node is not None:
            decl_ids.add(id(node))
            if node.range[0] >= len(prefix):
                b["decls"].append(node)
        return b

    def p1(node, scope):
        if isinstance(node, list):
            for x in node: p1(x, scope)
            return
        if not isinstance(node, _N.Node):
            return
        node_scope[id(node)] = scope
        t = type(node).__name__
        if t in ("FunctionDeclaration", "FunctionExpression"):
            if t == "FunctionDeclaration":
                if node.id is not None:
                    add_bind(scope.func, node.id.name, node.id)
                fscope = _Scope(scope)
            else:
                fscope = _Scope(scope)
                if node.id is not None:
                    add_bind(fscope, node.id.name, node.id)
            for p in node.params:
                if isinstance(p, _N.Identifier):
                    add_bind(fscope, p.name, p)
                else:
                    p1(p, fscope)
            p1(node.body, fscope)
            return
        if t == "CatchClause":
            cscope = _Scope(scope)
            cscope.func = scope.func
            if node.param is not None and isinstance(node.param, _N.Identifier):
                add_bind(cscope, node.param.name, node.param)
            elif node.param is not None:
                p1(node.param, cscope)
            p1(node.body, cscope)
            return
        if t == "VariableDeclarator":
            if isinstance(node.id, _N.Identifier):
                add_bind(scope.func, node.id.name, node.id)
            else:
                p1(node.id, scope)
            if node.init is not None:
                p1(node.init, scope)
            return
        if t == "Property":
            if getattr(node, "computed", False):
                p1(node.key, scope)
            p1(node.value, scope)
            return
        if t == "LabeledStatement":
            p1(node.body, scope)
            return
        if t in ("BreakStatement", "ContinueStatement"):
            return
        if t in ("StaticMemberExpression", "ComputedMemberExpression", "MemberExpression"):
            p1(node.object, scope)
            if t != "StaticMemberExpression" and getattr(node, "computed", False):
                p1(node.property, scope)
            return
        for k, v in vars(node).items():
            if k in ("type", "range", "loc"):
                continue
            if isinstance(v, _N.Node):
                p1(v, scope)
            elif isinstance(v, list):
                for x in v: p1(x, scope)

    p1(ast, root)

    def resolve(scope, name):
        sc = scope
        while sc is not None:
            b = sc.bind.get(name)
            if b is not None:
                return b
            sc = sc.parent
        return None

    def p2(node):
        if isinstance(node, list):
            for x in node: p2(x)
            return
        if not isinstance(node, _N.Node):
            return
        scope = node_scope.get(id(node), root)
        t = type(node).__name__
        if t == "Identifier":
            if id(node) in decl_ids:
                return
            b = resolve(scope, node.name)
            if b is not None:
                b["refs"].append(node)
            else:
                sc = scope
                while sc is not None:
                    sc.free.add(node.name)
                    sc = sc.parent
            return
        if t == "Property":
            if getattr(node, "computed", False):
                p2(node.key)
            p2(node.value)
            return
        if t == "LabeledStatement":
            p2(node.body)
            return
        if t in ("BreakStatement", "ContinueStatement"):
            return
        if t in ("StaticMemberExpression", "ComputedMemberExpression", "MemberExpression"):
            p2(node.object)
            if t != "StaticMemberExpression" and getattr(node, "computed", False):
                p2(node.property)
            return
        for k, v in vars(node).items():
            if k in ("type", "range", "loc"):
                continue
            if isinstance(v, _N.Node):
                p2(v)
            elif isinstance(v, list):
                for x in v: p2(x)

    p2(ast)

    alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ$"
    pool = itertools.chain(alphabet, ("".join(p) for p in itertools.product(alphabet + "0123456789", repeat=2)))

    by_scope = {}
    for b in bindings:
        by_scope.setdefault(b["scope"], []).append(b)

    def depth(sc):
        d = 0
        while sc.parent is not None:
            d += 1; sc = sc.parent
        return d

    scope_list = []
    seen_sc = set()
    for b in bindings:
        sc = b["scope"]
        if id(sc) not in seen_sc:
            seen_sc.add(id(sc)); scope_list.append(sc)
    scope_list.sort(key=depth)
    ch_of = {}
    for sc0 in scope_list:
        if sc0.parent is not None:
            ch_of.setdefault(id(sc0.parent), []).append(sc0)

    edits = []
    for sc in scope_list:
        visible = set(RESERVED) | sc.free
        a = sc.parent
        while a is not None:
            for bb in by_scope.get(a, []):
                visible.add(bb["final"])
            a = a.parent
        own = by_scope.get(sc, [])
        own_names = set(bb["name"] for bb in own)
        # 자식 범위의 이름(섀도잉)과도 겹치지 않게 — 자식이 나중에 바꿀 이름의 원래 이름도 막습니다.
        seen_sub = set()
        stack = [sc]
        desc_names = set()
        while stack:
            x = stack.pop()
            for y in ch_of.get(id(x), []):
                for bb in by_scope.get(y, []):
                    desc_names.add(bb["name"]); desc_names.add(bb["final"])
                stack.append(y)
        cand = []
        for b in own:
            n = b["name"]
            if len(n) <= 2:
                continue
            save = (len(n) - 1) * (len(b["refs"]) + len(b["decls"]))
            if save <= 2:
                continue
            cand.append((save, b))
        cand.sort(key=lambda x: (-x[0], x[1]["name"]))
        taken = set(visible) | own_names | desc_names
        for save, b in cand:
            new = None
            for c in pool:
                if c not in taken:
                    new = c
                    break
            if new is None:
                break
            b["final"] = new
            taken.add(new)
            for node in b["decls"] + b["refs"]:
                edits.append((node.range[0] - len(prefix), node.range[1] - len(prefix), new))

    edits.sort()
    for i in range(1, len(edits)):
        if edits[i][0] < edits[i-1][1]:
            raise SystemExit("FAIL: 지역 이름 줄이기 편집이 겹칩니다 — 빌드를 멈춥니다.")
    out = []
    pos = 0
    for s0, e0, new in edits:
        out.append(text[pos:s0])
        out.append(new)
        pos = e0
    out.append(text[pos:])
    res = "".join(out)
    esprima.parseScript(prefix + res + ");")
    return res


def bool_short(text: str) -> str:
    """true/false 를 !0 / !1 로 줄입니다 (토큰 위치만 바꿈 — 멤버·키 이름은 건드리지 않음)."""
    import esprima
    toks = esprima.tokenize(text, {'range': True, 'comment': True})
    edits = []
    for i, tk in enumerate(toks):
        if tk.type == 'Boolean':
            prev = toks[i-1].value if i > 0 else ''
            nxt = toks[i+1].value if i+1 < len(toks) else ''
            if prev == '.' or nxt == ':':
                continue
            edits.append((tk.range[0], tk.range[1], '!0' if tk.value == 'true' else '!1'))
    if not edits:
        return text
    out = []
    pos = 0
    for a, b, rep in edits:
        out.append(text[pos:a]); out.append(rep); pos = b
    out.append(text[pos:])
    res = ''.join(out)
    esprima.parseScript('var __API=(' + res + ');')
    return res


def merge_vars(text: str) -> str:
    """같은 블록에 이어 붙은 var 문 두 개를 var a=1,b=2; 로 합칩니다 (2026-12-28)."""
    import esprima
    full = 'var __API=(' + text + ');'
    off = len('var __API=(')
    ast = esprima.parseScript(full, {'range': True})
    lists = []

    def walk(n):
        if isinstance(n, list):
            for x in n: walk(x)
            return
        if not isinstance(n, esprima.nodes.Node):
            return
        t = type(n).__name__
        if t == 'BlockStatement':
            lists.append(n.body)
        elif t == 'SwitchCase':
            lists.append(n.consequent)
        for k, v in vars(n).items():
            if k in ('type', 'range', 'loc'):
                continue
            walk(v)

    walk(ast)
    edits = []
    for stmts in lists:
        for i in range(1, len(stmts)):
            a, b = stmts[i-1], stmts[i]
            if type(a).__name__ == 'VariableDeclaration' and type(b).__name__ == 'VariableDeclaration':
                a0 = a.range[0] - off
                a1 = a.range[1] - off
                b0 = b.range[0] - off
                if a1 > a0 and text[a1-1] == ';' and text[b0:b0+3] == 'var':
                    edits.append((a1-1, b0+3, ','))
    if not edits:
        return text
    edits.sort()
    out = []
    pos = 0
    for a, b, rep in edits:
        if a < pos:
            continue
        out.append(text[pos:a]); out.append(rep); pos = b
    out.append(text[pos:])
    res = ''.join(out)
    esprima.parseScript('var __API=(' + res + ');')
    return res


def drop_semis(text: str) -> str:
    """닫는 중괄호 바로 앞의 세미콜론을 지웁니다 (2026-12-30).
    a();} → a()} · 지운 ; 빼고 토큰 목록이 같은지 보고 esprima 로 파싱해 확인합니다."""
    import esprima
    toks = esprima.tokenize(text, {"range": True, "comment": True})
    edits = []
    for i in range(len(toks) - 1):
        a, b = toks[i], toks[i + 1]
        if a.type == "Punctuator" and a.value == ";" and b.type == "Punctuator" and b.value == "}":
            edits.append(a.range)
    if not edits:
        return text
    out = []
    pos = 0
    for s0, e0 in edits:
        out.append(text[pos:s0])
        pos = e0
    out.append(text[pos:])
    res = "".join(out)

    def ct(t):
        return [(x.type, x.value) for x in esprima.tokenize(t, {"comment": True})
                if not (x.type == "Punctuator" and x.value == ";")]
    if ct(text) != ct(res):
        raise SystemExit("FAIL: ;} 정리가 토큰을 바꿨습니다 — 빌드를 멈춥니다.")
    esprima.parseScript("var __API=(" + res + ");")
    return res


def join_gaps(text: str) -> str:
    """줄바꿈 뒤 첫 토큰이 문장을 새로 시작할 수 없는 기호(} ) ] , ; : ? . 비교연산자)일 때만
    줄바꿈을 지웁니다 (2026-12-30 · ASI 가 바뀌지 않는 자리만 · 토큰 목록과 파싱으로 확인)."""
    import esprima
    SAFE = {"}", ")", "]", ",", ";", ":", "?", ".", "&&", "||", "==", "===", "!=", "!==", "<", ">", "<=", ">="}
    NO_PREV = {"return", "throw", "break", "continue"}
    toks = esprima.tokenize(text, {"range": True, "comment": True})
    gaps = []
    for i in range(1, len(toks)):
        prev, cur = toks[i - 1], toks[i]
        gap = text[prev.range[1]:cur.range[0]]
        if "\n" in gap and cur.value in SAFE and prev.value not in NO_PREV:
            gaps.append((prev.range[1], cur.range[0]))
    if not gaps:
        return text
    out = []
    pos = 0
    for s0, e0 in gaps:
        out.append(text[pos:s0])
        pos = e0
    out.append(text[pos:])
    res = "".join(out)

    def ct(t):
        return [(x.type, x.value) for x in esprima.tokenize(t, {"comment": True})]
    if ct(text) != ct(res):
        raise SystemExit("FAIL: 줄바꿈 정리가 토큰을 바꿨습니다 — 빌드를 멈춥니다.")
    esprima.parseScript("var __API=(" + res + ");")
    return res


def build(src_text: str) -> str:
    body = strip_comments(src_text)
    try:
        body = compress_spaces(body)
        body = alias_globals(body)
        body = arrow_callbacks(body)
        body = string_fragments(body)
        body = mangle_names(body)
        body = mangle_locals(body)
        body = merge_vars(body)
        body = bool_short(body)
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
        body = drop_semis(body)
        body = join_gaps(body)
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
