import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { toNodeHandler } from "better-auth/node";
import { admin } from "better-auth/plugins";
import { prisma } from "../db/prisma";
import AuthVerifyMailer from "../emails/auth/verify.mailer";
import { CLIENT_IP_HEADER } from "../http/client-ip";
import { ac, roles } from "./permissions";

// Better Auth reads BETTER_AUTH_SECRET (signs session cookies) and BETTER_AUTH_URL (the public base
// URL) from the environment. Outside production it falls back to a built-in dev secret with a warning;
// in production a missing secret is an error.
const adminPlugin = admin({ ac, roles, defaultRole: "user", adminRoles: ["admin"] });

export const disabledAdminPaths = Object.values(adminPlugin.endpoints).map(
  (endpoint) => endpoint.path,
);

export const auth = betterAuth({
  basePath: "/api/auth",
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      const authVerifyMailer = new AuthVerifyMailer(user, url);
      authVerifyMailer.enqueue();
    },
  },
  rateLimit: {
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/send-verification-email": { window: 60, max: 3 },
    },
  },
  advanced: {
    ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
  },
  plugins: [adminPlugin],
  disabledPaths: disabledAdminPaths,
});

export const authHandler = toNodeHandler(auth);
