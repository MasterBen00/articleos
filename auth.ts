import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getUserByEmail } from "@/lib/auth/users";
import { verifyPassword } from "@/lib/auth/password";
import { enforceRateLimit } from "@/lib/rate-limit/core";
import { RATE_LIMITS } from "@/lib/rate-limit/policies";

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Trust the deployment host. On Vercel this is automatic; set explicitly so
  // self-hosted / `next start` on localhost also works (avoids UntrustedHost).
  trustHost: true,
  // JWT sessions are required when using the Credentials provider.
  session: { strategy: "jwt" },
  pages: {
    signIn: "/signin",
  },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const email =
          typeof credentials?.email === "string" ? credentials.email : "";
        const password =
          typeof credentials?.password === "string"
            ? credentials.password
            : "";
        if (!email || !password) return null;

        const ip =
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          request.headers.get("x-real-ip") ??
          "unknown";

        await enforceRateLimit(
          `ip:${ip}:email:${email.trim().toLowerCase()}`,
          RATE_LIMITS.signIn,
        );

        const user = await getUserByEmail(email);
        if (!user) return null;

        const ok = await verifyPassword(password, user.passwordHash);
        if (!ok) return null;

        // Returned object is encoded into the JWT (see callbacks below).
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    // Persist the user id onto the token at sign-in.
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    // Expose the user id on the session for server-side scoping.
    session({ session, token }) {
      if (token.id && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});
