/**
 * New Python program.
 * @module pages/EditorPython
 */
import { useState } from 'react';
import CodeEditor from '../components/CodeEditor/main';
import { useAuth } from '../lib/AuthContext';
import { PYTHON_ENTRY, PYTHON_STARTER } from '../lib/pythonProject';

export default function EditorPython() {
  const { session } = useAuth();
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
    </main>
  );
}
