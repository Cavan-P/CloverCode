/**
 * Starter files and file rules for C++ projects.
 * @module lib/cppProject
 */
export const CPP_FILE_RE = /\.(cpp|cc|cxx|h|hpp|txt)$/i;
export const CPP_FILE_ERROR =
  'C++ projects accept .cpp, .cc, .cxx, .h, .hpp and .txt files.';

export const DEFAULT_CPP_FILES = [
  {
    name: 'main.cpp',
    content: `#include <cmath>
#include "clover.h"

const double radius = 32, gravity = 0.5, bounce = 0.82;
double x = 200, y = 80, vx = 3, vy = 0;
double grabX = 0, grabY = 0;
bool held = false, wasDown = false;

const int trail = 10;
double pastX[trail], pastY[trail];

// Keeps the ball inside one pair of walls, losing some speed on each hit.
void collide(double& position, double& speed) {
    const double low = radius, high = clover::width - radius;
    if (position < low || position > high) {
        position = position < low ? low : high;
        speed *= -bounce;
    }
}

void frame() {
    const double mouseX = clover::mouse_x(), mouseY = clover::mouse_y();
    const bool down = clover::mouse_down();

    if (down && !wasDown && std::hypot(mouseX - x, mouseY - y) < radius + 8) {
        held = true;
        grabX = x - mouseX;
        grabY = y - mouseY;
        vx = vy = 0;
    }
    if (!down) held = false;
    wasDown = down;

    if (held) {
        const double oldX = x, oldY = y;
        x = std::fmin(std::fmax(mouseX + grabX, radius), clover::width - radius);
        y = std::fmin(std::fmax(mouseY + grabY, radius), clover::height - radius);
        // Remember how fast it moves, so letting go throws it.
        vx = 0.5 * vx + 0.5 * (x - oldX);
        vy = 0.5 * vy + 0.5 * (y - oldY);
    } else {
        vy += gravity;
        vx *= 0.995;
        x += vx;
        y += vy;
        collide(x, vx);
        collide(y, vy);
        if (y >= clover::height - radius) {
            vx *= 0.98;                              // floor friction
            if (std::fabs(vy) < gravity * 2) vy = 0; // come to rest
        }
    }

    for (int i = trail - 1; i > 0; i--) {
        pastX[i] = pastX[i - 1];
        pastY[i] = pastY[i - 1];
    }
    pastX[0] = x;
    pastY[0] = y;

    clover::clear(0x10231a);
    // The shadow shrinks as the ball rises.
    const double shadow = radius * (0.3 + 0.7 * y / clover::height);
    clover::line(x - shadow, 396, x + shadow, 396, 0x06120c, 6);
    for (int i = trail - 1; i > 0; i--) {
        clover::circle(pastX[i], pastY[i], radius * (1 - 0.07 * i), 0x1f5c39);
    }
    clover::circle(x, y, radius, 0x22c55e);
    clover::circle(x - 3, y - 3, radius * 0.82, clover::color::green);
    clover::circle(x - 11, y - 12, radius * 0.2, 0xdcfce7);
}

int main() {
    for (int i = 0; i < trail; i++) {
        pastX[i] = x;
        pastY[i] = y;
    }
    clover::animate(frame);
}
`,
  },
];

/**
 * A program has no canvas to capture, so its thumbnail shows the code.
 * @param {Object[]} files `{ name, content }`
 * @param {string} entry
 * @returns {string} PNG data URL.
 */
export function cppThumbnail(files, entry) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 400;
  const context = canvas.getContext('2d');
  context.fillStyle = '#10231a';
  context.fillRect(0, 0, 400, 400);
  context.fillStyle = '#d7f5e1';
  context.font = '16px monospace';
  const source = files.find((file) => file.name === entry)?.content ?? '';
  source
    .split('\n')
    .slice(0, 18)
    .forEach((line, row) => context.fillText(line, 16, 32 + row * 20));
  return canvas.toDataURL('image/png');
}
