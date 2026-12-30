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

int main() {
    std::string name;
    std::getline(std::cin, name);
    if (name.empty()) name = "world";
    std::cout << "Hello, " << name << "!\\n";
}
`,
  },
];
