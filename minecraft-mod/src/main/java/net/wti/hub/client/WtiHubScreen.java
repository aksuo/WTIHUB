package net.wti.hub.client;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;
import net.wti.hub.StandingsData;

import java.util.Comparator;
import java.util.List;

public final class WtiHubScreen extends Screen {
    private static final int PANEL_WIDTH = 380;
    private static final int PANEL_HEIGHT = 356;
    private static final int COLOR_BG = 0xF5070911;
    private static final int COLOR_CARD = 0xFF0D111D;
    private static final int COLOR_BORDER = 0xFF2BB8FF;
    private static final int COLOR_GOLD = 0xFFFACC15;
    private static final int COLOR_GREEN = 0xFF4ADE80;
    private static final int COLOR_RED = 0xFFEF4444;
    private static final int COLOR_MUTED = 0xFF94A3B8;

    enum Page {
        STANDINGS,
        REGIONS,
        LEAGUES
    }

    private final Page page;

    WtiHubScreen(Page page) {
        super(Text.literal("Copa WTI"));
        this.page = page;
    }

    static void refreshOpenScreen() {
        MinecraftClient client = MinecraftClient.getInstance();
        if (client.currentScreen instanceof WtiHubScreen screen) {
            client.setScreen(new WtiHubScreen(screen.page));
        }
    }

    @Override
    protected void init() {
        int left = panelLeft();
        int top = panelTop();

        addDrawableChild(ButtonWidget.builder(Text.literal("Placar & Chave"), button ->
                        client.setScreen(new WtiHubScreen(Page.STANDINGS)))
                .dimensions(left + 10, top + 34, 98, 20)
                .build());

        if (WtiSmpHubClient.canUseFunctions()) {
            if (WtiSmpHubClient.isSmpStarted()) {
                addDrawableChild(ButtonWidget.builder(Text.literal("Gerações"), button ->
                                client.setScreen(new WtiHubScreen(Page.REGIONS)))
                        .dimensions(left + 112, top + 34, 72, 20)
                        .build());

                addDrawableChild(ButtonWidget.builder(Text.literal("Ligas / Cap"), button ->
                                client.setScreen(new WtiHubScreen(Page.LEAGUES)))
                        .dimensions(left + 188, top + 34, 82, 20)
                        .build());
            } else {
                addDrawableChild(ButtonWidget.builder(Text.literal("INICIAR SMP"), button -> {
                            WtiSmpHubClient.sendHubAction("START_SMP", 0, true);
                            WtiSmpHubClient.requestHubState();
                        })
                        .dimensions(left + 112, top + 34, 120, 20)
                        .build());
            }
        }

        addDrawableChild(ButtonWidget.builder(Text.literal("Fechar"), button -> close())
                .dimensions(left + PANEL_WIDTH - 68, top + 34, 58, 20)
                .build());

        if (page == Page.REGIONS && WtiSmpHubClient.canUseFunctions() && WtiSmpHubClient.isSmpStarted()) {
            addGenerationButtons(left, top);
        }
        if (page == Page.LEAGUES && WtiSmpHubClient.canUseFunctions() && WtiSmpHubClient.isSmpStarted()) {
            addLeagueButtons(left, top);
        }
        if (page == Page.STANDINGS
                && WtiSmpHubClient.canUseFunctions()
                && WtiSmpHubClient.getStandings().eventTitle().startsWith("Placar local")) {
            addLocalPointButtons(left, top);
        }
    }

    private void addGenerationButtons(int left, int top) {
        for (int index = 0; index < 9; index++) {
            final int gen = index + 1;
            final boolean isOn = WtiSmpHubClient.isGenerationEnabled(gen);
            int y = top + 84 + index * 26;
            String label = isOn ? "Desativar" : "Ativar";
            addDrawableChild(ButtonWidget.builder(Text.literal(label), button -> {
                        WtiSmpHubClient.sendHubAction("TOGGLE_GEN", gen, !isOn);
                    })
                    .dimensions(left + PANEL_WIDTH - 92, y, 78, 20)
                    .build());
        }
    }

