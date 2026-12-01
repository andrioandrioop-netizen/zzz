# Siya Mehra — front-end-only WhatsApp-style chat

This is a static HTML/CSS/JavaScript project. There is **no backend, Node server, Express app, or build step**.

## Run it

1. Extract the ZIP.
2. Open `index.html` in a modern browser.
3. Open the three-dot menu in the chat-list header.
4. Open Settings, choose a Gemini model, paste your Gemini API key, and press Save. The default is `gemini-3.5-flash-lite`.
5. Open Siya Mehra and chat.

If your browser blocks API requests when opening a local file, run a simple static file server (for example, VS Code Live Server). This still uses no custom backend.

## Custom group icons

Edit the `avatar` property for a group in `app.js`:

```js
{ id: "chaos", name: "The chaos", avatar: "my-group.png", ... }
```

Put your icon in the `` folder.

## Important API-key warning

Because this is front-end-only, the Gemini API key is stored in browser local storage and sent directly from the browser to Google's Gemini API. It is **not secret from someone who can inspect the browser or its local storage**. Do not deploy this as a public website with your personal API key. A production app should use a backend proxy to protect keys; that would no longer be front-end-only.

The key can be removed from Settings. The selected model is saved in browser local storage. Chats, read receipts and your settings are saved in browser local storage and survive a refresh (use "Clear saved chats" in Settings to wipe them).

Available model choices in Settings: `gemini-3.5-flash-lite` (default), `gemini-3.1-flash-lite`, and `gemini-3.8-flash` (regular Flash, not Flash-Lite). Google's current model catalogue does not list a `gemini-3.8-flash-lite` model ID.

The NSS Batch chat is intentionally removed. Calls, Updates, Communities, filters, and new-chat controls are visual placeholders.

## Included icons and SVG assets

- `siya-profile.jpg` — Siya Mehra profile photo.
- `siya.svg` — Siya avatar/icon artwork.
- `chaos.svg` — The chaos group icon.
- `placements.svg` — SGRRU Placements group icon.
- `` — standalone SVG copies of the interface icons (search, calls, camera, navigation, message actions, and other UI symbols). The main page currently draws its interface symbols inline in `index.html`; these exported files are included as reusable editable assets.

To change a group picture, edit its `avatar` path in `app.js` and put the replacement image or SVG inside ``.

## Realistic reply delay

Settings has a "Realistic reply delay" toggle (on by default). When on, Siya marks your message as seen (blue ticks) after a few seconds, waits a random 1-5 minutes, then shows the three typing dots for a short moment before each reply. Turn it off for instant-ish replies while testing. Keep the tab open while waiting.

## Notifications

Turn on "Notifications" in Settings and allow the browser prompt. When Siya replies while you are in another tab or app, a notification appears in your notification panel; tapping it opens her chat. Notifications work best when the page is served over https or localhost (service worker, `sw.js`). The page must stay running: browsers can pause background tabs on phones, and without a backend/push server a reply can't be delivered once the tab is fully closed or frozen.

## Photos

Tap the paperclip, pick an image, add an optional caption and send. Photos are resized to 800px in the browser before being sent to Gemini (only the 2 most recent photos in a chat are sent as images). They are saved in local storage; if the browser runs out of space, older chats keep a "Photo" placeholder instead of the picture.

## Stickers and double texts

About 1 in 5 replies is a double text (two quick bubbles, with the typing dots shown again between them). About 1 in 7 replies adds a sticker, but only if you add a free GIPHY API key in Settings (get one at developers.giphy.com). Stickers can be switched off with the "Occasional stickers" toggle. Change the odds with `DOUBLE_TEXT_CHANCE` and `STICKER_CHANCE` in `app.js`. Like the Gemini key, the GIPHY key is stored in this browser and sent straight from the page.
