---
name: viral-explainer-shorts
description: Write, storyboard and render ~60s vertical YouTube Shorts in the "quiet genius" animated-explainer format (round-head 2D characters, everyone laughs at a weird decision, a hidden science/history mechanism pays it off). Use when the user asks for a new Short, a script, a batch of video ideas, channel assets, or to analyze a reference channel in this style.
---

# Viral explainer Shorts ("Quiet Genius" format)

Built from a frame-by-frame study of 15 top Shorts on a reference channel in this genre
(0.37M–33.9M views each, 30 frames per video, plus full transcripts). The analysis notes are in
`shorts-studio/ANALYSIS.md`. The render pipeline is in `shorts-studio/`.

## 1. The story formula (the main reason these go viral)

Every winning video is the SAME 5-beat machine, about 150–175 spoken words, 55–67 seconds:

| Beat | Time | What happens | Example line |
|---|---|---|---|
| **1. Absurd hook** | 0–3s | One sentence: a person does something that sounds stupid/insane. Past tense, concrete, visual. Often "He [verb]ed X… but [twist]." Or "If you X, Y happens." | "He sawed gaps into a railroad every 39 ft." / "If you flush the toilet on a spaceship, you'll never make it back to Earth." |
| **2. "You see," stakes** | 3–12s | Literally starts with **"You see,"**. A race, a deadline, an enemy, money on the line. | "You see, two companies are racing to build a railroad…" |
| **3. Mockery** | 12–30s | An authority (boss, captain, colonel, rival, crowd) mocks him with ONE punchy quoted insult line. He doesn't argue, he doubles down. The rival does the "obvious" thing and wins at first. | "You're wrecking my railroad." / "We're about to get boarded, and you're making soup?" |
| **4. Escalation + reversal setup** | 30–45s | Time skip ("Then summer comes…", "That night…", "The next morning…"). Tension rises on BOTH sides. Use countable escalation ("In May… By July…", "One. Two. Three.", "1, then 2, then 30"). | |
| **5. The reveal + payoff** | 45–65s | The second **"You see,"** (or "Well, it's called X"): explain the real mechanism in 2–3 simple sentences with an everyday analogy (blowing on soup, a car taking a hairpin turn, pushing a swing). Then the payoff image: the rival or mocker gets destroyed, the hero is vindicated. **End abruptly on the payoff word, with no outro and no CTA.** That makes people re-watch (loop). | "…and drops straight onto the pirates'" (the video literally cuts mid-sentence) |

Rules that keep retention high:
- Mention the core object in the first 2 words on screen. No intro, no "did you know".
- One idea per sentence; ~2.6 words/sec; sentences 6–14 words.
- Exactly 1–2 quoted lines of dialogue, sarcastic and funny ("Barbie's going to love it in here.").
- Keep the mechanism a mystery until ~70% through. Ask the viewer's question out loud: "But why?", "Wait, what?", "So how does this keep happening?"
- The hero is an underdog: youngest engineer, new guy, the cook, the prisoner.
- Real mechanism, true or historically grounded (thermal expansion, target fixation, risk compensation, salting, storm oil). Credible plus surprising is what makes the video shareable.
- Titles: 4–7 words, curiosity, no clickbait caps: "Why X Did Y", "How One X Stopped Y", "The X That Y", "This Shape Saved X". Title = the hook object, NOT the answer.

## 2. Visual style (what 30 frames per video showed)

- **Characters:** flat 2D "sticker" people: big round white head (no hair or minimal), thick black outline,
  dot eyes, tiny expressive mouth/brows, small colored torso, stick arms/legs. Identity comes from **hats/props**
  (chef hat, captain cap, shako, sheriff hat, beret). Emotion = face only: smug half-lids, purple/red angry face
  with steam puffs, huge shocked eyes. Characters are composited into 3D scenes with **soft contact shadows**.
