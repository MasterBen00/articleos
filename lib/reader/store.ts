import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { userPreferences } from "@/lib/db/schema";
import {
  DEFAULT_READER_PREFERENCES,
  normalizeReaderPreferences,
  type ReaderPreferences,
} from "./preferences";

/** A user's saved reader preferences, or defaults when none are stored. */
export async function getReaderPreferences(
  userId: string,
): Promise<ReaderPreferences> {
  const [row] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);
  if (!row) return DEFAULT_READER_PREFERENCES;
  return normalizeReaderPreferences({
    fontSize: row.readerFontSize,
    lineHeight: row.readerLineHeight,
    width: row.readerWidth,
    fontFamily: row.readerFontFamily,
    theme: row.readerTheme,
  });
}

/** Insert or update a user's reader preferences. */
export async function saveReaderPreferences(
  userId: string,
  prefs: ReaderPreferences,
): Promise<void> {
  const values = {
    userId,
    readerFontSize: prefs.fontSize,
    readerLineHeight: prefs.lineHeight,
    readerWidth: prefs.width,
    readerFontFamily: prefs.fontFamily,
    readerTheme: prefs.theme,
    updatedAt: new Date(),
  };
  await db
    .insert(userPreferences)
    .values(values)
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: {
        readerFontSize: values.readerFontSize,
        readerLineHeight: values.readerLineHeight,
        readerWidth: values.readerWidth,
        readerFontFamily: values.readerFontFamily,
        readerTheme: values.readerTheme,
        updatedAt: values.updatedAt,
      },
    });
}
