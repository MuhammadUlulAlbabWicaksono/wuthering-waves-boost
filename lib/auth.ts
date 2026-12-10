import type { NextAuthOptions, Session } from "next-auth";
import { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import prisma from "@/lib/prisma";
import type { UserRole } from "@/generated/prisma/client";

const isHttps = (process.env.NEXTAUTH_URL || "").startsWith("https://");

export type AuthenticatedAppUser = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: UserRole;
  isActive: boolean;
  boosterId: string | null;
};

/**
 * Memeriksa apakah email termasuk dalam daftar ADMIN_EMAILS (bootstrap / failsafe pemilik di .env / .env.local).
 */
export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const raw = process.env.ADMIN_EMAILS || "";
  const allowed = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

/**
 * Memastikan baris `User` tersedia di database untuk sesi Google yang sah.
 * Email yang terdaftar di `ADMIN_EMAILS` selalu dilindungi sebagai `ADMIN` aktif (anti-lockout pemilik).
 */
export async function syncOrGetUserByEmail(params: {
  email: string;
  name?: string | null;
  image?: string | null;
}): Promise<AuthenticatedAppUser> {
  const cleanEmail = params.email.trim().toLowerCase();
  const isBootstrapAdmin = isAdminEmail(cleanEmail);
  const cleanName = params.name?.trim().slice(0, 120) || null;
  const cleanImage = params.image?.trim().slice(0, 500) || null;

  const existing = await prisma.user.findUnique({
    where: { email: cleanEmail },
  });

  if (!existing) {
    const created = await prisma.user.create({
      data: {
        email: cleanEmail,
        name: cleanName,
        image: cleanImage,
        role: isBootstrapAdmin ? "ADMIN" : "CUSTOMER",
        isActive: true,
      },
    });
    return {
      id: created.id,
      email: created.email,
      name: created.name,
      image: created.image,
      role: created.role,
      isActive: created.isActive,
      boosterId: created.boosterId,
    };
  }

  // Failsafe anti-lockout: akun pemilik di ADMIN_EMAILS tidak pernah boleh terkunci keluar
  const needHealAdmin = isBootstrapAdmin && (!existing.isActive || existing.role !== "ADMIN");
  const needProfileSync =
    (cleanName && cleanName !== existing.name) || (cleanImage && cleanImage !== existing.image);

  if (needHealAdmin || needProfileSync) {
    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        ...(needHealAdmin ? { role: "ADMIN", isActive: true } : {}),
        ...(cleanName ? { name: cleanName } : {}),
        ...(cleanImage ? { image: cleanImage } : {}),
      },
    });
    return {
      id: updated.id,
      email: updated.email,
      name: updated.name,
      image: updated.image,
      role: updated.role,
      isActive: updated.isActive,
      boosterId: updated.boosterId,
    };
  }

  return {
    id: existing.id,
    email: existing.email,
    name: existing.name,
    image: existing.image,
    role: existing.role,
    isActive: existing.isActive,
    boosterId: existing.boosterId,
  };
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async signIn({ user }) {
      if (!user?.email) return false;
      try {
        const dbUser = await syncOrGetUserByEmail({
          email: user.email,
          name: user.name,
          image: user.image,
        });
        return dbUser.isActive;
      } catch (err) {
        console.error("[auth] signIn upsert error:", err);
        return false;
      }
    },
    async jwt({ token, user }) {
      const email = (user?.email ?? token.email ?? "").trim().toLowerCase();
      if (!email) return token;

      const now = Date.now();
      const shouldRefresh =
        Boolean(user?.email) || !token.userId || !token.role || now - (token.roleCheckedAt ?? 0) > 30_000;

      if (shouldRefresh) {
        try {
          const dbUser = await syncOrGetUserByEmail({
            email,
            name: user?.name ?? (typeof token.name === "string" ? token.name : null),
            image: user?.image ?? (typeof token.picture === "string" ? token.picture : null),
          });
          token.email = dbUser.email;
          token.userId = dbUser.id;
          token.role = dbUser.role;
          token.boosterId = dbUser.boosterId;
          token.isActive = dbUser.isActive;
          token.roleCheckedAt = now;
        } catch (err) {
          console.error("[auth] jwt sync error:", err);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.userId;
        session.user.role = token.role ?? "CUSTOMER";
        session.user.boosterId = token.boosterId ?? null;
        session.user.isActive = token.isActive !== false;
        if (token.email) {
          session.user.email = token.email;
        }
      }
      return session;
    },
  },
  cookies: {
    state: {
      name: `${isHttps ? "__Secure-" : ""}next-auth.state`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isHttps,
        maxAge: 900,
      },
    },
    pkceCodeVerifier: {
      name: `${isHttps ? "__Secure-" : ""}next-auth.pkce.code_verifier`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isHttps,
        maxAge: 900,
      },
    },
  },
};

