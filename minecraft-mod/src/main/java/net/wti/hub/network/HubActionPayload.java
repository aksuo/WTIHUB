package net.wti.hub.network;

import net.minecraft.network.RegistryByteBuf;
import net.minecraft.network.codec.PacketCodec;
import net.minecraft.network.codec.PacketCodecs;
import net.minecraft.network.packet.CustomPayload;
import net.minecraft.util.Identifier;

public record HubActionPayload(String action, int targetValue, boolean flag, String targetName) implements CustomPayload {
    public static final Id<HubActionPayload> ID =
            new Id<>(Identifier.of("wti_hub", "hub_action"));
    public static final PacketCodec<RegistryByteBuf, HubActionPayload> CODEC =
            PacketCodec.tuple(
                    PacketCodecs.STRING, HubActionPayload::action,
                    PacketCodecs.VAR_INT, HubActionPayload::targetValue,
                    PacketCodecs.BOOL, HubActionPayload::flag,
                    PacketCodecs.STRING, HubActionPayload::targetName,
                    HubActionPayload::new
            );

    public HubActionPayload(String action, int targetValue, boolean flag) {
        this(action, targetValue, flag, "");
    }

    @Override
    public Id<? extends CustomPayload> getId() {
        return ID;
    }
}
