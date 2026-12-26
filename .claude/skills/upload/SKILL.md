---
name: upload
description: Uploads finished Shorts to YouTube Studio and Instagram through Claude in Chrome. Attaches the video, fills in every detail, sets the cover and schedules it. Use when the user says upload, post or schedule a video, or asks for the ElevenLabs website to be used for a voiceover.
---

# Upload with Claude in Chrome

The user hates uploading by hand. Do every click for them. They only make sure the right accounts are open.

**The user's usual way is the Chrome side panel:** give them paste-ready prompts from `coach/chrome-prompts/` (copy the newest set and swap the texts). The steps below are for a session that has the Chrome tools itself.

## 0. Can this session do it?

- Needs the `mcp__claude-in-chrome__*` tools, so a session **on the user's own computer** (Claude desktop app, or `claude --chrome`).
- No such tools (a cloud session)? Don't try. Make the kit there (`production/tools/upload_kit.sh`), send the zip with the file tool, and tell the user to open this project on the computer and say "upload".
- Read the `chrome-browser` skill first if it is listed. Work in a new tab.

## 1. Find the kit

The user downloads one zip per batch, such as `puzzles-7-11.zip`. Look in the Downloads folder for the newest `puzzles-*.zip` or folder, and unzip it next to itself. Inside, one folder per video:

- `video.mp4`: under 10 MB, because the extension attaches at most 10 MB at a time.
- `pack.md`: title, description, tags, pinned comment, Instagram caption. Copy the text inside the code blocks **exactly**. Never rewrite it.
- `cover.png`: may be missing. Then look in Downloads for a newer image that fits this video, show it, and ask. A Gemini image has a small star in the bottom right corner: clean it with `production/tools/clean_thumb.py` first.

## 2. Check the accounts. Stop if either is wrong

- **YouTube Studio** (`https://studio.youtube.com`): the channel name, top left, must be **Sharpen Your Mind** for puzzles and **Learn Things Fast** for science Shorts.
- **Instagram** (`https://www.instagram.com`): open the profile. It must be the account of the same channel.
- Wrong account or a login page: stop and tell the user. Never switch accounts, type a password or a code, or solve a CAPTCHA.
- In Studio, open Content, Shorts, and note the titles that already exist, also drafts and scheduled ones. **Never upload a title twice.** Note the last scheduled date.

## 3. Agree on the dates once

- Default: one a day at **8:30 PM India time**, starting on the first free day after the last scheduled one, in puzzle order.
- If the user's message already names the videos and the start date, that is the go-ahead to **schedule**. If not, show one small table (video, title, cover yes/no, date and time) and ask once for the whole batch.
- **The very first run is a trial:** one video only. Fill in everything, stop before the last click, show a screenshot, and ask.
- Only schedule. Press Publish now only if the user asks for that in words.

## 4. YouTube, per video

1. Create, Upload videos. Attach `video.mp4` through the page's file field with the file upload tool. Don't open the system file window: you can't see it.
2. **Title:** clear the field first (Studio puts the file name there), then paste. **Description:** paste.
3. **Thumbnail:** upload `cover.png`. Studio on a computer accepts custom covers for Shorts if the channel is phone-verified. If the button is missing, carry on and report it.
4. **Playlist:** Sharpen Your Mind Puzzles. Create it (public) if it doesn't exist.
5. **Audience:** "No, it's not made for kids". This matters: made-for-kids switches comments off, and the comments are the whole idea.
6. **Show more:** Altered content: No (it is clearly animation). Tags: paste. Category: Education. Comments: on.
7. Next, Next. Wait for the checks. A copyright or policy warning: stop and report it.
8. **Visibility:** Schedule, the agreed date and time. Check the time zone shown is India.
9. Read the page back before the last click: channel, title, cover, audience, date, time. Then Schedule. Save the video link.

## 5. Instagram, per video

1. Create, Post, attach the same `video.mp4`. **Set the crop to 9:16** (it starts square and cuts off the text).
2. **Cover:** upload `cover.png` if the page offers it. Reports differ on whether the website does. If it doesn't, pick a clear frame with the title text, and tell the user the cover can be changed in the phone app.
3. **Caption:** paste the Instagram caption.
4. **Schedule** at the same date and time if the page offers it. If it doesn't, try Meta Business Suite (`https://business.facebook.com`), but only if the account is already connected there. Otherwise stop before Share and ask: post now, or come back at the time?

## 6. After a video goes live

The pinned comment only works once the video is public. When the user says "pin the comments": open each live video as the channel, post the text under "Pinned comment", and pin it. Post nothing else, and don't answer, like or heart comments unless asked. YouTube's suggested replies are often wrong on puzzles.

## 7. Never

- Never show the answer anywhere: title, description, comments, cover.
- Never delete or change a video that is already there.
- Never use Uplika.
- The same step fails three times: stop, say which one, and leave the draft as it is.

## 8. Finish

Report one table: video, YouTube link, date and time, cover set or not, Instagram status, and anything left for the user. Then update `coach/STATUS.md`, commit and push. If the page looked different from these steps, correct this file, so the next run is faster.

## Voices

Use the ElevenLabs **website** in Chrome, not the API or the connector (the user's choice). The prompt is `coach/chrome-prompts/voice-new-TEMPLATE.txt`: voice "Mike Mills - eLearning & Training", one Generate per script, about one credit per character, download the MP3.
