"use client";

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Check, Search, ShieldCheck, UserPlus, Users } from "lucide-react";
import AdminNav from "@/components/admin/AdminNav";
import {
  preRegisterUserRoleAdmin,
  updateUserRoleAndStatusAdmin,
} from "@/app/actions/users-admin";

export interface AdminBoosterSummary {
  id: string;
  name: string;
  specialty: string | null;
  isActive: boolean;
  linkedUserEmail: string | null;
}

export interface AdminUserRow {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: "CUSTOMER" | "BOOSTER" | "ADMIN";
  isActive: boolean;
  boosterId: string | null;
  isBootstrapOwner: boolean;
  ordersCount: number;
  createdAtIso: string;
}

type DraftRowState = {
  role: "CUSTOMER" | "BOOSTER" | "ADMIN";
  isActive: boolean;
  boosterId: string;
};

export default function AdminUsersClient({
  users,
  boosters,
  adminEmail,
  currentAdminId,
}: {
  users: AdminUserRow[];
  boosters: AdminBoosterSummary[];
  adminEmail: string;
  currentAdminId: string;
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "ADMIN" | "BOOSTER" | "CUSTOMER">("ALL");
  const [drafts, setDrafts] = useState<Record<string, DraftRowState>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  // Form pra-registrasi staf / booster
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<"CUSTOMER" | "BOOSTER" | "ADMIN">("BOOSTER");
  const [newBoosterId, setNewBoosterId] = useState("");
  const [creating, setCreating] = useState(false);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.name ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const counts = useMemo(() => {
    return {
      ALL: users.length,
      ADMIN: users.filter((u) => u.role === "ADMIN").length,
      BOOSTER: users.filter((u) => u.role === "BOOSTER").length,
      CUSTOMER: users.filter((u) => u.role === "CUSTOMER").length,
    };
  }, [users]);

  const getDraft = (u: AdminUserRow): DraftRowState => {
    return (
      drafts[u.id] ?? {
        role: u.role,
        isActive: u.isActive,
        boosterId: u.boosterId ?? "",
      }
    );
  };

  const updateDraft = (u: AdminUserRow, patch: Partial<DraftRowState>) => {
    const current = getDraft(u);
    setDrafts((prev) => ({
      ...prev,
      [u.id]: { ...current, ...patch },
    }));
  };

  const handleSaveRow = async (u: AdminUserRow) => {
    const draft = getDraft(u);
    setSavingId(u.id);
    try {
      const res = await updateUserRoleAndStatusAdmin({
        userId: u.id,
        role: draft.role,
        isActive: draft.isActive,
        boosterId: draft.boosterId || null,
      });
      if (res.success) {
        toast.success(res.message || "Pengguna berhasil diperbarui.");
        setDrafts((prev) => {
          const next = { ...prev };
          delete next[u.id];
          return next;
        });
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Gagal menyimpan perubahan pengguna.");
    } finally {
      setSavingId(null);
    }
  };

  const handlePreRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) {
      toast.error("Masukkan alamat email Google.");
      return;
    }
    setCreating(true);
    try {
      const res = await preRegisterUserRoleAdmin({
        email: newEmail,
        name: newName,
        role: newRole,
        boosterId: newBoosterId || null,
      });
      if (res.success) {
        toast.success(res.message || "Akun berhasil didaftarkan.");
        setNewEmail("");
        setNewName("");
        setNewBoosterId("");
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Gagal mendaftarkan pengguna.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 pt-24 pb-16 sm:px-6 lg:px-8 text-white">
      <div className="mx-auto max-w-6xl space-y-6">
        <AdminNav adminEmail={adminEmail} />

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
              Manajemen Akses &amp; RBAC
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1 flex items-center gap-2.5">
              <Users className="h-7 w-7 text-cyan-400" />
              Pengguna &amp; Role Apiao Boost
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Kelola role <strong className="text-slate-200">ADMIN</strong>,{" "}
              <strong className="text-slate-200">BOOSTER</strong>, dan{" "}
              <strong className="text-slate-200">CUSTOMER</strong> langsung di database, serta tautkan akun Google Booster ke profil kerjanya.
            </p>
          </div>
        </div>

        {/* Form Pra-Registrasi Staf / Booster */}
        <form
          onSubmit={handlePreRegister}
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <UserPlus className="h-4 w-4 text-cyan-400" />
            <span>Daftarkan / Tetapkan Role Email Google (Sebelum Login Pertama)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="email.google@gmail.com"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              required
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nama tampilan (opsional)"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as "CUSTOMER" | "BOOSTER" | "ADMIN")}
              aria-label="Pilih role akun baru"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-semibold text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="BOOSTER">BOOSTER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="CUSTOMER">CUSTOMER</option>
            </select>
            <select
              value={newBoosterId}
              onChange={(e) => setNewBoosterId(e.target.value)}
              aria-label="Tautkan profil Booster"
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="">— Tanpa Tautan Booster —</option>
              {boosters.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {b.linkedUserEmail ? ` (tertaut: ${b.linkedUserEmail})` : ""}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={creating}
              className="rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-bold px-4 py-2.5 text-xs transition-colors"
            >
              {creating ? "Menyimpan..." : "Simpan Akun & Role"}
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            Tips: Buat profil Booster terlebih dahulu di tab <strong>Pesanan</strong> bila daftar Booster di atas masih kosong, lalu tautkan ke email Google penjoki di sini.
          </p>
        </form>

        {/* Filter & Pencarian */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(["ALL", "ADMIN", "BOOSTER", "CUSTOMER"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                  roleFilter === r
                    ? "bg-white text-slate-950"
                    : "border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {r === "ALL" ? "Semua" : r} ({counts[r]})
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari email atau nama..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Daftar Pengguna */}
        <div className="space-y-3">
          {filteredUsers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 py-14 text-center text-xs text-slate-400">
              Belum ada pengguna yang cocok dengan filter pencarian.
            </div>
          ) : (
            filteredUsers.map((u) => {
              const draft = getDraft(u);
              const isLockedOwner = u.isBootstrapOwner || u.id === currentAdminId;
              const isDirty =
                draft.role !== u.role ||
                draft.isActive !== u.isActive ||
                draft.boosterId !== (u.boosterId ?? "");

              return (
                <div
                  key={u.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-sm font-bold text-cyan-300">
                      {(u.name?.[0] ?? u.email[0] ?? "U").toUpperCase()}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-white truncate">
                          {u.name || "Pengguna Google"}
                        </span>
                        {u.isBootstrapOwner && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            <ShieldCheck className="h-3 w-3" />
                            Owner (ADMIN_EMAILS)
                          </span>
                        )}
                        {!u.isActive && (
                          <span className="rounded-full border border-red-500/40 bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-300">
                            NONAKTIF
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-xs text-slate-300 break-all">{u.email}</p>
                      <p className="text-[11px] text-slate-500">
                        {u.ordersCount} pesanan terkait · Terdaftar{" "}
                        {new Date(u.createdAtIso).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <select
                      value={draft.role}
                      disabled={isLockedOwner}
                      onChange={(e) =>
                        updateDraft(u, {
                          role: e.target.value as "CUSTOMER" | "BOOSTER" | "ADMIN",
                        })
                      }
                      aria-label={`Role untuk ${u.email}`}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                    >
                      <option value="CUSTOMER">CUSTOMER</option>
                      <option value="BOOSTER">BOOSTER</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>

                    <select
                      value={draft.boosterId}
                      onChange={(e) => updateDraft(u, { boosterId: e.target.value })}
                      aria-label={`Profil Booster untuk ${u.email}`}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 max-w-[200px]"
                    >
                      <option value="">— Tanpa Booster —</option>
                      {boosters.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                          {!b.isActive ? " (nonaktif)" : ""}
                        </option>
                      ))}
                    </select>

                    <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.isActive}
                        disabled={isLockedOwner}
                        onChange={(e) => updateDraft(u, { isActive: e.target.checked })}
                        className="accent-cyan-400"
                      />
                      <span>Aktif</span>
                    </label>

                    <button
                      type="button"
                      disabled={!isDirty || savingId === u.id}
                      onClick={() => handleSaveRow(u)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold px-3.5 py-2 text-xs transition-colors"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {savingId === u.id ? "Menyimpan..." : "Simpan"}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
