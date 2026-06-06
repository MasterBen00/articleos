"use client";

import { useActionState, useState } from "react";
import {
  saveReaderPreferencesAction,
  type ReaderSettingsResult,
} from "@/lib/reader/actions";
import {
  READER_OPTIONS,
  readerStyleVars,
  readerThemeClass,
  type ReaderPreferences,
} from "@/lib/reader/preferences";
import { Button } from "@/components/ui/button";

const LABELS: Record<string, string> = {
  small: "Small",
  medium: "Medium",
  large: "Large",
  "x-large": "Extra large",
  compact: "Compact",
  normal: "Normal",
  relaxed: "Relaxed",
  narrow: "Narrow",
  wide: "Wide",
  sans: "Sans-serif",
  serif: "Serif",
  mono: "Monospace",
  system: "Match app theme",
  sepia: "Sepia",
};

const selectClass =
  "rounded-md border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring";

function Field({
  label,
  name,
  value,
  options,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span className="font-medium">{label}</span>
      <select
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={selectClass}
      >
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {LABELS[opt] ?? opt}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ReaderSettings({ initial }: { initial: ReaderPreferences }) {
  const [state, action, pending] = useActionState<
    ReaderSettingsResult,
    FormData
  >(saveReaderPreferencesAction, null);
  const [prefs, setPrefs] = useState<ReaderPreferences>(initial);

  const vars = readerStyleVars(prefs);

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field
        label="Text size"
        name="fontSize"
        value={prefs.fontSize}
        options={READER_OPTIONS.fontSize}
        onChange={(v) => setPrefs((p) => ({ ...p, fontSize: v as never }))}
      />
      <Field
        label="Line spacing"
        name="lineHeight"
        value={prefs.lineHeight}
        options={READER_OPTIONS.lineHeight}
        onChange={(v) => setPrefs((p) => ({ ...p, lineHeight: v as never }))}
      />
      <Field
        label="Column width"
        name="width"
        value={prefs.width}
        options={READER_OPTIONS.width}
        onChange={(v) => setPrefs((p) => ({ ...p, width: v as never }))}
      />
      <Field
        label="Font"
        name="fontFamily"
        value={prefs.fontFamily}
        options={READER_OPTIONS.fontFamily}
        onChange={(v) => setPrefs((p) => ({ ...p, fontFamily: v as never }))}
      />
      <Field
        label="Reading theme"
        name="theme"
        value={prefs.theme}
        options={READER_OPTIONS.theme}
        onChange={(v) => setPrefs((p) => ({ ...p, theme: v as never }))}
      />

      <div
        className={`rounded-md border p-3 ${readerThemeClass(prefs)}`}
        aria-label="Preview"
      >
        <p
          className="article-content"
          style={
            {
              "--reader-font-size": vars["--reader-font-size"],
              "--reader-line-height": vars["--reader-line-height"],
              "--reader-font-family": vars["--reader-font-family"],
              maxWidth: vars.maxWidth,
            } as React.CSSProperties
          }
        >
          The quick brown fox jumps over the lazy dog. Preview how your saved
          reading will look with these settings.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {state?.ok === true && (
          <span className="text-sm text-muted-foreground" role="status">
            {state.message}
          </span>
        )}
        {state?.ok === false && (
          <span className="text-sm text-destructive" role="alert">
            {state.error}
          </span>
        )}
      </div>
    </form>
  );
}
