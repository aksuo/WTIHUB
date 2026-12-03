package net.wti.hub.network;

import net.minecraft.network.RegistryByteBuf;
import net.minecraft.network.codec.PacketCodec;
import net.minecraft.network.packet.CustomPayload;
import net.minecraft.util.Identifier;

public record RequestHubStatePayload() implements CustomPayload {
    public static final Id<RequestHubStatePayload> ID =
            new Id<>(Identifier.of("wti_hub", "request_hub_state"));
    public static final PacketCodec<RegistryByteBuf, RequestHubStatePayload> CODEC =
            PacketCodec.unit(new RequestHubStatePayload());

    @Override
    public Id<? extends CustomPayload> getId() {
        return ID;
    }
}
