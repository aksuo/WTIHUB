package net.wti.hub;

import com.google.gson.JsonElement;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.item.ItemStack;
import net.minecraft.registry.Registries;
import net.minecraft.server.command.CommandManager;
import net.minecraft.resource.ResourcePackManager;
import net.minecraft.resource.ResourcePackProfile;
import net.minecraft.scoreboard.ScoreHolder;
import net.minecraft.scoreboard.ScoreboardDisplaySlot;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.network.ServerPlayerEntity;
import net.minecraft.server.world.ServerWorld;
import net.minecraft.text.Text;
import net.wti.hub.network.HubActionPayload;
import net.wti.hub.network.HubStatePayload;
import net.wti.hub.network.RequestHubStatePayload;
import net.wti.hub.network.RequestStandingsPayload;
import net.wti.hub.network.StandingsPayload;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.lang.reflect.Method;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Properties;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

public final class WtiSmpHubMod implements ModInitializer {
    private static final Logger LOGGER = LoggerFactory.getLogger("WTI SMP Hub");
    private static final String POINTS_OBJECTIVE = "wti_points";
    private static final String REGIONS_OBJECTIVE = "wtismp_regions";
    private static final String WEEK_OBJECTIVE = "wtismp_week";
    private static final String BIRD_TEAM_ADVANCEMENT = "smp_cobble:pedrao/nao_aguento_mais";
    private static final String BIRD_TEAM_MARKER = "wti_pedrao_birds_awarded";
    private static final int BIRD_TEAM_CHECK_INTERVAL_TICKS = 20;
    private static final long SYNC_INTERVAL_TICKS = 400; // ~20 seconds
    private static final long HUB_STATE_REQUEST_INTERVAL_MS = 500;
    private static final AtomicBoolean PACK_RELOAD_IN_FLIGHT = new AtomicBoolean();
    private static final Set<UUID> PARTY_SYNC_IN_FLIGHT = ConcurrentHashMap.newKeySet();
    private static final String DEFAULT_STANDINGS_URL =
            "https://wtihub.vercel.app/api/minecraft/standings";
    private static final String DEFAULT_STATE_URL =
            "https://wtihub.vercel.app/api/minecraft/state";
    private static final String DEFAULT_PARTY_URL =
            "https://wtihub.vercel.app/api/minecraft/party";
    private static final String DEFAULT_TEAM_SYNC_PLAYERS =
            "llisovyk,Rodney_Cavaleiro,GusDeli,knmisfit,heckangelbw";
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private static final AtomicBoolean SYNC_IN_FLIGHT = new AtomicBoolean();
    private static final Map<UUID, Integer> PLAYER_POINTS = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_MENU_REQUEST = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_HUB_STATE_REQUEST = new ConcurrentHashMap<>();
    private static volatile StandingsData currentStandings = StandingsData.empty();
    private static volatile boolean bridgeOnline;
    private static BridgeConfig bridgeConfig;
    private static long ticksUntilSync;
    private static int ticksUntilBirdTeamCheck;
    private static Object cobblemonStorage;
    private static Method playerPartyGetter;
    private static final Map<String, List<CaptureAward>> CAPTURE_AWARDS = buildCaptureAwards();
    private static final Set<String> BIRD_SPECIES = Set.of(
            "pidgey", "pidgeotto", "pidgeot", "spearow", "fearow", "farfetchd", "doduo", "dodrio",
            "articuno", "zapdos", "moltres", "hoothoot", "noctowl", "natu", "xatu", "murkrow",
            "honchkrow", "delibird", "skarmory", "torchic", "combusken", "blaziken", "taillow",
            "swellow", "wingull", "pelipper", "swablu", "altaria", "starly", "staravia", "staraptor",
            "piplup", "prinplup", "empoleon", "chatot", "pidove", "tranquill", "unfezant", "ducklett",
            "swanna", "rufflet", "braviary", "vullaby", "mandibuzz", "fletchling", "fletchinder",
            "talonflame", "rowlet", "dartrix", "decidueye", "pikipek", "trumbeak", "toucannon",
            "oricorio", "cramorant", "rookidee", "corvisquire", "corviknight", "wattrel", "kilowattrel",
            "squawkabilly", "bombirdier", "flamigo", "hooh", "lugia", "yveltal"
    );
    private static final List<SpeciesPool> SPECIES_POOLS = List.of(
            new SpeciesPool("smp_cobble:pedrao/passo2_planta", "wti_plant_pool_", Set.of(
                    "bulbasaur", "ivysaur", "venusaur", "oddish", "gloom", "vileplume", "bellsprout",
                    "weepinbell", "victreebel", "exeggcute", "exeggutor", "tangela", "chikorita", "bayleef",
                    "meganium", "hoppip", "jumpluff", "sunkern", "sunflora", "treecko", "grovyle", "sceptile",
                    "lotad", "lombre", "ludicolo", "shroomish", "breloom", "roselia", "roserade", "tropius",
                    "turtwig", "torterra", "leafeon", "tangrowth", "ferroseed", "ferrothorn", "snivy", "servine",
                    "serperior", "cottonee", "whimsicott", "petilil", "lilligant", "chespin", "chesnaught",
                    "rowlet", "decidueye", "fomantis", "lurantis", "smoliv", "dolliv", "arboliva", "sprigatito",
                    "floragato", "meowscarada"
            )),
            new SpeciesPool("smp_cobble:raziel/secret_caes", "wti_canid_pool_", Set.of(
                    "growlithe", "arcanine", "houndour", "houndoom", "poochyena", "mightyena", "smeargle",
                    "rockruff", "lycanroc", "yamper", "boltund", "lillipup", "herdier", "stoutland", "nickit",
                    "thievul", "fidough", "dachsbun", "maschiff", "mabosstiff", "snubbull", "granbull", "riolu",
                    "lucario", "zacian", "zamazenta"
            ))
    );

    private static final String[] REGION_NAMES = {
            "Copa WTI", "Johto", "Hoenn", "Sinnoh", "Unova", "Kalos", "Alola", "Galar", "Paldea"
    };

