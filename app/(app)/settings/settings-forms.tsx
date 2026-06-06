"use client";

import { useActionState, useTransition } from "react";
import {
  updateNameAction,
  changePasswordAction,
  deleteAccountAction,
  type AccountResult,
} from "@/lib/auth/account-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function Status({ state }: { state: AccountResult }) {
  if (state?.ok === true)
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {state.message}
      </p>
    );
  if (state?.ok === false)
    return (
      <p className="text-sm text-destructive" role="alert">
        {state.error}
      </p>
    );
  return null;
}

export function NameForm({ initialName }: { initialName: string }) {
  const [state, action, pending] = useActionState(updateNameAction, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="name" className="text-sm font-medium">
        Display name
      </label>
      <div className="flex gap-2">
        <Input id="name" name="name" defaultValue={initialName} />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
      <Status state={state} />
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="current" className="text-sm font-medium">
        Current password
      </label>
      <Input id="current" name="current" type="password" required autoComplete="current-password" />
      <label htmlFor="next" className="text-sm font-medium">
        New password
      </label>
      <Input id="next" name="next" type="password" required minLength={8} autoComplete="new-password" />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Changing…" : "Change password"}
        </Button>
      </div>
      <Status state={state} />
    </form>
  );
}

export function DeleteAccount() {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground">
        Permanently deletes your account and everything in it.
      </p>
      <div>
        <Button
          type="button"
          variant="destructive"
          disabled={pending}
          onClick={() => {
            if (!confirm("Delete your account and all data? This cannot be undone.")) return;
            start(() => void deleteAccountAction());
          }}
        >
          Delete account
        </Button>
      </div>
    </div>
  );
}
