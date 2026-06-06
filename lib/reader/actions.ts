"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { normalizeReaderPreferences } from "./preferences";
import { saveReaderPreferences } from "./store";

export type ReaderSettingsResult =
  | { ok: true; message: string }
  | { ok: false; error: string }
  | null;

/** Persist the signed-in user's reader preferences. */
export async function saveReaderPreferencesAction(
  _prev: ReaderSettingsResult,
  formData: FormData,
): Promise<ReaderSettingsResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Not signed in." };

  const prefs = normalizeReaderPreferences({
    fontSize: formData.get("fontSize"),
    lineHeight: formData.get("lineHeight"),
    width: formData.get("width"),
    fontFamily: formData.get("fontFamily"),
    theme: formData.get("theme"),
  });

  await saveReaderPreferences(session.user.id, prefs);
  revalidatePath("/settings");
  return { ok: true, message: "Reading preferences saved." };
}
