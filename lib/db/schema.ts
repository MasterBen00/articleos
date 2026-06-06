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
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Highlight = typeof highlights.$inferSelect;
export type NewHighlight = typeof highlights.$inferInsert;
