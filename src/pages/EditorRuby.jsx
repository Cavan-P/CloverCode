/**
 * New Ruby program
 * @module pages/EditorRuby
 */

import { useState } from 'react';
import CodeEditor from '../components/CodeEditor/main';
import { useAuth } from '../lib/AuthContext';
import { RUBY_ENTRY, RUBY_STARTER } from '../lib/rubyProject';
import { useProfileStatus } from '../App';
import ProjectLowerSection from '../components/LazyProjectLowerSection';

export default function EditorRuby() {
  const { session } = useAuth();
  const profileStatus = useProfileStatus(session?.user.id);
  const [projectTab, setProjectTab] = useState('documentation');
  const [project, setProject] = useState(() => ({
    title: 'New Ruby Project',
    code: {
      format: 'multifile',
      kind: 'ruby',
      entry: RUBY_ENTRY,
      files: [{ name: RUBY_ENTRY, content: RUBY_STARTER }],
    },
    is_published: false,
    newly_made: true,
    type: 'ruby',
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
        documentationSection="python" //CAvan - Change this once a ruby page exists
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
