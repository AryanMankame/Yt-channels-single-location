---
name: gemini-thumbnail
description: Make a YouTube or Reel thumbnail or cover in Gemini through Chrome, remove the Gemini sparkle logo, and hand back a ready file. Use when asked for a thumbnail or cover.
---

# Gemini thumbnail

The user gives a video title, script or topic. Write the prompt, run it in Gemini, clean the logo off and send the finished file. Do not ask the user to write or paste a prompt. Running this skill on their request covers sending the prompt to Gemini and downloading the image it makes.

## 1. Decide, without asking
- **Versions:** make both, 9:16 (1080x1920) and 16:9 (1280x720), one prompt each, unless the user asks for one.
- **Story:** the picture tells cause -> connection -> effect at a glance. Take all three from the script.
- **Headline:** the video's claim in 4 to 7 words, in capitals. Pick the one KEY WORD that makes people curious.
- **Labels:** two short lower-case labels, one naming the cause and one the effect.
- Ask only if there is no title, script or topic to work from.

## 2. Write the prompt
This is the style of the user's most viewed videos. Fill in the brackets and keep the rest. LAYOUT is:
- 9:16: size `vertical 9:16 image (1080x1920)`, cause at the top, effect at the bottom with its main subject above the bottom 20%, headline across the middle.
- 16:9: size `horizontal 16:9 image (1280x720)`, cause on the left, effect on the right, headline along the top.

```
Create a [size] thumbnail. It must tell a clear cause-and-effect story at a glance:
1. CAUSE ([top / left]): [big, bright picture of the cause]. Small dark navy label pill with a cyan outline: "[cause label]".
2. CONNECTION: [a glowing stream or trail that travels from the cause to the effect].
3. EFFECT ([bottom / right]): [the everyday object or place, large, showing what changed]. Small label pill: "[effect label]".
TEXT: bold white sans-serif with a dark shadow, large and readable on a phone: "[HEADLINE]". Put a thin blue (#3B82F6) rectangular selection box with small square corner handles around the word "[KEY WORD]". Put the text [across the middle / along the top].
STYLE: [dark background colour at the top fading to a second colour at the bottom]; glossy, cinematic, high contrast, a modern science-explainer look. No logos, no watermarks, no radiation warning symbols, and no text other than the headline and the two labels.
```

Gemini refuses some wording. Draw it as a stylised illustration and keep these out of the prompt: election, vote, ballot, weapon, bomb, radiation warning, real people, brands. Put a sensitive claim in the video title, not in the picture.

## 3. Make it in Gemini
1. Open https://gemini.google.com/app in a new tab, so an open YouTube Studio tab is left alone.
2. Start a new chat, type the prompt, press Return and wait for the image.
3. Zoom in and check: the headline and both labels are spelled exactly, the blue box is around the key word, there is no extra text, hands look right, the idea is clear when small. If not, ask Gemini once to fix that one thing.
4. Open the image's menu and choose Download. Close the tab.

Stop and tell the user if a sign-in page, CAPTCHA or usage limit appears. Never buy a plan or fix a payment.

## 4. Remove the logo
1. Find the newest `Gemini_Generated_Image_*.png` in the user's Downloads folder (request read-only access if needed) and stage it. If their computer cannot be reached, ask them to attach the image.
2. Run, installing `numpy` and `opencv-python-headless` if missing:
```
python3 scripts/remove_star.py IN.png NAME_cover.jpg --size 1080x1920 --check check.png
```
Use `--size 1280x720` for 16:9.
3. Look at `check.png` (before and after, brightened) and at the finished image. If a mark remains, or no star was found, look at the bottom-right corner and pass `--at X Y R` (centre and half-size in pixels of the original, usually R = 26).

## 5. Hand it back
Send the finished file with one line saying what is on it. If a Studio upload is open, say which button to click: files made here usually cannot be uploaded from the Chrome side panel.