    @Override
    public void onInitialize() {
        registerCobblemonHooks();
        PayloadTypeRegistry.playC2S().register(RequestStandingsPayload.ID, RequestStandingsPayload.CODEC);
        PayloadTypeRegistry.playS2C().register(StandingsPayload.ID, StandingsPayload.CODEC);
        PayloadTypeRegistry.playC2S().register(RequestHubStatePayload.ID, RequestHubStatePayload.CODEC);
        PayloadTypeRegistry.playS2C().register(HubStatePayload.ID, HubStatePayload.CODEC);
        PayloadTypeRegistry.playC2S().register(HubActionPayload.ID, HubActionPayload.CODEC);

        CommandRegistrationCallback.EVENT.register((dispatcher, registryAccess, environment) ->
                dispatcher.register(CommandManager.literal("wti")
                        .then(CommandManager.literal("sync-team").executes(context -> {
                            var source = context.getSource();
                            if (!(source.getEntity() instanceof ServerPlayerEntity player)) {
                                source.sendError(Text.literal("[WTI] Este comando só pode ser usado por um jogador."));
                                return 0;
                            }
                            return requestPartySync(source.getServer(), player);
                        }))));

        ServerLifecycleEvents.SERVER_STARTED.register(server -> {
            ticksUntilSync = 0;
            ticksUntilBirdTeamCheck = 0;
            bridgeOnline = false;
            ensureScoreboardObjectives(server);
            bridgeConfig = loadBridgeConfig();
            if (bridgeConfig == null) {
                LOGGER.warn("Bridge sync disabled until config/wti-smp-hub.properties is configured.");
                return;
            }
            requestStandingsSync(server);
        });

        ServerLifecycleEvents.SERVER_STOPPING.register(server -> {
            PLAYER_POINTS.clear();
            LAST_MENU_REQUEST.clear();
            LAST_HUB_STATE_REQUEST.clear();
            SYNC_IN_FLIGHT.set(false);
            PACK_RELOAD_IN_FLIGHT.set(false);
            ticksUntilBirdTeamCheck = 0;
            currentStandings = StandingsData.empty();
            bridgeOnline = false;
            bridgeConfig = null;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
            ticksUntilBirdTeamCheck++;
            if (ticksUntilBirdTeamCheck >= BIRD_TEAM_CHECK_INTERVAL_TICKS) {
                ticksUntilBirdTeamCheck = 0;
                checkBirdTeamAdvancements(server);
            }
            if (bridgeConfig == null) {
                return;
            }
            ticksUntilSync++;
            if (ticksUntilSync >= SYNC_INTERVAL_TICKS) {
                ticksUntilSync = 0;
                requestStandingsSync(server);
            }
        });

        ServerPlayConnectionEvents.JOIN.register((handler, sender, server) -> {
            applyPlayerPoints(server, handler.player);
            ServerPlayNetworking.send(handler.player, buildHubState(server));
            sendStandings(server, handler.player);
        });

        ServerPlayConnectionEvents.DISCONNECT.register((handler, server) -> {
            UUID playerId = handler.player.getUuid();
            LAST_MENU_REQUEST.remove(playerId);
            LAST_HUB_STATE_REQUEST.remove(playerId);
        });

        ServerPlayNetworking.registerGlobalReceiver(RequestStandingsPayload.ID, (payload, context) ->
                context.server().execute(() -> {
                    UUID playerId = context.player().getUuid();
                    long now = System.currentTimeMillis();
                    Long lastRequest = LAST_MENU_REQUEST.put(playerId, now);
                    if (lastRequest != null && now - lastRequest < 1000) {
                        return;
                    }
                    if (bridgeConfig != null) {
                        requestStandingsSync(context.server());
                    }
                    sendStandings(context.server(), context.player());
                }));

        ServerPlayNetworking.registerGlobalReceiver(RequestHubStatePayload.ID, (payload, context) ->
                context.server().execute(() -> {
                    UUID playerId = context.player().getUuid();
                    long now = System.currentTimeMillis();
                    Long lastRequest = LAST_HUB_STATE_REQUEST.get(playerId);
                    if (lastRequest != null && now - lastRequest < HUB_STATE_REQUEST_INTERVAL_MS) {
                        return;
                    }
                    LAST_HUB_STATE_REQUEST.put(playerId, now);
                    ServerPlayNetworking.send(context.player(), buildHubState(context.server()));
                }));

        ServerPlayNetworking.registerGlobalReceiver(HubActionPayload.ID, (payload, context) ->
                context.server().execute(() -> handleOperatorAction(context.server(), context.player(), payload)));
    }

    private static void registerCobblemonHooks() {
        try {
            Class<?> cobblemonClass = Class.forName("com.cobblemon.mod.common.Cobblemon");
            Object cobblemon = cobblemonClass.getField("INSTANCE").get(null);
            cobblemonStorage = cobblemonClass.getMethod("getStorage").invoke(cobblemon);
            playerPartyGetter = cobblemonStorage.getClass()
                    .getMethod("getParty", ServerPlayerEntity.class);
            if (!Iterable.class.isAssignableFrom(playerPartyGetter.getReturnType())) {
                throw new IllegalStateException("Cobblemon player party store is not iterable.");
            }

            Class<?> eventsClass = Class.forName("com.cobblemon.mod.common.api.events.CobblemonEvents");
            Class<?> priorityClass = Class.forName("com.cobblemon.mod.common.api.Priority");
            Method subscribe = Class.forName("com.cobblemon.mod.common.api.reactive.Observable")
                    .getMethod("subscribe", priorityClass, Consumer.class);
            Object normalPriority = priorityClass.getField("NORMAL").get(null);
            Object highestPriority = priorityClass.getField("HIGHEST").get(null);

            subscribe.invoke(
                    eventsClass.getField("POKEMON_CAPTURED").get(null),
                    normalPriority,
                    (Consumer<Object>) WtiSmpHubMod::onPokemonCaptured
            );
            subscribe.invoke(
                    eventsClass.getField("EVOLUTION_COMPLETE").get(null),
                    normalPriority,
                    (Consumer<Object>) WtiSmpHubMod::onPokemonEvolved
            );
            subscribe.invoke(
                    eventsClass.getField("POKEMON_ENTITY_SPAWN").get(null),
                    highestPriority,
                    (Consumer<Object>) WtiSmpHubMod::onNaturalPokemonSpawn
            );
            LOGGER.info("Registered Cobblemon capture/evolution advancements, party checks and natural spawn generation guard.");
        } catch (ReflectiveOperationException exception) {
            throw new IllegalStateException("Unable to register Cobblemon integration hooks.", exception);
        }
    }

    private static Map<String, List<CaptureAward>> buildCaptureAwards() {
        Map<String, List<CaptureAward>> awards = new HashMap<>();
        addCaptureAwards(awards, "fritz", "passo1_tyranitar", List.of("tyranitar"));
        addCaptureAwards(awards, "fritz", "passo2_estrategia",
                List.of("tyranitar", "metagross", "salamence", "swampert", "breloom", "skarmory"));
        addCaptureAwards(awards, "fritz", "passo3_lugia", List.of("lugia"));
        addCaptureAwards(awards, "fritz", "secret_calma", List.of("gardevoir", "lopunny"));

        addCaptureAwards(awards, "raziel", "passo1_electivire", List.of("electivire"));
        addCaptureAwards(awards, "raziel", "passo2_vanguarda",
                List.of("electivire", "scizor", "aerodactyl", "houndoom", "aggron", "salamence"));
        addCaptureAwards(awards, "raziel", "passo3_hooh", List.of("hooh"));

        addCaptureAwards(awards, "toisao", "passo1_charizard", List.of("charizard"));
        addCaptureAwards(awards, "toisao", "passo2_alviverde",
                List.of("charizard", "dragonite", "venusaur", "scyther", "sceptile", "flygon"));
        addCaptureAwards(awards, "toisao", "passo3_rayquaza", List.of("rayquaza"));

        addCaptureAwards(awards, "gabriel", "passo1_venusaur", List.of("venusaur"));
        addCaptureAwards(awards, "gabriel", "passo2_anarquistas",
                List.of("primeape", "electrode", "slowbro", "wobbuffet", "spinda", "exploud"));
        addCaptureAwards(awards, "gabriel", "passo3_groudon", List.of("groudon"));
        addCaptureAwards(awards, "gabriel", "secret_nastyscarecrow", List.of("hypno"));

        addCaptureAwards(awards, "ju", "passo1_meganium", List.of("meganium"));
        addCaptureAwards(awards, "ju", "passo2_johto",
                List.of("meganium", "ampharos", "sudowoodo", "heracross", "umbreon", "espeon"));
        addCaptureAwards(awards, "ju", "passo3_entei", List.of("entei"));
        addCaptureAwards(awards, "ju", "secret_carinha_feliz", List.of("ditto"));

        addCaptureAwards(awards, "pedrao", "passo1_exeggutor", List.of("exeggutor"));
        addCaptureAwards(awards, "pedrao", "passo3_kyogre", List.of("kyogre"));

        awards.replaceAll((species, speciesAwards) -> List.copyOf(speciesAwards));
        return Map.copyOf(awards);
    }

