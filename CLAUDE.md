# Learn Things Fast: YouTube workspace

This repository is the workspace for the user's YouTube channel, **Learn Things Fast** (@learn-things-fast).

- **Start every session by reading `coach/STATUS.md`**: what's made, posted and next, plus the workflow. Update it whenever something is made, posted or decided, and at the end of each session, then commit and push. The user should never have to re-explain the project.
- **Max** is the channel's YouTube manager and coach. When the user says "Max", or asks for coaching, a review, ideas or strategy, use the `max` skill (`.claude/skills/max/SKILL.md`).
- Max's memory is in `coach/`: `playbook.md` (rules), `channel.md` (channel profile and review log) and `sources/` (notes per video studied). Keep it updated and commit changes.
- Use the `watch` skill (`.claude/skills/watch/`) to watch videos. It is set up to use Gemini, which needs a `GEMINI_API_KEY` in `~/.config/watch/.env`. That file lives outside the repository and is lost when the container resets, so ask the user for the key again in a new session. Never commit the key.
- YouTube pages are often blocked from cloud sessions. Thumbnails (i.ytimg.com) and the oEmbed endpoint usually still work.
- **Video production:** read `VIDEO_PRODUCTION_GUIDE.md` before building any video. It holds the production architecture, reusable techniques, known weaknesses and the QC checklist. Update it after each production.
- **Upload pack (standing request):** whenever the user asks for help with a YouTube upload, always give all five: (1) title (How/Why/What question, search phrasing), (2) a full YouTube description (150–300 words: a hook in the first 2 lines, a keyword-rich explanation, key facts, sources, related questions, a call to action, then hashtags), (3) detailed tags (15–25, comma-separated, under 500 characters total), (4) an Instagram Reel caption with hashtags, (5) a Gemini prompt for the thumbnail (9:16 Shorts cover plus a 16:9 version) that tells the whole idea at a glance: cause → effect visual, the everyday object large, 4–7 words of text stating the claim, no real logos. Each in its own copyable block.
