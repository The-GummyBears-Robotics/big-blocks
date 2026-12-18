# Big Blocks: developer guide

This guide is for someone taking over or contributing to Big Blocks. The [README](README.md) is for people using the page; this file covers how it is built, why it is built that way, what has and has not been tested, and what is planned.

- **Public page:** https://the-gummybears-robotics.github.io/big-blocks/
- **Current version:** 2.7 (2026-12-18)
- **Started:** 2026-12-16

## 1. What it is, and who it is for

Big Blocks is a coding page for blind and low-vision kids to program a LEGO SPIKE Prime hub running Pybricks firmware. It is a much smaller cousin of [code.pybricks.com](https://code.pybricks.com/): nine blocks, large bold text, and every action announced out loud.

Two groups of children use it differently, and most design choices follow from that:

- **Low-vision kids** use the mouse and the large blocks, and depend on the page's own voice.
- **Blind kids** use the keyboard and a screen reader (NVDA, VoiceOver), and depend on the list view and the live region.

## 2. Running it locally

It is a static site with no build step. Serve the folder and open it in Chrome or Edge:

```bash
python3 -m http.server 8137 --bind 127.0.0.1
```

Then open `http://localhost:8137`.

Web Bluetooth only works on HTTPS or localhost. A plain `http://` address on a local network shows the page but cannot reach the hub.

To try it with a robot you need a SPIKE Prime hub with Pybricks firmware and, for the drive blocks, two motors (default ports A and B). A program with only beep blocks runs with no motors, which makes a good first test.

## 3. Files

| File | What it holds |
| --- | --- |
| `index.html` | The page: main bar, view tabs, the three views, help and setup dialogs, inline SVG icons |
| `style.css` | Layout, colours, font, large mouse pointer, tabs |
| `app.js` | Page logic: the three views, speech and sounds, run and stop, drive, settings, voice-command handling |
| `blocks.js` | The blocks, their spoken descriptions, list editing, and the Python they become |
| `hub.js` | Bluetooth connection, download, run, stop and live commands |
| `voice.js` | The spoken instruction set: turns recognised words into commands |
| `vendor/` | Blockly 13.5.1, the Pybricks compiler (`mpy-cross`, WebAssembly), Atkinson Hyperlegible font, Blockly media, third-party licences |

There is no framework and no bundler. The scripts load in this order: Blockly, `vendor/mpy-cross.js`, `blocks.js`, `voice.js`, `hub.js`, `app.js`. Each of the four project scripts exposes one global (`BB`, `BBVoice`, `Hub`; `app.js` is a single closure). `blocks.js` and `voice.js` also export through `module.exports` so they can be tested in Node.

The first line of each file carries a `version:` comment. Keep it current.

## 4. How it works

1. **One program, three editors.** The program is held as Blockly blocks. List view and block view are two ways of editing the same blocks, so switching views loses nothing. Drive view does not edit the program.
2. **Blocks become Python.** `BB.generate(workspace, cfg)` returns `{ code, steps }`. Each block turns into a line or two of Pybricks Python. Motors are only set up when the program has a drive or turn block.
3. **Compiled in the browser.** `MpyCross.compile('__main__.py', code, undefined, 'vendor/mpy-cross-v6.wasm')` produces the `.mpy` bytes. `BB.packProgram(mpy)` wraps them in the "multi-mpy" format the hub expects: a 32-bit little-endian size, then `__main__\0`, then the bytes.
4. **Sent over Web Bluetooth.** `Hub.run(program, progress)` writes the program in small pieces and starts it.
5. **The program reports each step.** The generated Python prints a marker such as `@3` before each step and `@done` at the end. The page reads these back, outlines the block, marks the row in the list, and speaks the step.
6. **Errors come back the same way.** If the hub prints an error, the page says so in plain words. A missing motor (`ENODEV`) gets its own message.
7. **Drive view** sends a small listener program (`BB.driveProgram(cfg)`) that reads one letter at a time from its input (f, b, l, r, p). It prints `@ready` when it starts and `@ok x` after each move. Each button press sends one letter.
8. **Speech** uses the browser's speech synthesis plus an ARIA live region. Sounds are generated with Web Audio.
9. **Voice commands** use the browser's speech recognition. `BBVoice.parse(text)` returns a list of plain command objects, which `app.js` carries out exactly as if the keys had been pressed.
10. **Storage.** The program, view, size and settings are in `localStorage` under `bigblocks.*`. There is no server-side code.

Example of the Python a program becomes:

```python
from pybricks.hubs import PrimeHub
from pybricks.pupdevices import Motor
from pybricks.parameters import Port, Direction
from pybricks.robotics import DriveBase
from pybricks.tools import wait

hub = PrimeHub()
left = Motor(Port.A, Direction.COUNTERCLOCKWISE)
right = Motor(Port.B)
robot = DriveBase(left, right, wheel_diameter=56, axle_track=112)

print("@1")
robot.straight(200)
print("@2")
for _ in range(2):
    print("@3")
    robot.turn(-90)
print("@done")
```

### Pybricks Bluetooth protocol, as used here

| Item | Value |
| --- | --- |
| Pybricks service | `c5f50001-8280-46da-89f4-6d8051e4aeef` |
| Command and event characteristic | `c5f50002-8280-46da-89f4-6d8051e4aeef` |
| Hub capabilities characteristic | `c5f50003-8280-46da-89f4-6d8051e4aeef` |
| Protocol version | Device Information service `0x180a`, software revision `0x2a28` |

- **Capabilities:** max write size (u16), flags (u32; bit 1 means multi-mpy v6 is supported), max program size (u32).
- **Commands:** 0 stop, 1 start, 3 write program size (u32 LE), 4 write program data (u32 offset, then data), 6 write to the program's input.
- **Start** is `[1, 0]` (with a slot) for protocol 1.4 and later, and `[1]` before that.
- **Download sequence:** write size 0, write the data in chunks of (max write size − 5), write the real size, then start.
- **Events:** 0 status (bit 6 means a program is running), 1 program output.
- Writes go through one serialised queue in `hub.js` using `writeValueWithResponse`.

## 5. The three views

- **List view** is for screen readers and the keyboard. The program is a `role=listbox` with one focused row at a time. Keys: Up and Down choose a step, Left and Right change its number, Shift+Up and Shift+Down move it, Delete removes it, 1 to 9 add a block after the chosen step. A repeat shows as a "Repeat" line, its steps, then an "End of repeat" line; adding after the Repeat line goes inside, adding after the End line goes after.
- **Block view** is for low vision. Pressing a block on the shelf adds it to the end of the program; blocks can also be dragged.
- **Drive view** has five large buttons that move the robot at once. Arrow keys drive and B beeps.

Hidden views use `visibility: hidden` and keep their size, because Blockly lays out wrongly inside a `display: none` container.

The view switchers look like tabs but are ordinary buttons with `aria-pressed`. A real ARIA tab list expects arrow keys to move between tabs, and the arrow keys already drive the robot in drive view.

## 6. Speech and accessibility

The page speaks in two ways at once: its own voice, and a live region (`#live`, `role=status`) that a screen reader reads in the child's own voice. With a screen reader running, the child turns the page voice off with the VOICE button.

Things a contributor needs to know:

- **All speech goes through `say(text, opts)`** in `app.js`. Do not call `speechSynthesis` directly. `opts.live: false` keeps a phrase out of the live region (used where a screen reader already reads the focused item). `opts.liveText` gives the live region a shorter text than the voice.
- **The page never speaks while the microphone is open**, so it does not hear itself.
- **Hover speech waits 0.45 s** for the pointer to rest (`hoverSay`). Presses and keyboard focus speak at once.
- **Landing announcements:** when keyboard focus moves into a part of the page, it says which ("Main controls.", "Views.", "Main area. List view.") before the focused item. These are skipped for mouse clicks.
- **Area clicks:** a click on empty space says which part of the page it is.
- **Picture buttons** (read, connect, talk, help, setup) have no visible text. Their names come from `aria-label`, and what they say comes from `data-say`. Keep both when adding a button.
- **Mouse pointer** is a large SVG arrow set in CSS, with Normal, Big and Huge sizes. It only applies inside the page.
- **Font** is Atkinson Hyperlegible.

### Chrome's voice can jam

During testing, one Mac went silent: Chrome reported "speaking true" but produced no sound, for every tab, until Chrome was restarted. A page cannot repair this. What tends to cause it is cancelling one sentence and starting another straight away, long sentences, and long sessions.

What the page does about it:

- speaks one short sentence at a time from its own queue
- leaves a short gap after every cancel
- a watchdog resets the engine if a sentence does not start within 4 seconds or never finishes, and retries once
- uses the computer's default voice
- shows a yellow notice telling a grown-up to restart Chrome when the voice is stuck
- SETUP has a Voice check panel and a TEST VOICE button for diagnosis

If jamming keeps happening in real sessions, the planned fix is to replace Chrome's voice with recorded clips played through Web Audio, which kept working on the jammed Mac. The page says a limited set of phrases, so they can be generated once.

## 7. Voice commands

The child holds the microphone button or the T key, says a command, and lets go. A short press listens until the child goes quiet, which is how a screen reader user triggers it.

Design rules for the instruction set:

- **Short.** One to four words: an action and, if needed, a number.
- **Forgiving.** Extra words are ignored. "Command: move straight 20 cm" and "forward 20" mean the same.
- **Numbers are optional.** Each command has a default.
- **Always answered.** The page says what it understood, or what it heard if it did not understand.
- **Same result as the keys.** A spoken block goes after the chosen step, like pressing 1 to 9.

What is understood (all in `voice.js`):

| Kind | Examples |
| --- | --- |
| Moving | forward 20, back 10, left 90, right 90, turn around |
| Waiting and sound | wait 2, beep, play note C, play song Twinkle |
| Repeat | repeat 3 … end repeat |
| Fixing | delete, delete step 3, delete last, change to 30, change step 2 to 45, step 2, undo, clear program |
| Robot and page | run, stop, read, help, list view, block view, drive view, bigger, smaller |
| Several at once | forward 20 then left 90 then beep ("next" and "after that" also work) |

Numbers can be digits or words, halves are understood, metres and inches are converted to centimetres, and common sound-alikes at the end of a command are corrected ("forward to" is 2). Values outside a block's range are pulled to the nearest allowed value. The page also tries the recogniser's second and third guesses before giving up.

Voice cannot open Chrome's hub list, because Chrome only shows it after a real button press.

**Privacy.** Speech is turned into words by the browser. On most computers Chrome and Edge send the sound to their maker's speech service. The microphone is only on while the button or key is held. This is explained in HELP and the README; keep those accurate if the behaviour changes.

## 8. Making changes

**To add a block:**

1. In `blocks.js`, add it to `PALETTE` and the block definitions, give it a style, and add a case in `generate()` for its Python.
2. If it has a number, add its units to `UNITS` and its step size to `VALUE_STEP`. If it has a list of choices, add them to `OPTIONS`.
3. In `app.js`, add its colour class to `STYLE_CLASS` for the list view.
4. Add a phrase for it in `voice.js`.
5. Update the HELP text in `index.html` and the README.

**To add a voice phrase:** edit the patterns in `voice.js` and add it to the table above.

**To test without a browser.** The block-to-Python step, list editing (insert, move, change, delete), the compile step and the voice parser can all be run in Node with the `blockly` and `@pybricks/mpy-cross-v6` npm packages. Node's built-in `fetch` cannot load the `.wasm` from a file path, so put `delete globalThis.fetch` at the top of a test script. There is no test suite in the repository yet; adding one is a good first contribution.

**To rebuild `vendor/`:** install `blockly@13.5.1`, `@pybricks/mpy-cross-v6@2.0.0`, `@fontsource/atkinson-hyperlegible` and `esbuild` with npm. Copy Blockly's `blockly_compressed.js`, `msg/en.js` and `media/`. Bundle the compiler for the browser with esbuild as an IIFE with the global name `MpyCross`, and copy its `.wasm` file next to it.

**Publishing.** GitHub Pages serves the `main` branch, so a push to `main` is a release. Changes appear in a minute or two.

**Working habits that have served the project well:**

- Keep a copy of the working version before changing code, and note each version in a change log.
- Try a change privately with a real hub before it goes on the public page.
- Write on-page and spoken text in plain, short sentences a child can follow.
- If you serve it yourself over HTTPS with a small custom server, handle each connection in its own thread. An early single-threaded server dropped some of Chrome's parallel requests and the page loaded without its stylesheet.

## 9. What has and has not been tested

| Part | State |
| --- | --- |
| Block view, speech, sounds | Tried by hand in Chrome; works |
| Sending a program to a real hub | Works |
| Voice commands | Tried by hand in Chrome; works. Parser also passes 63 sample phrases in Node. |
| Music blocks | Work on a hub |
| Hover delay and large pointer | In use during testing; no problems reported |
| List view | Editing logic tested in Node. An experienced accessibility tester found it responsive with the keyboard. Not yet tried with NVDA by the authors. |
| Drive view | Listener program compiles; not yet tried with a hub |
| Landing announcements (2.6) | Not yet tested in a browser or with a screen reader |
| Picture buttons, area clicks, tabs (2.7) | Icons checked as drawings only; not yet tested in a browser |
| Children's voices with voice commands | Not yet tested |
| Chrome's hub-picker dialog with a screen reader | Not yet checked |

One question to settle with NVDA: the main area is both named by the page's live region and labelled as a landmark, so it may be announced twice. If so, drop one.

## 10. Known limits

- Chrome or Edge on a computer only. No Safari, no iPad.
- Chrome's hub picker is small, cannot be restyled, and keeps the system pointer.
- The page voice can jam in Chrome (section 6).
- Block view is not usable with a screen reader. That is what list view is for.
- Blocks left unconnected in block view do not run and do not appear in list view.
- List view numbers change in fixed steps. Exact values can be typed in block view.
- Drive view steps are fixed at 10 cm and 90 degrees.
- One robot shape: two drive motors. No sensors, single motors or hub light.
- Music is limited to eight notes of one length and four built-in songs.
- No licence has been chosen yet for the Big Blocks code itself. Third-party licences are in `vendor/licenses/`.

## 11. Decisions and the reasons for them

- **Keep Pybricks firmware.** Its Bluetooth protocol is open, so our own page can download and run programs without the Pybricks editor.
- **Build on Blockly with our own small block set.** Pybricks' block editor is not open source, and we want far fewer blocks.
- **Blocks for low vision, a list for blind kids.** Block editors are not navigable with a screen reader, so the same program is also shown as a plain list.
- **Let the screen reader do the talking.** A live region is steadier than the browser's voice and uses the child's own settings.
- **Press to add, not only drag.** Dragging is the hardest action with low vision.
- **Wait before speaking on hover.** Reading everything under a moving pointer was noise, and it helped jam the voice.
- **Voice by holding a key.** The microphone is only on while held, so the page never listens to classroom chatter and needs no wake word.
- **A small, forgiving instruction set,** so a child does not need exact wording.
- **Big pictures for the common buttons,** at the project coach's request, with names kept for speech and screen readers.

## 12. Change log

| Version | Date | What changed |
| --- | --- | --- |
| 1 | 2026-12-16 | First prototype: block view with 7 blocks, speech, sounds, run on hub |
| 2 | 2026-12-16 | List view, drive view, help, live-region announcements, Atkinson Hyperlegible font |
| 2.1 | 2026-12-16 | Speech rebuilt with its own queue, a gap after each interruption, and a watchdog |
| 2.2 | 2026-12-16 | Default voice, longer wait before resetting, Voice check and TEST VOICE in setup |
| 2.3 | 2026-12-16 | On-page notice when the voice is stuck |
| 2.4 | 2026-12-16 | Hover speech waits for the pointer to rest. Large mouse pointer with a size setting. |
| 2.5 | 2026-12-16 | Voice commands. Music blocks: play note and play song. |
| 2.6 | 2026-12-18 | Says which part of the page keyboard focus has landed in. Skip link jumps into the main area. |
| 2.7 | 2026-12-18 | Picture-only buttons for read, connect, talk, help and setup. A click on empty space says which part of the page it is. Views drawn as tabs. |
| Docs | 2026-12-18 | Added this guide and `CLAUDE.md`. README brought up to date with 2.7. |

## 13. Ideas and open work

**Wanted next**

- Parts-sorting and build-instruction views, so a child can also find parts and build the robot with spoken steps. These need real content first: which robot, a parts list with quantities, the build steps, and whether parts are described by feel.
- Testing with NVDA and with children, then fixing what that shows.
- A small Node test suite.
- A licence for the code.

**Open questions**

- Do voice commands understand children's voices well enough?
- Is T the right key for talking, given screen-reader key use?
- Should a spoken "run" be allowed, or should running always need a button press?
- Which words do kids naturally use for commands?

**Later**

- More blocks: single motor, sensor waits, hub light.
- More music: note lengths, rests, more songs, or saving a child's own tune.
- Voice in drive view with distances ("forward 30" moves 30 cm at once).
- Typing an exact number in list view.
- Adjustable step sizes in drive view.
- Recorded speech clips in place of the browser's voice, if jamming continues.

## 14. Credits

Big Blocks uses [Blockly](https://github.com/google/blockly) (Apache 2.0), [mpy-cross](https://github.com/pybricks/pybricks-micropython) from The Pybricks Authors (MIT) and [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) from the Braille Institute (SIL OFL). It talks to the hub using the open [Pybricks](https://pybricks.com/) Bluetooth protocol. Big Blocks is not made by or affiliated with Pybricks or the LEGO Group.

Feedback and questions: please open an issue on this repository.
