/**
 * New Python program.
 * @module pages/EditorPython
 */
import { useState } from 'react';
import CodeEditor from '../components/CodeEditor/main';
import { useAuth } from '../lib/AuthContext';
import { PYTHON_ENTRY, PYTHON_STARTER } from '../lib/pythonProject';
import { useProfileStatus } from '../App';
import ProjectLowerSection from '../components/LazyProjectLowerSection';

export default function EditorPython() {
  const { session } = useAuth();
  const profileStatus = useProfileStatus(session?.user.id);
  const [projectTab, setProjectTab] = useState('documentation');
  const [project, setProject] = useState(() => ({
    title: 'New Python Project',
    code: {
      format: 'multifile',
      kind: 'python',
      entry: PYTHON_ENTRY,
      files: [{ name: PYTHON_ENTRY, content: PYTHON_STARTER }],
    },
    is_published: false,
    newly_made: true,
    type: 'python',
  }));

  return (
    <main className="project-page">
      <CodeEditor
        project={project}
        setProject={setProject}
        currentUserId={session?.user.id}
        openHelpRequests={false}
      />
      <ProjectLowerSection
        documentationSection="python"
        isNew={true}
        isPublished={false}
        identity={{
          project,
          currentUserId: session?.user.id,
          session,
          profile: profileStatus,
        }}
        tabs={{ projectTab, setProjectTab }}
      />
    </main>
  );
}
