import type { DefaultSession } from "next-auth";

export type AppUserRole = "CUSTOMER" | "BOOSTER" | "ADMIN";

declare module "next-auth" {
  interface Session {
    user: {
      id?: string;
      role?: AppUserRole;
      boosterId?: string | null;
      isActive?: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: AppUserRole;
    boosterId?: string | null;
    isActive?: boolean;
    roleCheckedAt?: number;
  }
}