- **Worlds:** saturated, sunny, low-poly / game-engine 3D environments (Unity/Unreal-like): canyons, ships, prisons,
  forts. Strong blue skies, warm orange/red accents, rim light, golden hour for climaxes, deep blue for night/storm.
- **Camera:** a new shot every **~2–3 seconds** (~25–30 shots per video). Slow push-ins, low dramatic angles, whip
  zooms at every cut, POV shots (driver seat, periscope), quick shake on yelling and impacts.
- **Close-ups for dialogue:** the mocker's quote is a tight face close-up, often with a motion-lines/flat-color
  background. That reaction shot is the meme moment.
- **Captions:** ONE word at a time, center screen (~65–72% height), white heavy sans-serif with thick black outline,
  pop-in scale. Numbers highlighted. During close-ups the caption moves up (~30% height) to clear the face.
- **Climax:** explosion / collapse / wave hits right on the final word, then the video ends. The last frame often
  matches the first scene so it loops.
- **Audio:** one warm, fast, conversational male narrator (storyteller tone, slight smile), light plucky music
  bed underneath, whooshes on cuts, impact SFX on the payoff.

## 3. Production pipeline (in this repo)

```
shorts-studio/
  engine.py                 # renderer: characters, scene helpers, captions, music, camera
  preview.py                # one frame per shot into a contact sheet (QA in 1 second)
  stories/<name>.py         # VOICE + SHOTS list (cue word -> draw function, zoom, shake, flash, capy)
  make_channel_art.py       # avatar + banner
  out/                      # final MP4s (1080x1920, 30fps, H.264/AAC)
```

Steps for a new video:
1. **Pick the topic** with section 4 below and write the script with the 5-beat formula (150–175 words).
2. **Voice + word timings** (edge-tts, through the session's proxy CA):
   `python3 tools/tts.py script.txt en-US-AndrewMultilingualNeural +10% v3`, which writes `v3.mp3` and `v3.words.json`.
   (tts.py patches `certifi.where` to `/root/.ccr/ca-bundle.crt` in the cloud sandbox.) Target duration 55–67s.
3. **Storyboard**: one shot per sentence or clause, 20–28 shots. Each shot has a `cue` (the first words of the
   clause it starts on), a `draw(img, d, lt, p, t)` function, and camera options.
4. **Preview**: `python3 preview.py stories/x.py <workdir> sheet.jpg` and look at it. Fix composition before rendering.
5. **Render**: `python3 engine.py stories/x.py <workdir> out/x.mp4` (~1–2 min per video).
6. QA: extract 1 frame per 4s and view. Check captions are readable and characters are not cut off.
7. Upload kit: title, description (2 lines + 3 hashtags), and pinned comment asking a question.

## 4. Topic finder (repeatable)

A good topic = **an action that looks dumb + a real hidden mechanism + a rival who can be destroyed by it.**
Mine these veins: physics of everyday things (expansion, resonance, friction, pressure), human psychology
(target fixation, risk compensation, color effects), military/historical tricks (decoys, camouflage, fuses),
scams and the trick that beat them, space/ocean oddities, engineering "imperfections" that are on purpose.
Ready backlog: why bridges have expansion joints with teeth; why pilots dump fuel before landing; why old
lighthouses rotated; why runways are grooved; why ships have bulbous bows; why grain silos explode; why
golf balls have dimples; why mirrors in elevators reduce complaints; why trains have cone-shaped wheels
(verify every fact before writing).

## 5. Posting playbook
- Post 1–2 Shorts/day at a consistent time; first 3–5 uploads decide the early audience. Do not delete underperformers.
- Title ≤ 50 chars; description: first line restates the hook as a question, then 3 hashtags (#shorts #history #science).
- Pinned comment: an argument starter ("Would you have trusted him?").
- Make the thumbnail frame (Shorts cover) the most absurd image of the hook.
- Never reuse another channel's characters, names, art or voice. This format is a genre; the art and stories here are original.
