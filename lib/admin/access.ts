import { auth } from "@/auth";

export function envAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminIdentity(user: {
  email?: string | null;
  role?: string | null;
}): boolean {
  const email = user.email?.toLowerCase() ?? "";
  return user.role === "admin" || (email ? envAdminEmails().includes(email) : false);
}

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || !isAdminIdentity(session.user)) return null;
  return session;
}
