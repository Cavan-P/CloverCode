/**
 * Shared rules for Ruby projects
 * @module lib/rubyProject
 */

export const RUBY_FILE_RE = /^[\w-]+\.(rb|txt|csv|json)$/i;
export const RUBY_FILE_ERROR = 'Use a .rb, .txt, .csv, or .json file name.';
export const RUBY_ENTRY = 'main.rb';
export const RUBY_STARTER = `puts "Hello, CloverCode!"`;
