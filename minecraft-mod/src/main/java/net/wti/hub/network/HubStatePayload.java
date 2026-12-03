package net.wti.hub.network;

import net.minecraft.network.RegistryByteBuf;
import net.minecraft.network.codec.PacketCodec;
import net.minecraft.network.codec.PacketCodecs;
import net.minecraft.network.packet.CustomPayload;
import net.minecraft.util.Identifier;

public record HubStatePayload(boolean smpStarted, int week, int genMask) implements CustomPayload {
    public static final Id<HubStatePayload> ID =
            new Id<>(Identifier.of("wti_hub", "hub_state"));
    public static final PacketCodec<RegistryByteBuf, HubStatePayload> CODEC =
            PacketCodec.tuple(
                    PacketCodecs.BOOL, HubStatePayload::smpStarted,
                    PacketCodecs.VAR_INT, HubStatePayload::week,
                    PacketCodecs.VAR_INT, HubStatePayload::genMask,
                    HubStatePayload::new
            );

    public boolean isGenerationEnabled(int genIndex) {
        if (genIndex < 1 || genIndex > 9) {
            return false;
        }
        return (genMask & (1 << (genIndex - 1))) != 0;
    }

    @Override
    public Id<? extends CustomPayload> getId() {
        return ID;
    }
}
