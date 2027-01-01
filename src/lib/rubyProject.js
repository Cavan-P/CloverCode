/**
 * Shared rules for Ruby projects
 * @module lib/rubyProject
 */

export const RUBY_FILE_RE = /^[\w-]+\.(rb|txt|csv|json)$/i;
export const RUBY_FILE_ERROR = 'Use a .rb, .txt, .csv, or .json file name.';
export const RUBY_ENTRY = 'main.rb';
export const RUBY_STARTER = `require "clover"

angle = 0

animate do
  clear "#17172e"

  x = 200 + Math.cos(angle) * 80
  y = 200 + Math.sin(angle) * 80

  line 200, 200, x, y, "#5ed3f3", 3
  circle x, y, 12, "#ffb347"

  angle += 0.02
end
`;