    private static void addCaptureAwards(
            Map<String, List<CaptureAward>> awards,
            String trainer,
            String advancementPath,
            List<String> speciesIds
    ) {
        String advancementId = "smp_cobble:" + trainer + "/" + advancementPath;
        for (String speciesId : speciesIds) {
            awards.computeIfAbsent(speciesId, ignored -> new ArrayList<>())
                    .add(new CaptureAward(advancementId, "cobblemon:" + speciesId));
        }
    }

    private static void onPokemonCaptured(Object event) {
        try {
            Object pokemon = event.getClass().getMethod("getPokemon").invoke(event);
            Object species = pokemon.getClass().getMethod("getSpecies").invoke(pokemon);
            String speciesId = eventSpeciesId(species);
            ServerPlayerEntity player = (ServerPlayerEntity) event.getClass().getMethod("getPlayer").invoke(event);
            MinecraftServer server = player.getServer();
            if (server == null) return;
            schedulePokemonAdvancements(server, player, speciesId);
        } catch (ReflectiveOperationException exception) {
            LOGGER.error("Unable to process a Cobblemon capture for trainer advancements.", exception);
        }
    }

    private static void onPokemonEvolved(Object event) {
        try {
            Object pokemon = event.getClass().getMethod("getPokemon").invoke(event);
            Object species = pokemon.getClass().getMethod("getSpecies").invoke(pokemon);
            Object owner = pokemon.getClass().getMethod("getOwnerPlayer").invoke(pokemon);
            if (!(owner instanceof ServerPlayerEntity player)) return;

            MinecraftServer server = player.getServer();
            if (server == null) return;
            schedulePokemonAdvancements(server, player, eventSpeciesId(species));
        } catch (ReflectiveOperationException exception) {
            LOGGER.error("Unable to process a Cobblemon evolution for trainer advancements.", exception);
        }
    }

    private static void schedulePokemonAdvancements(
            MinecraftServer server,
            ServerPlayerEntity player,
            String speciesId
    ) {
        List<CaptureAward> awards = CAPTURE_AWARDS.getOrDefault(speciesId, List.of());
        boolean belongsToPool = SPECIES_POOLS.stream().anyMatch(pool -> pool.speciesIds().contains(speciesId));
        if (awards.isEmpty() && !belongsToPool) return;

        server.execute(() -> {
            String playerName = player.getGameProfile().getName();
            for (CaptureAward award : awards) {
                execute(server, "advancement grant " + playerName
                        + " only " + award.advancementId() + " \"" + award.criterion() + "\"");
            }

            for (SpeciesPool pool : SPECIES_POOLS) {
                if (!pool.speciesIds().contains(speciesId)) continue;

                String speciesTag = pool.tagPrefix() + speciesId;
                if (player.getCommandTags().contains(speciesTag)) continue;
                player.addCommandTag(speciesTag);

                int progress = 0;
                for (String pooledSpecies : pool.speciesIds()) {
                    if (player.getCommandTags().contains(pool.tagPrefix() + pooledSpecies)) progress++;
                }
                if (progress <= 6) {
                    execute(server, "advancement grant " + playerName + " only "
                            + pool.advancementId() + " \"pool_" + progress + "\"");
                }
            }
        });
    }

    private static void checkBirdTeamAdvancements(MinecraftServer server) {
        for (ServerPlayerEntity player : server.getPlayerManager().getPlayerList()) {
            if (player.getCommandTags().contains(BIRD_TEAM_MARKER)) continue;

            try {
                Object partyStore = playerPartyGetter.invoke(cobblemonStorage, player);
                if (!(partyStore instanceof Iterable<?> party)) {
                    LOGGER.error("Cobblemon party store is not iterable for {}.", player.getGameProfile().getName());
                    continue;
                }

                int birdsInParty = 0;
                for (Object pokemon : party) {
                    if (pokemon == null) continue;
                    Object species = pokemon.getClass().getMethod("getSpecies").invoke(pokemon);
                    if (BIRD_SPECIES.contains(eventSpeciesId(species))) birdsInParty++;
                }

                if (birdsInParty >= 6 && execute(server,
                        "advancement grant " + player.getGameProfile().getName()
                                + " only " + BIRD_TEAM_ADVANCEMENT + " birds_6")) {
                    player.addCommandTag(BIRD_TEAM_MARKER);
                }
            } catch (ReflectiveOperationException exception) {
                LOGGER.error("Unable to inspect Cobblemon party for {}.", player.getGameProfile().getName(), exception);
            }
        }
    }

    private static void onNaturalPokemonSpawn(Object event) {
        try {
            Object entity = event.getClass().getMethod("getEntity").invoke(event);
            Object pokemon = entity.getClass().getMethod("getPokemon").invoke(entity);
            Object species = pokemon.getClass().getMethod("getSpecies").invoke(pokemon);
            int dexNumber = ((Number) species.getClass().getMethod("getNationalPokedexNumber").invoke(species)).intValue();
            Object spawnablePosition = event.getClass().getMethod("getSpawnablePosition").invoke(event);
            Object world = spawnablePosition.getClass().getMethod("getWorld").invoke(spawnablePosition);
            if (!(world instanceof ServerWorld serverWorld)) return;

            MinecraftServer server = serverWorld.getServer();
            if (!isSmpStarted(server)) return;

            int generation = pokemonGeneration(dexNumber);
            if (generation == 0 || getScore(server, "#gen" + generation, REGIONS_OBJECTIVE) != 1) {
                event.getClass().getMethod("cancel").invoke(event);
            }
        } catch (ReflectiveOperationException exception) {
            LOGGER.error("Unable to enforce the active generation for a natural Cobblemon spawn.", exception);
        }
    }

    private static String eventSpeciesId(Object species) throws ReflectiveOperationException {
        String identifier = species.getClass().getMethod("getResourceIdentifier").invoke(species).toString();
        int separator = identifier.indexOf(':');
        return separator >= 0 ? identifier.substring(separator + 1) : identifier;
    }

    private static boolean isSmpStarted(MinecraftServer server) {
        if (getScore(server, "#smp_started", REGIONS_OBJECTIVE) == 1
                || getScore(server, "#gen1_lock", REGIONS_OBJECTIVE) == 1) {
            return true;
        }
        for (int generation = 1; generation <= 9; generation++) {
            if (getScore(server, "#gen" + generation, REGIONS_OBJECTIVE) == 1) return true;
        }
        return false;
    }

    private static int pokemonGeneration(int dexNumber) {
        if (dexNumber >= 1 && dexNumber <= 151) return 1;
        if (dexNumber >= 152 && dexNumber <= 251) return 2;
        if (dexNumber >= 252 && dexNumber <= 386) return 3;
        if (dexNumber >= 387 && dexNumber <= 493) return 4;
        if (dexNumber >= 494 && dexNumber <= 649) return 5;
        if (dexNumber >= 650 && dexNumber <= 721) return 6;
        if (dexNumber >= 722 && dexNumber <= 809) return 7;
        if (dexNumber >= 810 && dexNumber <= 905) return 8;
        if (dexNumber >= 906 && dexNumber <= 1025) return 9;
        return 0;
    }

    private static boolean hasOperatorPermission(MinecraftServer server, ServerPlayerEntity player) {
        return player.hasPermissionLevel(2)
                || (server.isSingleplayer() && server.isHost(player.getGameProfile()));
    }

