"""設問分割(ルールベース)のプロトタイプ。フェーズ0の精度検証用。

使い方: python3 -I splitter.py <フォルダ or ファイル> [--show]
"""
import re, sys, unicodedata
from pathlib import Path

CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳"
# 設問番号の「型」。上から優先。行頭一致のみ。
FAMILIES = {
    "問N":   re.compile(r"^\s*(大?問)\s*(\d+)"),
    "課題N": re.compile(r"^\s*(課題)\s*[-－ー‐]?\s*(\d+|[%s])" % CIRCLED),
    # 「● J2Kad20D「題名」」: 英数字IDの設問(D, C1, A2, S, X…)。中の①②は手順なので丸数字より優先
    "ID「":   re.compile(r"^\s*●?\s*(?=[A-Za-z0-9]*\d)[A-Za-z][A-Za-z0-9]*\s*「"),
    # 「②まで作成したときの画面」等の説明文は設問ではない
    "丸数字": re.compile(r"^\s*([%s])(?!\s*(まで|の画面|から))" % CIRCLED),
    "●":     re.compile(r"^\s*●\s*\S"),
    "QN":    re.compile(r"^\s*(Q|Q\.)\s*(\d+)", re.I),
    "(N)":   re.compile(r"^\s*[\(（](\d+)[\)）]"),
    "N.":    re.compile(r"^\s*(\d+)\s*[\.．、]\s*\S"),
}

def read_lines(path: Path):
    ext = path.suffix.lower()
    if ext == ".docx":
        import docx
        d = docx.Document(str(path))
        lines = [p.text for p in d.paragraphs]
        for t in d.tables:                       # 表の中の設問も拾う
            for row in t.rows:
                for c in row.cells:
                    lines += c.text.splitlines()
        return lines
    if ext == ".pdf":
        import pdfplumber
        out = []
        with pdfplumber.open(str(path)) as pdf:
            for pg in pdf.pages:
                out += (pg.extract_text() or "").splitlines()
        return out
    raise ValueError(ext)

# 親(見出し)レベル: 「J2Kad05「…」 課題－①」のような行
PARENT = re.compile(r"課題\s*[-－ー‐]\s*([%s]|\d+)\s*$" % CIRCLED)

def split(lines):
    lines = [unicodedata.normalize("NFKC", l) if False else l for l in lines]
    hits = {}
    for name, rx in FAMILIES.items():
        idx = [i for i, l in enumerate(lines) if rx.match(l) and not (name == "ID「" and PARENT.search(l.strip()))]
        hits[name] = idx
    # 最も多く当たった型を採用(2件以上)。同数なら優先順。
    best = "ID「" if len(hits["ID「"]) >= 2 else max(FAMILIES, key=lambda n: (len(hits[n]) >= 2, len(hits[n]) if len(hits[n]) < 40 else 0))
    idx = hits[best]
    if len(idx) < 2:
        return "none", [("全体", "\n".join(lines).strip())]
    parents = [i for i, l in enumerate(lines) if PARENT.search(l.strip())]
    def parent_of(i):
        cand = [p for p in parents if p <= i]
        return PARENT.search(lines[cand[-1]].strip()).group(0).replace(" ", "") if cand and len(parents) >= 2 else ""
    qs = []
    for k, i in enumerate(idx):
        j = idx[k + 1] if k + 1 < len(idx) else len(lines)
        if len(parents) >= 2:   # 親見出しで本文を打ち切る
            nxt = [p for p in parents if p > i]
            if nxt: j = min(j, nxt[0])
        body = "\n".join(lines[i:j]).strip()
        pa = parent_of(i)
        head = lines[i].strip()
        m = re.match(r"●?\s*([A-Za-z][A-Za-z0-9]*「[^」]*」?)", head) if best == "ID「" else None
        label = m.group(1) if m else (pa + " " if pa else "") + head[:12]
        qs.append((label, body))
    return best, qs

def confidence(family, qs):
    """怪しいか(=AIに回すか)の判定"""
    if family == "none":
        return False, "設問が見つからない"
    if len(qs) < 2:
        return False, "設問が1個以下"
    return True, "ok"

if __name__ == "__main__":
    target = Path(sys.argv[1]); show = "--show" in sys.argv
    files = [target] if target.is_file() else sorted(p for p in target.rglob("*") if p.suffix.lower() in (".docx", ".pdf"))
    ok = 0
    for f in files:
        try:
            fam, qs = split(read_lines(f))
        except Exception as e:
            print(f"ERR  {f.name}: {e}"); continue
        good, why = confidence(fam, qs)
        ok += good
        print(f"{'OK ' if good else 'NG '} {fam:6s} {len(qs):3d}問  {f.name}" + ("" if good else f"  ← {why}"))
        if show:
            for lab, body in qs: print("    -", lab, "|", body[:50].replace("\n", " "))
    print(f"\n{ok}/{len(files)} ファイルで分割成功")
