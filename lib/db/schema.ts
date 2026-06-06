import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  unique,
} from "drizzle-orm/pg-core";

/**
 * users — application accounts (Slice 2, Auth.js Credentials provider).
 *
 * Credentials + JWT sessions, so no Auth.js adapter / accounts / sessions tables
 * yet; those arrive with OAuth (see docs/decisions.md ADR-0008).
 */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

/**
 * user_preferences — per-user reading preferences (Slice 15).
 *
 * One row per user (PK = user_id). Values are enumerated strings validated in
 * `lib/reader/preferences.ts`; kept off the `users` identity table on purpose.
 */
export const userPreferences = pgTable("user_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  readerFontSize: text("reader_font_size").notNull().default("medium"),
  readerLineHeight: text("reader_line_height").notNull().default("normal"),
  readerWidth: text("reader_width").notNull().default("medium"),
  // Reading experience (Slice 20): font family + reading theme.
  readerFontFamily: text("reader_font_family").notNull().default("sans"),
  readerTheme: text("reader_theme").notNull().default("system"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type UserPreferences = typeof userPreferences.$inferSelect;
export type NewUserPreferences = typeof userPreferences.$inferInsert;

/**
 * feeds — RSS/Atom subscriptions, per user (Slice 6).
 */
export const feeds = pgTable(
  "feeds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    title: text("title"),
    lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }),
    // Feeds polish (Slice 11): last refresh error, surfaced in the UI.
    lastError: text("last_error"),
    lastErrorAt: timestamp("last_error_at", { withTimezone: true }),
    // Feed quality-of-life (Slice 17): mute + keyword save rules.
    isMuted: boolean("is_muted").notNull().default(false),
    includeKeywords: text("include_keywords"),
    excludeKeywords: text("exclude_keywords"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("feeds_user_url_unique").on(t.userId, t.url)],
);

export type Feed = typeof feeds.$inferSelect;
export type NewFeed = typeof feeds.$inferInsert;

/**
 * articles — saved articles, owned by a user (Slice 2).
 *
 * Reading-memory columns (is_read, *_opened_at, open_count) live on the row;
 * now genuinely per-user because each article row belongs to one user. A future
 * slice may dedupe shared articles into a join table (see ADR-0002).
 */
export const articles = pgTable(
  "articles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Source feed (Slice 6); null for manually-added articles. Unsubscribing a
    // feed sets this null but keeps the article.
    feedId: uuid("feed_id").references(() => feeds.id, { onDelete: "set null" }),
    url: text("url").notNull(),

    // Extracted content
    title: text("title"),
    byline: text("byline"),
    siteName: text("site_name"),
    excerpt: text("excerpt"),
    contentHtml: text("content_html"), // sanitized readable HTML
    textContent: text("text_content"), // plain text (future AI/search)
    wordCount: integer("word_count"),

    // AI (Slice 3): on-demand, persisted summary + provenance
    summary: text("summary"),
    summaryModel: text("summary_model"),
    summarizedAt: timestamp("summarized_at", { withTimezone: true }),

    // AI (Slice 5): content embedding for recommendations (cosine in TS)
    embedding: jsonb("embedding").$type<number[]>(),
    embeddingModel: text("embedding_model"),
    embeddedAt: timestamp("embedded_at", { withTimezone: true }),

    // AI (Slice 7): LangGraph enrichment outputs
    tags: jsonb("tags").$type<string[]>(),
    category: text("category"),
    enrichedAt: timestamp("enriched_at", { withTimezone: true }),

    // Library management (Slice 8)
    isArchived: boolean("is_archived").notNull().default(false),
    isFavorite: boolean("is_favorite").notNull().default(false),

    // Recommendation feedback (Slice 17): "more" | "less" | "hidden" | null.
    recFeedback: text("rec_feedback"),

    // User-authored note on the article (Slice 20).
    note: text("note"),

    // Reading memory (per-user, since each row belongs to one user)
    isRead: boolean("is_read").notNull().default(false), // = has been opened
    firstOpenedAt: timestamp("first_opened_at", { withTimezone: true }),
    lastOpenedAt: timestamp("last_opened_at", { withTimezone: true }),
    openCount: integer("open_count").notNull().default(0),
    // Engagement signals (Slice 4)
    totalReadSeconds: integer("total_read_seconds").notNull().default(0),
    maxScrollPct: integer("max_scroll_pct").notNull().default(0),

    publishedAt: timestamp("published_at", { withTimezone: true }), // feed item date
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("articles_user_url_unique").on(t.userId, t.url)],
);

export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;

/**
 * highlights — saved passages (+ optional note) per article, per user (Slice 10).
 */
export const highlights = pgTable("highlights", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  articleId: uuid("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  quote: text("quote").notNull(),
  note: text("note"),
  // Highlight color (Slice 16); enumerated palette validated in lib/highlights/colors.ts.
  color: text("color").notNull().default("yellow"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Highlight = typeof highlights.$inferSelect;
export type NewHighlight = typeof highlights.$inferInsert;

/**
 * conversations — persisted "Ask your reading" chats, per user (Slice 16).
 */
export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;

/**
 * chat_messages — turns within a conversation (Slice 16). `role` is
 * "user" | "assistant"; assistant rows carry the cited `sources`.
 */
export const chatMessages = pgTable("chat_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: uuid("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  sources: jsonb("sources").$type<
    { id: string; title: string; source: string }[]
  >(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ChatMessage = typeof chatMessages.$inferSelect;
export type NewChatMessage = typeof chatMessages.$inferInsert;

/**
 * saved_searches — named library filter presets, per user (Slice 18).
 * `query` is the library URL query string (e.g. "q=rust&status=unread").
 */
export const savedSearches = pgTable("saved_searches", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  query: text("query").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type SavedSearch = typeof savedSearches.$inferSelect;
export type NewSavedSearch = typeof savedSearches.$inferInsert;

/**
 * jobs - durable background work (Slice 13).
 *
 * Generic enough for future job kinds, currently used for article enrichment.
 */
export const jobs = pgTable("jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  kind: text("kind").notNull(),
  status: text("status").notNull().default("pending"),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  dedupeKey: text("dedupe_key"),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(5),
  nextRunAt: timestamp("next_run_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  lastError: text("last_error"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;

/**
 * rate_limits - fixed-window counters for abuse protection (Slice 13).
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    namespace: text("namespace").notNull(),
    actorKey: text("actor_key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    hits: integer("hits").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    unique("rate_limits_namespace_actor_window_unique").on(
      t.namespace,
      t.actorKey,
      t.windowStart,
    ),
  ],
);

export type RateLimit = typeof rateLimits.$inferSelect;
export type NewRateLimit = typeof rateLimits.$inferInsert;
