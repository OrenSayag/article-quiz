import { eq, and, count } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users, projects, collections, quizAttempts } from '../../../db/schema.js';

export async function getOnboardingStatus(userId: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { hasReviewed: true, onboardingDismissed: true },
  });

  if (!user) {
    return { steps: [], dismissed: true, allCompleted: true };
  }

  // Check if user has any non-template collections
  const userProjects = await db.query.projects.findMany({
    where: eq(projects.userId, userId),
    columns: { id: true },
  });
  const projectIds = userProjects.map((p) => p.id);

  let hasCollection = false;
  if (projectIds.length > 0) {
    for (const pid of projectIds) {
      const [{ total }] = await db
        .select({ total: count() })
        .from(collections)
        .where(and(eq(collections.projectId, pid), eq(collections.isTemplate, false)));
      if (total > 0) {
        hasCollection = true;
        break;
      }
    }
  }

  const [{ attemptCount }] = await db
    .select({ attemptCount: count() })
    .from(quizAttempts)
    .where(and(eq(quizAttempts.userId, userId), eq(quizAttempts.status, 'completed')));

  const steps = [
    { key: 'create_collection', label: 'Create a collection', completed: hasCollection },
    { key: 'take_quiz', label: 'Take your first quiz', completed: attemptCount > 0 },
    { key: 'review_results', label: 'Review your results', completed: user.hasReviewed },
  ];

  return {
    steps,
    dismissed: user.onboardingDismissed,
    allCompleted: steps.every((s) => s.completed),
  };
}
