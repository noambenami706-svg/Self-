---
name: shorts-review
description: Review how published Shorts performed - views, retention leaks, comments - and end with ONE fix for the next video, written into the channel file. Use for "how did the video do", "why did it flop", "read my retention", "reply to comments", "audit my channel".
---

# Shorts review

An audit that lists twenty problems avoids the one that matters (yt-audit, MIT). This ends in ONE fix.

## Inputs
- `python3 shorts3d/tools/youtube_api.py stats --last 20` (or the user pastes numbers from Studio).
- Retention per video: `youtube_api.py retention VIDEO_ID -o r.csv` then `python3 shorts3d/tools/vendor/retention.py r.csv`
  (or Studio -> video -> Analytics -> Engagement -> download "Audience retention").
- Comments pasted by the user.

## Reading Shorts numbers
- **Viewed vs swiped away** (Studio, Shorts only) is the hook's report card. If most people swipe, fix the
  first line and the first frame, nothing else.
- **Retention cliffs:** name the second and the words being said there (retention.py `--transcript`
  with the voice.words.json converted to srt). A cliff at 15-25s usually means the stakes beat is slow.
- **Over 100% average view duration** means people re-watch: the loop works, keep that ending style.
- Compare each video against the channel's own median, not against Rick's numbers.

## Comments (from yt-comment)
Triage into Questions (next topics, note repeats), Corrections (if right, say so and fix the pinned comment),
Praise (a few short, specific replies), Bait (no reply). Replies under 30 words, in the channel voice.

## Hand back
1. The ONE biggest fix and exactly what changes in the next script/render.
2. Three things that are working (specific), so we don't break them.
3. What not to change yet.
Append the fix to `shorts3d/channel.md` -> Learnings, dated. That file is the system's memory.
