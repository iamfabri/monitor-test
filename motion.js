"use strict";

// Pure motion math, shared by the ghosting test and `node --test`.
// Matemática do movimento, usada pelo teste de arrasto e pelo `node --test`.

// Whole pixels per screen refresh: fractional steps stutter and look like ghosting.
function frameStep(target, rate) {
  return Math.max(1, Math.round(target / rate));
}

// Refreshes since the last drawn frame, so dropped frames do not slow the motion down.
function framesElapsed(gap, rate) {
  return Math.max(1, Math.round((gap * rate) / 1000));
}

// No step until the rate is known: guessing 60 Hz gives a wrong speed on fast screens.
function motionStep(target, rate) {
  return rate ? frameStep(target, rate) : null;
}

// Browsers round frame times, so the median alone reads 180 Hz as 179. The mean of the
// normal frames cancels the rounding; the median only tells which frames are normal.
function refreshRate(gaps) {
  const median = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 2)];
  const normal = gaps.filter(gap => gap > median * 0.5 && gap < median * 1.5);
  return Math.round((1000 * normal.length) / normal.reduce((sum, gap) => sum + gap, 0));
}

// Times the screen refreshes. Only valid while the page is not drawing anything heavy.
// Starting again drops the run in progress.
function createRateMeter(request, cancel, done, samples = 60) {
  let handle = 0;
  let busy = false;
  return {
    get busy() { return busy; },
    start() {
      cancel(handle);
      busy = true;
      const gaps = [];
      let last = 0;
      handle = request(function sample(time) {
        if (last) gaps.push(time - last);
        last = time;
        if (gaps.length < samples) {
          handle = request(sample);
          return;
        }
        busy = false;
        done(refreshRate(gaps));
      });
    },
  };
}

// Frames per second actually drawn. Far from the measured rate, either drawing is too slow
// or the window went to another screen.
function drawnRate(frames, milliseconds) {
  return Math.round((frames * 1000) / milliseconds);
}

// Whole grid cells that fit in "size" leaving at least "margin" on each side.
function gridSpan(size, step, margin) {
  const cells = Math.floor((size - 2 * margin) / step);
  return { cells, start: Math.floor((size - cells * step) / 2) };
}

if (typeof module !== "undefined") module.exports = { frameStep, framesElapsed, motionStep, refreshRate, createRateMeter, drawnRate, gridSpan };
