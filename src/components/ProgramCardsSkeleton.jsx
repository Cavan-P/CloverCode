/** Loading cards share the dimensions and layout of the finished program cards. */
export default function ProgramCardsSkeleton({ count = 10 }) {
  return (
    <div
      className="project-grid program-cards-skeleton"
      role="status"
      aria-busy="true"
      aria-label="Loading programs"
    >
      {Array.from({ length: count }, (_, index) => (
        <article
          className="project-card program-card"
          key={index}
          aria-hidden="true"
        >
          <div className="project-card-preview loading">
            <span className="program-skeleton-tag loading" />
          </div>
          <div className="project-card-details">
            <div className="program-skeleton-title">
              <span className="loading" />
            </div>
            <div className="project-card-author-row">
              <span className="program-skeleton-author loading" />
              <span className="program-skeleton-votes loading" />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
