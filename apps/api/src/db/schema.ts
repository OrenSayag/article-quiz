import {
  pgTable,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ─── Users ───────────────────────────────────────────────────────────────────

export const users = pgTable(
  'users',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text('name'),
    firstName: text('first_name'),
    lastName: text('last_name'),
    email: text('email').unique(),
    hashedPassword: text('hashed_password'),
    image: text('image'),
    isGuest: boolean('is_guest').notNull().default(false),
    guestId: text('guest_id').unique(),
    defaultProjectId: text('default_project_id'),
    lastCollectionId: text('last_collection_id'),
    lastActiveAt: timestamp('last_active_at', { withTimezone: true }),
    hasReviewed: boolean('has_reviewed').notNull().default(false),
    onboardingDismissed: boolean('onboarding_dismissed')
      .notNull()
      .default(false),
  },
);

export const usersRelations = relations(users, ({ many }) => ({
  projects: many(projects),
  quizAttempts: many(quizAttempts),
  notifications: many(notifications),
}));

// ─── Projects ────────────────────────────────────────────────────────────────

export const projects = pgTable(
  'projects',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index('projects_user_id_idx').on(table.userId),
  ],
);

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
  collections: many(collections),
}));

// ─── Repos ───────────────────────────────────────────────────────────────────

export const repos = pgTable(
  'repos',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    githubUrl: text('github_url').notNull(),
    owner: text('owner').notNull(),
    name: text('name').notNull(),
    defaultBranch: text('default_branch').notNull(),
    commitSha: text('commit_sha').notNull(),
    treeJson: jsonb('tree_json').notNull(),
    readmeMarkdown: text('readme_markdown'),
    languageCoverage: integer('language_coverage'),
    analyzedAt: timestamp('analyzed_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    uniqueIndex('repos_owner_name_sha_idx').on(table.owner, table.name, table.commitSha),
  ],
);

export const reposRelations = relations(repos, ({ many }) => ({
  repoModules: many(repoModules),
  collections: many(collections),
}));

// ─── Collections ─────────────────────────────────────────────────────────────

export const collections = pgTable(
  'collections',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    sourceType: text('source_type').notNull().default('article'),
    repoId: text('repo_id').references(() => repos.id),
    analysisStatus: text('analysis_status'),
    analysisError: text('analysis_error'),
    questionsPerArticle: integer('questions_per_article').notNull().default(3),
    difficulty: text('difficulty').notNull().default('hard'),
    sortOrder: integer('sort_order').notNull().default(0),
    isTemplate: boolean('is_template').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index('collections_project_id_idx').on(table.projectId),
  ],
);

export const collectionsRelations = relations(collections, ({ one, many }) => ({
  project: one(projects, {
    fields: [collections.projectId],
    references: [projects.id],
  }),
  repo: one(repos, {
    fields: [collections.repoId],
    references: [repos.id],
  }),
  collectionUrls: many(collectionUrls),
  quizAttempts: many(quizAttempts),
}));

// ─── Collection URLs ─────────────────────────────────────────────────────────

export const collectionUrls = pgTable(
  'collection_urls',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    collectionId: text('collection_id').notNull().references(() => collections.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    title: text('title'),
    status: text('status').notNull().default('processing'),
    errorMessage: text('error_message'),
    articleMarkdown: text('article_markdown'),
    repoModuleId: text('repo_module_id'),
    sortOrder: integer('sort_order').notNull().default(0),
    addedAt: timestamp('added_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    uniqueIndex('collection_urls_collection_id_url_idx').on(table.collectionId, table.url),
    index('collection_urls_collection_id_idx').on(table.collectionId),
  ],
);

export const collectionUrlsRelations = relations(collectionUrls, ({ one }) => ({
  collection: one(collections, {
    fields: [collectionUrls.collectionId],
    references: [collections.id],
  }),
  repoModule: one(repoModules, {
    fields: [collectionUrls.repoModuleId],
    references: [repoModules.id],
  }),
}));

// ─── Repo Modules ───────────────────────────────────────────────────────────

export const repoModules = pgTable(
  'repo_modules',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    repoId: text('repo_id').notNull().references(() => repos.id, { onDelete: 'cascade' }),
    collectionUrlId: text('collection_url_id'),
    name: text('name').notNull(),
    description: text('description').notNull(),
    sourceFiles: jsonb('source_files').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    contentMarkdown: text('content_markdown'),
  },
  (table) => [
    index('repo_modules_repo_id_idx').on(table.repoId),
  ],
);

export const repoModulesRelations = relations(repoModules, ({ one }) => ({
  repo: one(repos, {
    fields: [repoModules.repoId],
    references: [repos.id],
  }),
}));

// ─── Quizzes ─────────────────────────────────────────────────────────────────

