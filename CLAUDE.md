# Big Blocks: notes for Claude

Big Blocks is a static web page that lets blind and low-vision kids program a LEGO SPIKE Prime hub (Pybricks firmware) with a few large blocks and spoken feedback.

Read [DEVELOPMENT.md](DEVELOPMENT.md) first. It covers the files, how the page works, the hub protocol, what is tested and what is not, and the open work.

## Rules for working on this project

- **No build step, no framework.** Plain HTML, CSS and JavaScript. Keep it that way unless asked.
- **All speech goes through `say()` in `app.js`.** Never call `speechSynthesis` directly; Chrome's voice jams when sentences are cancelled and restarted quickly.
- **Every control needs a spoken name.** A new button gets `data-say` (what the page voice says) and, if it has no visible text, `aria-label`.
- **Everything a child can do with the mouse must also work from the keyboard** in list view, and be announced through the live region.
- **Text is for children.** On-page and spoken sentences are short and plain.
- **Keep the previous version before changing code,** bump the `version:` comment on the first line of each file you change, and add a row to the change log in DEVELOPMENT.md.
- **A push to `main` is a public release** (GitHub Pages). Ask before publishing, and prefer that the change has been tried with a real hub first.
- **Be honest about testing.** The page and the hub link can only be checked in Chrome with a hub. Logic in `blocks.js` and `voice.js` can be checked in Node. Say which you did.
- **Keep HELP (in `index.html`) and README.md in step** with any change to buttons, keys, blocks or voice commands, including the privacy note about speech recognition.

## Quick start

```bash
python3 -m http.server 8137 --bind 127.0.0.1
```

Open `http://localhost:8137` in Chrome or Edge. Web Bluetooth needs HTTPS or localhost.
