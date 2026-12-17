// version: 2.5 (2026-12-16)
// Big Blocks - spoken instruction set. Turns what was heard into commands.
// Pure text in, plain objects out, so it can be tested without a browser.
//
// parse("forward 20 then left 90") ->
//   [{ do: 'add', type: 'bb_forward', value: 20 }, { do: 'add', type: 'bb_left', value: 90 }]
// A phrase that is not understood becomes { do: 'unknown', text }.
(function (root) {
  const ONES = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
    nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  // Words the recogniser often writes when a number was said.
  const SOUND_ALIKE = { to: 2, too: 2, for: 4, fore: 4, won: 1, ate: 8, tree: 3, free: 3, sex: 6, tin: 10 };
  const UNIT_WORDS = ['cm', 'degrees', 'degree', 'seconds', 'second', 'times', 'time', 'meters', 'meter', 'inches', 'inch'];

  function clean(text) {
    return String(text).toLowerCase()
      .replace(/centimet(er|re)s?|\bcms?\b/g, ' cm ')
      .replace(/met(er|re)s?\b/g, ' meters ')
      .replace(/°/g, ' degrees ')
      .replace(/(\d),(\d)/g, '$1$2')
      .replace(/[^a-z0-9. ]+/g, ' ')
      .replace(/\.(?!\d)/g, ' ')
      .replace(/\b(command|commands|please|robot|okay|ok|hey|um|uh|the|a bit)\b/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  // Find the numbers in a phrase, in order: digits ("20", "0.5") or words
  // ("twenty five", "one hundred", "two and a half", "half").
  function numbers(text) {
    const words = text.split(' ');
    const out = [];
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (/^\d+(\.\d+)?$/.test(w)) { out.push(Number(w)); continue; }
      if (w === 'half') { out.push(0.5); continue; }
      if (w === 'quarter') { out.push(0.25); continue; }
      if (!(w in ONES) && !(w in TENS) && w !== 'hundred') continue;
      let total = 0;
      let seen = false;
      for (; i < words.length; i++) {
        const x = words[i];
        if (x in ONES) { total += ONES[x]; seen = true; }
        else if (x in TENS) { total += TENS[x]; seen = true; }
        else if (x === 'hundred') { total = (total || 1) * 100; seen = true; }
        else break;
      }
      // "two and a half", "one point five"
      if (words[i] === 'and' && (words[i + 1] === 'half' || (words[i + 1] === 'a' && words[i + 2] === 'half'))) {
        total += 0.5;
        i += words[i + 1] === 'a' ? 2 : 1;
      } else if (words[i] === 'point' && words[i + 1] in ONES) {
        total += ONES[words[i + 1]] / 10;
        i += 1;
      } else {
        i -= 1;
      }
      if (seen) out.push(total);
    }
    if (!out.length) {
      // "forward to", "wait for seconds": a sound-alike at the end or before a unit.
      for (let i = 0; i < words.length; i++) {
        if (words[i] in SOUND_ALIKE && (i === words.length - 1 || UNIT_WORDS.includes(words[i + 1]))) {
          out.push(SOUND_ALIKE[words[i]]);
          break;
        }
      }
    }
    return out;
  }

  function distance(text, fallback) {
    const n = numbers(text)[0];
    if (n === undefined) return fallback;
    if (/\bmeters\b/.test(text)) return Math.round(n * 100);
    if (/\binch(es)?\b/.test(text)) return Math.round(n * 2.54);
    return n;
  }

  function angle(text) {
    if (/\bquarter\b/.test(text)) return 90;
    if (/\bhalf\b/.test(text) && !/\band\b/.test(text)) return 180;
    const n = numbers(text)[0];
    return n === undefined ? 90 : n;
  }

  const NOTE_WORDS = { c: 'C4', see: 'C4', sea: 'C4', d: 'D4', dee: 'D4', e: 'E4', f: 'F4', g: 'G4', gee: 'G4',
    a: 'A4', b: 'B4', be: 'B4', bee: 'B4' };
  const SONG_WORDS = [[/twinkle|star/, 'twinkle'], [/mary|lamb/, 'mary'], [/ode|joy|beethoven/, 'ode'], [/scale/, 'scale']];

  function one(phrase) {
    const t = clean(phrase);
    if (!t) return null;
    const has = (re) => re.test(t);
    const stepMatch = /\bstep (\S+)/.exec(t);
    const stepNo = stepMatch ? numbers(stepMatch[1])[0] : undefined;

    if (has(/\b(end|close|finish|exit|leave|stop|and|done)\s?(of )?(repeat|repeating|loop)\b/)) return { do: 'endrepeat' };
    if (has(/\bhelp\b|what can i say/)) return { do: 'help' };
    if (has(/\b(clear|erase|delete) (my |all |whole )*(program|everything|all)\b|\bstart over\b/)) return { do: 'clear' };
    if (has(/\bundo\b|take (that|it) back/)) return { do: 'undo' };
    if (has(/\b(delete|remove|erase)\b/)) {
      if (stepNo !== undefined) return { do: 'delete', step: stepNo };
      return { do: 'delete', last: has(/\blast\b/) };
    }
    if (has(/\b(change|make|set)\b/)) {
      const rest = stepMatch ? t.replace(stepMatch[0], ' ') : t;
      const v = numbers(rest)[0];
      if (v !== undefined) return { do: 'set', value: v, step: stepNo };
    }
    if (has(/\b(list|blocks?|drive|driving) (view|mode)\b/)) {
      return { do: 'view', view: has(/\blist\b/) ? 'list' : has(/\bdriv/) ? 'drive' : 'blocks' };
    }
    if (has(/^(go to |select |choose |pick )?step \S+$/) && stepNo !== undefined) return { do: 'select', step: stepNo };
    if (has(/\bread\b|what is my program|say (my )?program/)) return { do: 'read' };
    if (has(/\bconnect\b/)) return { do: 'connect' };
    if (has(/\b(bigger|larger|zoom in)\b/)) return { do: 'bigger' };
    if (has(/\b(smaller|zoom out)\b/)) return { do: 'smaller' };

    // Music
    if (has(/\b(song|tune|music)\b/)) {
      const hit = SONG_WORDS.find((s) => s[0].test(t));
      return { do: 'add', type: 'bb_song', value: hit ? hit[1] : 'scale' };
    }
    if (has(/\bnote\b/)) {
      const m = /\bnote (high )?(\w+)/.exec(t);
      let v = m && NOTE_WORDS[m[2]] ? NOTE_WORDS[m[2]] : 'C4';
      if ((m && m[1] && v === 'C4') || has(/\bhigh c\b|\bhigh see\b/)) v = 'C5';
      return { do: 'add', type: 'bb_note', value: v };
    }

    // Moving
    if (has(/\b(repeat|loop)\b/)) return { do: 'add', type: 'bb_repeat', value: numbers(t)[0] === undefined ? 2 : numbers(t)[0] };
    if (has(/\bturn around\b|\bu turn\b|\babout face\b/)) return { do: 'add', type: 'bb_right', value: 180 };
    if (has(/\bleft\b/)) return { do: 'add', type: 'bb_left', value: angle(t) };
    if (has(/\bright\b/)) return { do: 'add', type: 'bb_right', value: angle(t) };
    if (has(/\b(back|backward|backwards|reverse|backup)\b/)) return { do: 'add', type: 'bb_backward', value: distance(t, 20) };
    if (has(/\b(forward|forwards|straight|ahead)\b/)) return { do: 'add', type: 'bb_forward', value: distance(t, 20) };
    if (has(/\b(wait|pause|sleep|rest)\b/)) return { do: 'add', type: 'bb_wait', value: numbers(t)[0] === undefined ? 1 : numbers(t)[0] };
    if (has(/\b(beep|bleep|honk|horn)\b/)) return { do: 'add', type: 'bb_beep' };
    if (has(/^(move|drive|go|travel)\b/) && numbers(t).length) return { do: 'add', type: 'bb_forward', value: distance(t, 20) };

    if (has(/^(run|go|start|play|begin)( my| it| program)*$/)) return { do: 'run' };
    if (has(/^(stop|halt|freeze)( it| now| program)*$/)) return { do: 'stop' };
    return { do: 'unknown', text: String(phrase).trim() };
  }

  // Several commands can be said in one go, joined by "then", "next" or "after that".
  function parse(text) {
    return String(text)
      .split(/\s*(?:,|;|\band then\b|\bthen\b|\bnext\b|\bafter that\b)\s*/i)
      .map(one)
      .filter(Boolean);
  }

  const HELP = 'You can say: forward 20. Back 10. Left 90. Right 90. Wait 2. Beep. '
    + 'Play note C. Play song Twinkle. Repeat 3, and later, end repeat. '
    + 'Delete. Change to 30. Step 2. Read. Run. Stop.';

  const BBVoice = { parse, numbers, clean, HELP };
  if (typeof module !== 'undefined' && module.exports) module.exports = BBVoice;
  else root.BBVoice = BBVoice;
})(typeof window !== 'undefined' ? window : globalThis);
