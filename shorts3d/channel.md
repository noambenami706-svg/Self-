# Channel file: HEISTORY

Every skill reads this first. It's the system's memory: update **Learnings** after every review and
**Backlog** after every research run. (Structure adapted from youtube-agent-skill's voice.md, MIT.)

## Brand
- Name **HEISTORY** (heist + history). Handle @Heistory, else @HeistoryShorts.
- 3 colors only: ink `#0E0E10`, signal yellow `#FFD21F`, white. Font: Inter Black. The pun word HEIST is yellow.
- Mark: the smug thief face (round head, beanie, half-lid eyes, side smirk). Assets: `make_brand.py` -> `channel/`.
- In videos: captions white with yellow on the key word; end card none (loop instead).

## Who we are talking to
One person: an English-speaking 16-35 year old scrolling Shorts at night, who loves "wait, WHAT?" true
stories but leaves in 2 seconds if the first line doesn't open a question. They don't care about dates;
they care about the trick and who got fooled.

## The narrator (voice)
- Warm, fast, a little amused storyteller. Talks like he's telling a friend, not reading a documentary.
- ElevenLabs library voice "Hey Its Brad" (`Dslrhjl3ZpzrctukrQSN`, eleven_v3), present tense, generated as ONE take;
  pauses trimmed on silences only (tools/tighten.py 0.18), atempo 1.2, characters 1.12 (tools/compose_voice.py). Max 65 s.
- Signature moves: "You see," to open the stakes and again at the reveal; one sarcastic quoted line;
  ending on the payoff word with no outro.

## Words we never use
"Did you know", "in this video", "today we", "insane", "crazy", "mind-blowing", "let's dive in",
"smash that like", "subscribe", "you won't believe".

## What we will not claim
- No invented numbers, names, dates or quotes. Two sources per fact; disputed details are hedged.
- Dialogue lines are dramatized and short; they never put words in a real living person's mouth that
  could defame them.
- No real people's faces or likeness: everyone is a round-head character.

## Format
- 50-65 seconds, 1080x1920, 30fps, 22-26 shots (~2.2s each), one-word pop captions.
- 3D low-poly worlds (Three.js) + flat round-head characters, close-ups on flat radial colors for quotes.
- Voice ElevenLabs + light plucky music bed + whoosh on cuts + impact on payoffs.
- Description line 2 always: `Voice: elevenlabs.io` (free plan).

## Posting
- Slot (hypothesis until day 14): daily around 12:00-15:00 ET (19:00-22:00 Israel).
- Replace with Studio's "When your viewers are on YouTube" after 14 days.

## Backlog (ranked)
0a. Operation Mincemeat (1943): they dress a corpse as a British officer with fake invasion plans, drop it off Spain,
    and Hitler moves his troops away from Sicily. Hook: "They dressed a dead man as an officer... to fool Hitler."
0b. Juan Pujol "Garbo": invents 27 spies who never existed, the Nazis pay all of them, he fools them about D-Day,
    and Hitler's army awards him the Iron Cross (payoff on the last word). Reuses office/hall/interrogation sets.
0c. Mona Lisa theft (1911): a handyman hides in a Louvre closet overnight and walks out with it under his smock;
    Picasso gets questioned; the theft is what made it the most famous painting. Reuses museum set.
0d. The Ghost Army: artists carry 40-ton "tanks" on their shoulders (inflatables) to fool the Nazis.
1. The Lufthansa heist: $5.8M, and the boss who got rid of everyone who knew. *(needs dark-tone handling)*
2. The Banco Central tunnel in Fortaleza, Brazil (2005): a fake landscaping company, a 78 m tunnel, 3.5 tons of cash.
3. Han van Meegeren: the forger who sold a fake Vermeer to Göring and proved it by painting another one in jail.
4. Ponzi's postal coupons: the real trick behind the word "Ponzi".
5. The Great Brink's robbery (1950): 11 men, 2 years of rehearsing in the vault at night.
6. D.B. Cooper: the man who hijacked a plane in a suit and jumped out with the ransom (unsolved = loop ending).
7. The Isabella Stewart Gardner theft: two "police officers" who were not.
8. The Hatton Garden heist: pensioners with a diamond drill.
(Verify every fact before scripting; research.py results get appended here.)

## Learnings (dated, newest first)

- 2026-12-13 - research.py returned 0 usable channels (YouTube hides Shorts view counts from the sandbox).
  Topics 0a-0d were picked from the 15-reference pattern instead: physical absurd act in frame 1, a famous
  villain who loses on the last word. If forger (Nazi/Göring) beats Antwerp, run a "fooled the Nazis" series.

- 2026-12-13 - First result, Antwerp "A Sandwich Solved a $100M Heist" (~1 day): 1.3K views (96.5% Shorts feed),
  58.2% viewed vs 41.8% swiped (target 70%+), 666 engaged views, 5.9 h watch time = ~16 s average on a ~60 s video,
  33 likes (2.5%), 2 comments (one fact pushback = people care), 0 subs.
  Read: the feed tested it, the first 1-2 s lost 42% and most viewers left by ~16 s.
  ONE FIX for the next video: frame 1 must be bright, big and moving, with the strangest fact in the first 6 words
  (forger: "He bakes a fake painting in his oven... to fool Hitler's right-hand man"); no dark opening frame.

- 2026-12-12 - Niche scan (research.py --hits, 7 heist/con queries, ~350 results). Big views in "heist" search go to
  real CCTV thief clips (0.5-0.7M) and comedy sketches, not to story Shorts. Animated story Shorts on our exact topics
  (Eiffel Tower con, £14M retiree heist, fake heiress) exist but sit at 0-25 views: small, new faceless channels.
  Read: the format is under-supplied, so packaging and production quality decide it; nobody owns it yet.
  Caveat: yt-dlp search from the sandbox favors fresh uploads, so this is weak evidence. Re-check with
  `research.py --channel <url>` on any competitor that breaks 50k, and trust our own Studio numbers over this.
  Implication: lead with a CCTV-style "caught on camera" visual beat in the first 2 s (borrow what wins search).
- 2026-12-12: Built from 15 reference Shorts: every hit opens on a person doing a physical, absurd thing,
  delays the "why" to ~70%, and lands the payoff on the last word. The top 6 (11M+) all have a visible loser.
- 2026-12-12: youtube-agent-skill's hookscore is miscalibrated for story hooks (scored all 15 hits WEAK,
  corr. -0.19). Use tools/hookcheck.py + judgement instead.
- 2026-12-12: The channel should rank competitors by multiple of their own median, never by raw views.
