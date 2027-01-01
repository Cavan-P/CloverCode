import { CPP_FILE_ERROR, CPP_FILE_RE } from './cppProject.js';
import { PYTHON_FILE_ERROR, PYTHON_FILE_RE } from './pythonProject.js';
import { RUBY_FILE_ERROR, RUBY_FILE_RE } from './rubyProject.js';

const PROJECT_FILE_RULES = {
  shader: {
    extension: /\.glsl$/i,
    error: 'Shader passes must use the .glsl file extension.',
  },
  python: {
    extension: PYTHON_FILE_RE,
    error: PYTHON_FILE_ERROR,
  },
  cpp: {
    extension: CPP_FILE_RE,
    error: CPP_FILE_ERROR,
  },
  wat: {
    extension: /\.wat$/i,
    addError: 'WAT projects accept additional .wat modules only.',
    renameError: 'WAT modules must use the .wat file extension.',
  },
  ruby: {
    extension: RUBY_FILE_RE,
    error: RUBY_FILE_ERROR,
  },
};

export function validateProjectFileName(projectType, rawName, action) {
  const rule = PROJECT_FILE_RULES[projectType];
  if (!rule) return null;

  const fileName = typeof rawName === 'string' ? rawName.trim() : '';
  if (rule.extension.test(fileName)) return null;

  return {
    ok: false,
    error: (action === 'add' ? rule.addError : rule.renameError) ?? rule.error,
  };
}