    private void addLeagueButtons(int left, int top) {
        int[] caps = {20, 35, 50, 70};
        int currentWeek = WtiSmpHubClient.getCurrentWeek();
        for (int week = 1; week <= 4; week++) {
            final int selectedWeek = week;
            String prefix = (week == currentWeek) ? "★ " : "";
            String label = prefix + leagueName(week) + " (Cap " + caps[week - 1] + ")";
            addDrawableChild(ButtonWidget.builder(Text.literal(label), button -> {
                        WtiSmpHubClient.sendHubAction("SET_WEEK", selectedWeek, true);
                    })
                    .dimensions(left + 16, top + 114 + (week - 1) * 42, PANEL_WIDTH - 32, 26)
                    .build());
        }
    }

    private void addLocalPointButtons(int left, int top) {
        List<StandingsData.Standing> rows = WtiSmpHubClient.getStandings().standings().stream()
                .sorted(Comparator.comparingInt(StandingsData.Standing::points).reversed()
                        .thenComparing(StandingsData.Standing::username, String.CASE_INSENSITIVE_ORDER))
                .limit(6)
                .toList();
        int[] adjustments = {-5, -1, 1, 5};
        for (int index = 0; index < rows.size(); index++) {
            String playerName = rows.get(index).username();
            int y = top + 94 + index * 18;
            for (int buttonIndex = 0; buttonIndex < adjustments.length; buttonIndex++) {
                int adjustment = adjustments[buttonIndex];
                String label = (adjustment > 0 ? "+" : "") + adjustment;
                addDrawableChild(ButtonWidget.builder(Text.literal(label), button ->
                                WtiSmpHubClient.sendHubAction("ADJUST_POINTS", adjustment, false, playerName))
                        .dimensions(left + 248 + buttonIndex * 27, y, 25, 16)
                        .build());
            }
        }
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0x99000000);
        int left = panelLeft();
        int top = panelTop();
        drawPanel(context, left, top);
        drawPixelBall(context, left + 14, top + 11);
        context.drawTextWithShadow(textRenderer, Text.literal("COPA WTI"), left + 36, top + 11, COLOR_GOLD);
        context.drawTextWithShadow(textRenderer,
                Text.literal("CAP " + leagueCap(WtiSmpHubClient.getCurrentWeek())),
                left + PANEL_WIDTH - 58, top + 12, COLOR_GREEN);

