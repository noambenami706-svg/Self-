---
name: shorts-package
description: Write and lint the title, cover-frame text, description, hashtags and pinned comment for a finished Short. Use for "title ideas", "write the description", "what should the cover say", "package this video".
---

# Shorts package

Title and cover text are ONE unit (from yt-package, MIT): the cover must not repeat the title.

1. Write 10 titles. Rules: **<= 40 characters** (mobile Shorts feed), the hook object in the first 3 words,
   a name, a number or a place beats any adjective, at most 2 all-caps words, and never the answer.
2. `python3 shorts3d/tools/vendor/title.py titles.txt` -> show the top 3 with their issues; pick one.
3. **Cover frame:** choose the most absurd frame of the hook from the render (export with ffmpeg) plus
   <= 3 words that ADD to the title (e.g. title "The Diamond Heist Solved by a Sandwich" / cover "$100M MISTAKE").
4. **Description:** line 1 = the hook as a question in the words people search
   ("How did a sandwich solve a $100 million heist?"); line 2 = `Voice: elevenlabs.io` (required on the free
   plan); then 3 hashtags: `#shorts` + 2 topic tags (#heist #truecrime / #history #science).
   Tags field: 5-10 spellings and names only (Antwerp, Notarbartolo, diamond heist). Tags barely matter.
5. **Pinned comment:** one question that starts an argument ("Would you have trusted him?"). Pin the
   question most people have, not the nicest comment.

End with the copy block and: **ship it, or change it?**
