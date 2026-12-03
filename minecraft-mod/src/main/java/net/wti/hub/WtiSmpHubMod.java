package net.wti.hub;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.brigadier.exceptions.CommandSyntaxException;
import net.fabricmc.api.ModInitializer;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerTickEvents;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.fabricmc.fabric.api.networking.v1.ServerPlayConnectionEvents;
import net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.resource.ResourcePackManager;
import net.minecraft.resource.ResourcePackProfile;
import net.minecraft.scoreboard.ScoreHolder;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.network.ServerPlayerEntity;
import net.minecraft.text.Text;
import net.wti.hub.network.HubActionPayload;
import net.wti.hub.network.HubStatePayload;
import net.wti.hub.network.RequestHubStatePayload;
import net.wti.hub.network.RequestStandingsPayload;
import net.wti.hub.network.StandingsPayload;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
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

public final class WtiSmpHubMod implements ModInitializer {
    private static final Logger LOGGER = LoggerFactory.getLogger("WTI SMP Hub");
    private static final String POINTS_OBJECTIVE = "wti_points";
    private static final String REGIONS_OBJECTIVE = "wtismp_regions";
    private static final String WEEK_OBJECTIVE = "wtismp_week";
    private static final long SYNC_INTERVAL_TICKS = 400; // ~20 seconds
    private static final long HUB_STATE_REQUEST_INTERVAL_MS = 500;
    private static final AtomicBoolean PACK_RELOAD_IN_FLIGHT = new AtomicBoolean();
    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private static final AtomicBoolean SYNC_IN_FLIGHT = new AtomicBoolean();
    private static final Map<UUID, Integer> PLAYER_POINTS = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_MENU_REQUEST = new ConcurrentHashMap<>();
    private static final Map<UUID, Long> LAST_HUB_STATE_REQUEST = new ConcurrentHashMap<>();
    private static volatile StandingsData currentStandings = StandingsData.empty();
    private static BridgeConfig bridgeConfig;
    private static long ticksUntilSync;

    private static final String[] REGION_NAMES = {
            "Kanto", "Johto", "Hoenn", "Sinnoh", "Unova", "Kalos", "Alola", "Galar", "Paldea"
    };

