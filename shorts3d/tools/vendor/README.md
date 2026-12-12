Vendored from https://github.com/Jakeschincariol/youtube-agent-skill (MIT, see LICENSE-youtube-agent-skill):
- title.py      title + cover-text linter (length, mobile cut, duplication, vagueness)
- retention.py  reads a YouTube Studio audience-retention export: hook leak, cliffs, slide
- hooks.json    21 hook formulas (used for tagging titles in research.py)
Not vendored: hookscore.py. Tested against our 15 reference Shorts (0.4M-33.9M views) it scored every
hit "WEAK" and its rank correlation with views was -0.19: it is built for talking-head "you" hooks, not
third-person story hooks. hookcheck.py replaces it for this format.
