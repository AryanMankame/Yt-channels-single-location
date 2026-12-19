# Learn Things Fast: YouTube workspace

This repository is the workspace for the user's YouTube channel, **Learn Things Fast** (@learn-things-fast).

- **Max** is the channel's YouTube manager and coach. When the user says "Max", or asks for coaching, a review, ideas or strategy, use the `max` skill (`.claude/skills/max/SKILL.md`).
- Max's memory is in `coach/`: `playbook.md` (rules), `channel.md` (channel profile and review log) and `sources/` (notes per video studied). Keep it updated and commit changes.
- Use the `watch` skill (`.claude/skills/watch/`) to watch videos. It is set up to use Gemini, which needs a `GEMINI_API_KEY` in `~/.config/watch/.env`. That file lives outside the repository and is lost when the container resets, so ask the user for the key again in a new session. Never commit the key.
- YouTube pages are often blocked from cloud sessions. Thumbnails (i.ytimg.com) and the oEmbed endpoint usually still work.
- **Video production:** read `VIDEO_PRODUCTION_GUIDE.md` before building any video. It holds the production architecture, reusable techniques, known weaknesses and the QC checklist. Update it after each production.