        switch (page) {
            case STANDINGS -> renderStandings(context, left, top);
            case REGIONS -> renderRegions(context, left, top);
            case LEAGUES -> renderLeagues(context, left, top);
        }
        super.render(context, mouseX, mouseY, delta);
    }

    @Override
    public void renderBackground(DrawContext context, int mouseX, int mouseY, float delta) {
        // Rendered via custom panel backdrop
    }

    private void renderStandings(DrawContext context, int left, int top) {
        StandingsData snapshot = WtiSmpHubClient.getStandings();
        boolean localStandings = snapshot.eventTitle().startsWith("Placar local");
        boolean canAdjustLocalPoints = localStandings && WtiSmpHubClient.canUseFunctions();
        context.drawTextWithShadow(textRenderer, Text.literal(snapshot.eventTitle()),
                left + 14, top + 64, COLOR_GOLD);

        // Next opponent banner for logged-in player
        String myUuid = client != null && client.player != null ? client.player.getUuidAsString() : "";
        StandingsData.BracketMatch nextMatch = snapshot.matches().stream()
                .filter(m -> !"confirmed".equals(m.status())
                        && (myUuid.equals(m.playerAUuid()) || myUuid.equals(m.playerBUuid())))
                .findFirst()
                .orElse(null);

        int tableStartY = top + 82;
        if (nextMatch != null) {
            String opponent = myUuid.equals(nextMatch.playerAUuid())
                    ? nextMatch.playerBName()
                    : nextMatch.playerAName();
            context.fill(left + 12, top + 78, left + PANEL_WIDTH - 12, top + 102, 0xFF10243D);
            context.drawTextWithShadow(textRenderer,
                    Text.literal("SEU PRÓXIMO CONFRONTO: vs " + opponent),
                    left + 18, top + 86, COLOR_GREEN);
            tableStartY = top + 110;
        }

        context.drawTextWithShadow(textRenderer, Text.literal("#  TREINADOR"),
                left + 16, tableStartY, COLOR_MUTED);
        context.drawTextWithShadow(textRenderer,
                Text.literal(canAdjustLocalPoints ? "PONTOS" : "V-E-D   PTS"),
                canAdjustLocalPoints ? left + 208 : left + PANEL_WIDTH - 92, tableStartY, COLOR_MUTED);

        List<StandingsData.Standing> rows = snapshot.standings().stream()
                .sorted(Comparator.comparingInt(StandingsData.Standing::points).reversed()
                        .thenComparing(StandingsData.Standing::username, String.CASE_INSENSITIVE_ORDER))
                .toList();

        int yCursor = tableStartY + 15;
        if (rows.isEmpty()) {
            context.drawCenteredTextWithShadow(textRenderer,
                    Text.literal("Nenhum treinador conectado."),
                    left + PANEL_WIDTH / 2, yCursor + 12, COLOR_MUTED);
        } else {
            for (int index = 0; index < Math.min(rows.size(), 6); index++) {
                StandingsData.Standing row = rows.get(index);
                int y = yCursor + index * 18;
                int bg = index % 2 == 0 ? 0xAA101729 : 0x880B101D;
                context.fill(left + 12, y - 2, left + PANEL_WIDTH - 12, y + 14, bg);
                context.drawTextWithShadow(textRenderer,
                        Text.literal((index + 1) + ". " + row.displayName()),
                        left + 18, y, index == 0 ? COLOR_GOLD : 0xFFFFFFFF);
                if (!canAdjustLocalPoints) {
                    String stats = row.wins() + "-" + row.draws() + "-" + row.losses();
                    context.drawTextWithShadow(textRenderer, Text.literal(stats),
                            left + PANEL_WIDTH - 92, y, COLOR_MUTED);
                    context.drawTextWithShadow(textRenderer, Text.literal(String.valueOf(row.points())),
                            left + PANEL_WIDTH - 36, y, COLOR_GOLD);
                } else {
                    context.drawTextWithShadow(textRenderer, Text.literal(String.valueOf(row.points())),
                            left + 208, y, COLOR_GOLD);
                }
            }
            yCursor += Math.min(rows.size(), 6) * 18 + 10;
        }

        // Show active/recent bracket matches below standings
        if (!snapshot.matches().isEmpty() && yCursor < top + PANEL_HEIGHT - 44) {
            context.drawTextWithShadow(textRenderer, Text.literal("CHAVEAMENTO ATUAL:"),
                    left + 16, yCursor, COLOR_BORDER);
            yCursor += 13;
            int maxMatches = Math.min(snapshot.matches().size(), 4);
            for (int i = 0; i < maxMatches; i++) {
                StandingsData.BracketMatch m = snapshot.matches().get(i);
                if (yCursor > top + PANEL_HEIGHT - 18) break;
                String line = m.playerAName() + " x " + m.playerBName();
                String statusTag = "confirmed".equals(m.status())
                        ? (m.isDraw() ? "[Empate]" : "[" + m.winnerName() + "]")
                        : "[Aberto]";
                context.drawTextWithShadow(textRenderer, Text.literal(line),
                        left + 18, yCursor, 0xFFE2E8F0);
                context.drawTextWithShadow(textRenderer, Text.literal(statusTag),
                        left + PANEL_WIDTH - 92, yCursor,
                        "confirmed".equals(m.status()) ? COLOR_GREEN : COLOR_GOLD);
                yCursor += 14;
            }
        }

        if (localStandings) {
            int helpY = top + PANEL_HEIGHT - 35;
            context.drawTextWithShadow(textRenderer, Text.literal("PONTOS LOCAIS · admin:"),
                    left + 16, helpY, COLOR_BORDER);
            context.drawTextWithShadow(textRenderer, Text.literal(canAdjustLocalPoints
                            ? "Use −5 / −1 / +1 / +5 para atualizar a pontuação."
                            : "O admin pode ajustar os pontos pelo painel."),
                    left + 16, helpY + 12, COLOR_MUTED);
        }
    }

    private void renderRegions(DrawContext context, int left, int top) {
        context.drawTextWithShadow(textRenderer, Text.literal("GERAÇÕES LIBERADAS"),
                left + 16, top + 62, COLOR_GOLD);
        if (!WtiSmpHubClient.canUseFunctions()) {
            context.drawCenteredTextWithShadow(textRenderer,
                    Text.literal("Controles disponíveis apenas para operadores."),
                    left + PANEL_WIDTH / 2, top + 140, COLOR_MUTED);
            return;
        }
        if (!WtiSmpHubClient.isSmpStarted()) {
            context.drawCenteredTextWithShadow(textRenderer,
                    Text.literal("Inicie o SMP para liberar os controles de geração."),
                    left + PANEL_WIDTH / 2, top + 140, COLOR_MUTED);
            return;
        }

        String[] regions = {"Copa WTI", "Johto", "Hoenn", "Sinnoh", "Unova", "Kalos", "Alola", "Galar", "Paldea"};
        for (int index = 0; index < regions.length; index++) {
            int gen = index + 1;
            int y = top + 89 + index * 26;
            boolean enabled = WtiSmpHubClient.isGenerationEnabled(gen);

            context.fill(left + 14, y - 5, left + PANEL_WIDTH - 14, y + 15, COLOR_CARD);
            context.drawTextWithShadow(textRenderer,
                    Text.literal("Gen " + gen + " · " + regions[index]),
                    left + 22, y, 0xFFFFFFFF);
            context.drawTextWithShadow(textRenderer,
                    Text.literal(enabled ? "[ON]" : "[OFF]"),
                    left + PANEL_WIDTH - 134, y, enabled ? COLOR_GREEN : COLOR_RED);
        }
    }

    private void renderLeagues(DrawContext context, int left, int top) {
        int week = WtiSmpHubClient.getCurrentWeek();
        context.drawTextWithShadow(textRenderer, Text.literal("LIGAS E LEVEL CAPS"),
                left + 16, top + 64, COLOR_GOLD);
        context.drawTextWithShadow(textRenderer,
                Text.literal("Ativa: " + leagueName(week) + " (Cap " + leagueCap(week) + ")"),
                left + 16, top + 82, COLOR_GREEN);
        context.drawTextWithShadow(textRenderer,
                Text.literal("Estado e progressão salvos neste mundo."),
                left + 16, top + 96, COLOR_MUTED);
    }

    private void drawPanel(DrawContext context, int left, int top) {
        context.fill(left - 3, top - 3, left + PANEL_WIDTH + 3, top + PANEL_HEIGHT + 3, 0xFF04060B);
        context.fill(left - 2, top - 2, left + PANEL_WIDTH + 2, top + PANEL_HEIGHT + 2, COLOR_BORDER);
        context.fill(left, top, left + PANEL_WIDTH, top + PANEL_HEIGHT, COLOR_BG);
        context.fill(left + 8, top + 28, left + PANEL_WIDTH - 8, top + 29, 0xAA2BB8FF);
    }

    private void drawPixelBall(DrawContext context, int x, int y) {
        context.fill(x + 3, y, x + 11, y + 3, 0xFFEF4444);
        context.fill(x + 1, y + 3, x + 13, y + 6, 0xFFEF4444);
        context.fill(x, y + 6, x + 14, y + 8, 0xFF0B0E18);
        context.fill(x + 1, y + 8, x + 13, y + 12, 0xFFF8FAFC);
        context.fill(x + 3, y + 12, x + 11, y + 14, 0xFFF8FAFC);
        context.fill(x + 5, y + 5, x + 9, y + 9, 0xFF0B0E18);
        context.fill(x + 6, y + 6, x + 8, y + 8, COLOR_GOLD);
    }

    private int panelLeft() {
        return (width - PANEL_WIDTH) / 2;
    }

    private int panelTop() {
        return (height - PANEL_HEIGHT) / 2;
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

    @Override
    public boolean shouldPause() {
        return false;
    }
}
