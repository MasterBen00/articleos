"use client";

import { useActionState } from "react";
import type { AuthFormResult } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Action = (
  prev: AuthFormResult,
  formData: FormData,
) => Promise<AuthFormResult>;

/**
 * Shared sign-in / sign-up form. `mode` toggles the name field, button label,
 * and password autocomplete hint. Errors come back from the server action.
 */
export function AuthForm({
  action,
  mode,
}: {
  action: Action;
  mode: "signin" | "signup";
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const isSignup = mode === "signup";

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {isSignup && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="text-sm font-medium">
            Name <span className="text-muted-foreground">(optional)</span>
          </label>
          <Input id="name" name="name" type="text" autoComplete="name" />
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={isSignup ? 8 : undefined}
          autoComplete={isSignup ? "new-password" : "current-password"}
        />
        {isSignup && (
          <p className="text-xs text-muted-foreground">
            At least 8 characters.
          </p>
        )}
      </div>

      {state?.ok === false && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {pending
          ? isSignup
            ? "Creating account…"
            : "Signing in…"
          : isSignup
            ? "Create account"
            : "Sign in"}
      </Button>
    </form>
  );
}
