# Task 6: Integration

**Goal:** one finished app. You may now edit all files, but change other tasks' code only where it has to fit together.

## Steps

1. Read the reports of tasks 1 to 5 and settle the open points first.
2. `App.tsx`: connect store, board, tray, mobile bar, actions, violations and build view. Broken rules appear in a slim bar above the board, with the cells outlined.
3. Swap mode: a short hint above the board ("Tap two tiles"), Escape or the button ends it, broken rules update after each swap.
4. Share:
   - The link holds the map (`encodeBoard` behind `#`). On phones and tablets use `navigator.share`, otherwise copy it and confirm with "Link copied".
   - Opening a link shows that map. An invalid link shows a short message and the normal start. Remove the hash from the address after reading it.
   - "Share" shows a small dialog with the link and a QR code (package `uqr`, generated on the device), so others at the table can scan it.
5. Install and offline use with `vite-plugin-pwa`: name, `sea` theme colour, own icon (one hex tile with a red 8), fonts included. A new version loads on the next start without asking.
6. Tab title, language attribute on `<html>`, description, icons.
7. Playwright (`e2e/`), at desktop and phone size:
   - First visit shows a map for 5 players with Seafarers.
   - Each combination of players and map kind gives the expected number of tiles and harbours.
   - New map changes the board, Previous map brings the old one back.
   - Swap two tiles, share, open the link in a fresh browser context: same board.
   - Build view: go through all steps, tick a row, reload, the tick is still there.
   - No console errors. Nothing is requested from other domains.
8. `README.md`: what it is, how to start it, how to open it on a tablet in the home network (`npm run dev -- --host`), how to build it. Note that installing it offline on a tablet needs an https address.

9. **GitHub Pages** (hosting chosen by the family):
   - The site is served from a subfolder (`https://<user>.github.io/<repo>/`). Use a relative Vite `base` (`./`) and check that assets, fonts, icons, the PWA manifest, the service worker and shared links all work from a subfolder (test with the built app served under a subpath).
   - Add `.github/workflows/deploy.yml`: on push to `main`, install, `npm run check`, `npm run build`, deploy `dist` with the official Pages actions.
   - Do not create a repository, add a remote or push. The coordinator asks the user first.
   - Add the publishing steps to `README.md`.

## Done when

`npm run check`, `npm run build` and `npm run e2e` pass, and a full run through the app works at all three screen sizes.
