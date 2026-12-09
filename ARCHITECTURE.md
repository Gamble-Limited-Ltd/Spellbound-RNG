# Spellbound RNG — Phase C Architecture Plan (Cloud Saves & Multiplayer)

This document defines the target architecture for transitioning **Spellbound RNG** from a stabilized single-player browser client (`localStorage` v4 saves + Three.js engine) to a persistent, server-authoritative multiplayer game.

> **Current Reality (Post–Phase B):** All combat, spell rolling, inventory, and progression run locally in the browser and persist to `localStorage` (`schemaVersion: 4`). Gift codes are temporarily stored in process memory inside `server.ts` behind server-verified `DEV_ADMIN_SECRET` sessions. There is no live player networking or database persistence yet.

---

## 1. System Boundaries & Recommended Stack

Because `src/shared/` (`spells.ts`, `rarities.ts`, `upgrades.ts`, `equipment.ts`, `areas.ts`, `apexShop.ts`, `storage.ts` validation helpers) is pure TypeScript with zero DOM or Three.js dependencies, the same game math and catalog definitions can run identically on Node.js game servers.

- **Auth & Persistent Database (Recommended):**
  - **PostgreSQL (Cloud SQL / Drizzle)** + **Firebase Auth** (or OAuth/Email-Password): Ideal for transactional currency ledgers, atomic gift-code redemption (`UPDATE ... WHERE uses < max_uses`), player inventories (`user_spells`), and relational party/audit records.
  - *(Alternative)* **Firestore**: Viable if using strict transactions for currency/gift redemption and server-validated Cloud Functions / Express API for all rolls and purchases.
- **Real-Time Multiplayer Transport:**
  - Dedicated stateful Node.js **WebSocket room server** (e.g., `ws` / Colyseus-style room loop on Express HTTP server) for Wizard Tower spatial presence and instanced Arena/Boss combat.
- **Client Rendering vs. Server Authority:**
  - `src/game/` (Three.js scene, VFX, particles, third-person camera, audio) remains client-only.
  - Movement uses client prediction + server reconciliation; **damage, HP, wave clears, rewards, rolls, upgrades, and purchases are server-authoritative**.

---

## 2. Player Accounts & Role Security

- **Identity:** Every authenticated player receives an immutable `playerId` (`uid`), `displayName`, and `role` (`'player' | 'admin'`).
- **Role Enforcement:** Developer/admin privileges are stored server-side only (never in client `localStorage` flags or UI toggle buttons). Admin endpoints verify both an authenticated account token and server role claim (plus `DEV_ADMIN_SECRET` in dev tooling).
- **Guest Fallback:** Anonymous local play (`localStorage` v4) can continue offline; signing in offers one-time migration into the player's cloud account.

---

## 3. Cloud Saves & Safe `localStorage -> Cloud` Migration

### Proposed Data Model
- `players`: `id`, `display_name`, `role`, `gold`, `gems`, `apex_tokens`, `luck_level`, `roll_speed_level`, `roll_multiplier_level`, `unlocked_slots`, `max_hp_level`, `spell_power_level`, `move_speed_level`, `haste_level`, `gem_luck_level`, `gem_gold_level`, `gem_crit_level`, `gem_seeker_level`, `highest_wave_area1..4`, `total_kills`, `total_rolls`, `schema_version`, `updated_at`.
- `player_spells`: `(player_id, spell_id)` primary key, `count`, `first_obtained_at` (matching the compacted v4 format).
- `player_loadout`: `player_id`, `equipped_spell_ids` (`text[6]`), `equipped_gear` (`jsonb`), `owned_equipment_ids`, `owned_pass_ids`.

### Safe Migration Strategy (`localStorage` v4 -> Cloud)
1. **Sanitize First:** Run `sanitizeProgress(rawLocal, createInitialProgress())` on any local save before upload; reject malformed/corrupt payloads.
2. **Server-Capped Import Policy:**
   - **Empty Cloud Profile (first sign-in):** Allow a **one-time migration transaction** (`migrated_from_local_at`) importing unlocked areas, owned compacted spells, and currencies (optionally capped or flagged with `importSource: 'local_v4'` for auditability).
   - **Existing Cloud Profile:** Never silently overwrite cloud progress with stale `localStorage`. Show a clear conflict dialog displaying `(Cloud: Wave X, Y Spells, Z Gold)` vs `(Local: ...)` and default to keeping Cloud authoritative.
