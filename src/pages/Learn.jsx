import { Link } from 'react-router-dom';
import LearnVideo from '../components/LearnVideo';
import '../styles/learn.css';

const courses = [
  {
    id: 'drawing',
    title: 'Intro to JS: Drawing & Animation',
    icon: 'draw',
    level: 'Start here',
    description:
      'Use JavaScript to draw shapes, work with variables and loops, and animate drawings.',
  },
  {
    id: 'webpages',
    title: 'Intro to HTML/CSS: Making webpages',
    icon: 'web',
    level: 'Beginner',
    description:
      'Structure pages with HTML, then use CSS to control colors, fonts, and layout.',
  },
  {
    id: 'sql',
    title: 'Intro to SQL: Querying and managing data',
    icon: 'data',
    level: 'Beginner',
    description:
      'Create tables, filter and sort records, and combine data with SQL queries.',
  },
  {
    id: 'games',
    title: 'Advanced JS: Games & Visualizations',
    icon: 'game',
    level: 'Keep growing',
    description:
      'Build games with scenes, keyboard controls, collision detection, and objects.',
  },
  {
    id: 'simulations',
    title: 'Advanced JS: Natural Simulations',
    icon: 'nature',
    level: 'Keep growing',
    description:
      'Use vectors, forces, and randomness to simulate movement and particle systems.',
  },
  {
    id: 'interactive',
    title: 'HTML/JS: Making webpages interactive',
    icon: 'cursor',
    level: 'Connect the dots',
    description:
      'Use JavaScript and the DOM to handle clicks, read form inputs, and update page content.',
  },
  {
    id: 'jquery',
    title: 'HTML/JS: Making webpages interactive with jQuery',
    icon: 'layers',
    level: 'Connect the dots',
    description:
      'Use jQuery selectors and events to change page content and add effects.',
  },
];

function CourseIcon({ kind }) {
  const paths = {
    draw: (
      <>
        <path d="m7 24-1 7 7-1L29 14l-6-6L7 24Z M20 11l6 6 M6 31l7-1" />
        <path d="m7 8 1-4 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" />
      </>
    ),
    web: (
      <>
        <rect x="4" y="6" width="28" height="24" rx="4" />
        <path d="M4 13h28 M9 9.5h.1 M13 9.5h.1 m0 8-4 4 4 4 m10-8 4 4-4 4 m-4-10-2 13" />
      </>
    ),
    data: (
      <>
        <ellipse cx="18" cy="8" rx="12" ry="4" />
        <path d="M6 8v10c0 5 24 5 24 0V8 M6 18v10c0 5 24 5 24 0V18 M6 13c0 5 24 5 24 0" />
      </>
    ),
    game: (
      <>
        <path d="M12 11h12c6 0 9 15 6 18-2 2-6-4-8-4h-8c-2 0-6 6-8 4-3-3 0-18 6-18Z M10 18h8 m-4-4v8 M24 17h.1 M27 21h.1" />
      </>
    ),
    nature: (
      <>
        <path d="M8 29C0 12 18 10 29 5c2 17-4 27-16 23 M8 32l15-17 M14 25l-1-8 M18 21h8" />
        <circle cx="7" cy="7" r="2" />
      </>
    ),
    cursor: (
      <>
        <path d="m12 8 1 23 6-7 7 8 4-4-8-7 8-4-18-9Z M5 8H2 M9 3 7 1 M20 5l2-3 M6 17l-3 2" />
      </>
    ),
    layers: (
      <>
        <path d="m18 4 14 8-14 8L4 12 18 4Z M4 20l14 8 14-8 M4 27l14 8 14-8" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 36 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[kind]}
    </svg>
  );
}

export default function Learn() {
  return (
    <main className="learn-page">
      <header className="learn-heading">
        <h1>Learn Programming</h1>
        <p>
          Start with a little inspiration. Then get ready to turn your ideas
          into something you can share.
        </p>
      </header>
      <LearnVideo />
      <section className="learn-courses" aria-labelledby="learn-courses-title">
        <div className="learn-courses-heading">
          <div>
            <h2 id="learn-courses-title">Find your starting point.</h2>
          </div>
          <p>
            We’re building these courses.
            <br />
            They aren’t available to open just yet.
          </p>
        </div>
        <ul className="learn-course-grid">
          {courses.map((course) => (
            <li key={course.id}>
              <button
                type="button"
                className={`learn-course-card learn-course-${course.icon}`}
                disabled
                aria-describedby="learn-coming-soon-note"
              >
                <span className="learn-course-top">
                  <span className="learn-course-icon">
                    <CourseIcon kind={course.icon} />
                  </span>
                  <span className="learn-course-level">{course.level}</span>
                </span>
                <span className="learn-course-name">
                  {course.title}{' '}
                  <span className="learn-course-status">(Coming Soon)</span>
                </span>
                <span className="learn-course-description">
                  {course.description}
                </span>
                <span className="learn-course-footer">
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <rect x="3" y="7" width="10" height="7" rx="2" />
                    <path d="M5 7V5a3 3 0 0 1 6 0v2" />
                  </svg>
                  In the works
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="learn-course-note" id="learn-coming-soon-note">
          Courses are coming soon. In the meantime,{' '}
          <Link to="/docs">explore the documentation</Link> or{' '}
          <Link to="/browse">see what the community is making</Link>.
        </p>
      </section>
    </main>
  );
}
