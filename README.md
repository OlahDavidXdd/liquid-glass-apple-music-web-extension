# Liquid Glass for Apple Music

Chrome extension that replaces the blur on music.apple.com's player pill with real liquid-glass refraction (SVG displacement lens, dark smoky tint, subtle rim). Site design is left untouched.

## Install
1. `chrome://extensions` → enable Developer mode
2. Load unpacked → select this folder
3. Reload music.apple.com (Ctrl+Shift+R)

## Settings
Edit the top of `content.js`, or override from the page console and reload:
`localStorage.lg='{"pillWidth":1100,"scale":-90,"lens":true}'` — reset with `localStorage.removeItem('lg')`.

| key | default | meaning |
|---|---|---|
| pill | true | glass on the player pill |
| lens | true | SVG refraction (false = tint/rim only, cheaper) |
| pillWidth | 980 | max pill width in px |
| scale / bezel / chroma | -90 / 22 / 0 | lens strength / edge width / colour split |
| sidebar | false | translucent blurred sidebar (experimental) |
| pauseMotionArt | true | pause looping animated artwork videos |
