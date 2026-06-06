import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  articles,
  chatMessages,
  collections,
  composeDocuments,
  highlights,
  users,
} from "@/lib/db/schema";
import { isAdminIdentity } from "./access";

export interface AdminUserRow {
  id: string;
  email: string;
  name: string | null;
  role: string;
  disabledAt: Date | null;
  createdAt: Date;
  articleCount: number;
  highlightCount: number;
  collectionCount: number;
  conversationMessageCount: number;
  composeCount: number;
}

export async function listAdminUsers(): Promise<AdminUserRow[]> {
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      disabledAt: users.disabledAt,
      createdAt: users.createdAt,
      articleCount: sql<number>`(
        select count(*)::int from ${articles}
        where ${articles.userId} = ${users.id}
      )`,
      highlightCount: sql<number>`(
        select count(*)::int from ${highlights}
        where ${highlights.userId} = ${users.id}
      )`,
      collectionCount: sql<number>`(
        select count(*)::int from ${collections}
        where ${collections.userId} = ${users.id}
      )`,
      conversationMessageCount: sql<number>`(
        select count(*)::int from ${chatMessages}
        where ${chatMessages.userId} = ${users.id}
      )`,
      composeCount: sql<number>`(
        select count(*)::int from ${composeDocuments}
        where ${composeDocuments.userId} = ${users.id}
      )`,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  return rows.map((row) => ({
    ...row,
    role: isAdminIdentity(row) ? "admin" : row.role,
  }));
}

export async function getAdminStats() {
  const [row] = await db
    .select({
      users: sql<number>`count(*)::int`,
      disabled: sql<number>`count(*) filter (where ${users.disabledAt} is not null)::int`,
      admins: sql<number>`count(*) filter (where ${users.role} = 'admin')::int`,
    })
    .from(users);

  return row ?? { users: 0, disabled: 0, admins: 0 };
}

export async function getUserRole(id: string) {
  const [row] = await db
    .select({ id: users.id, email: users.email, role: users.role, disabledAt: users.disabledAt })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  return row ?? null;
}
