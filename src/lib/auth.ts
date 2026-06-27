import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";

import { authConfig } from "@/lib/auth.config";
import { prisma } from "@/lib/prisma";
import { seedDefaultCategories } from "@/services/category-service";
import { seedStarterAccount } from "@/services/account-service";
import { isEmailConfigured, sendVerificationEmail } from "@/lib/mail";
import { generateVerificationToken } from "@/lib/tokens";
import { loginSchema } from "@/validators/auth";

/** Surfaced to the client as `code: "email_not_verified"` on a failed sign-in. */
class EmailNotVerifiedError extends CredentialsSignin {
  code = "email_not_verified";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      allowDangerousEmailAccountLinking: true,
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.password) return null;

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return null;

        // Require a verified email — but only when real email delivery is
        // configured, so local/dev logins aren't locked out. Re-send the link.
        if (isEmailConfigured && !user.emailVerified) {
          const token = await generateVerificationToken(user.email);
          await sendVerificationEmail(user.email, token);
          throw new EmailNotVerifiedError();
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          currency: user.currency,
        };
      },
    }),
  ],
  events: {
    /**
     * When a user signs in via Google for the first time, ensure they have a
     * User row and default categories.
     */
    async signIn({ user, account }) {
      if (account?.provider !== "google" || !user.email) return;
      const existing = await prisma.user.findUnique({ where: { email: user.email } });
      if (!existing) {
        const created = await prisma.user.create({
          data: {
            email: user.email,
            name: user.name,
            image: user.image,
            emailVerified: new Date(),
          },
        });
        await seedDefaultCategories(created.id);
        await seedStarterAccount(created.id, created.currency);
      }
    },
  },
  callbacks: {
    ...authConfig.callbacks,
    // Resolve the real DB user id + currency (important for Google sign-ins,
    // where `user.id` is the provider id, not our database id).
    async jwt({ token, user }) {
      const email = (user?.email ?? token.email) as string | undefined;
      if (email && (!token.id || user)) {
        const dbUser = await prisma.user.findUnique({ where: { email } });
        if (dbUser) {
          token.id = dbUser.id;
          token.currency = dbUser.currency;
          token.picture = dbUser.image;
          token.name = dbUser.name;
        }
      }
      return token;
    },
  },
});
