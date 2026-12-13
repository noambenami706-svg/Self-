#!/usr/bin/env python3
"""hookcheck.py - lint the first line of a story Short against what our reference hits share.

    python3 hookcheck.py --hook "He sold the Eiffel Tower to a scrap dealer, and got a bribe on top."
    python3 hookcheck.py hooks.txt        # one per line, ranked by number of checks passed

This is a CHECKLIST, not a predictor. The rules are what all 15 reference Shorts (0.4M-33.9M views,
see shorts-studio/ANALYSIS.md) have in common, plus the anti-patterns that kill a story hook. With 15
examples nothing here is statistically calibrated: a pass means "shaped like the hits", nothing more.
It replaces yt-script/hookscore.py, which scored every one of those hits WEAK (rank corr. -0.19).

The two questions a script can't answer are printed for the writer (you or Claude) to judge:
  ABSURD   would a stranger say "wait, why would anyone do that?"
  CLOSED   does the line make the viewer need the END of the video (not the next sentence)?
"""
import re, sys

ACTION = re.compile(r"^(he|she|they|one man|a man|a woman|this (man|guy|woman|kid)|the \w+)\s+(\w+ed|sold|made|cut|dug|bent|built|sawed|saw|drew|hid|stole|threw|fed|put|paid|bet|lit|shot|ran|sent|left|told|wrote|kept|took|gave|ate|drove|rolled|painted|poured)\b", re.I)
IFCLAIM = re.compile(r"^(if (you|every|a|an|the)\b|there'?s an?\b|the (biggest|smallest|strangest|only|first|last)\b)", re.I)
EXPLAINS = re.compile(r"\b(because|which (is|means)|so that|that's why|the reason)\b", re.I)
META = re.compile(r"\b(in this video|today|let'?s|did you know|subscribe|welcome|story time|guys)\b", re.I)
TWIST = re.compile(r"\b(but|yet|and (got|still|never|then)|without|instead|by an?|twice|nobody|never|only|on top)\b", re.I)
VAGUE = re.compile(r"\b(amazing|incredible|insane|crazy|unbelievable|shocking|epic|mind[- ]?blowing)\b", re.I)
CONCRETE = re.compile(r"\b(\d[\d,.]*|[A-Z][a-z]+(?: [A-Z][a-z]+)*)\b")

def words(t): return re.findall(r"[A-Za-z0-9'$%-]+", t)

def check(h):
    h = h.strip(); n = len(words(h)); first = " ".join(words(h)[:12])
    named = [m for m in CONCRETE.findall(h)[1:] if m]  # numbers / proper nouns after the first word
    res = [
        ("ACTION", bool(ACTION.search(first) or IFCLAIM.search(h)), "open on a person doing a physical thing (He sold.../They painted...) or a flat absurd claim (If you.../The biggest...)"),
        ("LENGTH", 7 <= n <= 18, f"{n} words - the hits are 7-18 (about 3-5 seconds spoken)"),
        ("NO-ANSWER", not EXPLAINS.search(h), "the hook must not explain itself - cut the 'because' half, the reveal lives at 70%"),
        ("NO-META", not META.search(h), "no channel talk: no 'today', 'in this video', 'did you know'"),
        ("TWIST", bool(TWIST.search(h)) or " and " in h or "," in h or n <= 10, "add the contradiction (but/yet/and got/by a...) or keep it so short the absurdity carries it"),
        ("CONCRETE", bool(named) or bool(re.search(r"\b(oil|gold|tree|pink|holes|mirror|button|sandwich|tower|bridge|railroad|loop|bomb|tunnel|spike|toilet)\b", h, re.I)), "name a concrete object, number or place - things, not adjectives"),
        ("NO-HYPE", not VAGUE.search(h), "drop hype adjectives; the object does the work"),
    ]
    return res

def main():
    a = sys.argv[1:]
    if "--hook" in a: hooks = [a[a.index("--hook") + 1]]
    elif a: hooks = [l for l in open(a[0]).read().splitlines() if l.strip()]
    else: print(__doc__); sys.exit(1)
    SOFT = {"TWIST", "CONCRETE"}
    scored = sorted(((sum(ok for _, ok, _ in check(h)), h, check(h)) for h in hooks), key=lambda x: -x[0])
    for s, h, res in scored:
        hard_fail = [n for n, ok, _ in res if not ok and n not in SOFT]
        verdict = "SHAPED LIKE THE HITS" if not hard_fail else "REWRITE (" + ", ".join(hard_fail) + ")"
        print(f"\n  {h}\n  {'-' * min(72, len(h))}\n    {verdict}   passed {s}/{len(res)}")
        for name, ok, why in res:
            tag = "ok" if ok else ("~ " if name in SOFT else "x ")
            print(f"    {tag}  {name:<10}" + ("" if ok else f" {why}"))
        print("    ??  ABSURD     would a stranger say 'wait, why would anyone do that?'")
        print("    ??  CLOSED     does it make them need the ENDING, not just the next line?")

if __name__ == "__main__":
    main()
