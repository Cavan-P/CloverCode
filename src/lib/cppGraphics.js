/**
 * The clover.h drawing library. Programs can only send these drawing commands:
 * they never get the canvas, the page or the network.
 *
 * Created by Arrow
 *
 * @module lib/cppGraphics
 */
export const CANVAS_SIZE = 400;
/** Thrown out of the program when it starts animating. */
export const ANIMATE = Symbol('animate');
const MAX_COMMANDS = 10_000;
const MAX_TEXT_BYTES = 400;
const FRAME_MS = 16;
const MAX_WAIT_MS = 1000;

export const CLOVER_HEADER = `#pragma once
#include <cstdio>
#include <cstring>

#define CLOVER_IMPORT(n) __attribute__((import_module("clover"), import_name(n)))

namespace clover {
namespace detail {
CLOVER_IMPORT("clear") void clear(unsigned color);
CLOVER_IMPORT("rect") void rect(double x, double y, double w, double h, unsigned color);
CLOVER_IMPORT("circle") void circle(double x, double y, double r, unsigned color);
CLOVER_IMPORT("line") void line(double x1, double y1, double x2, double y2, double width, unsigned color);
CLOVER_IMPORT("text") void text(double x, double y, const char* s, unsigned length, double size, unsigned color);
CLOVER_IMPORT("triangle") void triangle(double x1, double y1, double x2, double y2, double x3, double y3, unsigned color);
CLOVER_IMPORT("present") void present(double ms);
CLOVER_IMPORT("mouse_x") double mouse_x();
CLOVER_IMPORT("mouse_y") double mouse_y();
CLOVER_IMPORT("mouse_down") int mouse_down();
CLOVER_IMPORT("loop") void loop();
inline void (*frame_function)() = nullptr;
}

// The page calls this about 60 times a second after animate().
extern "C" __attribute__((export_name("clover_frame"), used)) inline void clover_frame() {
    detail::frame_function();
    std::fflush(nullptr);
}

// Colors are 0xRRGGBB. The canvas is 400 by 400, with (0, 0) at the top left.
constexpr double width = 400, height = 400;
namespace color {
constexpr unsigned black = 0x000000, white = 0xffffff, red = 0xef4444, orange = 0xf97316,
    yellow = 0xfacc15, green = 0x4ade80, blue = 0x3b82f6, purple = 0xa855f7;
}
inline void clear(unsigned color = 0x000000) { detail::clear(color); }
inline void rect(double x, double y, double w, double h, unsigned color = 0xffffff) {
    detail::rect(x, y, w, h, color);
}
inline void circle(double x, double y, double r, unsigned color = 0xffffff) {
    detail::circle(x, y, r, color);
}
inline void line(double x1, double y1, double x2, double y2, unsigned color = 0xffffff, double width = 1) {
    detail::line(x1, y1, x2, y2, width, color);
}
inline void text(double x, double y, const char* s, unsigned color = 0xffffff, double size = 16) {
    detail::text(x, y, s, std::strlen(s), size, color);
}
inline void triangle(double x1, double y1, double x2, double y2, double x3, double y3,
                     unsigned color = 0xffffff) {
    detail::triangle(x1, y1, x2, y2, x3, y3, color);
}
// Shows what you drew, then waits (up to 1000 ms).
inline void present(double ms = 16) { detail::present(ms); }
}

namespace clover {
// Mouse or finger, in canvas coordinates. Updates between animate() frames.
inline double mouse_x() { return detail::mouse_x(); }
inline double mouse_y() { return detail::mouse_y(); }
inline bool mouse_down() { return detail::mouse_down() != 0; }
// Calls frame() repeatedly until Stop. Never returns, so put it last in main.
[[noreturn]] inline void animate(void (*frame)()) {
    detail::frame_function = frame;
    std::fflush(nullptr);
    detail::loop();
    __builtin_trap();
}
}

#undef CLOVER_IMPORT
`;

/**
 * @param {Function} memory Returns the program's WebAssembly memory.
 * @param {Function} [onFrame] Gets each batch of drawing commands.
 * @param {Object} [mouse] `x`, `y` and `down`, kept current by the caller.
 * @returns {Object} `imports` for the program, and `flush()`.
 */
export function createGraphics(
  memory,
  onFrame,
  mouse = { x: 0, y: 0, down: false },
) {
  let commands = [];
  let last = -Infinity;

  const add = (command) => {
    if (commands.length < MAX_COMMANDS) commands.push(command);
  };
  const flush = () => {
    if (commands.length) onFrame?.(commands);
    commands = [];
  };
  // Blocking is fine: programs run in a worker that can be terminated.
  const waitUntil = (time) => {
    while (performance.now() < time);
  };

  const imports = {
    clear: (color) => {
      commands = [];
      add(['clear', color]);
    },
    rect: (...args) => add(['rect', ...args]),
    circle: (...args) => add(['circle', ...args]),
    line: (...args) => add(['line', ...args]),
    triangle: (...args) => add(['triangle', ...args]),
    text: (x, y, pointer, length, size, color) => {
      const bytes = new Uint8Array(
        memory().buffer,
        pointer >>> 0,
        Math.min(length >>> 0, MAX_TEXT_BYTES),
      );
      add(['text', x, y, new TextDecoder().decode(bytes.slice()), size, color]);
    },
    mouse_x: () => mouse.x,
    mouse_y: () => mouse.y,
    mouse_down: () => (mouse.down ? 1 : 0),
    loop: () => {
      throw ANIMATE;
    },
    present: (ms) => {
      // Limits how often frames reach the page.
      waitUntil(last + FRAME_MS);
      flush();
      last = performance.now();
      waitUntil(last + Math.min(Math.max(ms || 0, 0), MAX_WAIT_MS));
    },
  };

  return { imports, flush };
}

const css = (color) => `#${(color & 0xffffff).toString(16).padStart(6, '0')}`;

/**
 * @param {CanvasRenderingContext2D} context
 * @param {Array[]} commands
 */
export function drawFrame(context, commands) {
  for (const [name, ...args] of commands) {
    const color = css(args.at(-1) ?? 0);
    context.fillStyle = context.strokeStyle = color;
    if (name === 'clear') context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    else if (name === 'rect') context.fillRect(...args.slice(0, 4));
    else if (name === 'circle') {
      const [x, y, radius] = args;
      context.beginPath();
      context.arc(x, y, Math.max(radius, 0), 0, Math.PI * 2);
      context.fill();
    } else if (name === 'triangle') {
      const [x1, y1, x2, y2, x3, y3] = args;
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.lineTo(x3, y3);
      context.fill();
    } else if (name === 'line') {
      const [x1, y1, x2, y2, width] = args;
      context.lineWidth = Math.min(Math.max(width, 0), CANVAS_SIZE);
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.stroke();
    } else if (name === 'text') {
      const [x, y, text, size] = args;
      context.font = `${Math.min(Math.max(size, 1), 200) || 16}px sans-serif`;
      context.fillText(text, x, y);
    }
  }
}