    @Override
    public void onInitialize() {
        PayloadTypeRegistry.playC2S().register(RequestStandingsPayload.ID, RequestStandingsPayload.CODEC);
        PayloadTypeRegistry.playS2C().register(StandingsPayload.ID, StandingsPayload.CODEC);
        PayloadTypeRegistry.playC2S().register(RequestHubStatePayload.ID, RequestHubStatePayload.CODEC);
        PayloadTypeRegistry.playS2C().register(HubStatePayload.ID, HubStatePayload.CODEC);
        PayloadTypeRegistry.playC2S().register(HubActionPayload.ID, HubActionPayload.CODEC);

        ServerLifecycleEvents.SERVER_STARTED.register(server -> {
            ticksUntilSync = 0;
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
            currentStandings = StandingsData.empty();
            bridgeConfig = null;
        });

        ServerTickEvents.END_SERVER_TICK.register(server -> {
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
            ServerPlayNetworking.send(handler.player, new StandingsPayload(currentStandings.toWireJson()));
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
                    ServerPlayNetworking.send(context.player(),
                            new StandingsPayload(currentStandings.toWireJson()));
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
            if (stageOneIds.isEmpty() || gen1OffIds.isEmpty()) {
                player.sendMessage(Text.literal("§c[WTI] Faltam os datapacks Stage 1 ou Gen1-Off; o SMP não foi iniciado."), false);
                return;
            }

            Set<String> enabled = new LinkedHashSet<>(packManager.getEnabledIds());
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
            LinkedHashSet<String> prioritized = prioritizeEnabledPacks(
                    enabled,
                    combinePackIds(stageOneIds, gen1OffIds)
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
                execute(server, "title @a title {\"text\":\"WTI SMP\",\"color\":\"aqua\",\"bold\":true}");
                execute(server, "title @a subtitle {\"text\":\"Kanto · Semana 01 · Cap 20\",\"color\":\"gold\"}");
                broadcastAll(server, "§b[WTI] §aSMP iniciado! Spawns naturais travados e Semana 01 (Cap 20) ativada.");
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
            if (matchedPacks.isEmpty() || (gen == 1 && gen1OffIds.isEmpty())) {
                player.sendMessage(Text.literal("§c[WTI] Datapack da geração não encontrado; nenhum estado foi alterado."), false);
                return;
            }

            Set<String> enabled = new LinkedHashSet<>(packManager.getEnabledIds());
            if (nextState) {
                enabled.addAll(matchedPacks);
                enabled.removeAll(gen1OffIds);
            } else {
                enabled.removeAll(matchedPacks);
                enabled.addAll(gen1OffIds);
            }

            List<String> priorityIds = activeStagePackIds(packManager, enabled);
            priorityIds.addAll(gen1OffIds);
            reloadPacks(server, prioritizeEnabledPacks(enabled, priorityIds), player, () -> {
                setScore(server, "#gen" + gen, REGIONS_OBJECTIVE, nextState ? 1 : 0);
                if (gen == 1) {
                    setScore(server, "#gen1_lock", REGIONS_OBJECTIVE, nextState ? 0 : 1);
                }
                String regionLabel = REGION_NAMES[gen - 1];
                broadcastAll(server, "§b[WTI] §fGeração §e" + regionLabel + "§f: " + (nextState ? "§aATIVADA" : "§cDESATIVADA"));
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
            List<String> activeStageIds = configureStagePacks(packManager, enabled, week);
            if (activeStageIds == null) {
                player.sendMessage(Text.literal("§c[WTI] Faltam overlays de uma ou mais etapas anteriores; liga não alterada."), false);
                return;
            }

            reloadPacks(server, prioritizeEnabledPacks(enabled, activeStageIds), player, () -> {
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
        execute(server, "scoreboard objectives setdisplay list " + POINTS_OBJECTIVE);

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
                            return;
                        }
                        if (response.statusCode() != 200) {
                            LOGGER.warn("WTI Hub standings request returned HTTP {}.", response.statusCode());
                            return;
                        }
                        String body = response.body();
                        if (body.length() > 65_536) {
                            LOGGER.warn("WTI Hub standings response exceeded 64 KiB.");
                            return;
                        }

                        StandingsData parsed = StandingsData.fromApiJson(body);
                        JsonObject root = JsonParser.parseString(body).getAsJsonObject();
                        server.execute(() -> applyStandingsAndState(server, parsed, root));
                    } catch (RuntimeException exception) {
                        LOGGER.warn("WTI Hub returned invalid championship standings.", exception);
                    } finally {
                        SYNC_IN_FLIGHT.set(false);
                    }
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

    private static void applyStandingsAndState(MinecraftServer server, StandingsData standings, JsonObject root) {
        if (server.isStopping()) return;
        ensureScoreboardObjectives(server);

        execute(server, "scoreboard players reset * " + POINTS_OBJECTIVE);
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

    private static void execute(MinecraftServer server, String command) {
        try {
            server.getCommandManager().getDispatcher().execute(
                    command, server.getCommandSource().withSilent());
        } catch (CommandSyntaxException exception) {
            LOGGER.warn("Minecraft rejected WTI command: {}", command, exception);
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
            template.setProperty("standings_url", "http://localhost:3000/api/minecraft/standings");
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

        String endpointValue = properties.getProperty("standings_url", "").trim();
        String stateValue = properties.getProperty("state_url", "").trim();
        String token = properties.getProperty("sync_token", "").trim();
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
            return new BridgeConfig(endpoint, stateUri, token);
        } catch (IllegalArgumentException exception) {
            LOGGER.error("standings_url is not a valid URL.", exception);
            return null;
        }
    }

    private record BridgeConfig(URI standingsEndpoint, URI stateEndpoint, String token) {
    }
}
