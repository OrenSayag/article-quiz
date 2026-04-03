interface RawFeedbackRow {
  id: string;
  userId: string;
  userEmail: string | null;
  userFirstName: string | null;
  userLastName: string | null;
  type: string;
  title: string;
  body: string | null;
  status: string;
  pageUrl: string | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function formatFeedbackItem(row: RawFeedbackRow) {
  return {
    id: row.id,
    userId: row.userId,
    userEmail: row.userEmail ?? null,
    userName: formatUserName(row.userFirstName, row.userLastName),
    type: row.type,
    title: row.title,
    body: row.body ?? null,
    status: row.status,
    pageUrl: row.pageUrl ?? null,
    createdAt: formatTimestamp(row.createdAt),
    updatedAt: formatTimestamp(row.updatedAt),
  };
}

function formatUserName(
  firstName: string | null | undefined,
  lastName: string | null | undefined,
): string | null {
  if (firstName && lastName) return `${firstName} ${lastName}`;
  return null;
}

function formatTimestamp(date: Date | null | undefined): string {
  return date?.toISOString() ?? new Date().toISOString();
}
