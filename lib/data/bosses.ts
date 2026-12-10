/**
 * MASTER DATA BOSS — Tactical Hologram.
 *
 * Dipakai oleh:
 * - app/dashboard/planner      → daftar boss yang bisa dipilih (client)
 * - app/actions/checkout.ts    → validasi ID boss pada checkout End-Game (server)
 */

export interface HologramBoss {
  id: string;
  name: string;
  category: string;
}

export const HOLOGRAM_BOSSES: HologramBoss[] = [
  // Tactical Hologram "Calamity"
  { id: "tempest-mephis", name: "Tempest Mephis", category: "Tactical Hologram \"Calamity\"" },
  { id: "impermanence-heron", name: "Impermanence Heron", category: "Tactical Hologram \"Calamity\"" },
  { id: "mourning-aix", name: "Mourning Aix", category: "Tactical Hologram \"Calamity\"" },
  { id: "feilian-beringal", name: "Feilian Beringal", category: "Tactical Hologram \"Calamity\"" },
  { id: "crownless", name: "Crownless", category: "Tactical Hologram \"Calamity\"" },
  { id: "inferno-rider", name: "Inferno Rider", category: "Tactical Hologram \"Calamity\"" },
  // Tactical Hologram "Phantom Pain"
  { id: "fallacy-of-no-return", name: "Fallacy no Return", category: "Tactical Hologram \"Phantom Pain\"" },
  { id: "sentry-construct", name: "Sentry Construct", category: "Tactical Hologram \"Phantom Pain\"" },
  { id: "hecate", name: "Hecate", category: "Tactical Hologram \"Phantom Pain\"" },
  { id: "dragon-of-dirge", name: "Dragon of Dirge", category: "Tactical Hologram \"Phantom Pain\"" },
  { id: "fleurdelys", name: "Fleurdelys", category: "Tactical Hologram \"Phantom Pain\"" },
  { id: "lorelei", name: "Lorelei", category: "Tactical Hologram \"Phantom Pain\"" },
  { id: "nightmare-kelpie", name: "Nightmare: Kelpie", category: "Tactical Hologram \"Phantom Pain\"" },
  { id: "lady-of-the-sea", name: "Lady of the Sea", category: "Tactical Hologram \"Phantom Pain\"" },
  { id: "lioness-of-glory", name: "Lioness of Glory", category: "Tactical Hologram \"Phantom Pain\"" },
  { id: "the-false-sovereign", name: "The False Sovereign", category: "Tactical Hologram \"Phantom Pain\"" },
  // Tactical Hologram "Synchronization"
  { id: "dreamless", name: "Dreamless", category: "Tactical Hologram \"Synchronization\"" },
  { id: "hyvatia", name: "Hyvatia", category: "Tactical Hologram \"Synchronization\"" },
  { id: "sigillum", name: "Sigillum", category: "Tactical Hologram \"Synchronization\"" },
  { id: "nameless-explorer", name: "Nameless Explorer", category: "Tactical Hologram \"Synchronization\"" },
  { id: "reactor-husk", name: "Reactor Husk", category: "Tactical Hologram \"Synchronization\"" },
  // Tactical Hologram "Sparring"
  { id: "denia", name: "Denia", category: "Tactical Hologram \"Sparring\"" },
  { id: "myriad-snare-rustfire-chasiss", name: "Myriad Snare (Rustfire Chassis)", category: "Tactical Hologram \"Sparring\"" },
];

export function bossImage(id: string) {
  return `/image/boss/${id}.webp`;
}
