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
    content: `#include <iostream>
#include <string>
#include "greet.h"

int main() {
    std::string name;
    std::getline(std::cin, name);
    std::cout << greet(name) << "\\n";
}
`,
  },
  {
    name: 'greet.h',
    content: `#pragma once
#include <string>

std::string greet(const std::string& name);
`,
  },
  {
    name: 'greet.cpp',
    content: `#include "greet.h"

std::string greet(const std::string& name) {
    return "Hello, " + (name.empty() ? std::string("world") : name) + "!";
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