    private static void handleOperatorAction(MinecraftServer server, ServerPlayerEntity player, HubActionPayload payload) {
        if (!hasOperatorPermission(server, player)) {
            player.sendMessage(Text.literal("§c[WTI] Apenas operadores podem alterar ligas ou gerações."), false);
            return;
        }

        ensureScoreboardObjectives(server);
        String action = payload.action();

        if ("ADJUST_POINTS".equals(action)) {
            if (bridgeOnline && !currentStandings.standings().isEmpty()) {
                player.sendMessage(Text.literal("§c[WTI] O placar do campeonato está sincronizado; ajuste os pontos no site."), false);
                return;
            }
            int delta = payload.targetValue();
            if (delta != -5 && delta != -1 && delta != 1 && delta != 5) return;
            String targetName = payload.targetName();
            if (targetName == null || targetName.length() > 16) return;
            ServerPlayerEntity target = server.getPlayerManager().getPlayer(targetName);
            if (target == null) {
                player.sendMessage(Text.literal("§c[WTI] Esse jogador não está conectado."), false);
                return;
            }

            int currentPoints = getScore(server, target.getGameProfile().getName(), POINTS_OBJECTIVE);
            int updatedPoints = (int) Math.max(0, Math.min(1_000_000L, (long) currentPoints + delta));
            setScore(server, target.getGameProfile().getName(), POINTS_OBJECTIVE, updatedPoints);
            player.sendMessage(Text.literal("§a[WTI] Pontuação local de " + target.getGameProfile().getName()
                    + ": " + updatedPoints + " pontos."), false);
            broadcastStandings(server);
            return;
        }

        if ("START_SMP".equals(action)) {
            if (buildHubState(server).smpStarted()) {
                player.sendMessage(Text.literal("§e[WTI] O SMP já foi iniciado; a progressão atual foi preservada."), false);
                return;
            }

            // Disable all WTISMP-Gen*-Spawns packs and activate Stage 1 (Cap 20)
            ResourcePackManager packManager = server.getDataPackManager();
            packManager.scanPacks();
            List<String> stageOneIds = findPackIds(packManager, "wtismp-kanto-stage1");
            List<String> gen1OffIds = findPackIds(packManager, "wtismp-gen1-off");
            List<String> spawnLockIds = findPackIds(packManager, "zz_wtismp-kanto-gen1");
            if (stageOneIds.isEmpty() || gen1OffIds.isEmpty() || spawnLockIds.isEmpty()) {
                player.sendMessage(Text.literal("§c[WTI] Faltam o datapack principal de bloqueio, Stage 1 ou Gen1-Off; o SMP não foi iniciado."), false);
                return;
            }

            Set<String> enabled = new LinkedHashSet<>(packManager.getEnabledIds());
            enabled.addAll(spawnLockIds);
            for (ResourcePackProfile profile : packManager.getProfiles()) {
                String idLower = profile.getId().toLowerCase(Locale.ROOT);
                if (idLower.contains("wtismp-gen") && idLower.contains("spawns")) {
                    enabled.remove(profile.getId());
                }
                if (idLower.contains("wtismp-kanto-stage")) {
                    if (idLower.contains("stage1")) enabled.add(profile.getId());
                    else enabled.remove(profile.getId());
                }
            }
            enabled.addAll(gen1OffIds);
            enabled.addAll(stageOneIds);
            LinkedHashSet<String> prioritized = prioritizeEnabledPacks(
                    enabled,
                    combinePackIds(combinePackIds(stageOneIds, gen1OffIds), spawnLockIds)
            );
            reloadPacks(server, prioritized, player, () -> {
                setScore(server, "#smp_started", REGIONS_OBJECTIVE, 1);
                setScore(server, "#gen1_lock", REGIONS_OBJECTIVE, 1);
                for (int g = 1; g <= 9; g++) {
                    setScore(server, "#gen" + g, REGIONS_OBJECTIVE, 0);
                }
                setScore(server, "#week", WEEK_OBJECTIVE, 1);
                setScore(server, "#level_cap", WEEK_OBJECTIVE, 20);
                execute(server, "title @a times 10 70 20");
                execute(server, "title @a title {\"text\":\"Copa WTI\",\"color\":\"aqua\",\"bold\":true}");
                execute(server, "title @a subtitle {\"text\":\"Copa WTI · Semana 01 · Cap 20\",\"color\":\"gold\"}");
                broadcastAll(server, "§b[Copa WTI] §aSMP iniciado! Spawns naturais travados e Semana 01 (Cap 20) ativada.");
                broadcastHubState(server);
                pushServerStateToSite(server);
            });
            return;
        }

        if ("TOGGLE_GEN".equals(action)) {
            if (!buildHubState(server).smpStarted()) {
                player.sendMessage(Text.literal("§c[WTI] Inicie o SMP antes de alterar as gerações."), false);
                return;
            }

            int gen = payload.targetValue();
            if (gen < 1 || gen > 9) return;

            boolean nextState = payload.flag();
            ResourcePackManager packManager = server.getDataPackManager();
            packManager.scanPacks();
            List<String> matchedPacks = findGenerationPackIds(packManager, gen);
            List<String> gen1OffIds = gen == 1 ? findPackIds(packManager, "wtismp-gen1-off") : List.of();
            List<String> spawnLockIds = findPackIds(packManager, "zz_wtismp-kanto-gen1");
            if (matchedPacks.isEmpty() || spawnLockIds.isEmpty() || (gen == 1 && gen1OffIds.isEmpty())) {
                player.sendMessage(Text.literal("§c[WTI] Datapack da geração ou bloqueio principal não encontrado; nenhum estado foi alterado."), false);
                return;
            }

            Set<String> enabled = new LinkedHashSet<>(packManager.getEnabledIds());
            enabled.addAll(spawnLockIds);
            if (nextState) {
                enabled.addAll(matchedPacks);
                enabled.removeAll(gen1OffIds);
            } else {
                enabled.removeAll(matchedPacks);
                enabled.addAll(gen1OffIds);
            }

            List<String> priorityIds = spawnPackPriorityIds(packManager, enabled);
            reloadPacks(server, prioritizeEnabledPacks(enabled, priorityIds), player, () -> {
                setScore(server, "#gen" + gen, REGIONS_OBJECTIVE, nextState ? 1 : 0);
                if (gen == 1) {
                    setScore(server, "#gen1_lock", REGIONS_OBJECTIVE, nextState ? 0 : 1);
                }
                String regionLabel = gen == 1 ? REGION_NAMES[0] : "Geração " + REGION_NAMES[gen - 1];
                broadcastAll(server, "§b[Copa WTI] §f" + regionLabel + ": " + (nextState ? "§aATIVADA" : "§cDESATIVADA"));
                broadcastHubState(server);
                pushServerStateToSite(server);
            });
            return;
        }

        if ("SET_WEEK".equals(action)) {
            if (!buildHubState(server).smpStarted()) {
                player.sendMessage(Text.literal("§c[WTI] Inicie o SMP antes de alterar a liga."), false);
                return;
            }

            int week = payload.targetValue();
            if (week < 1 || week > 4) return;
            int cap = leagueCap(week);
            ResourcePackManager packManager = server.getDataPackManager();
            Set<String> enabled = new LinkedHashSet<>(packManager.getEnabledIds());
            List<String> spawnLockIds = findPackIds(packManager, "zz_wtismp-kanto-gen1");
            if (spawnLockIds.isEmpty()) {
                player.sendMessage(Text.literal("§c[WTI] Datapack principal de bloqueio não encontrado; liga não alterada."), false);
                return;
            }
            enabled.addAll(spawnLockIds);
            List<String> activeStageIds = configureStagePacks(packManager, enabled, week);
            if (activeStageIds == null) {
                player.sendMessage(Text.literal("§c[WTI] Faltam overlays de uma ou mais etapas anteriores; liga não alterada."), false);
                return;
            }

            reloadPacks(server, prioritizeEnabledPacks(enabled, spawnPackPriorityIds(packManager, enabled)), player, () -> {
                setScore(server, "#week", WEEK_OBJECTIVE, week);
                setScore(server, "#level_cap", WEEK_OBJECTIVE, cap);
                broadcastAll(server, "§b[WTI] §aLiga alterada para §e" + leagueName(week) + " §7(Level Cap " + cap + ")");
                broadcastHubState(server);
                pushServerStateToSite(server);
            });
        }
    }

