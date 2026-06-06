"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { hashPassword } from "./password";
import { createUser, getUserByEmail, normalizeEmail } from "./users";
import { validateSignUp } from "./validate";
import { actorForEmail } from "@/lib/rate-limit/actors";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";

export type AuthFormResult = { ok: false; error: string } | null;

/**
 * Server Action: register a new account, then sign in.
 *
 * On success `signIn` throws a redirect to "/" (handled by Next), so this only
 * returns when there is an error to display.
 */
export async function signUpAction(
  _prev: AuthFormResult,
  formData: FormData,
): Promise<AuthFormResult> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const name = String(formData.get("name") ?? "").trim() || null;

  const invalid = validateSignUp(email, password);
  if (invalid) return { ok: false, error: invalid };

  try {
    await enforceRateLimit(await actorForEmail(email), RATE_LIMITS.signUp);
  } catch (error) {
    return { ok: false, error: (error as Error).message };
  }

  if (await getUserByEmail(email)) {
    return { ok: false, error: "An account with that email already exists." };
  }

  const passwordHash = await hashPassword(password);
  await createUser({ email: normalizeEmail(email), name, passwordHash });

  // Throws NEXT_REDIRECT on success.
  await signIn("credentials", { email: normalizeEmail(email), password, redirectTo: "/" });
  return null;
}

/**
 * Server Action: sign in an existing account.
 *
 * On success `signIn` throws a redirect; on bad credentials it throws an
 * AuthError which we convert to a user-facing message.
 */
export async function signInAction(
  _prev: AuthFormResult,
  formData: FormData,
): Promise<AuthFormResult> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  try {
    await signIn("credentials", { email, password, redirectTo: "/" });
    return null;
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "Invalid email or password." };
    }
    throw error; // re-throw redirects and unexpected errors
  }
}
