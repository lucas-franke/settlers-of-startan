# Settlers of Startan

A small web app that replaces the map pages of the Catan rulebook for a family game night. It follows the first edition of the game, with wooden pieces and the lettered rectangular Seafarers frame; newer editions have a different frame and are not supported.

1. **Set the game**: 3–6 players, with or without Seafarers, kind of map, house rules.
2. **Get a map**: one button. Roll again, re-roll only numbers or harbours, swap two tiles, go back, or share it by link and QR code.
3. **Build it**: step by step, with the exact pieces to take out of each box, readable from across the table.

German and English. A static site with no backend and no tracking; nothing is loaded from other servers.

This is a private hobby project and is not affiliated with the makers of Catan.

## Start it

Needs Node.js 24.

```bash
npm install
npm run dev
```

Then open the address it prints.

### On a tablet in the home network

```bash
npm run dev -- --host
```

Open the "Network" address it prints on the tablet, which has to be in the same network.

This is fine for playing, but the browser only installs the app for offline use, keeps the screen on and copies links from an `https` address (or from `localhost`). For that, publish it as described below.

## Build it

```bash
npm run build     # type check and production build in dist/
npm run preview   # look at the build
```

The build uses relative paths, so `dist/` works from the root of a site or from any subfolder.

Once opened from an `https` address, the app can be installed ("Add to home screen" or "Install") and works offline. A new version is picked up the next time the app is started.

## Tests

```bash
npm run check   # types and unit tests
npm run e2e     # builds, serves the build from a subfolder and runs it in Microsoft Edge
```

The browser tests use the installed Edge (see `playwright.config.ts`).

## Publish on GitHub Pages

`docs/github-pages-workflow.yml` checks, builds and publishes the site. To use it, copy it to `.github/workflows/deploy.yml`; it only runs when started by hand (**Actions → Deploy → Run workflow**).

1. Create a repository on GitHub. With a free account, Pages needs it to be public.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Add the repository as a remote and push:

   ```bash
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```

4. Start **Deploy** under **Actions**. When the run under **Actions** is green, the app is at `https://<user>.github.io/<repo>/`.

Commits carry the name and email address set in Git, and they become public with the repository. Check them with `git log` before the first push.
