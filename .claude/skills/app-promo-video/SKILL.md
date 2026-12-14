---
name: app-promo-video
description: Build a short animated portrait promo video (1080x1920 MP4, below 30 s) for any mobile or web app from its screenshots, brand colours, fonts and icon. Works in any project (Flutter, React Native, native iOS/Android, web). Use this skill whenever the user asks for a promo video, app trailer, launch video, teaser, feature showcase video, or a video for WhatsApp Status, Instagram Reels, TikTok, YouTube Shorts or a store listing, and also when they ask to change scenes, copy, end card, store badges or background music of a video this skill made. Use it even if the user only says "make a video of the app".
---

# App promo video

Make a promo video as an animated HTML page, then record that page frame by frame with headless Chrome and encode it with ffmpeg.

Why this method: every frame is a pure function of time (`render(t)`), so the result is identical on each run, a text change is a one-line edit, and no video editor is necessary. The video uses still screenshots with motion. It is not a recording of the live app.

## Requirements

- Node 22 or later (the recorder uses the built-in `WebSocket`)
- Chrome or Chromium (real pixels are necessary, so a text-only headless browser cannot do this)
- ffmpeg and ffprobe

If one is missing, tell the user what to install. Do not change the method.

## Files in this skill

- `assets/template/promo.html` — the animation. Usually you do not edit it.
- `assets/template/config.js` — all content: brand, colours, fonts, scenes, end card, timing. You edit this.
- `scripts/capture.mjs` — records the page to MP4, or saves still frames for checks.
- `scripts/add-music.sh` — adds a music track to a copy of the video.

## Step 1: Find out what the video is for

Read the project first, then ask the user only for what you cannot find.

1. **Where does it play?** This sets the limits.
   - WhatsApp Status, Reels, TikTok, Shorts: portrait 1080x1920, keep it below 30 s. This is the default.
   - Google Play: the listing takes a YouTube link, so the user must upload the file to YouTube first.
   - App Store app previews have strict rules (device footage, fixed sizes). This skill does not make those. Tell the user.
2. **Which features?** One feature = one scene. 5 to 7 scenes fit below 30 s.
3. **Is each feature released?** Ask. Do not show a feature that users cannot find in the app. Use `cut` to hide an unreleased item in a screenshot.
4. **Are the store listings live?** Show a store badge only for a listing that is live.

## Step 2: Collect the assets from the project

Find these in the codebase. Do not invent brand values when the project has them.

| Asset | Where to look |
| --- | --- |
| App name, tagline | store listing text, README, landing page, onboarding strings |
| Icon (square, 512 px or larger) | Flutter `assets/`, iOS `AppIcon.appiconset`, Android `mipmap-xxxhdpi` or `ic_launcher-playstore.png`, web `public/` |
| Colours | theme file: Flutter `theme/` or `colors.dart`, Android `colors.xml`, iOS asset catalog, Tailwind config, CSS variables |
| Fonts (`.ttf`, `.otf`, `.woff2`) | Flutter `pubspec.yaml` fonts section, `assets/fonts/`, web `public/fonts/` |
| Screenshots | existing store screenshots (fastlane `metadata/`, a `store/` folder), or capture new ones |

To capture new screenshots:

- Android device or emulator: `adb exec-out screencap -p > 01.png`
- iOS simulator: `xcrun simctl io booted screenshot 01.png`
- Web app: a browser screenshot at a phone viewport

Use realistic demo data. Look at each screenshot for private data (real names, phone numbers, invite codes, tokens) and tell the user what you see before you use it.

If the project has no custom font, leave `fonts` empty. The template then uses system fonts.

## Step 3: Make the work folder

Copy `assets/template/` to a work folder outside the skill (for example `promo/` in the project, or a folder the user names). Put the assets in it, or point `config.js` at them with `file:///` URLs. Then edit `config.js`. Its comments explain each field.

Copy rules that make the video work:

- Headline: 2 to 6 words. Say what the user can do, not how the app is built.
- Sub line: one or two short sentences. Viewers get about 3 seconds for each scene.
- Scenes with `onPrimary: true` come first. The template does one wipe to the light background and one wipe back for the end card.
- For a store screenshot that has its own headline, set `crop` to hide that headline. Measure it: crop = (y where the phone starts) / (image height).
- For a plain device screenshot, set `raw: true`. The template draws a phone body around it.

## Step 4: Check stills before you record

A full recording takes about a minute, so check stills first:

```bash
node <skill>/scripts/capture.mjs <work>/promo.html --stills 2,5,8.5,12,15
```

It prints the total length and writes `still-<t>.png` files next to `promo.html`. Pick one time in the middle of the intro, of each scene, and of the end card. Scene `i` (from 0) starts at `intro + i * scene - (i + 1) * overlap` seconds.

Open each still and look at it. Check:

- No text is cut off or overlaps the screenshot. A long headline pushes the screenshot down.
- The headline is not in the top 200 px. Social apps put their own controls there.
- `crop` hides the old headline completely, and `cut` hides what must be hidden.
- Fonts are the brand fonts, not a fallback. A wrong path fails with "page did not become ready".
- The end card items do not overlap, and each badge is complete.

Correct `config.js` and repeat until all stills are correct. The user can also open `promo.html` in a browser for a looping live preview.

## Step 5: Record

```bash
node <skill>/scripts/capture.mjs <work>/promo.html --out <work>/<app>-promo-1080x1920.mp4
```

The output is H.264, 30 fps, with a silent audio track (some apps reject a video that has no audio track). The script stops if the video is 30 s or longer. If the destination permits more, pass `--max <seconds>`. If not, remove a scene or shorten `timing`.

Delete the `still-*.png` files after the checks. Tell the user to play the video once at full speed before they post it, because stills do not show motion faults.

## Step 6: Music (only if the user asks)

```bash
<skill>/scripts/add-music.sh <silent.mp4> <track.mp3> <with-music.mp4>
```

The script writes a new file and keeps the silent video, so the user can try more than one track. It trims the track, normalizes loudness, and fades it out on the end card.

- The user supplies the track, or picks one from a royalty-free library with a commercial licence. Do not use a track without a licence.
- Advise against the music picker in Instagram or TikTok for a video that goes to more than one app. That audio does not move with the file.
- A tempo near 80 BPM puts one bar on each 3-second scene.
- Ask about the audience. Some audiences prefer vocals without instruments, and some prefer no music.

## Rules

- **Store badges:** use the official artwork from Apple and Google, unmodified, at equal height. Download it from their badge pages. Do not draw a custom badge. If a listing is not live, use `outro.cta` text.
- **Do not overwrite a version the user approved.** Write a variation to a new file name.
- **Report what you checked.** Say which stills you examined, and say that you did not watch the video at full speed.
- **An MP4 from a video editor that a phone refuses to load** frequently has bad cover-art metadata. Make a clean copy: `ffmpeg -i in.mp4 -map_metadata -1 -c copy out.mp4`.

## Change the animation

All motion is in `promo.html`, in `renderIntro`, `renderScene` and `renderOutro`. Each function gets `u`, the seconds since its scene started, and sets opacity and transform with `tf()`. Keep each frame a pure function of `t`: do not use CSS transitions, CSS animations, or timers, because the recorder steps time by itself and those effects do not follow it.
