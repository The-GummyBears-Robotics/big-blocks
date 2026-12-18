# Big Blocks

A simple coding page for blind and low-vision kids to program a LEGO SPIKE Prime hub.
A few blocks, large bold text, and every action announced out loud.

**Open it:** https://the-gummybears-robotics.github.io/big-blocks/

A Gummy Bears Robotics project, built with HardForge Robotics, FIRST LEGO League team 71001.

## What you need

- Chrome or Edge on a computer (Windows, Mac or Chromebook). Safari and iPad do not support Bluetooth from a web page.
- A SPIKE Prime hub with [Pybricks firmware](https://code.pybricks.com/).
- For driving blocks: two motors. The default is left motor on port A and right motor on port B; change this in setup (the gear button).

## How to use it

1. Turn the hub on. Close any other tab or app that is connected to it.
2. Build a program, then press **RUN**. The first time, pick your hub in the list and press Pair.
3. The robot does each step in order, and the page says each step as it happens.

## The buttons

Some buttons are big pictures with no words. Each one says its name when the pointer rests on it or the keyboard reaches it, and screen readers read the name.

| Button | What it does |
| --- | --- |
| **RUN** | Sends the program to the hub and starts it |
| **STOP** | Stops the robot |
| Book | Reads the whole program out loud |
| Plug | Connects or disconnects the hub. Pulled apart means not connected; joined and yellow means connected. |
| Microphone | Hold it to say a voice command |
| **A+** / **A−** | Makes everything bigger or smaller |
| **VOICE** | Turns the page's own voice on or off |
| Question mark | Help and keyboard keys |
| Gear | Setup, for grown-ups: motor ports, wheel size, voice speed, mouse pointer size, voice check |

## The blocks

Drive forward, drive backward, turn left, turn right, wait, beep, repeat, play note and play song.
Keys 1 to 9 add them in that order.

A program with only **beep** blocks runs with no motors plugged in, which makes a good first test.

## Three views

The views are tabs along the top of the main area.

- **List view** is for screen readers and keyboard. The program is a plain list of steps.
- **Block view** is for low vision. Large blocks you can press or drag.
- **Drive view** has buttons that move the robot right away.

Press the question mark button on the page for the keyboard keys.

## Finding your way

- The first Tab stop is a "Skip to the main area" link.
- When keyboard focus moves into a part of the page, the page says which: "Main controls", "Views" or "Main area".
- A click on an empty part of the page says which part it is.
- The voice waits about half a second before reading what the pointer rests on, so sweeping the mouse across the page reads nothing.
- The mouse pointer is a large arrow. Setup has Normal, Big and Huge sizes.

## Voice commands

Hold the microphone button (or the T key), say a command, and let go. For example: "forward 20", "left 90",
"wait 2", "beep", "play song Twinkle", "repeat 3" ... "end repeat", "delete", "change to 30",
"read", "run", "stop". Say "then" between commands to give several at once. Say "help" to hear the list.

## Screen readers

Every action is announced through a live region, so NVDA or VoiceOver reads it in your own voice.
The page also has its own voice. If you hear two voices, press **VOICE** to turn the page voice off.

## If the voice goes silent

Chrome's speech engine can jam, most often on a Mac. The page shows a yellow notice when it does.
Quit Chrome completely and open it again. Your program is saved.

## Privacy

Programs are saved only in your own browser. The page has no server of its own and collects nothing.

Voice commands are optional. They use the browser's speech recognition, which on most computers
sends the sound to the browser maker's speech service (Google for Chrome, Microsoft for Edge) to
turn it into words. The microphone is only on while the microphone button or the T key is held, and the browser asks
for permission first. If you do not use it, no sound leaves the computer.

## For developers

See [DEVELOPMENT.md](DEVELOPMENT.md) for how the page is built, what has been tested, and the open work.

## Feedback

This is an early version and we would like to hear what works and what does not.
Please open an issue on this repository.

## Credits

Big Blocks uses these open-source projects. Their licences are in `vendor/licenses/`.

- [Blockly](https://github.com/google/blockly) by Google, Apache License 2.0
- [mpy-cross](https://github.com/pybricks/pybricks-micropython) by The Pybricks Authors, MIT License
- [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) by the Braille Institute, SIL Open Font License

It talks to the hub using the open [Pybricks](https://pybricks.com/) Bluetooth protocol. Big Blocks is not made by or affiliated with Pybricks or the LEGO Group.
