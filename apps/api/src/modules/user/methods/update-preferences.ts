import { eq } from 'drizzle-orm';
import { db } from '../../../db/index.js';
import { users } from '../../../db/schema.js';
import type { UpdatePreferencesRequest, UpdatePreferencesResponse } from '../dto.js';

export async function updatePreferences(
  userId: string,
  input: UpdatePreferencesRequest,
): Promise<UpdatePreferencesResponse> {
  const updates: Record<string, string | null> = {};

  if (input.lastProjectId !== undefined) {
    updates.defaultProjectId = input.lastProjectId;
  }
  if (input.lastCollectionId !== undefined) {
    updates.lastCollectionId = input.lastCollectionId;
  }

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, userId))
    .returning({
      defaultProjectId: users.defaultProjectId,
      lastCollectionId: users.lastCollectionId,
    });

  return {
    defaultProjectId: updated.defaultProjectId ?? null,
    lastCollectionId: updated.lastCollectionId ?? null,
  };
}