/**
 * Mengambil akun `User` aktif dari database berdasarkan sesi server saat ini.
 * Mengembalikan `null` bila belum login atau akun dinonaktifkan (`isActive === false`).
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedAppUser | null> {
  const session = await getServerSession(authOptions);
  const rawEmail = session?.user?.email?.trim().toLowerCase();
  if (!rawEmail) return null;

  const dbUser = await syncOrGetUserByEmail({
    email: rawEmail,
    name: session?.user?.name,
    image: session?.user?.image,
  });

  if (!dbUser.isActive) return null;
  return dbUser;
}

/**
 * Mengambil sesi server dan memverifikasi bahwa pengguna adalah Admin sah
 * (baik melalui `User.role === "ADMIN"` di DB maupun bootstrap `ADMIN_EMAILS`).
 */
export async function getAdminSession(): Promise<(Session & { appUser: AuthenticatedAppUser }) | null> {
  const session = await getServerSession(authOptions);
  const rawEmail = session?.user?.email?.trim().toLowerCase();
  if (!rawEmail) return null;

  const appUser = await syncOrGetUserByEmail({
    email: rawEmail,
    name: session?.user?.name,
    image: session?.user?.image,
  });

  if (!appUser.isActive) return null;
  if (appUser.role !== "ADMIN" && !isAdminEmail(appUser.email)) {
    return null;
  }

  return {
    ...session!,
    user: {
      ...session!.user,
      id: appUser.id,
      email: appUser.email,
      role: appUser.role,
      boosterId: appUser.boosterId,
      isActive: appUser.isActive,
    },
    appUser,
  };
}

/**
 * Helper guard untuk Server Component `/admin/*` agar mendukung `User.role === "ADMIN"` sekaligus menampilkan email yang ditolak.
 */
export async function getAdminPageGuard(): Promise<
  | { authorized: true; user: AuthenticatedAppUser }
  | { authorized: false; signedInEmail: string | null }
> {
  const session = await getServerSession(authOptions);
  const rawEmail = session?.user?.email?.trim().toLowerCase() ?? null;
  if (!rawEmail) {
    return { authorized: false, signedInEmail: null };
  }

  const appUser = await syncOrGetUserByEmail({
    email: rawEmail,
    name: session?.user?.name,
    image: session?.user?.image,
  });

  if (!appUser.isActive || (appUser.role !== "ADMIN" && !isAdminEmail(appUser.email))) {
    return { authorized: false, signedInEmail: rawEmail };
  }

  return { authorized: true, user: appUser };
}

/**
 * Mengambil sesi Booster aktif yang sudah tertaut ke profil `Booster` aktif di database.
 */
export async function getBoosterSession(): Promise<{
  user: AuthenticatedAppUser;
  booster: { id: string; name: string; specialty: string | null; isActive: boolean };
} | null> {
  const appUser = await getAuthenticatedUser();
  if (!appUser) return null;
  if (appUser.role !== "BOOSTER" && appUser.role !== "ADMIN") {
    return null;
  }
  if (!appUser.boosterId) return null;

  const booster = await prisma.booster.findUnique({
    where: { id: appUser.boosterId },
    select: { id: true, name: true, specialty: true, isActive: true },
  });

  if (!booster || !booster.isActive) return null;
  return { user: appUser, booster };
}
