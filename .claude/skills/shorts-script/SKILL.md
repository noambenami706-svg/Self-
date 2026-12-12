---
name: shorts-script
description: Turn a chosen true story into a 150-175 word Short script in the channel's 5-beat formula, with 5 scored hook options, fact sources, and on-screen notes per beat ready for the 3D storyboard. Use for "write the script", "give me hooks", "write the next video".
---

# Shorts script

Read `shorts3d/channel.md` (voice, banned words, claims policy) and the formula in
`viral-explainer-shorts` section 1 before writing.

1. **Facts first.** List every fact the story needs with two sources each. Anything disputed gets
   hedged wording ("police say", "the story goes"). Never invent a number, name or quote.
2. **Five hooks.** Write five first lines in different shapes (person-does-absurd-thing, "If you...",
   "The biggest X was solved by Y", the number, the contradiction). Run
   `python3 shorts3d/tools/hookcheck.py hooks.txt`. Show the top two that are SHAPED LIKE THE HITS,
   and answer the two judgement questions (ABSURD, CLOSED) for each in one line.
3. **Script** in 5 beats: hook / "You see," stakes / the doubt or the plan / escalation (countable)
   / reveal + payoff that lands ON the last word. 150-175 words, sentences of 6-14 words, 1-2 quoted lines.
   The last line should set up the first one for a loop.
4. **On-screen notes:** one line per clause, `[SHOT: set, characters, camera move]`, which becomes the
   `cue` list in `shorts3d/src/stories/<id>.tsx`.
5. Save as `shorts3d/scripts/<id>.txt` (narration only) and `<id>.notes.md` (sources + shots).

End with the copy block and: **ship it, or change it?**
