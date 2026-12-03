package net.wti.hub.client;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.client.util.InputUtil;
import net.wti.hub.StandingsData;
import net.wti.hub.network.HubActionPayload;
import net.wti.hub.network.HubStatePayload;
import net.wti.hub.network.RequestHubStatePayload;
import net.wti.hub.network.RequestStandingsPayload;
import net.wti.hub.network.StandingsPayload;
import org.lwjgl.glfw.GLFW;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class WtiSmpHubClient implements ClientModInitializer {
    private static final Logger LOGGER = LoggerFactory.getLogger("WTI SMP Hub");
    private static volatile StandingsData standings = StandingsData.empty();
    private static volatile boolean smpStarted;
    private static volatile int currentWeek = 1;
    private static volatile int genMask = 0;
    private static KeyBinding openPanelKey;
    private static int hubStateRequestTicks;

    @Override
    public void onInitializeClient() {
        openPanelKey = KeyBindingHelper.registerKeyBinding(new KeyBinding(
                "key.wti_hub.open",
                InputUtil.Type.KEYSYM,
                GLFW.GLFW_KEY_K,
                "key.category.wti_hub.controls"
        ));

        ClientPlayNetworking.registerGlobalReceiver(StandingsPayload.ID, (payload, context) ->
                context.client().execute(() -> {
                    try {
                        standings = StandingsData.fromWireJson(payload.json());
                        WtiHubScreen.refreshOpenScreen();
                    } catch (RuntimeException exception) {
                        LOGGER.warn("Received invalid WTI standings data from the server.", exception);
                        standings = StandingsData.empty();
                    }
                }));

        ClientPlayNetworking.registerGlobalReceiver(HubStatePayload.ID, (payload, context) ->
                context.client().execute(() -> {
                    if (payload.week() < 1 || payload.week() > 4) {
                        LOGGER.warn("Received invalid WTI progression state from the server.");
                        return;
                    }
                    boolean changed = smpStarted != payload.smpStarted()
                            || currentWeek != payload.week()
                            || genMask != payload.genMask();
                    smpStarted = payload.smpStarted();
                    currentWeek = payload.week();
                    genMask = payload.genMask();
                    if (changed) {
                        WtiHubScreen.refreshOpenScreen();
                    }
                }));

        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            if (client.currentScreen instanceof WtiHubScreen) {
                if (++hubStateRequestTicks >= 40) {
                    hubStateRequestTicks = 0;
                    requestHubState();
                }
            } else {
                hubStateRequestTicks = 0;
            }

            while (openPanelKey.wasPressed()) {
                if (client.player == null || client.world == null || client.currentScreen != null) {
                    continue;
                }
                client.setScreen(new WtiHubScreen(WtiHubScreen.Page.STANDINGS));
                ClientPlayNetworking.send(new RequestStandingsPayload());
                requestHubState();
            }
        });
    }

    static StandingsData getStandings() {
        return standings;
    }

    static boolean isSmpStarted() {
        return smpStarted;
    }

    static int getCurrentWeek() {
        return currentWeek;
    }

    static boolean isGenerationEnabled(int genIndex) {
        if (genIndex < 1 || genIndex > 9) return false;
        return (genMask & (1 << (genIndex - 1))) != 0;
    }

    static void requestHubState() {
        var client = net.minecraft.client.MinecraftClient.getInstance();
        if (client.getNetworkHandler() != null) {
            ClientPlayNetworking.send(new RequestHubStatePayload());
        }
    }

    static void sendHubAction(String action, int targetValue, boolean flag) {
        sendHubAction(action, targetValue, flag, "");
    }

    static void sendHubAction(String action, int targetValue, boolean flag, String targetName) {
        var client = net.minecraft.client.MinecraftClient.getInstance();
        if (client.getNetworkHandler() != null) {
            ClientPlayNetworking.send(new HubActionPayload(action, targetValue, flag, targetName));
        }
    }

    static boolean canUseFunctions() {
        var client = net.minecraft.client.MinecraftClient.getInstance();
        return client.player != null
                && (client.player.hasPermissionLevel(2) || client.isInSingleplayer());
    }
}
