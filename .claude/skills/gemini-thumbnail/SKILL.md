---
name: gemini-thumbnail
description: Make a YouTube or Reel thumbnail or cover in Gemini through Chrome, remove the Gemini sparkle logo, and hand back a ready file. Use when asked for a thumbnail or cover.
---

# Gemini thumbnail

The user gives a video title, script or topic. Write the prompt, run it in Gemini, clean the logo off and send the finished file. Do not ask the user to write or paste a prompt. Running this skill on their request covers sending the prompt to Gemini and downloading the image it makes.

## 1. Decide, without asking
- **Format:** Short or Reel = 9:16 (1080x1920). Long video = 16:9 (1920x1080). If both are wanted, do one at a time.
- **Text on the image:** 3 to 7 words that make people curious. Do not repeat the full title.
- **Scene:** one glance shows cause and effect: the everyday object very large, one person reacting.
- Ask only if there is no title, script or topic to work from.

## 2. Write the prompt
Fill in the brackets and keep the rest.

9:16:
```
Create a vertical 9:16 cover image, 1080x1920, high-quality 3D animated film style, dramatic light, very high contrast. SCENE: [place]. In the middle, very large, [the object and what it is doing]. [One person, clothes, pose, amazed face, looking at the object]. BACKGROUND: simple, softly blurred, nothing distracting. TEXT: in huge, thick sans-serif capital letters with a black outline, on two lines in the upper third: "[LINE 1]" in white and "[LINE 2]" in bright yellow. Each hand has exactly five natural fingers. Keep the text and the face away from the edges, and keep the bottom quarter plain. Readable on a phone at a very small size. No logos, no other text.
```

16:9:
```
Create a horizontal 16:9 YouTube thumbnail image, 1920x1080, high-quality 3D animated film style, dramatic light, very high contrast. SCENE: [place]. On the left, large and close, [one person, clothes, pose, amazed face]. [The object, large, and what it is doing]. BACKGROUND: simple, softly blurred, nothing distracting. TEXT: in huge, thick sans-serif capital letters with a black outline, on the upper right, on two lines: "[LINE 1]" in white and "[LINE 2]" in bright yellow. The hand has exactly five natural fingers. Keep the text and the face away from the edges, and keep the bottom right corner plain. Readable on a phone at a very small size. No logos, no other text.
```

Gemini refuses some wording. Draw it as a stylised illustration and keep these out of the prompt: election, vote, ballot, weapon, bomb, radiation warning, real people, brands. Put a sensitive claim in the video title, not in the picture.

## 3. Make it in Gemini
1. Open https://gemini.google.com/app in a new tab, so an open YouTube Studio tab is left alone.
2. Start a new chat, type the prompt, press Return and wait for the image.
3. Zoom in and check: the text is spelled exactly, there is no extra text, hands look right, the idea is clear when small. If not, ask Gemini once to fix that one thing.
4. Open the image's menu and choose Download. Close the tab.

Stop and tell the user if a sign-in page, CAPTCHA or usage limit appears. Never buy a plan or fix a payment.

## 4. Remove the logo
1. Find the newest `Gemini_Generated_Image_*.png` in the user's Downloads folder (request read-only access if needed) and stage it. If their computer cannot be reached, ask them to attach the image.
2. Run, installing `numpy` and `opencv-python-headless` if missing:
```
python3 scripts/remove_star.py IN.png NAME_cover.jpg --size 1080x1920 --check check.png
```
Use `--size 1920x1080` for 16:9.
3. Look at `check.png` (before and after, brightened) and at the finished image. If a mark remains, or no star was found, look at the bottom-right corner and pass `--at X Y R` (centre and half-size in pixels of the original, usually R = 26).

## 5. Hand it back
Send the finished file with one line saying what is on it. If a Studio upload is open, say which button to click: files made here usually cannot be uploaded from the Chrome side panel.
