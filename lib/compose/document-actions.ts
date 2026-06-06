"use server";

import { randomBytes } from "crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { composeDocuments, composeVersions } from "@/lib/db/schema";
import { cleanCollectionName } from "@/lib/articles/collection-name";
import { isComposeKind } from "./prompt";

function cleanTitle(value: string): string {
  return cleanCollectionName(value) || "Untitled composition";
}

async function nextVersion(documentId: string, userId: string): Promise<number> {
  const [row] = await db
    .select({ version: composeVersions.version })
    .from(composeVersions)
    .where(
      and(
        eq(composeVersions.documentId, documentId),
        eq(composeVersions.userId, userId),
      ),
    )
    .orderBy(desc(composeVersions.version))
    .limit(1);
  return (row?.version ?? 0) + 1;
}

export async function createComposeDocument(input: {
  title: string;
  kind: string;
  articleIds: string[];
  content: string;
}): Promise<string | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  if (!isComposeKind(input.kind)) return null;
  const content = input.content.trim();
  if (!content) return null;

  const title = cleanTitle(input.title);
  const [document] = await db
    .insert(composeDocuments)
    .values({
      userId: session.user.id,
      title,
      kind: input.kind,
      articleIds: input.articleIds.filter(Boolean).slice(0, 20),
      currentContent: content,
    })
    .returning({ id: composeDocuments.id });

  await db.insert(composeVersions).values({
    documentId: document.id,
    userId: session.user.id,
    version: 1,
    content,
  });

  revalidatePath("/compose");
  return document.id;
}

export async function saveComposeDocumentAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const title = cleanTitle(String(formData.get("title") ?? ""));
  const content = String(formData.get("content") ?? "").trim();
  const session = await auth();
  if (!session?.user?.id || !id || !content) return;

  const version = await nextVersion(id, session.user.id);
  await db
    .update(composeDocuments)
    .set({ title, currentContent: content, updatedAt: sql`now()` })
    .where(and(eq(composeDocuments.id, id), eq(composeDocuments.userId, session.user.id)));
  await db.insert(composeVersions).values({
    documentId: id,
    userId: session.user.id,
    version,
    content,
  });

  revalidatePath("/compose");
  revalidatePath(`/compose/${id}`);
}

export async function deleteComposeDocumentAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const session = await auth();
  if (!session?.user?.id || !id) return;
  await db
    .delete(composeDocuments)
    .where(and(eq(composeDocuments.id, id), eq(composeDocuments.userId, session.user.id)));
  revalidatePath("/compose");
  redirect("/compose");
}

export async function createComposeShareAction(id: string): Promise<string | null> {
  const session = await auth();
  if (!session?.user?.id) return null;
  const token = randomBytes(18).toString("base64url");
  const [row] = await db
    .update(composeDocuments)
    .set({ shareToken: token, shareRevokedAt: null, updatedAt: sql`now()` })
    .where(and(eq(composeDocuments.id, id), eq(composeDocuments.userId, session.user.id)))
    .returning({ token: composeDocuments.shareToken });
  revalidatePath(`/compose/${id}`);
  return row?.token ? `/share/compose/${row.token}` : null;
}

export async function revokeComposeShareAction(id: string): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await db
    .update(composeDocuments)
    .set({ shareRevokedAt: sql`now()`, updatedAt: sql`now()` })
    .where(and(eq(composeDocuments.id, id), eq(composeDocuments.userId, session.user.id)));
  revalidatePath(`/compose/${id}`);
}
