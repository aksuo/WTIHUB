# Minecraft server bridge

The Next.js API accepts the current Cobblemon party and match-result reports from a
server-side Fabric bridge. Match reports remain pending until an administrator
confirms them on the site.

## Database setup

No Supabase project is configured for this workspace yet. Do not apply these
scripts to a production project until its project URL and target database have
been confirmed.

For a new project, follow the full ordered setup in
[`supabase-setup.md`](./supabase-setup.md). The bridge does not create its own
Supabase project or apply migrations automatically.

## Environment

Set these variables in the Next.js server environment (local `.env.local` or
Vercel project settings):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — server only; never put this in the browser or
  Minecraft server config.
- `MINECRAFT_SYNC_TOKEN` — a random secret with at least 32 bytes. Generate it
  locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `MINECRAFT_PROFILE_LINKS` — server-only JSON mapping Minecraft usernames to
  existing `profiles.username` values, for example
  `{"minecraftName":"wtiProfileUsername"}`. Usernames are case-insensitive
  and each profile can be mapped only once.

Configure the same `MINECRAFT_SYNC_TOKEN` only on the dedicated Minecraft server
and in the Next.js server environment. Do not include it in client-side mod
configuration or distribute it in a client modpack.

The WTI Hub mod defaults to the production API at
`https://wtihub.vercel.app/api/minecraft/`. Its `standings_url`, `state_url`,
and `party_url` may be overridden in the server-only
`config/wti-smp-hub.properties`.

The server-side WTI Hub mod registers `/wti sync-team`. It reads the caller's
current Cobblemon party and submits it using the server-only sync token. By
default, this command is allowed for `llisovyk`, `Rodney_Cavaleiro`, `GusDeli`,
`knmisfit`, and `heckangelbw`; configure `team_sync_players` in
`config/wti-smp-hub.properties` to change this list. Player names are
case-insensitive. `pedrao` is not included until their Minecraft username is
known.

## Automatic account linking

On the first `/wti sync-team`, the server sends the authenticated player's
Minecraft username and UUID. The API resolves the username using
`MINECRAFT_PROFILE_LINKS`, then creates the UUID-to-profile row in
`minecraft_accounts` before saving the team. The username mapping is enforced
server-side; the player cannot choose a WTI profile in the request. Each
Minecraft UUID and each WTI profile can be linked only once. If either is
already linked differently, the sync is rejected for an administrator to
resolve.

## API contract

All Minecraft bridge endpoints require
`Authorization: Bearer <MINECRAFT_SYNC_TOKEN>`. Never send this token from a
browser or client-side mod.

### Read active championship standings

`GET /api/minecraft/standings`

Returns the newest registration, live bracket, or completed event and its
standings. Each player includes the linked Minecraft UUID when the account has
been linked. If there is no event, the response contains `event: null` and an
empty `standings` array.
Responses use `Cache-Control: no-store`.

### Sync the current party

`POST /api/minecraft/party`

POST requests require JSON content and are limited to 16 KiB.

```json
{
  "minecraftUuid": "00000000-0000-0000-0000-000000000000",
  "minecraftUsername": "minecraftName",
  "team": [
    {
      "species": "cobblemon:bulbasaur",
      "nickname": "Bulba",
      "level": 12,
      "item": "oran_berry",
      "ability": "overgrow",
      "gender": "M",
      "isShiny": false,
      "moves": ["tackle", "vine_whip"]
    }
  ]
}
```

The team may contain at most six Pokémon. Species identifiers are normalized
to lowercase slugs. The response includes `syncedAt`. The public
`GET /api/minecraft/party` endpoint returns current teams for site display.

### Report a battle result

`POST /api/minecraft/match-result`

```json
{
  "playerAUuid": "00000000-0000-0000-0000-000000000000",
  "playerBUuid": "00000000-0000-0000-0000-000000000000",
  "winnerUuid": "00000000-0000-0000-0000-000000000000",
  "isDraw": false,
  "battleId": "server-generated-unique-battle-id"
}
```

For a draw, send `"isDraw": true` and omit `winnerUuid` (or send it as `null`).

The two player UUIDs and the winner must be linked to profiles, and there must
be exactly one scheduled match between them in an active championship. A
successful request returns HTTP 202 and the report ID; an administrator must
still review it before it affects standings.
