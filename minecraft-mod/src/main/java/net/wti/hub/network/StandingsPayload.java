package net.wti.hub.network;

import net.minecraft.network.RegistryByteBuf;
import net.minecraft.network.codec.PacketCodec;
import net.minecraft.network.codec.PacketCodecs;
import net.minecraft.network.packet.CustomPayload;
import net.minecraft.util.Identifier;

public record StandingsPayload(String json) implements CustomPayload {
    public static final Id<StandingsPayload> ID =
            new Id<>(Identifier.of("wti_hub", "standings"));
    public static final PacketCodec<RegistryByteBuf, StandingsPayload> CODEC =
            PacketCodec.tuple(PacketCodecs.STRING, StandingsPayload::json, StandingsPayload::new);

    @Override
    public Id<? extends CustomPayload> getId() {
        return ID;
    }
}
