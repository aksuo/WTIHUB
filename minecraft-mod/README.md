# WTI SMP Hub mod

Fabric mod for Minecraft 1.21.1. It mirrors the active championship points into
the vanilla player-list objective (`wti_points`) and opens a pixel-styled panel
with the current standings, operator-only region controls, and weekly league
controls.

## Install

Build with Java 21:

```powershell
.\gradlew.bat build
```

Install `build\libs\wti-smp-hub-1.0.0.jar` on the server and every player's
client. All players need the client mod to open the panel; the server must run
it to update TAB and authorize the region functions.

Press **K** to open the panel. The key can be changed in Minecraft's Controls
menu. On an unstarted world, operators see **INICIAR SMP**. After that succeeds,
the button is replaced with **Gerações** and **Ligas / Cap**. Start is
idempotent: using it again preserves the current progression. The four league
choices select the corresponding week and cap: Poké Ball (20), Great Ball
(35), Ultra Ball (50), and Master Ball (70). Selecting a later league keeps
all earlier Kanto overlays active. These are progression labels only; they do
not grant championship rewards or items.

Starting the SMP disables natural spawns across generations. Existing Pokémon
are not removed, and an operator can later enable a generation from **Gerações**.
Generation and league controls stay locked until the start action succeeds.
Progression state is committed only after the datapack reload completes; a
failed reload reports an error instead of showing a success message. The started
state and current week are read from the world scoreboard and sent to the client
while the panel is open.

The Cobblemon 1.7.3 integration also guards natural Pokémon spawns against the
active generation scoreboard, so a failed datapack override cannot silently
leave other generations spawning. The trainer advancement tree is granted from
real capture events: each captured species advances that player's individual,
six-Pokémon team, and separate legendary milestones where applicable.

## Standalone mode

The in-game progression controls do not require the website or Supabase. When
the bridge is not configured or has no standings, the panel shows a local
leaderboard from the world scoreboard. Operators can award points with:

```text
/scoreboard players add <player> wti_points <points>
```

Operators can also adjust connected players by ±1 or ±5 in the in-game
**Placar & Chave** panel while it is showing the local leaderboard.

The `wti_points` objective is also displayed in the vanilla player list (TAB).
These local scores are saved with the world. The website bridge is optional;
when it returns standings, those are shown in place of the local leaderboard.

The WTI datapacks must be available to the world-hosting server. In a
single-player world shared with Essential, that is the host's Minecraft
instance; changes to a guest's local datapacks do not affect the host world.

## Optional website bridge

On first server startup, the mod creates
`config\wti-smp-hub.properties`. Configure these values on the server only:

```properties
standings_url=https://your-deployed-wti-hub/api/minecraft/standings
sync_token=your-server-only-token
```

Use the same random `MINECRAFT_SYNC_TOKEN` in the WTI Hub server environment.
Never put this token in a client config or modpack. The mod rejects non-HTTPS
URLs and tokens shorter than 32 characters. It polls once per minute and never
contacts Supabase directly.

For website standings, the WTI Hub Supabase schema and championship migrations
must be configured and applied. Minecraft accounts must be linked to WTI
profiles for their points to appear beside their online names in TAB.
