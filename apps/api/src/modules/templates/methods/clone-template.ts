import { eq, count } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { collections, collectionUrls, projects } from '../../../db/schema.js';
import { NotFoundException } from '../../../utils/exceptions.js';

export async function cloneTemplate(userId: string, templateId: string, projectId: string) {
  const template = await db.query.collections.findFirst({
    where: eq(collections.id, templateId),
    with: { collectionUrls: true },
  });

  if (!template || !template.isTemplate) {
    throw new NotFoundException('Template not found');
  }

  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });

  if (!project || project.userId !== userId) {
    throw new NotFoundException('Project not found');
  }

  // Get sort order for new collection
  const [{ total }] = await db
    .select({ total: count() })
    .from(collections)
    .where(eq(collections.projectId, projectId));

  // Create new collection
  const [newCollection] = await db
    .insert(collections)
    .values({
      projectId,
      name: template.name,
      questionsPerArticle: template.questionsPerArticle,
      sortOrder: total,
      isTemplate: false,
    })
    .returning();

  // Copy URLs
  if (template.collectionUrls.length > 0) {
    await db.insert(collectionUrls).values(
      template.collectionUrls.map((u, i) => ({
        collectionId: newCollection.id,
        url: u.url,
        title: u.title,
        status: u.status,
        articleMarkdown: u.articleMarkdown,
        sortOrder: i,
      })),
    );
  }

  return {
    id: newCollection.id,
    projectId: newCollection.projectId,
    name: newCollection.name,
  };
}
