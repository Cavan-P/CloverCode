/**
 * Spin-off button.
 * @module components/CodeEditor/SpinoffButton
 */

import SpinOffIcon from '../../../assets/fork.svg?react';

/**
 * Renders the spin-off control for published projects.
 * @param {Object} props
 * @function SpinoffButton
 * @memberof module:components/CodeEditor/SpinoffButton~
 * @returns {JSX.Element|null}
 */
export default function SpinoffButton({
  project,
  currentUserId,
  editorReady,
  saveProgram,
}) {
  if (!project) return null;
  const isOwner = Boolean(currentUserId && project.author_id === currentUserId);
  const isContributor = Boolean(
    currentUserId &&
    project.project_contributors?.some(
      (contributor) => contributor.user_id === currentUserId,
    ),
  );
  if (!project.is_published && !isOwner && !isContributor) return null;

  return (
    <button
      className="project-reload-action project-spinoff-action"
      type="button"
      disabled={!editorReady}
      onClick={() => saveProgram(true)}
    >
      <SpinOffIcon />
      Spin-off
    </button>
  );
}