    private static List<String> findGenerationPackIds(ResourcePackManager packManager, int gen) {
        return findPackIds(packManager, "wtismp-gen" + gen + "-spawns");
    }

    private static List<String> spawnPackPriorityIds(ResourcePackManager packManager, Set<String> enabledIds) {
        List<String> priorityIds = new ArrayList<>();
        List<String> gen1OffIds = findPackIds(packManager, "wtismp-gen1-off");
        boolean gen1Enabled = findGenerationPackIds(packManager, 1).stream().anyMatch(enabledIds::contains);
        if (!gen1Enabled) {
            priorityIds.addAll(gen1OffIds.stream().filter(enabledIds::contains).toList());
        }

        List<String> stageIds = activeStagePackIds(packManager, enabledIds);
        Collections.reverse(stageIds);
        priorityIds.addAll(stageIds);

        for (int gen = 1; gen <= 9; gen++) {
            priorityIds.addAll(findGenerationPackIds(packManager, gen).stream()
                    .filter(enabledIds::contains)
                    .toList());
        }
        priorityIds.addAll(findPackIds(packManager, "zz_wtismp-kanto-gen1").stream()
                .filter(enabledIds::contains)
                .toList());
        return priorityIds;
    }

    private static List<String> findPackIds(ResourcePackManager packManager, String needle) {
        String normalizedNeedle = needle.toLowerCase(Locale.ROOT);
        List<String> matches = new ArrayList<>();
        for (ResourcePackProfile profile : packManager.getProfiles()) {
            String idLower = profile.getId().toLowerCase(Locale.ROOT);
            String titleLower = profile.getDisplayName().getString().toLowerCase(Locale.ROOT);
            if (idLower.contains(normalizedNeedle) || titleLower.contains(normalizedNeedle)) {
                matches.add(profile.getId());
            }
        }
        return matches;
    }

    private static List<String> combinePackIds(List<String> first, List<String> second) {
        LinkedHashSet<String> combined = new LinkedHashSet<>(first);
        combined.addAll(second);
        return new ArrayList<>(combined);
    }

    private static List<String> activeStagePackIds(ResourcePackManager packManager, Set<String> enabledIds) {
        List<String> activeStageIds = new ArrayList<>();
        for (int stage = 1; stage <= 4; stage++) {
            for (String id : findPackIds(packManager, "wtismp-kanto-stage" + stage)) {
                if (enabledIds.contains(id)) activeStageIds.add(id);
            }
        }
        return activeStageIds;
    }

    private static LinkedHashSet<String> prioritizeEnabledPacks(Set<String> enabledIds, List<String> priorityIds) {
        LinkedHashSet<String> prioritized = new LinkedHashSet<>();
        for (String id : priorityIds) {
            if (enabledIds.contains(id)) prioritized.add(id);
        }
        prioritized.addAll(enabledIds);
        return prioritized;
    }

    private static List<String> configureStagePacks(ResourcePackManager packManager, Set<String> enabled, int week) {
        packManager.scanPacks();
        Map<Integer, List<String>> idsByStage = new HashMap<>();
        Set<String> allStageIds = new LinkedHashSet<>();
        for (int stage = 1; stage <= 4; stage++) {
            idsByStage.put(stage, new ArrayList<>());
        }

        for (ResourcePackProfile profile : packManager.getProfiles()) {
            String idLower = profile.getId().toLowerCase(Locale.ROOT);
            String titleLower = profile.getDisplayName().getString().toLowerCase(Locale.ROOT);
            for (int stage = 1; stage <= 4; stage++) {
                String needle = "wtismp-kanto-stage" + stage;
                if (idLower.contains(needle) || titleLower.contains(needle)) {
                    idsByStage.get(stage).add(profile.getId());
                    allStageIds.add(profile.getId());
                    break;
                }
            }
        }

        List<String> activeStageIds = new ArrayList<>();
        for (int stage = 1; stage <= week; stage++) {
            List<String> stageIds = idsByStage.get(stage);
            if (stageIds.isEmpty()) return null;
            activeStageIds.addAll(stageIds);
        }

        enabled.removeAll(allStageIds);
        LinkedHashSet<String> ordered = new LinkedHashSet<>(activeStageIds);
        ordered.addAll(enabled);
        enabled.clear();
        enabled.addAll(ordered);
        return activeStageIds;
    }

    private static void reloadPacks(
            MinecraftServer server,
            Set<String> enabledIds,
            ServerPlayerEntity initiator,
            Runnable onSuccess
    ) {
        if (!PACK_RELOAD_IN_FLIGHT.compareAndSet(false, true)) {
            initiator.sendMessage(Text.literal("§e[WTI] Aguarde o recarregamento atual dos datapacks."), false);
            return;
        }

        server.reloadResources(enabledIds).whenComplete((ignored, failure) ->
                server.execute(() -> {
                    PACK_RELOAD_IN_FLIGHT.set(false);
                    if (server.isStopping()) return;
                    if (failure != null) {
                        LOGGER.warn("Failed to reload WTI datapacks.", failure);
                        initiator.sendMessage(Text.literal("§c[WTI] O recarregamento dos datapacks falhou; nenhum estado foi confirmado."), false);
                        return;
                    }
                    onSuccess.run();
                }));
    }

    private static HubStatePayload buildHubState(MinecraftServer server) {
        ResourcePackManager packManager = server.getDataPackManager();
        Set<String> enabledIds = new LinkedHashSet<>(packManager.getEnabledIds());

        boolean started = getScore(server, "#smp_started", REGIONS_OBJECTIVE) == 1
                || getScore(server, "#gen1_lock", REGIONS_OBJECTIVE) == 1;

        int genMask = 0;
        for (int gen = 1; gen <= 9; gen++) {
            List<String> packIds = findGenerationPackIds(packManager, gen);
            boolean enabled;
            if (!packIds.isEmpty()) {
                enabled = packIds.stream().anyMatch(enabledIds::contains);
                setScore(server, "#gen" + gen, REGIONS_OBJECTIVE, enabled ? 1 : 0);
            } else {
                enabled = getScore(server, "#gen" + gen, REGIONS_OBJECTIVE) == 1;
            }
            if (enabled) {
                genMask |= (1 << (gen - 1));
                started = true;
            }
        }

        int week = getScore(server, "#week", WEEK_OBJECTIVE);
        int highestActiveStage = 0;
        for (int w = 1; w <= 4; w++) {
            String stageNeedle = "wtismp-kanto-stage" + w;
            boolean activeStage = enabledIds.stream()
                    .anyMatch(id -> id.toLowerCase(Locale.ROOT).contains(stageNeedle));
            if (activeStage) {
                highestActiveStage = w;
                started = true;
            }
        }
        if (highestActiveStage > 0) week = highestActiveStage;
        if (week < 1 || week > 4) {
            week = Math.max(1, Math.min(4, currentStandings.activeWeek()));
        }

        return new HubStatePayload(started, week, genMask);
    }

