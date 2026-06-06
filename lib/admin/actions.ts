"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { requireAdmin } from "./access";
import { getUserRole } from "./queries";

async function canMutateTarget(targetId: string) {
  const session = await requireAdmin();
  if (!session?.user?.id) return null;
  const target = await getUserRole(targetId);
  if (!target) return null;
  return { session, target };
}

export async function setUserRoleAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "") === "admin" ? "admin" : "user";
  const ctx = await canMutateTarget(id);
  if (!ctx) return;
  if (ctx.session.user.id === id && role !== "admin") return;

  await db.update(users).set({ role }).where(eq(users.id, id));
  revalidatePath("/admin");
}

export async function setUserDisabledAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const disabled = String(formData.get("disabled") ?? "") === "true";
  const ctx = await canMutateTarget(id);
  if (!ctx) return;
  if (ctx.session.user.id === id && disabled) return;

  await db
    .update(users)
    .set({ disabledAt: disabled ? sql`now()` : null })
    .where(eq(users.id, id));
  revalidatePath("/admin");
}

export async function deleteUserAdminAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const ctx = await canMutateTarget(id);
  if (!ctx) return;
  if (ctx.session.user.id === id) return;

  await db.delete(users).where(eq(users.id, id));
  revalidatePath("/admin");
}
