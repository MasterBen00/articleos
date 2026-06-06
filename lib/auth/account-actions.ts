"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { auth, signOut } from "@/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { hashPassword, verifyPassword } from "./password";
import { MIN_PASSWORD } from "./validate";

export type AccountResult =
  | { ok: true; message: string }
  | { ok: false; error: string }
  | null;

/** Update the display name. */
export async function updateNameAction(
  _prev: AccountResult,
  formData: FormData,
): Promise<AccountResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Not signed in." };
  const name = String(formData.get("name") ?? "").trim() || null;
  await db.update(users).set({ name }).where(eq(users.id, session.user.id));
  revalidatePath("/settings");
  revalidatePath("/profile");
  return { ok: true, message: "Name updated." };
}

/** Change password: verify the current one, then set the new (hashed) one. */
export async function changePasswordAction(
  _prev: AccountResult,
  formData: FormData,
): Promise<AccountResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Not signed in." };

  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  if (next.length < MIN_PASSWORD) {
    return { ok: false, error: `New password must be at least ${MIN_PASSWORD} characters.` };
  }

  const [user] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);
  if (!user) return { ok: false, error: "Account not found." };

  if (!(await verifyPassword(current, user.passwordHash))) {
    return { ok: false, error: "Your current password is incorrect." };
  }

  await db
    .update(users)
    .set({ passwordHash: await hashPassword(next) })
    .where(eq(users.id, session.user.id));
  return { ok: true, message: "Password changed." };
}

/**
 * Permanently delete the account (cascades to articles, feeds, highlights), then
 * sign out. Throws the sign-out redirect on success.
 */
export async function deleteAccountAction(): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  await db.delete(users).where(eq(users.id, session.user.id));
  await signOut({ redirectTo: "/signin" });
}