    private static void broadcastHubState(MinecraftServer server) {
        HubStatePayload state = buildHubState(server);
        for (ServerPlayerEntity p : server.getPlayerManager().getPlayerList()) {
            ServerPlayNetworking.send(p, state);
        }
    }

    private static void sendStandings(MinecraftServer server, ServerPlayerEntity player) {
        StandingsData standings = !bridgeOnline || currentStandings.standings().isEmpty()
                ? buildLocalStandings(server)
                : currentStandings;
        ServerPlayNetworking.send(player, new StandingsPayload(standings.toWireJson()));
    }

    private static void broadcastStandings(MinecraftServer server) {
        for (ServerPlayerEntity player : server.getPlayerManager().getPlayerList()) {
            sendStandings(server, player);
        }
    }

    private static StandingsData buildLocalStandings(MinecraftServer server) {
        int week = getScore(server, "#week", WEEK_OBJECTIVE);
        if (week < 1 || week > 4) week = 1;
        int cap = getScore(server, "#level_cap", WEEK_OBJECTIVE);
        if (cap < 1 || cap > 100) cap = leagueCap(week);

        List<StandingsData.Standing> standings = new ArrayList<>();
        var objective = server.getScoreboard().getNullableObjective(POINTS_OBJECTIVE);
        if (objective != null) {
            for (ServerPlayerEntity player : server.getPlayerManager().getPlayerList()) {
                var score = server.getScoreboard().getScore(ScoreHolder.fromName(player.getGameProfile().getName()), objective);
                standings.add(new StandingsData.Standing(
                        player.getGameProfile().getName(),
                        player.getDisplayName().getString(),
                        player.getUuidAsString(),
                        score == null ? 0 : score.getScore(),
                        0,
                        0,
                        0,
                        0
                ));
            }
        }

        return new StandingsData("Placar local · " + leagueName(week), week, cap, standings, List.of());
    }

    private static void broadcastAll(MinecraftServer server, String message) {
        Text text = Text.literal(message);
        for (ServerPlayerEntity p : server.getPlayerManager().getPlayerList()) {
            p.sendMessage(text, false);
        }
    }

    private static void ensureScoreboardObjectives(MinecraftServer server) {
        var sb = server.getScoreboard();
        if (sb.getNullableObjective(POINTS_OBJECTIVE) == null) {
            execute(server, "scoreboard objectives add " + POINTS_OBJECTIVE + " dummy");
        }
        execute(server, "scoreboard objectives modify " + POINTS_OBJECTIVE
                + " displayname {\"text\":\"WTI PTS\",\"color\":\"gold\",\"bold\":true}");
        var pointsObjective = sb.getNullableObjective(POINTS_OBJECTIVE);
        if (pointsObjective != null && sb.getObjectiveForSlot(ScoreboardDisplaySlot.LIST) != pointsObjective) {
            execute(server, "scoreboard objectives setdisplay list " + POINTS_OBJECTIVE);
        }

        if (sb.getNullableObjective(REGIONS_OBJECTIVE) == null) {
            execute(server, "scoreboard objectives add " + REGIONS_OBJECTIVE + " dummy");
        }
        if (sb.getNullableObjective(WEEK_OBJECTIVE) == null) {
            execute(server, "scoreboard objectives add " + WEEK_OBJECTIVE + " dummy");
        }
    }

    private static int getScore(MinecraftServer server, String holderName, String objectiveName) {
        var scoreboard = server.getScoreboard();
        var objective = scoreboard.getNullableObjective(objectiveName);
        if (objective == null) return 0;
        var score = scoreboard.getScore(ScoreHolder.fromName(holderName), objective);
        return score == null ? 0 : score.getScore();
    }

    private static void setScore(MinecraftServer server, String holderName, String objectiveName, int value) {
        execute(server, "scoreboard players set " + holderName + " " + objectiveName + " " + value);
    }

    private static void requestStandingsSync(MinecraftServer server) {
        BridgeConfig config = bridgeConfig;
        if (config == null || !SYNC_IN_FLIGHT.compareAndSet(false, true)) {
            return;
        }

        HttpRequest request = HttpRequest.newBuilder(config.standingsEndpoint())
                .timeout(Duration.ofSeconds(12))
                .header("Accept", "application/json")
                .header("Authorization", "Bearer " + config.token())
                .GET()
                .build();

        HTTP_CLIENT.sendAsync(request, HttpResponse.BodyHandlers.ofString())
                .whenComplete((response, failure) -> {
                    try {
                        if (failure != null) {
                            LOGGER.warn("Unable to fetch championship standings from WTI Hub.", failure);
                            markBridgeUnavailable(server);
                            return;
                        }
                        if (response.statusCode() != 200) {
                            LOGGER.warn("WTI Hub standings request returned HTTP {}.", response.statusCode());
                            markBridgeUnavailable(server);
                            return;
                        }
                        String body = response.body();
                        if (body.length() > 65_536) {
                            LOGGER.warn("WTI Hub standings response exceeded 64 KiB.");
                            markBridgeUnavailable(server);
                            return;
                        }

                        StandingsData parsed = StandingsData.fromApiJson(body);
                        JsonObject root = JsonParser.parseString(body).getAsJsonObject();
                        server.execute(() -> {
                            bridgeOnline = true;
                            applyStandingsAndState(server, parsed, root);
                        });
                    } catch (RuntimeException exception) {
                        LOGGER.warn("WTI Hub returned invalid championship standings.", exception);
                        markBridgeUnavailable(server);
                    } finally {
                        SYNC_IN_FLIGHT.set(false);
                    }
                });
    }

    private static void markBridgeUnavailable(MinecraftServer server) {
        server.execute(() -> {
            if (server.isStopping()) return;
            bridgeOnline = false;
            broadcastStandings(server);
        });
    }

    private static void pushServerStateToSite(MinecraftServer server) {
        BridgeConfig config = bridgeConfig;
        if (config == null || config.stateEndpoint() == null) {
            return;
        }

        HubStatePayload state = buildHubState(server);
        JsonObject payload = new JsonObject();
        payload.addProperty("smpStarted", state.smpStarted());
        payload.addProperty("activeWeek", state.week());
        JsonObject gens = new JsonObject();
        for (int g = 1; g <= 9; g++) {
            gens.addProperty("gen" + g, state.isGenerationEnabled(g));
        }
        payload.add("enabledGenerations", gens);

        HttpRequest req = HttpRequest.newBuilder(config.stateEndpoint())
                .timeout(Duration.ofSeconds(8))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + config.token())
                .POST(HttpRequest.BodyPublishers.ofString(payload.toString()))
                .build();

