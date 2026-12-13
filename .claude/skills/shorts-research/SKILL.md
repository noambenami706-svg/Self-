---
name: shorts-research
description: Find what is working right now in the channel's niche (heists, cons, hidden-genius history and science stories) and rank it by how far each Short beat its own channel's median, then name the shared pattern and turn it into topics we can make. Use for "what's working", "find viral videos", "competitor research", "what should the next video be about".
---

# Shorts research

Method adapted from yt-viral (MIT, Jake Schincariol): **multiple over each channel's own median** is the
only number that is about the video and not the channel's size.

```bash
cd shorts3d/tools
python3 research.py --query "heist true story shorts" --query "con man true story shorts" \
  --query "animated history story shorts" --top-channels 8 --per-channel 15 -o /tmp/research.json
python3 research.py --channel https://www.youtube.com/@SOMECHANNEL --per-channel 20   # one channel deep
```

Public metadata only (no login, no downloads). Channels with fewer than 4 Shorts are skipped.

## What to hand back
1. The top 5 by multiple (>= 3x is an outlier), with views, channel median and title.
2. The ONE structural thing they share: hook shape, object, loser, length, or topic family. Say clearly
   that this is a judgement about titles and stories, not proof of why they worked.
3. Three topics WE could make this week that use that pattern and pass the topic test in `shorts-system`.
   Topics, not copies: a different true story with the same engine.
4. Append the useful finds to `shorts3d/channel.md` -> Backlog and -> Learnings.

Refresh this every 1-2 weeks; niches move.
