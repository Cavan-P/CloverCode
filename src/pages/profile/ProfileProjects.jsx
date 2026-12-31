/**
 * Project grid on a profile.
 * @module pages/profile/ProfileProjects
 */

import ProgramCard from '../../components/ProgramCard';
import useProgramCardDetails from '../../lib/useProgramCardDetails';
import useProfileProgramCards from '../../lib/useProfileProgramCards';
import ProgramCardsSkeleton from '../../components/ProgramCardsSkeleton';

/**
 * @param {Object} props `data`: projects, session and profile.
 * @function ProfileProjects
 * @memberof module:pages/profile/ProfileProjects~
 */
export default function ProfileProjects({ data }) {
  const {
    visibleProjects,
    emptyProjectMessage,
    session,
    profile,
    active = true,
    lazyCards = false,
  } = data;
  const {
    projects: cardProjects,
    loading,
    pending,
    error,
    moreRef,
    loadMore,
    hasMore,
  } = useProfileProgramCards(
    lazyCards ? visibleProjects : [],
    active && lazyCards,
  );
  const projects = useProgramCardDetails(
    lazyCards ? cardProjects : visibleProjects,
  );

  return (
    <>
      {visibleProjects.length === 0 ? (
        <p className="state-message" role="tabpanel">
          {emptyProjectMessage}
        </p>
      ) : (
        <div className="project-grid">
          {projects.map((project) => (
            <ProgramCard
              key={project.id}
              project={project}
              fallbackProfile={
                !project.author_id || project.author_id === profile.id
                  ? profile
                  : undefined
              }
              showVisibility={session?.user.id === profile.id}
              isContributing={
                project.contributing ||
                Boolean(
                  session?.user.id &&
                  project.author_id !== session.user.id &&
                  project.project_contributors?.some(
                    (row) => row.user_id === session.user.id,
                  ),
                )
              }
            />
          ))}
        </div>
      )}
      {lazyCards && loading && pending > 0 && (
        <ProgramCardsSkeleton count={pending} />
      )}
      {lazyCards && error && (
        <p className="state-message state-error" role="alert">
          {error}
        </p>
      )}
      {lazyCards && (hasMore || error || loading) && (
        <div className="project-load-more" ref={moreRef}>
          <span role="status">{loading ? 'Loading programs…' : ''}</span>
          {!loading && (
            <button
              className="button-secondary"
              type="button"
              onClick={loadMore}
            >
              {error ? 'Retry' : 'Load more'}
            </button>
          )}
        </div>
      )}
    </>
  );
}
