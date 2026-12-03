package net.wti.hub;

import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.gson.JsonPrimitive;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public record StandingsData(
        String eventTitle,
        int activeWeek,
        int activeLevelCap,
        List<Standing> standings,
        List<BracketMatch> matches
) {
    private static final Gson GSON = new Gson();
    private static final String NO_EVENT_TITLE = "Sem campeonato ativo";

    public StandingsData {
        standings = List.copyOf(standings);
        matches = List.copyOf(matches);
    }

    public static StandingsData empty() {
        return new StandingsData(NO_EVENT_TITLE, 1, 20, List.of(), List.of());
    }

    public static StandingsData fromApiJson(String json) {
        JsonObject root = JsonParser.parseString(json).getAsJsonObject();
        JsonElement eventElement = root.get("event");
        String title = NO_EVENT_TITLE;
        int week = 1;
        int cap = 20;

        if (eventElement != null && eventElement.isJsonObject()) {
            JsonObject event = eventElement.getAsJsonObject();
            int season = readInteger(event, "seasonNumber", 1, 1000);
            week = readInteger(event, "weekNumber", 1, 4);
            cap = readInteger(event, "levelCap", 1, 100);
            String eventName = readString(event, "title", 100);
            title = "S" + week + " (Cap " + cap + ") · " + eventName + " [T" + season + "]";
        }

        JsonElement stateElement = root.get("serverState");
        if (stateElement != null && stateElement.isJsonObject()) {
            JsonObject stateObj = stateElement.getAsJsonObject();
            if (stateObj.has("activeWeek") && stateObj.get("activeWeek").isJsonPrimitive()) {
                week = Math.max(1, Math.min(4, stateObj.get("activeWeek").getAsInt()));
            }
            if (stateObj.has("activeLevelCap") && stateObj.get("activeLevelCap").isJsonPrimitive()) {
                cap = Math.max(1, Math.min(100, stateObj.get("activeLevelCap").getAsInt()));
            }
        }

        List<Standing> standings = new ArrayList<>();
        JsonElement rowsElement = root.get("standings");
        if (rowsElement != null && rowsElement.isJsonArray()) {
            JsonArray rows = rowsElement.getAsJsonArray();
            for (JsonElement rowElement : rows) {
                if (!rowElement.isJsonObject()) continue;
                JsonObject row = rowElement.getAsJsonObject();
                String username = readString(row, "username", 40);
                String displayName = readString(row, "displayName", 40);
                String minecraftUuid = readNullableString(row, "minecraftUuid", 36);
                if (minecraftUuid != null) {
                    UUID.fromString(minecraftUuid);
                }
                standings.add(new Standing(
                        username,
                        displayName,
                        minecraftUuid,
                        readInteger(row, "points", 0, 1_000_000),
                        readInteger(row, "played", 0, 100),
                        readInteger(row, "wins", 0, 100),
                        readInteger(row, "draws", 0, 100),
                        readInteger(row, "losses", 0, 100)
                ));
            }
        }

        List<BracketMatch> matches = new ArrayList<>();
        JsonElement matchesElement = root.get("matches");
        if (matchesElement != null && matchesElement.isJsonArray()) {
            for (JsonElement mEl : matchesElement.getAsJsonArray()) {
                if (!mEl.isJsonObject()) continue;
                JsonObject m = mEl.getAsJsonObject();
                matches.add(new BracketMatch(
                        readString(m, "stage", 24),
                        readInteger(m, "roundNumber", 1, 20),
                        readInteger(m, "matchNumber", 1, 20),
                        readNullableString(m, "playerAUuid", 36),
                        readString(m, "playerAName", 40),
                        readNullableString(m, "playerBUuid", 36),
                        readString(m, "playerBName", 40),
                        readString(m, "status", 24),
                        readNullableString(m, "winnerName", 40),
                        m.has("isDraw") && m.get("isDraw").isJsonPrimitive() && m.get("isDraw").getAsBoolean()
                ));
            }
        }

        return new StandingsData(title, week, cap, standings, matches);
    }

    public static StandingsData fromWireJson(String json) {
        JsonObject root = JsonParser.parseString(json).getAsJsonObject();
        String title = readString(root, "eventTitle", 140);
        int week = readInteger(root, "activeWeek", 1, 4);
        int cap = readInteger(root, "activeLevelCap", 1, 100);

        List<Standing> standings = new ArrayList<>();
        JsonElement rowsElement = root.get("standings");
        if (rowsElement != null && rowsElement.isJsonArray()) {
            for (JsonElement rowElement : rowsElement.getAsJsonArray()) {
                if (!rowElement.isJsonObject()) continue;
                JsonObject row = rowElement.getAsJsonObject();
                standings.add(new Standing(
                        readString(row, "username", 40),
                        readString(row, "displayName", 40),
                        readNullableString(row, "minecraftUuid", 36),
                        readInteger(row, "points", 0, 1_000_000),
                        readInteger(row, "played", 0, 100),
                        readInteger(row, "wins", 0, 100),
                        readInteger(row, "draws", 0, 100),
                        readInteger(row, "losses", 0, 100)
                ));
            }
        }

        List<BracketMatch> matches = new ArrayList<>();
        JsonElement matchesElement = root.get("matches");
        if (matchesElement != null && matchesElement.isJsonArray()) {
            for (JsonElement mEl : matchesElement.getAsJsonArray()) {
                if (!mEl.isJsonObject()) continue;
                JsonObject m = mEl.getAsJsonObject();
                matches.add(new BracketMatch(
                        readString(m, "stage", 24),
                        readInteger(m, "roundNumber", 1, 20),
                        readInteger(m, "matchNumber", 1, 20),
                        readNullableString(m, "playerAUuid", 36),
                        readString(m, "playerAName", 40),
                        readNullableString(m, "playerBUuid", 36),
                        readString(m, "playerBName", 40),
                        readString(m, "status", 24),
                        readNullableString(m, "winnerName", 40),
                        m.has("isDraw") && m.get("isDraw").isJsonPrimitive() && m.get("isDraw").getAsBoolean()
                ));
            }
        }

        return new StandingsData(title, week, cap, standings, matches);
    }

    public String toWireJson() {
        JsonObject root = new JsonObject();
        root.addProperty("eventTitle", eventTitle);
        root.addProperty("activeWeek", activeWeek);
        root.addProperty("activeLevelCap", activeLevelCap);

        JsonArray rows = new JsonArray();
        for (Standing standing : standings) {
            JsonObject row = new JsonObject();
            row.addProperty("username", standing.username());
            row.addProperty("displayName", standing.displayName());
            if (standing.minecraftUuid() == null) row.add("minecraftUuid", null);
            else row.addProperty("minecraftUuid", standing.minecraftUuid());
            row.addProperty("points", standing.points());
            row.addProperty("played", standing.played());
            row.addProperty("wins", standing.wins());
            row.addProperty("draws", standing.draws());
            row.addProperty("losses", standing.losses());
            rows.add(row);
        }
        root.add("standings", rows);

        JsonArray matchRows = new JsonArray();
        for (BracketMatch m : matches) {
            JsonObject obj = new JsonObject();
            obj.addProperty("stage", m.stage());
            obj.addProperty("roundNumber", m.roundNumber());
            obj.addProperty("matchNumber", m.matchNumber());
            if (m.playerAUuid() == null) obj.add("playerAUuid", null);
            else obj.addProperty("playerAUuid", m.playerAUuid());
            obj.addProperty("playerAName", m.playerAName());
            if (m.playerBUuid() == null) obj.add("playerBUuid", null);
            else obj.addProperty("playerBUuid", m.playerBUuid());
            obj.addProperty("playerBName", m.playerBName());
            obj.addProperty("status", m.status());
            if (m.winnerName() == null) obj.add("winnerName", null);
            else obj.addProperty("winnerName", m.winnerName());
            obj.addProperty("isDraw", m.isDraw());
            matchRows.add(obj);
        }
        root.add("matches", matchRows);

        return GSON.toJson(root);
    }

    private static String readString(JsonObject object, String key, int maxLength) {
        JsonElement element = object.get(key);
        if (element == null || !element.isJsonPrimitive() || !element.getAsJsonPrimitive().isString()) {
            throw new IllegalArgumentException("Missing or invalid " + key + ".");
        }
        String value = element.getAsString().trim();
        if (value.isEmpty() || value.length() > maxLength) {
            throw new IllegalArgumentException("Invalid " + key + " length.");
        }
        return value;
    }

    private static String readNullableString(JsonObject object, String key, int maxLength) {
        JsonElement element = object.get(key);
        if (element == null || element.isJsonNull()) {
            return null;
        }
        if (!element.isJsonPrimitive() || !element.getAsJsonPrimitive().isString()) {
            throw new IllegalArgumentException("Invalid " + key + ".");
        }
        String value = element.getAsString();
        return value.length() > maxLength ? value.substring(0, maxLength) : value;
    }

    private static int readInteger(JsonObject object, String key, int min, int max) {
        JsonElement element = object.get(key);
        if (element == null || !element.isJsonPrimitive() || !element.getAsJsonPrimitive().isNumber()) {
            throw new IllegalArgumentException("Missing or invalid " + key + ".");
        }
        JsonPrimitive primitive = element.getAsJsonPrimitive();
        int value = primitive.getAsInt();
        if (value < min || value > max) {
            return Math.max(min, Math.min(max, value));
        }
        return value;
    }

    public record Standing(
            String username,
            String displayName,
            String minecraftUuid,
            int points,
            int played,
            int wins,
            int draws,
            int losses
    ) {}

    public record BracketMatch(
            String stage,
            int roundNumber,
            int matchNumber,
            String playerAUuid,
            String playerAName,
            String playerBUuid,
            String playerBName,
            String status,
            String winnerName,
            boolean isDraw
    ) {}
}
