# Remote Draw

Draw on an iPad with Apple Pencil and have the drawing appear live in LearnHarness,
where it is sent along with your next message or answer.

It has two parts: an iPad app and a LearnHarness plugin. They talk directly to each other
over your local network, without an account or a server in between.

## Screenshots

The question from LearnHarness appears on the iPad, and you draw your answer below it.

<p>
  <img src="docs/screenshots/ipad-problem-dark.png" width="49%" alt="Remote Draw on an iPad in dark mode: a physics problem with a hand-drawn trajectory and the worked solution below it">
  <img src="docs/screenshots/ipad-explain-light.png" width="49%" alt="Remote Draw on an iPad in light mode: a question about the angles of a triangle, answered with a labelled sketch">
</p>

## Install

You need a Mac with [LearnHarness](https://github.com/amosblomqvist/learnharness/releases)
0.9.0 or newer, and an iPad with iPadOS 17 or newer and an Apple Pencil.

**iPad app.** Join the beta through
[TestFlight](https://testflight.apple.com/join/t1xpjwnE).

**Plugin.** In LearnHarness, open **Settings → Community plugins → Browse** and install
**Remote Draw**, if it is listed there. Otherwise install it by hand:

1. Download `remote-draw-<version>.zip` from the
   [latest release](https://github.com/schachfeld/remote-draw/releases/latest).
2. Unzip it into `<plugins directory>/remote-draw/dist/`, so that `manifest.json` is
   directly in `dist/`. The plugins directory is shown under **Settings → Community
   plugins**.
3. Refresh the list there and enable **Remote Draw**. After an update by hand, restart
   LearnHarness.

**Pair them.** In LearnHarness, open **Settings → Remote Draw**, choose **Pair an iPad**
and scan the QR code in the app. Then open a session and draw. See
[`plugin/README.md`](plugin/README.md) for how it behaves.

## In this repository

| Folder | What it is |
| --- | --- |
| [`protocol/PROTOCOL.md`](protocol/PROTOCOL.md) | The messages the plugin and the iPad app exchange. Both sides build against it. |
| [`plugin/`](plugin/) | The LearnHarness plugin (TypeScript). |
| [`tools/`](tools/) | `fake-ipad.mjs` plays the iPad, for testing the plugin without one. |
| [`ios/`](ios/) | The iPad app (Swift, PencilKit). |

## Plugin development

Needs Node 22 or newer and a LearnHarness source checkout for the API types.

```sh
cd plugin
npm run sdk -- /path/to/learnharness   # default: ~/projects/learnharness
npm install
npm run typecheck
npm test
npm run build                          # writes plugin/dist/
```

To release, raise `version` in `plugin/manifest.json` and `plugin/package.json` and run
`npm run release`. It writes `plugin/release/remote-draw-<version>.zip`. Publish that
ZIP as the only asset of a GitHub release tagged `v<version>`.

## Trying the connection without an iPad

In **Settings → Remote Draw** choose **Pair an iPad**, copy the `remotedraw://pair?...`
text shown next to the QR code and run, from the repository root:

```sh
node tools/fake-ipad.mjs pair 'remotedraw://pair?...'
node tools/fake-ipad.mjs run
```

`run` draws a few squiggles whenever a sheet opens on the desktop: when a session page
is in front, or when you press **Remote draw**.

## Trying the iPad app without LearnHarness

`plugin/scripts/dev-desktop.ts` runs the plugin's background service on its own and
plays the app window. It needs `npm install` in `plugin/`, but no LearnHarness:

```sh
cd plugin
npx tsx scripts/dev-desktop.ts
```

Type `pair` for a pairing link and `open` to open a pad. See
[`ios/README.md`](ios/README.md#tests).
