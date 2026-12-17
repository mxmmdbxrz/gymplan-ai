// Renders the app icon, adaptive icon layers, splash, notification icon and
// the Play Store feature graphic. The drawings live in scripts/art.mjs.
// Run from the project folder:
//   npm i --no-save @resvg/resvg-js
//   node scripts/make-art.mjs assets/images store [hero|crest|flame]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { adaptiveLayers, barbell, featureGraphic, ICONS, iconSvg, png, splashSvg, svg } from './art.mjs';

const [assetsDir, storeDir, choice = 'hero'] = process.argv.slice(2);
if (!ICONS[choice]) throw new Error(`Unknown icon "${choice}". Use one of: ${Object.keys(ICONS).join(', ')}`);
mkdirSync(storeDir, { recursive: true });

// Full icon (iOS, legacy Android, Play Store 512, web favicon)
const icon = iconSvg(choice);
png(icon, 1024, join(assetsDir, 'icon.png'));
png(icon, 512, join(storeDir, 'play-icon-512.png'));
png(icon, 48, join(assetsDir, 'favicon.png'));

// Android adaptive icon layers
const layers = adaptiveLayers(choice);
png(layers.background, 1024, join(assetsDir, 'android-icon-background.png'));
png(layers.foreground, 1024, join(assetsDir, 'android-icon-foreground.png'));
png(layers.monochrome, 1024, join(assetsDir, 'android-icon-monochrome.png'));

// Splash: the icon in a rounded square on the dark background (app.json sets the colour)
png(splashSvg(choice), 512, join(assetsDir, 'splash-icon.png'));

// Notification icon: white on transparent, simple enough for 24 dp
png(svg(1024, 1024, barbell(512, 512, 1, '#FFFFFF', null)), 96, join(assetsDir, 'notification-icon.png'));

// Play Store feature graphic 1024 × 500
png(featureGraphic(), 1024, join(storeDir, 'feature-graphic-1024x500.png'));
