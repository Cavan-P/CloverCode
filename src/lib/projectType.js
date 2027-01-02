export function isPjsProjectCode(code) {
  if (code?.format === 'multifile') return false;
  return (
    code?.format === 'pjs' ||
    (code?.format === 'single' &&
      typeof code.source === 'string' &&
      (/processing\.js/.test(code.source) ||
        /runPJS\(Program\)/.test(code.source)))
  );
}

export function getProjectType(project) {
  const codeKind = project?.code?.kind;
  if (
    codeKind === 'cpp' ||
    codeKind === 'wat' ||
    codeKind === 'shader' ||
    codeKind === 'python' ||
    codeKind === 'ruby'
  ) {
    return codeKind;
  }
  if (project?.type) return String(project.type).toLowerCase();
  if (project?.code?.format === 'multifile') return 'html';
  return isPjsProjectCode(project?.code) ? 'js' : 'html';
}
