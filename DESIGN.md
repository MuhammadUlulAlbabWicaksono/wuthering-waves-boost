# DESIGN.md — Obsidian Resonance (Apiao Boost)

## Dunia Visual
**Obsidian Resonance** adalah arah desain *Dark Editorial Luxury* yang tenang, presisi, dan berwibawa. Berbeda dari situs joki generik yang penuh wallpaper game dan neon biru-ungu, Apiao Boost memakai permukaan obsidian gelap hangat, garis hairline tipis, tipografi `Geist` yang tajam dengan `tabular-nums`, aksen **Champagne Gold** (`#E5B95C`) untuk tindakan utama & nominal harga, serta **Resonance Teal** (`#2DD4BF`) untuk status pengerjaan aktif.

## Token Warna Inti
| Token CSS | Nilai | Peran |
|---|---|---|
| `--color-obsidian` | `#090B10` | Kanvas latar utama |
| `--color-surface` | `#11151E` | Panel utama (katalog, form, kartu invoice) |
| `--color-elevated` | `#181E2B` | Permukaan hover, input aktif, dropdown |
| `--color-border-hairline` | `rgba(255, 255, 255, 0.08)` | Batas permukaan standar |
| `--color-border-gold` | `rgba(229, 185, 92, 0.35)` | Batas item terpilih / fokus |
| `--color-ink` | `#F4F2EC` | Teks utama (kontras 17.5:1 di `#090B10`) |
| `--color-ink-muted` | `#9CA6BA` | Teks sekunder (kontras 7.4:1 di `#11151E`) |
| `--color-gold` | `#E5B95C` | CTA primer, harga terpilih, rating bintang |
| `--color-gold-hover` | `#EFC974` | Hover CTA primer |
| `--color-teal` | `#2DD4BF` | Status PAID/PROCESSING, antrean aktif, sukses |
| `--color-danger` | `#F87171` | Error, expired, gagal |

## Tipografi
- **Font**: Self-hosted `Geist` (`--font-geist-sans`) & `Geist Mono` (`--font-geist-mono`) via `next/font/local`.
- **Aturan**: Display tracking `-0.025em` sampai `-0.03em` (`text-balance`); seluruh harga, ID, dan angka statistik wajib `tabular-nums`; hindari *gradient text* dan *eyebrow kicker* repetitif di atas heading.

## Kebijakan Aset 100% Orisinal
- **DILARANG** menyimpan atau memuat aset visual resmi Kuro Games / Wuthering Waves (`background.webp`, portrait karakter/boss, ikon Sonata/game `.webp`).
- Seluruh representasi visual memakai `components/brand/OriginalVisuals.tsx` (`AtmosphericBackdrop`, `ElementEmblem`, `ResonatorMonogram`, `BossEmblem`, `GameModeIcon`, `AstriteGlyph`), ikon Lucide, dan scene Three.js prosedural bertema Obsidian/Gold/Teal.
