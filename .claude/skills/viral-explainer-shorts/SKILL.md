---
name: viral-explainer-shorts
description: Write, storyboard and render ~60s vertical YouTube Shorts in the "quiet genius" animated-explainer format (round-head 2D characters, everyone laughs at a weird decision, a hidden science/history mechanism pays it off). Use when the user asks for a new Short, a script, a batch of video ideas, channel assets, or to analyze a reference channel in this style.
---

# Viral explainer Shorts ("Quiet Genius" format)

> **Master checklist: `shorts3d/reference/RULES.md` (44 rules). Every script and storyboard must pass all of them before rendering.**

> Part of the **shorts-system** loop (research -> pick -> script -> package -> PRODUCE -> publish -> review).
> This skill is the PRODUCE stage and the style bible. Read `shorts3d/channel.md` first.
> Tools: `shorts3d/tools/` (research.py, hookcheck.py, youtube_api.py, vendor/title.py, vendor/retention.py).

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

## 3. Production pipeline (default: Three.js + ElevenLabs + Remotion)

```
shorts3d/
  scripts/<id>.txt          # the narration (150-175 words)
  elevenlabs_voice.py       # ElevenLabs TTS + character alignment -> public/<id>/voice.mp3 + voice.words.json
  make_sprites.py           # exports the round-head characters (roles x expressions x arms) as transparent PNGs
  src/kit.tsx               # 3D kit: ShotScene camera rig (push-in, orbit, shake), Sky, Lights (soft shadows),
                            #   Box/Cyl/Ball/Bar, Tree, Char (flat billboard character + contact shadow), Sparkles, Explosion
  src/sets.tsx              # reusable sets: Eiffel Tower, Paris, hotel suite, train, vault, vault door, diamonds,
                            #   keypad, spy cam, heat sensor, office tower, car, highway, forest, sandwich, newspaper, labels
  src/Short.tsx             # Remotion composition: shot sequencing from cue words, whip-zoom cuts, flashes,
                            #   one-word pop captions, vignette + color grade, voice + music + whoosh/impact SFX
  src/stories/<id>.tsx      # the storyboard: [{ cue, render(dur) => <ShotScene ...>, flash?, capTop? }]
  preview.mjs / preview_frames.mjs   # stills for QA (every N seconds, or FRAMES=...)
  render.mjs                # final 1080x1920 30fps H.264 (~5-10 min per 60s video on 4 CPUs)
```

Steps for a new video:
1. Pick the topic (section 4) and write `scripts/<id>.txt` with the 5-beat formula.
2. Voice: `python3 elevenlabs_voice.py <id>` (ElevenLabs key comes from the environment's network secret;
   fallback for drafts: `python3 ../shorts-studio/tools/tts.py scripts/<id>.txt en-US-AndrewMultilingualNeural +8% public/<id>/voice`).
3. Music bed: `music_bed()` from `shorts-studio/engine.py` -> `public/<id>/music.wav`.
4. Storyboard `src/stories/<id>.tsx`: 22-26 shots, one per clause, ~2.2s each. Each `cue` = the first words of the
   clause (resolved against the word timings). Mix wide establishing shots, character two-shots, prop macros,
   and flat-color close-ups for every quoted line (`Closeup`, `capTop: true`, `flash: true`). Register it in `src/Root.tsx`.
5. New roles/hats: add to `ROLES` in `make_sprites.py` (and a hat in `shorts-studio/engine.py`), re-run it.
6. QA: `node preview.mjs <id> /tmp/x 2.2` and look at every still. Common bugs: the camera inside a wall or building
   (pull back or raise the fov), scenes too dark (raise ambient light), characters clipped by ceilings or the frame edge.
7. Render: `node render.mjs <id> out/<id>.mp4`, then spot-check frames with ffmpeg.

## 4. Topic finder (repeatable)

**Best-performing niche so far: true heists and famous cons.** A near-perfect plan, one tiny human mistake or one
genius twist, real names, places and numbers ($100M, 7,000 tons). Hook = the twist stated as a paradox
("The biggest diamond heist in history was solved by a sandwich." / "He sold the Eiffel Tower to a scrap dealer,
and got a bribe on top."). Backlog: the Lufthansa heist, the Banco Central tunnel in Fortaleza, the Isabella Stewart
Gardner theft, Frank Abagnale's checks (and the doubts about his story), the Great Brink's robbery, the forger Han van Meegeren
fooling the Nazis, D.B. Cooper, the Hatton Garden pensioners, Ponzi's postal coupons. Verify every fact.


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

## Hard rules from the frame-by-frame reference (shorts3d/reference/railroad_breakdown.md)
1. Frame 1 shows the hero DOING the weird action, big in frame, with visible danger.
2. Stakes and mockery live in the world: signs, newspapers, crowds - no floating labels.
3. Every story has a mocker (boss/rival) who says one quotable insult, twice (beat 2 and right before the turn).
4. Show the rival winning and enjoying it (luxury, tea, umbrella) so the fall feels earned.
5. Give the hero's "failure" a funny name/sound the public repeats.
6. Make the hidden mechanism visible: colour ramps, macro close-ups, everyday measuring objects (coin, paper).
7. Characters 40-70% of frame height in most shots; reactions = face colour + particles on the exact word.
8. Bright saturated daylight worlds, complementary palette, textured surfaces. No dark empty rooms.
9. Mix long moving shots (3-7 s fly-throughs) with fast cuts; not one cut per word.
10. Spectacle lands on the last word, then hard-cut to frame 1 so the video loops.
11. The hero is an underdog, not a know-it-all; one narrator joke against him ("Does he know what he's doing? Not really.").
12. A diegetic deadline or setback (banner "OPENING TOMORROW", a crushed test) in the middle.
13. Before the payoff, explain the mechanism with an everyday analogy shot (car on a hairpin at 5 vs 60), then a clean shot with a glow trail on the critical spot.
14. Night = moonlit blue with stars, string lights and rim light. Never a black empty room.
15. Final shot: the spectacle behind, the hero's reaction in the foreground, then cut to frame 1.
16. Costume = role (chef hat, captain bicorne, pirate bandana). The hero's job explains why he has the weird tool.
17. The hero says ONE calm, cryptic line ("Trust the oil."); the mocker and the enemy get the loud lines.
18. The explainer opens with a question to the viewer ("Ever blown on a bowl of soup?"), uses a household object in macro, and match-dissolves back to the story.
19. Toon look: black outlines + cel shading on props, water and smoke; cartoon explosions, never realistic fire.
