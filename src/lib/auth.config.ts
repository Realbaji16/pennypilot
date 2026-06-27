import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe auth config. No database or Node-only libraries here so it can be
 * imported by the middleware. The full provider list (with Credentials, which
 * needs bcrypt + Prisma) lives in `auth.ts`.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isOnApp =
        nextUrl.pathname.startsWith("/dashboard") ||
        nextUrl.pathname.startsWith("/transactions") ||
        nextUrl.pathname.startsWith("/accounts") ||
        nextUrl.pathname.startsWith("/budgets") ||
        nextUrl.pathname.startsWith("/goals") ||
        nextUrl.pathname.startsWith("/subscriptions") ||
        nextUrl.pathname.startsWith("/analytics") ||
        nextUrl.pathname.startsWith("/reports") ||
        nextUrl.pathname.startsWith("/assistant") ||
        nextUrl.pathname.startsWith("/settings");

      if (isOnApp) return isLoggedIn;
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.currency = (user as { currency?: string }).currency ?? "USD";
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        (session.user as { currency?: string }).currency =
          (token.currency as string) ?? "USD";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