3. **Server-Authoritative Economy Endpoints (replacing client mutations):**
   - `POST /api/rolls/execute` (computes server RNG using `getWeightedRarityTable`, respects cooldown timer on server clock, increments `player_spells.count`).
   - `POST /api/upgrades/purchase`, `POST /api/equipment/buy`, `POST /api/apex-shop/buy`.

---

## 4. Persistent Gift Code Storage (Replacing In-Memory `Map`)

Currently `server.ts` keeps `devGiftCodes` in process RAM (`Map<string, DevGiftCodeRecord>`), meaning restarts lose unredeemed codes and horizontal instances cannot share them.

### Target Schema
- `gift_codes`: `code` (PK, `APEX-XXXX-YYYY`), `amount`, `note`, `max_uses`, `uses`, `created_by_uid`, `expires_at`, `created_at`.
- `gift_code_redemptions`: `(code, player_id)` unique constraint, `redeemed_at`.

### Atomic Redemption Transaction
1. Require authenticated `player_id` (instead of client-generated `localStorage` UUID).
2. Inside one DB transaction:
   - Insert `(code, player_id)` into `gift_code_redemptions` (fails cleanly with duplicate conflict if already claimed).
   - `UPDATE gift_codes SET uses = uses + 1 WHERE code = $1 AND uses < max_uses AND (expires_at IS NULL OR expires_at > NOW())`.
   - `UPDATE players SET apex_tokens = apex_tokens + $amount WHERE id = $player_id`.

---

## 5. Shared Wizard Tower Hub

- **Room Sharding:** Each Wizard Tower shard (`hub:tower:N`, cap ~24–40 players) maintains lightweight spatial snapshots at **10–15 Hz**:
  - `{ playerId, displayName, x, y, z, yaw, animState, equippedGear, titleBadge }`.
- **Client Integration:** `WorldEngine` spawns remote player avatars (`buildWizardAvatar` using their synced `equippedGear`) and interpolates transforms between snapshots; local collisions remain decoupled from remote hub players to prevent body-blocking portals or the Roll Altar.
- **No Combat State:** Hub shards disable enemy spawning and combat damage, focusing purely on social presence, rolling showcase announcements (server broadcasts `Mythic+` discoveries to the shard), and party formation.

---

## 6. Parties & Invitations

- **Party State (`partyId`, max 4 players):**
  - `leaderId`, `members: [{ playerId, displayName, ready, gearSummary }]`, `selectedAreaId`, `state: 'in_hub' | 'in_instance'`.
- **Protocol Events:**
  - `party:create`, `party:invite`, `party:accept`, `party:decline`, `party:leave`, `party:kick`, `party:select_area`.
  - When the party leader enters an Arena portal, all ready members in the same hub shard transition together into a dedicated **Arena Instance**.

---

## 7. Separate Arena Instances & Cooperative Boss Encounters

### Instanced Rooms (`instance:<areaId>:<uuid>`)
- **Authoritative Fixed-Tick Simulation (20 Hz):**
  - Server owns enemy spawns, wave timer, enemy AI pathing/targeting, projectile hit validation, status effects, player HP, and wave clear progression.
  - Client `WorldEngine` transitions from local simulation to a snapshot-driven renderer when connected to an instance room, predicting local movement and displaying cast VFX immediately while waiting on server hit confirmation (`combat:damage`, `enemy:killed`, `wave:cleared`).
- **Co-op Scaling Formula:**
  - Enemy & Boss HP scale smoothly with active party size: `effectiveHp = baseHp * (1 + (partySize - 1) * 0.65)`.
  - Boss encounters (every 5th wave) add party-friendly mechanics: **aggro table**, **telegraphed radial/ground AoE warning rings** (synced `telegraphStart`/`impactAt` timestamps), and **stagger/phase thresholds**.
- **Fair Co-op Rewards & Disconnect Handling:**
  - Wave clear Gold, Boss Gems, and `highestWaveAreaN` progression unlock for every alive/participating member who dealt damage or supported within the wave, persisted server-side before returning the party to the Wizard Tower.
  - Disconnected players receive a **45-second reconnect grace window** before enemy scaling adjusts down.
