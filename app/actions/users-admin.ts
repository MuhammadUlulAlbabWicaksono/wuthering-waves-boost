'use server';

import { revalidatePath } from 'next/cache';
import prisma from '@/lib/prisma';
import type { UserRole } from '@/generated/prisma/client';
import { getAdminSession, isAdminEmail } from '@/lib/auth';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_ROLES = new Set<string>(['CUSTOMER', 'BOOSTER', 'ADMIN']);

export type UserAdminActionResult =
  | { success: true; message?: string }
  | { success: false; message: string };

function isValidRole(val: unknown): val is UserRole {
  return typeof val === 'string' && VALID_ROLES.has(val);
}

/**
 * Server Action khusus Admin untuk mengubah role (`CUSTOMER` | `BOOSTER` | `ADMIN`),
 * status aktif (`isActive`), serta tautan profil `Booster` (`boosterId`) pada akun `User`.
 */
export async function updateUserRoleAndStatusAdmin(payload: {
  userId: string;
  role: string;
  isActive: boolean;
  boosterId?: string | null;
}): Promise<UserAdminActionResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const userId = String(payload.userId ?? '').trim();
  if (!UUID_REGEX.test(userId)) {
    return { success: false, message: 'ID pengguna tidak valid.' };
  }

  if (!isValidRole(payload.role)) {
    return { success: false, message: 'Role pengguna tidak valid.' };
  }

  const nextRole: UserRole = payload.role;
  const nextActive = payload.isActive !== false;
  const rawBoosterId = payload.boosterId ? String(payload.boosterId).trim() : '';
  const nextBoosterId = rawBoosterId ? rawBoosterId : null;

  if (nextBoosterId && !UUID_REGEX.test(nextBoosterId)) {
    return { success: false, message: 'ID profil booster tidak valid.' };
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, role: true },
  });
  if (!target) {
    return { success: false, message: 'Pengguna tidak ditemukan.' };
  }

  // Proteksi anti-lockout: pemilik (ADMIN_EMAILS) dan diri sendiri tidak boleh diturunkan dari ADMIN atau dinonaktifkan
  const isSelf = target.id === admin.appUser.id;
  const isBootstrapOwner = isAdminEmail(target.email);
  if ((isSelf || isBootstrapOwner) && (nextRole !== 'ADMIN' || !nextActive)) {
    return {
      success: false,
      message: 'Akun pemilik utama atau akun Anda sendiri tidak dapat diturunkan dari ADMIN maupun dinonaktifkan.',
    };
  }

  if (nextBoosterId) {
    const booster = await prisma.booster.findUnique({
      where: { id: nextBoosterId },
      select: { id: true },
    });
    if (!booster) {
      return { success: false, message: 'Profil Booster tidak ditemukan.' };
    }

    const holder = await prisma.user.findFirst({
      where: { boosterId: nextBoosterId, id: { not: userId } },
      select: { email: true },
    });
    if (holder) {
      return {
        success: false,
        message: `Profil Booster tersebut sudah tertaut ke akun ${holder.email}. Lepas tautan lama terlebih dahulu.`,
      };
    }
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        role: nextRole,
        isActive: nextActive,
        boosterId: nextBoosterId,
      },
    });
  } catch (err) {
    console.error('[users-admin] updateUserRoleAndStatusAdmin error:', err);
    return { success: false, message: 'Gagal memperbarui data pengguna.' };
  }

  revalidatePath('/admin/users');
  revalidatePath('/admin/orders');
  revalidatePath('/booster');
  return { success: true, message: `Pengguna ${target.email} berhasil diperbarui.` };
}

/**
 * Server Action khusus Admin untuk mendaftarkan/mengatur role email Google terlebih dahulu
 * sebelum staf atau booster login pertama kali.
 */
export async function preRegisterUserRoleAdmin(payload: {
  email: string;
  name?: string;
  role: string;
  boosterId?: string | null;
}): Promise<UserAdminActionResult> {
  const admin = await getAdminSession();
  if (!admin) {
    return { success: false, message: 'Akses ditolak. Sesi admin tidak valid.' };
  }

  const cleanEmail = String(payload.email ?? '').trim().toLowerCase();
  if (!cleanEmail || cleanEmail.length > 150 || !EMAIL_REGEX.test(cleanEmail)) {
    return { success: false, message: 'Masukkan alamat email Google yang valid.' };
  }

  if (!isValidRole(payload.role)) {
    return { success: false, message: 'Role pengguna tidak valid.' };
  }

  const nextRole: UserRole = isAdminEmail(cleanEmail) ? 'ADMIN' : payload.role;
  const cleanName = payload.name?.trim().slice(0, 120) || null;
  const rawBoosterId = payload.boosterId ? String(payload.boosterId).trim() : '';
  const nextBoosterId = rawBoosterId ? rawBoosterId : null;

  if (nextBoosterId) {
    if (!UUID_REGEX.test(nextBoosterId)) {
      return { success: false, message: 'ID profil booster tidak valid.' };
    }
    const booster = await prisma.booster.findUnique({
      where: { id: nextBoosterId },
      select: { id: true },
    });
    if (!booster) {
      return { success: false, message: 'Profil Booster tidak ditemukan.' };
    }
    const holder = await prisma.user.findFirst({
      where: { boosterId: nextBoosterId, email: { not: cleanEmail } },
      select: { email: true },
    });
    if (holder) {
      return {
        success: false,
        message: `Profil Booster tersebut sudah tertaut ke akun ${holder.email}.`,
      };
    }
  }

  try {
    await prisma.user.upsert({
      where: { email: cleanEmail },
      update: {
        role: nextRole,
        isActive: true,
        ...(cleanName ? { name: cleanName } : {}),
        ...(nextBoosterId !== null ? { boosterId: nextBoosterId } : {}),
      },
      create: {
        email: cleanEmail,
        name: cleanName,
        role: nextRole,
        isActive: true,
        boosterId: nextBoosterId,
      },
    });
  } catch (err) {
    console.error('[users-admin] preRegisterUserRoleAdmin error:', err);
    return { success: false, message: 'Gagal menyimpan akun pengguna.' };
  }

  revalidatePath('/admin/users');
  revalidatePath('/booster');
  return { success: true, message: `Akun ${cleanEmail} berhasil disimpan dengan role ${nextRole}.` };
}