        HTTP_CLIENT.sendAsync(req, HttpResponse.BodyHandlers.discarding())
                .whenComplete((res, err) -> {
                    if (err != null) {
                        LOGGER.warn("Failed to sync Minecraft server state to WTI Hub.", err);
                    } else if (res.statusCode() >= 400) {
                        LOGGER.warn("WTI Hub state sync returned HTTP {}.", res.statusCode());
                    }
                });
    }

    private static int requestPartySync(MinecraftServer server, ServerPlayerEntity player) {
        BridgeConfig config = bridgeConfig;
        if (config == null || config.partyEndpoint() == null) {
            player.sendMessage(Text.literal("§c[WTI] Sincronização do time não está configurada no servidor."), false);
            return 0;
        }

        String playerName = player.getGameProfile().getName().toLowerCase(Locale.ROOT);
        if (!config.teamSyncPlayers().contains(playerName)) {
            player.sendMessage(Text.literal("§c[WTI] Você não tem permissão para sincronizar o time."), false);
            return 0;
        }
        if (cobblemonStorage == null || playerPartyGetter == null) {
            player.sendMessage(Text.literal("§c[WTI] Não foi possível acessar o time do Cobblemon."), false);
            return 0;
        }

        UUID playerId = player.getUuid();
        if (!PARTY_SYNC_IN_FLIGHT.add(playerId)) {
            player.sendMessage(Text.literal("§e[WTI] Sua equipe já está sendo sincronizada."), false);
            return 0;
        }

        JsonArray team = new JsonArray();
        try {
            Object partyStore = playerPartyGetter.invoke(cobblemonStorage, player);
            if (!(partyStore instanceof Iterable<?> party)) {
                throw new IllegalStateException("Cobblemon party store is not iterable.");
            }
            for (Object pokemon : party) {
                if (pokemon == null) continue;
                Object species = pokemon.getClass().getMethod("getSpecies").invoke(pokemon);
                Object rawLevel = pokemon.getClass().getMethod("getLevel").invoke(pokemon);
                if (!(rawLevel instanceof Number level)) {
                    throw new IllegalStateException("Cobblemon Pokémon level is not numeric.");
                }

                JsonObject member = new JsonObject();
                member.addProperty("species", eventSpeciesId(species));
                member.addProperty("level", level.intValue());
                appendPokemonMetadata(member, pokemon);
                team.add(member);
            }
        } catch (ReflectiveOperationException | IllegalStateException exception) {
            PARTY_SYNC_IN_FLIGHT.remove(playerId);
            LOGGER.error("Unable to read Cobblemon party for {}.", playerName, exception);
            player.sendMessage(Text.literal("§c[WTI] Não foi possível ler seu time do Cobblemon."), false);
            return 0;
        }

        JsonObject payload = new JsonObject();
        payload.addProperty("minecraftUuid", playerId.toString());
        payload.addProperty("minecraftUsername", playerName);
        payload.add("team", team);

        HttpRequest request = HttpRequest.newBuilder(config.partyEndpoint())
                .timeout(Duration.ofSeconds(12))
                .header("Accept", "application/json")
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + config.token())
                .POST(HttpRequest.BodyPublishers.ofString(payload.toString()))
                .build();

        player.sendMessage(Text.literal("§e[WTI] Enviando seu time para o site..."), false);
        HTTP_CLIENT.sendAsync(request, HttpResponse.BodyHandlers.discarding())
                .whenComplete((response, failure) -> {
                    PARTY_SYNC_IN_FLIGHT.remove(playerId);
                    if (server.isStopping()) return;
                    server.execute(() -> {
                        ServerPlayerEntity onlinePlayer = server.getPlayerManager().getPlayer(playerId);
                        if (onlinePlayer == null) return;
                        if (failure != null) {
                            LOGGER.warn("Unable to sync Cobblemon party for {}.", playerName, failure);
                            onlinePlayer.sendMessage(Text.literal("§c[WTI] Falha de conexão ao enviar o time."), false);
                        } else if (response.statusCode() == 200) {
                            onlinePlayer.sendMessage(Text.literal("§a[WTI] Time enviado ao site com sucesso."), false);
                        } else if (response.statusCode() == 403) {
                            onlinePlayer.sendMessage(Text.literal(
                                    "§c[WTI] Seu nome não está autorizado a sincronizar o time."), false);
                        } else if (response.statusCode() == 404) {
                            onlinePlayer.sendMessage(Text.literal(
                                    "§c[WTI] Perfil WTI não encontrado para seu nome. Avise o administrador."), false);
                        } else if (response.statusCode() == 409) {
                            onlinePlayer.sendMessage(Text.literal(
                                    "§c[WTI] Seu UUID já está ligado a outro perfil. Avise o administrador."), false);
                        } else {
                            LOGGER.warn("WTI Hub party sync returned HTTP {} for {}.",
                                    response.statusCode(), playerName);
                            onlinePlayer.sendMessage(Text.literal(
                                    "§c[WTI] O site recusou a sincronização (HTTP "
                                            + response.statusCode() + ")."), false);
                        }
                    });
                });
        return 1;
    }

    private static void appendPokemonMetadata(JsonObject member, Object pokemon)
            throws ReflectiveOperationException {
        Object rawNickname = pokemon.getClass().getMethod("getNickname").invoke(pokemon);
        if (rawNickname instanceof Text nickname) {
            String value = nickname.getString().trim();
            if (!value.isEmpty()) {
                member.addProperty("nickname", value);
            }
        }

        Object rawGender = pokemon.getClass().getMethod("getGender").invoke(pokemon);
        if (rawGender != null) {
            Object rawShowdownGender = rawGender.getClass().getMethod("getShowdownName").invoke(rawGender);
            if (rawShowdownGender instanceof String gender
                    && ("M".equals(gender) || "F".equals(gender) || "N".equals(gender))) {
                member.addProperty("gender", gender);
            }
        }

        Object rawShiny = pokemon.getClass().getMethod("getShiny").invoke(pokemon);
        if (rawShiny instanceof Boolean shiny) {
            member.addProperty("isShiny", shiny);
        }

        JsonArray moves = new JsonArray();
        Object moveSet = pokemon.getClass().getMethod("getMoveSet").invoke(pokemon);
        if (moveSet != null) {
            Object rawMoves = moveSet.getClass().getMethod("getMoves").invoke(moveSet);
            if (rawMoves instanceof Iterable<?> moveList) {
                for (Object move : moveList) {
                    if (move == null || moves.size() >= 4) continue;
                    Object rawMoveName = move.getClass().getMethod("getName").invoke(move);
                    if (rawMoveName instanceof String moveName && !moveName.isBlank()) {
                        moves.add(moveName);
                    }
                }
            }
        }
        member.add("moves", moves);

        Object rawAbility = pokemon.getClass().getMethod("getAbility").invoke(pokemon);
        if (rawAbility != null) {
            Object rawAbilityName = rawAbility.getClass().getMethod("getName").invoke(rawAbility);
            if (rawAbilityName instanceof String ability && !ability.isBlank()) {
                member.addProperty("ability", ability);
            }
        }

        Object rawHeldItem = pokemon.getClass().getMethod("getHeldItem$common").invoke(pokemon);
        if (rawHeldItem instanceof ItemStack heldItem && !heldItem.isEmpty()) {
            member.addProperty("item", Registries.ITEM.getId(heldItem.getItem()).toString());
        }
    }

    private static void applyStandingsAndState(MinecraftServer server, StandingsData standings, JsonObject root) {
        if (server.isStopping()) return;
        ensureScoreboardObjectives(server);

        if (!standings.standings().isEmpty()) {
            execute(server, "scoreboard players reset * " + POINTS_OBJECTIVE);
        }
        Map<UUID, Integer> pointsByMinecraftId = new HashMap<>();
        for (StandingsData.Standing standing : standings.standings()) {
            if (standing.minecraftUuid() == null) continue;
            UUID minecraftId = UUID.fromString(standing.minecraftUuid());
            pointsByMinecraftId.put(minecraftId, standing.points());
        }

        PLAYER_POINTS.clear();
        PLAYER_POINTS.putAll(pointsByMinecraftId);
        currentStandings = standings;

        setScore(server, "#week", WEEK_OBJECTIVE, standings.activeWeek());
        setScore(server, "#level_cap", WEEK_OBJECTIVE, standings.activeLevelCap());

        JsonElement stateEl = root.get("serverState");
        if (stateEl != null && stateEl.isJsonObject()) {
            JsonObject stateObj = stateEl.getAsJsonObject();
            if (stateObj.has("smpStarted") && stateObj.get("smpStarted").isJsonPrimitive()
                    && stateObj.get("smpStarted").getAsBoolean()) {
                setScore(server, "#smp_started", REGIONS_OBJECTIVE, 1);
            }
        }

        for (ServerPlayerEntity player : server.getPlayerManager().getPlayerList()) {
            applyPlayerPoints(server, player);
            ServerPlayNetworking.send(player, new StandingsPayload(standings.toWireJson()));
            ServerPlayNetworking.send(player, buildHubState(server));
        }

        LOGGER.info("Synced WTI championship ({}, {} standings, {} bracket matches).",
                standings.eventTitle(), standings.standings().size(), standings.matches().size());
    }

    private static void applyPlayerPoints(MinecraftServer server, ServerPlayerEntity player) {
        Integer points = PLAYER_POINTS.get(player.getUuid());
        if (points == null) return;
        String playerName = player.getGameProfile().getName();
        execute(server, "scoreboard players set " + playerName + " " + POINTS_OBJECTIVE + " " + points);
    }

    private static boolean execute(MinecraftServer server, String command) {
        try {
            server.getCommandManager().getDispatcher().execute(
                    command, server.getCommandSource().withSilent());
            return true;
        } catch (CommandSyntaxException exception) {
            LOGGER.warn("Minecraft rejected WTI command: {}", command, exception);
            return false;
        }
    }

    private static String leagueName(int week) {
        return switch (week) {
            case 2 -> "Great Ball League";
            case 3 -> "Ultra Ball League";
            case 4 -> "Master Ball League";
            default -> "Poké Ball League";
        };
    }

    private static int leagueCap(int week) {
        return switch (week) {
            case 2 -> 35;
            case 3 -> 50;
            case 4 -> 70;
            default -> 20;
        };
    }

    private static BridgeConfig loadBridgeConfig() {
        Path configPath = FabricLoader.getInstance().getConfigDir().resolve("wti-smp-hub.properties");
        if (!Files.exists(configPath)) {
            Properties template = new Properties();
            template.setProperty("standings_url", DEFAULT_STANDINGS_URL);
            template.setProperty("state_url", DEFAULT_STATE_URL);
            template.setProperty("party_url", DEFAULT_PARTY_URL);
            template.setProperty("team_sync_players", DEFAULT_TEAM_SYNC_PLAYERS);
            template.setProperty("sync_token", "");
            try {
                Files.createDirectories(configPath.getParent());
                try (var writer = Files.newBufferedWriter(configPath)) {
                    template.store(writer, "Server-only WTI Hub bridge credentials");
                }
            } catch (IOException exception) {
                LOGGER.error("Could not create {}.", configPath, exception);
                return null;
            }
            LOGGER.warn("Created {}. Set standings_url and sync_token.", configPath);
            return null;
        }

        Properties properties = new Properties();
        try (var reader = Files.newBufferedReader(configPath)) {
            properties.load(reader);
        } catch (IOException exception) {
            LOGGER.error("Could not read {}.", configPath, exception);
            return null;
        }

        String endpointValue = properties.getProperty("standings_url", DEFAULT_STANDINGS_URL).trim();
        String stateValue = properties.getProperty("state_url", "").trim();
        String partyValue = properties.getProperty("party_url", DEFAULT_PARTY_URL).trim();
        String token = properties.getProperty("sync_token", "").trim();
        if (endpointValue.isEmpty() || endpointValue.equals("http://localhost:3000/api/minecraft/standings")) {
            endpointValue = DEFAULT_STANDINGS_URL;
        }
        if (stateValue.equals("http://localhost:3000/api/minecraft/state")) {
            stateValue = DEFAULT_STATE_URL;
        }
        if (partyValue.isEmpty() || partyValue.equals("http://localhost:3000/api/minecraft/party")) {
            partyValue = DEFAULT_PARTY_URL;
        }
        if (endpointValue.isEmpty() || token.isEmpty()) {
            LOGGER.warn("Configure standings_url and sync_token in {}.", configPath);
            return null;
        }
        if (token.length() < 32 || token.length() > 512
                || token.chars().anyMatch(c -> Character.isWhitespace(c) || Character.isISOControl(c))) {
            LOGGER.error("The WTI Hub sync token must be 32-512 characters without whitespace.");
            return null;
        }

        try {
            URI endpoint = URI.create(endpointValue);
            String scheme = endpoint.getScheme();
            String host = endpoint.getHost();
            boolean isLocalHttp = "http".equalsIgnoreCase(scheme)
                    && ("localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host));
            if (host == null || (!"https".equalsIgnoreCase(scheme) && !isLocalHttp)) {
                LOGGER.error("standings_url must use https:// (or http://localhost for local dev).");
                return null;
            }

            if (stateValue.isEmpty() && endpointValue.endsWith("/standings")) {
                stateValue = endpointValue.substring(0, endpointValue.length() - "/standings".length()) + "/state";
            }
            URI stateUri = stateValue.isEmpty() ? null : URI.create(stateValue);
            if (partyValue.isEmpty() && endpointValue.endsWith("/standings")) {
                partyValue = endpointValue.substring(0, endpointValue.length() - "/standings".length()) + "/party";
            }
            URI partyUri = null;
            if (!partyValue.isEmpty()) {
                try {
                    URI candidate = URI.create(partyValue);
                    String partyScheme = candidate.getScheme();
                    String partyHost = candidate.getHost();
                    boolean partyIsLocalHttp = "http".equalsIgnoreCase(partyScheme)
                            && ("localhost".equalsIgnoreCase(partyHost) || "127.0.0.1".equals(partyHost));
                    if (partyHost == null || (!"https".equalsIgnoreCase(partyScheme) && !partyIsLocalHttp)) {
                        LOGGER.error("party_url must use https:// (or http://localhost for local dev).");
                    } else {
                        partyUri = candidate;
                    }
                } catch (IllegalArgumentException exception) {
                    LOGGER.error("party_url is not a valid URL.", exception);
                }
            }
            Set<String> teamSyncPlayers = parseTeamSyncPlayers(
                    properties.getProperty("team_sync_players", DEFAULT_TEAM_SYNC_PLAYERS));
            return new BridgeConfig(endpoint, stateUri, partyUri, token, teamSyncPlayers);
        } catch (IllegalArgumentException exception) {
            LOGGER.error("standings_url is not a valid URL.", exception);
            return null;
        }
    }

    private static Set<String> parseTeamSyncPlayers(String configuredPlayers) {
        Set<String> names = new LinkedHashSet<>();
        for (String value : configuredPlayers.split(",")) {
            String name = value.trim().toLowerCase(Locale.ROOT);
            if (!name.isEmpty()) names.add(name);
        }
        return Collections.unmodifiableSet(names);
    }

    private record CaptureAward(String advancementId, String criterion) {
    }

    private record SpeciesPool(String advancementId, String tagPrefix, Set<String> speciesIds) {
    }

    private record BridgeConfig(
            URI standingsEndpoint,
            URI stateEndpoint,
            URI partyEndpoint,
            String token,
            Set<String> teamSyncPlayers
    ) {
    }
}