export const quizzes = pgTable(
  'quizzes',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    url: text('url').notNull(),
    urlHash: text('url_hash').notNull(),
    questionsPerArticle: integer('questions_per_article').notNull(),
    difficulty: text('difficulty').notNull().default('medium'),
    generatedAt: timestamp('generated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    uniqueIndex('quizzes_url_hash_questions_difficulty_idx').on(table.urlHash, table.questionsPerArticle, table.difficulty),
  ],
);

export const quizzesRelations = relations(quizzes, ({ many }) => ({
  questions: many(questions),
}));

// ─── Questions ───────────────────────────────────────────────────────────────

export const questions = pgTable(
  'questions',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    quizId: text('quiz_id').notNull().references(() => quizzes.id, { onDelete: 'cascade' }),
    text: text('text').notNull(),
    options: jsonb('options').notNull(),
    correctIndex: integer('correct_index').notNull(),
    explanation: text('explanation').notNull(),
    sourceQuote: text('source_quote').notNull(),
    sourceUrl: text('source_url').notNull(),
  },
  (table) => [
    index('questions_quiz_id_idx').on(table.quizId),
  ],
);

export const questionsRelations = relations(questions, ({ one }) => ({
  quiz: one(quizzes, {
    fields: [questions.quizId],
    references: [quizzes.id],
  }),
}));

// ─── Quiz Attempts ───────────────────────────────────────────────────────────

export const quizAttempts = pgTable(
  'quiz_attempts',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    collectionId: text('collection_id').notNull().references(() => collections.id, { onDelete: 'cascade' }),
    collectionUrlId: text('collection_url_id').references(() => collectionUrls.id, { onDelete: 'set null' }),
    questionsSnapshot: jsonb('questions_snapshot').notNull(),
    answers: jsonb('answers').notNull().default([]),
    score: integer('score'),
    total: integer('total').notNull(),
    status: text('status').notNull().default('in_progress'),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [
    index('quiz_attempts_user_id_idx').on(table.userId),
    index('quiz_attempts_collection_id_idx').on(table.collectionId),
    index('quiz_attempts_collection_url_id_idx').on(table.collectionUrlId),
  ],
);

export const quizAttemptsRelations = relations(quizAttempts, ({ one, many }) => ({
  user: one(users, {
    fields: [quizAttempts.userId],
    references: [users.id],
  }),
  collection: one(collections, {
    fields: [quizAttempts.collectionId],
    references: [collections.id],
  }),
  collectionUrl: one(collectionUrls, {
    fields: [quizAttempts.collectionUrlId],
    references: [collectionUrls.id],
  }),
  deepExplanations: many(deepExplanations),
}));

// ─── Notifications ───────────────────────────────────────────────────────────

export const notifications = pgTable(
  'notifications',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    message: text('message').notNull(),
    linkTo: text('link_to').notNull(),
    read: boolean('read').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index('notifications_user_id_idx').on(table.userId),
  ],
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

// ─── Deep Explanations ──────────────────────────────────────────────────────

export const deepExplanations = pgTable(
  'deep_explanations',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    attemptId: text('attempt_id').notNull().references(() => quizAttempts.id, { onDelete: 'cascade' }),
    questionId: text('question_id').notNull(),
    explanation: text('explanation').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    uniqueIndex('deep_explanations_attempt_id_question_id_idx').on(table.attemptId, table.questionId),
    index('deep_explanations_attempt_id_idx').on(table.attemptId),
  ],
);

export const deepExplanationsRelations = relations(deepExplanations, ({ one }) => ({
  attempt: one(quizAttempts, {
    fields: [deepExplanations.attemptId],
    references: [quizAttempts.id],
  }),
}));

// ─── Shared Quizzes ─────────────────────────────────────────────────────────

export const sharedQuizzes = pgTable(
  'shared_quizzes',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    collectionId: text('collection_id')
      .notNull()
      .references(() => collections.id, { onDelete: 'cascade' }),
    sharedBy: text('shared_by')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    shareToken: text('share_token').notNull().unique(),
    title: text('title').notNull(),
    questionsSnapshot: jsonb('questions_snapshot').notNull(),
    difficulty: text('difficulty').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [
    index('shared_quizzes_collection_id_idx').on(table.collectionId),
  ],
);

export const sharedQuizzesRelations = relations(sharedQuizzes, ({ one }) => ({
  collection: one(collections, {
    fields: [sharedQuizzes.collectionId],
    references: [collections.id],
  }),
  user: one(users, {
    fields: [sharedQuizzes.sharedBy],
    references: [users.id],
  }),
}));

// ─── Feedback ───────────────────────────────────────────────────────────────

export const feedback = pgTable(
  'feedback',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull().default('general'),
    title: text('title').notNull(),
    body: text('body'),
    status: text('status').notNull().default('open'),
    pageUrl: text('page_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => [index('feedback_user_id_idx').on(table.userId)],
);

export const feedbackRelations = relations(feedback, ({ one }) => ({
  user: one(users, {
    fields: [feedback.userId],
    references: [users.id],
  }),
}));
