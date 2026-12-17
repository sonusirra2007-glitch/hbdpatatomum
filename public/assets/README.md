# 18th Birthday Surprise — Assets Folder

Drop your real images here using these exact filenames so the 3D scene picks them up automatically:

## `/public/assets/wallset/`
- `banner-bg.png` — Background banner/wallset reference & texture used behind the 3D cake stage.

## `/public/assets/cakes/`
- `cake-base-3.png` — Reference for the rich lavender & cream layered birthday cake.
- `topper-ref-1.png` — Reference for the playful "18 kicking 17" topper animation.
- `face-cake-ref-2.png` — Reference for the edible-print cutout cake style.
- `friend-photo-4.png` — **Her portrait photo** displayed on top of the cake in Step 2, with two lit birthday candles placed directly in her nostrils in Step 3.

### Fine-Tuning the Nostril Candle Coordinates
Open `src/components/CenterpieceCake.jsx` and edit the clearly marked constants at the very top of the file:
- `LEFT_NOSTRIL_COORDS = { x: -0.075, y: -0.045 }`
- `RIGHT_NOSTRIL_COORDS = { x: 0.075, y: -0.045 }`

You can also click the discreet **"Calibrate Candles"** button in the bottom-right corner of the app to nudge `x` and `y` live in 3D and copy the exact values!
