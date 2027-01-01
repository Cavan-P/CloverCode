/** Publish saved metadata only; never upload or replace unsaved editor code. */
export async function publishProject(client, project, userId) {
  if (
    !userId ||
    project.author_id !== userId ||
    !project.id ||
    project.newly_made
  )
    throw new Error('Only the author can publish a saved program.');
  const { data, error } = await client
    .from('projects')
    .update({ is_published: true, is_hidden: false })
    .eq('id', project.id)
    .eq('author_id', userId)
    .select('id,title,is_published,is_hidden,created_at,updated_at')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.is_published)
    throw new Error('The program could not be published. Please try again.');
  return data;
}

export function publicationDraft(project, origin) {
  const link = new URL(`/project/${encodeURIComponent(project.id)}`, origin)
    .href;
  const prefix = 'New Program: ';
  const suffix = ` - ${link}`;
  return `${prefix}${(project.title || 'Untitled program').slice(0, Math.max(0, 500 - prefix.length - suffix.length))}${suffix}`;
}
