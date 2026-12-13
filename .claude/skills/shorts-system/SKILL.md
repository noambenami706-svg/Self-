---
name: shorts-system
description: Run the whole YouTube Shorts channel loop for the "Quiet Genius" heist/con/hidden-genius story channel - research what is working, pick the next topics, script, package, produce in 3D, schedule/publish, and review the numbers. Use for "make the next video", "what should I post", "plan my week", "when should I upload", "how is the channel doing", "connect to my YouTube".
---

# Shorts system: the weekly loop

One loop, seven stages, each with its own skill or tool. Everything builds on what already exists:
the story formula and style (`viral-explainer-shorts`), the 3D pipeline (`shorts3d/`), and the
channel file (`shorts3d/channel.md`). Read `channel.md` first, every time.

| # | Stage | Skill / tool | Gate (do not pass without it) |
|---|---|---|---|
| 1 | RESEARCH | `shorts-research` -> `tools/research.py` | 5 outliers (>=3x own-channel median) and the ONE pattern they share |
| 2 | PICK | this skill, "Picking" below | 3 topics that pass the topic test, user picks 1-2 |
| 3 | SCRIPT | `shorts-script` -> `tools/hookcheck.py` | 5 hooks written, top 2 shown, facts verified with sources |
| 4 | PACKAGE | `shorts-package` -> `tools/vendor/title.py` | title <= 40 chars, cover text <= 3 words, description + attribution |
| 5 | PRODUCE | `viral-explainer-shorts` (Three.js + ElevenLabs + Remotion) | stills QA'd, render spot-checked |
| 6 | PUBLISH | this skill, "Publishing" below -> `tools/youtube_api.py` | user says "ship it" |
| 7 | REVIEW | `shorts-review` -> `youtube_api.py stats/retention`, `vendor/retention.py` | ONE fix for the next video, written into `channel.md` -> Learnings |

Every stage ends with a block the user can copy, and the question: **ship it, or change it?**
Nothing is published without the user's explicit go.

## Picking (topic test)
A topic goes forward only if ALL are true:
1. **Paradox in one line:** the twist can be said as one absurd sentence (`hookcheck.py` passes).
2. **True and checkable:** two independent sources for every fact used; disputed details are worded as such.
3. **Visual object:** one physical thing the whole story turns on (the sandwich, the tower, the oil).
4. **A loser:** someone who mocks, chases, or is fooled, and pays for it at the end.
5. **Buildable:** the 3D sets mostly exist in `shorts3d/src/sets.tsx`, or the new set is one afternoon.
Keep a ranked backlog in `channel.md` -> Backlog.

## Cadence and timing
- **Start: 1 Short per day, same time every day, for 14 days.** For Shorts, consistency matters more
  than the exact hour. The Shorts feed keeps distributing a video for days, so a "perfect hour" is a
  small lever next to the hook and the first 3 seconds.
- **Starting slot (hypothesis, not data):** the audience is English-speaking and US-heavy, so post in the
  US afternoon (around 12:00-15:00 ET, about 19:00-22:00 Israel time). Schedule it in advance with `--publish-at`.
- **After 14 days, switch to the channel's own data:** YouTube Studio -> Analytics -> Audience -> "When your
  viewers are on YouTube" (the hour heatmap is only in Studio, not in the API), plus
  `youtube_api.py hours` for the day of week. Move the slot to the darkest hour band, then hold it.
- **Never post a backlog in bursts.** If a week goes wrong, skip a day rather than posting three at once.
- **Per week:** 7 Shorts at most; 1 of them can be a "cheap one" (re-cut of a winner with a new first line,
  or the most-asked question from comments).

## Publishing
- **Route A (works today):** I render + write the package, the user uploads in the YouTube app (2 minutes)
  and picks "Schedule".
- **Route B (API):** `tools/youtube_api.py` with the user's own Google Cloud OAuth (setup steps in the file
  header). It can upload with title/description/tags and a scheduled `publishAt`, and read stats and
  retention. Limit: until the Google project passes Google's API audit, API uploads are LOCKED private and
  cannot be made public in Studio. So until then: publish via Route A (user uploads the MP4 from the YouTube
  app with our package), and use the API for stats/research only. Cloud sign-in: `auth --device` (device flow
  gives the `youtube` scope only; Analytics retention/hours need a local `auth`). Quota ~6 uploads/day.
- ElevenLabs free plan: the description must credit `Voice: elevenlabs.io`, and monetized use needs a paid
  plan (re-generate voices after upgrading).

## What NOT to do
- Don't chase raw view counts of big channels; rank by multiple of their own median.
- Don't trust a single score. `hookcheck.py` is a checklist built from 15 hits, not a predictor.
- Don't copy another channel's characters, names, art, voice or scripts. The genre is shared; the work is ours.
- Don't buy views, sub4sub, or mass-tag. It hurts distribution and breaks YouTube's rules.
