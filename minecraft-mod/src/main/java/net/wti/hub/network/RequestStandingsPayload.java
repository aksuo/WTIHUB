package net.wti.hub.network;

import net.minecraft.network.RegistryByteBuf;
import net.minecraft.network.codec.PacketCodec;
import net.minecraft.network.packet.CustomPayload;
import net.minecraft.util.Identifier;

public record RequestStandingsPayload() implements CustomPayload {
    public static final Id<RequestStandingsPayload> ID =
            new Id<>(Identifier.of("wti_hub", "request_standings"));
    public static final PacketCodec<RegistryByteBuf, RequestStandingsPayload> CODEC =
            PacketCodec.unit(new RequestStandingsPayload());

    @Override
    public Id<? extends CustomPayload> getId() {
        return ID;
    }
}
