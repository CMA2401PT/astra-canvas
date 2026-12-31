import com.google.gson.JsonArray;
import com.google.gson.JsonParser;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.io.PrintStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import net.minecraft.SharedConstants;
import net.minecraft.commands.Commands;
import net.minecraft.core.BlockPos;
import net.minecraft.core.HolderSet;
import net.minecraft.core.Registry;
import net.minecraft.core.RegistryAccess;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.NbtOps;
import net.minecraft.nbt.TagParser;
import net.minecraft.network.chat.ClickEvent;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.Identifier;
import net.minecraft.server.Bootstrap;
import net.minecraft.server.WorldLoader;
import net.minecraft.server.packs.repository.ServerPacksSource;
import net.minecraft.server.permissions.PermissionSet;
import net.minecraft.util.datafix.DataFixers;
import net.minecraft.world.Difficulty;
import net.minecraft.world.attribute.EnvironmentAttributes;
import net.minecraft.world.clock.*;
import net.minecraft.world.item.component.WrittenBookContent;
import net.minecraft.world.level.*;
import net.minecraft.world.level.biome.Biomes;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.dimension.*;
import net.minecraft.world.level.gamerules.*;
import net.minecraft.world.level.levelgen.*;
import net.minecraft.world.level.levelgen.flat.*;
import net.minecraft.world.level.levelgen.presets.WorldPresets;
import net.minecraft.world.level.saveddata.*;
import net.minecraft.world.level.storage.*;
import net.minecraft.world.level.validation.DirectoryValidator;
import org.joml.Vector4f;

/** 用原版 26.3 的存档接口生成离线创造世界。沿用云津的原生注册表、时钟与读回流程。 */
public final class FirstLight {
    static final int VERSION = 5023;
    static final int MIN_Y = -64;
    static final int HEIGHT = 1152;
    static final long DAWN = 72L;
    static final PrintStream out = System.out;
    static final long start = System.nanoTime();
    static RegistryAccess.Frozen registries;
    static Registry<LevelStem> seeds;
    static WorldDataConfiguration config;
    static LevelData.RespawnData spawn;

    static void report(String pattern, Object... fields) {
        var vm = Runtime.getRuntime();
        out.printf(Locale.ROOT, "[%6.1fs %4d MiB] %s%n", (System.nanoTime() - start) / 1e9,
                (vm.totalMemory() - vm.freeMemory()) >> 20, String.format(Locale.ROOT, pattern, fields));
    }

    static void require(boolean ok, String message) {
        if (!ok) throw new IllegalStateException(message);
    }

    /** 让原版加载器实际解析数据包。单条命令语法错误会让整份函数从注册表消失。 */
    static void init(Path dataPath, JsonArray stations) throws Exception {
        SharedConstants.tryDetectVersion();
        Bootstrap.bootStrap();
        require(SharedConstants.getCurrentVersion().dataVersion().version() == VERSION, "需要 Java 版 26.3");
        var packs = ServerPacksSource.createPackRepository(dataPath, new DirectoryValidator(p -> false));
        var enabled = new DataPackConfig(List.of("vanilla", "file/FirstLight"), List.of());
        var active = new WorldDataConfiguration(enabled, WorldDataConfiguration.DEFAULT.enabledFeatures());
        var load = new WorldLoader.InitConfig(new WorldLoader.PackConfig(packs, active, false, false),
                Commands.CommandSelection.INTEGRATED, PermissionSet.ALL_PERMISSIONS);
        Path functions = dataPath.resolve("FirstLight/data/firstlight/function");
        registries = WorldLoader.load(load, ctx -> {
            config = ctx.dataConfiguration();
            seeds = ctx.datapackDimensions().lookupOrThrow(Registries.LEVEL_STEM);
            return new WorldLoader.DataLoadOutput<>("local", ctx.datapackDimensions());
        }, (manager, serverResources, layers, cookie) -> {
            var library = serverResources.getFunctionLibrary();
            var names = library.getFunctions().keySet().stream()
                    .filter(k -> k.getNamespace().equals("firstlight")).map(Identifier::getPath).toList();
            try (var files = Files.walk(functions)) {
                for (Path file : files.filter(f -> f.toString().endsWith(".mcfunction")).toList()) {
                    String name = functions.relativize(file).toString().replace(".mcfunction", "");
                    require(names.contains(name), "命令解析失败 " + name);
                }
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
            for (var hook : List.of("load", "tick"))
                require(!library.getTag(Identifier.withDefaultNamespace(hook)).isEmpty(), "缺少入口 " + hook);
            report("原版已载入 %d 个函数，数据包 %s", names.size(), config.dataPacks().getEnabled());
            manager.close();
            return layers.compositeAccess();
        }, Runnable::run, Runnable::run).join();

        checkGuide(functions, stations.size());
        for (var item : stations) {
            var stop = item.getAsJsonObject();
            String id = stop.get("id").getAsString();
            var file = functions.resolve("visit/" + id + ".mcfunction");
            require(Files.readAllLines(file).contains(stop.get("warp").getAsString()), "导航坐标不一致 " + id);
        }
        var landing = stations.get(0).getAsJsonObject();
        var feet = landing.getAsJsonArray("pos");
        var pos = BlockPos.containing(feet.get(0).getAsDouble(), feet.get(1).getAsDouble(), feet.get(2).getAsDouble());
        spawn = LevelData.RespawnData.of(Level.OVERWORLD, pos,
                landing.get("yaw").getAsFloat(), landing.get("pitch").getAsFloat());
        checkDimension(registries.lookupOrThrow(Registries.DIMENSION_TYPE)
                .getValueOrThrow(BuiltinDimensionTypes.OVERWORLD));
    }

    /** 用原版书籍编解码器和字体复核页宽，并逐项核对所有目的地的可点选链接。 */
    static void checkGuide(Path functions, int destinations) throws Exception {
        var command = Files.readString(functions.resolve("book.mcfunction"));
        var raw = TagParser.parseCompoundFully(command.substring(command.indexOf('{'), command.lastIndexOf('}') + 1));
        var ops = registries.createSerializationContext(NbtOps.INSTANCE);
        var book = WrittenBookContent.CODEC.parse(ops, raw).getOrThrow();
        var pages = book.getPages(false);
        var metrics = new BookMetrics();
        var triggers = new HashSet<String>();
        int lines = 0;
        for (var page : pages) {
            var text = page.getString();
            for (String line : text.split("\\n", -1)) {
                require(metrics.vanilla.stringWidth(line) <= 114, "导览书超宽 " + line);
            }
            int height = Math.max(metrics.vanilla.splitLines(page, 114, Style.EMPTY).size(),
                    metrics.padded.splitLines(page, 114, Style.EMPTY).size());
            require(height <= 14, "导览书超出一页 " + text);
            lines = Math.max(lines, height);
            for (var part : page.getSiblings()) {
                if (part.getStyle().getClickEvent() instanceof ClickEvent.RunCommand run)
                    triggers.add(run.command());
            }
        }
        for (int i = 3; i < destinations + 3; i++)
            require(triggers.contains("/trigger dawn set " + i), "缺少导览链接 " + i);
        report("书籍《%s》共 %d 页，最长 %d 行，通往 %d 处", book.title().raw(), pages.size(), lines, destinations);
    }

    static void checkDimension(DimensionType dimension) {
        require(dimension.minY() == MIN_Y && dimension.height() == HEIGHT && dimension.logicalHeight() == HEIGHT,
                "主世界高度没有生效");
        var clouds = dimension.attributes().applyModifier(EnvironmentAttributes.CLOUD_COLOR, new Vector4f(1));
        require(clouds.w() == 0 && dimension.hasSkyLight(), "原版云层或天空光没有正确设置");
    }

    static WorldGenSettings generator() {
        var biome = registries.lookupOrThrow(Registries.BIOME).getOrThrow(Biomes.THE_VOID);
        var flat = new FlatLevelGeneratorSettings(Optional.of(HolderSet.empty()), biome, List.of());
        flat.getLayersInfo().add(new FlatLayerInfo(1, Blocks.AIR));
        flat.updateLayers();
        var dimensions = WorldPresets.createNormalWorldDimensions(registries)
                .replaceOverworldGenerator(registries, new FlatLevelSource(flat));
        return new WorldGenSettings(new WorldOptions(20270101L, false, false), dimensions);
    }

    static GameRuleMap rules() {
        var settings = GameRuleMap.of();
        for (var rule : List.of(
                GameRules.ADVANCE_TIME, GameRules.ADVANCE_WEATHER, GameRules.SPAWN_MOBS, GameRules.SPAWN_MONSTERS,
                GameRules.SPAWN_WANDERING_TRADERS, GameRules.SPAWN_PATROLS, GameRules.SPAWN_PHANTOMS,
                GameRules.SPAWN_WARDENS, GameRules.MOB_GRIEFING, GameRules.RAIDS, GameRules.PVP,
                GameRules.FALL_DAMAGE, GameRules.DROWNING_DAMAGE, GameRules.FIRE_DAMAGE, GameRules.FREEZE_DAMAGE,
                GameRules.SPREAD_VINES, GameRules.TNT_EXPLODES, GameRules.PROJECTILES_CAN_BREAK_BLOCKS,
                GameRules.SEND_COMMAND_FEEDBACK, GameRules.SHOW_ADVANCEMENT_MESSAGES)) settings.set(rule, false);
        settings.set(GameRules.KEEP_INVENTORY, true);
        settings.set(GameRules.RANDOM_TICK_SPEED, 0);
        settings.set(GameRules.RESPAWN_RADIUS, 0);
        settings.set(GameRules.FIRE_SPREAD_RADIUS_AROUND_PLAYER, 0);
        settings.set(GameRules.MAX_SNOW_ACCUMULATION_HEIGHT, 0);
        return settings;
    }

    // 服务端时钟需要运行中的游戏实例。离线时用同一个存档键和原版编解码器保存时刻。
    static final class Times extends SavedData {
        final PackedClockStates states;
        Times(PackedClockStates states) { this.states = states; }
        static final SavedDataType<Times> TYPE = new SavedDataType<>(ServerClockManager.TYPE.id(),
                () -> new Times(PackedClockStates.EMPTY),
                PackedClockStates.CODEC.xmap(Times::new, t -> t.states), ServerClockManager.TYPE.dataFixType());
    }

    static Times clocks() {
        var clock = registries.lookupOrThrow(Registries.WORLD_CLOCK).getOrThrow(WorldClocks.OVERWORLD);
        return new Times(new PackedClockStates(Map.of(clock, new ClockState(DAWN, 0, 1, true))));
    }

    static void metadata(LevelStorageSource.LevelStorageAccess access, String title) throws IOException {
        var gen = generator();
        var complete = gen.dimensions().bake(seeds);
        var settings = new LevelSettings(title, GameType.CREATIVE,
                new LevelSettings.DifficultySettings(Difficulty.PEACEFUL, false, false), true, config);
        var level = new PrimaryLevelData(settings, complete.specialWorldProperty(), complete.lifecycle());
        level.setInitialized(true);
        level.setSpawn(spawn);
        level.setGameTime(DAWN);
        var weather = new WeatherData();
        weather.setClearWeatherTime(1000000);
        var folder = access.getLevelPath(LevelResource.DATA);
        Files.createDirectories(folder);
        try (var saved = new SavedDataStorage(folder, DataFixers.getDataFixer(), registries)) {
            saved.set(WorldGenSettings.TYPE, gen);
            saved.set(GameRuleMap.TYPE, rules());
            saved.set(WeatherData.TYPE, weather);
            saved.set(Times.TYPE, clocks());
            saved.saveAndJoin();
        }
        access.saveDataTag(level);
    }

    static void readMetadata(LevelStorageSource.LevelStorageAccess access) throws IOException {
        var summary = access.fixAndGetSummary();
        require(summary.isCompatible() && !summary.requiresFileFixing() && !summary.requiresManualConversion(),
                "原版无法直接打开 " + summary.getInfo().getString());
        var tag = access.getUnfixedDataTag(false);
        var cfg = LevelStorageSource.readDataConfig(tag);
        require(cfg.dataPacks().getEnabled().contains("file/FirstLight"), "存档缺少日出数据包");
        var bundle = LevelStorageSource.getLevelDataAndDimensions(access, tag, cfg, seeds, registries);
        var fields = bundle.worldDataAndGenSettings();
        var level = fields.data();
        var gen = fields.genSettings();
        require(level.getGameType() == GameType.CREATIVE && level.getDifficulty() == Difficulty.PEACEFUL
                && level.isAllowCommands(), "游戏模式未保存");
        require(level.overworldData().getRespawnData().equals(spawn), "出生点未保存");
        require(gen.dimensions().overworld() instanceof FlatLevelSource flat
                && flat.settings().getLayers().stream().allMatch(BlockState::isAir), "并非虚空世界");
        require(!gen.options().generateStructures(), "原版结构生成仍开启");
        checkDimension(gen.dimensions().get(LevelStem.OVERWORLD).orElseThrow().type().value());
        var loaded = LevelStorageSource.readExistingSavedData(access, registries, GameRuleMap.TYPE).getOrThrow();
        require(loaded.equals(rules()), "游戏规则不一致 " + loaded);
        var weather = LevelStorageSource.readExistingSavedData(access, registries, WeatherData.TYPE).getOrThrow();
        require(!weather.isRaining() && !weather.isThundering(), "天气不符");
        LevelStorageSource.readExistingSavedData(access, registries, ServerClockManager.TYPE).getOrThrow();
        var clock = LevelStorageSource.readExistingSavedData(access, registries, Times.TYPE).getOrThrow();
        require(clock.states.equals(clocks().states), "日出时刻不符");
        report("%s，%s，实验性标记 %b，Y=%d..%d，%d 项游戏规则，日出 %d",
                summary.getLevelName(), summary.getInfo().getString(), summary.isExperimental(),
                MIN_Y, MIN_Y + HEIGHT - 1, loaded.size(), DAWN);
    }

    static void run(String mode, Path source, String name, Path work) throws Exception {
        var journey = JsonParser.parseString(Files.readString(work.resolve("journey.json"))).getAsJsonObject();
        var stations = journey.getAsJsonArray("stations");
        boolean create = mode.equals("build");
        boolean check = mode.equals("check");
        require(create || check || mode.equals("verify"), "请使用 build、check 或 verify");
        // 成品只在整张地图验证通过后出现。失败的构建留在独立工作目录，重试不会覆盖成品。
        var destination = Path.of("generated", name);
        var folder = create ? work.resolve("saves") : destination.getParent();
        var path = folder.resolve(name);
        var pack = path.resolve("datapacks");
        if (create) {
            require(!Files.exists(destination), "成品已存在，请换一个存档目录名 " + destination);
            Files.createDirectories(path);
            Files.move(work.resolve("packs"), pack);
        }
        init(check ? work.resolve("packs") : pack, stations);
        var grid = Sponge.read(source);
        grid.checkTravel(stations);
        grid.checkSight(stations, journey.getAsJsonObject("targets"));
        if (check) return;
        var title = journey.get("title").getAsString();
        var repo = LevelStorageSource.createDefault(folder);
        var directory = new LevelStorageSource.LevelDirectory(path);
        if (create) {
            try (var access = repo.createAccess(name)) {
                metadata(access, title);
            }
        }
        var list = repo.loadLevelSummaries(new LevelStorageSource.LevelCandidates(List.of(directory))).join();
        require(list.size() == 1 && list.getFirst().primaryActionActive() && list.getFirst().getLevelName().equals(title),
                "原版单人世界列表里无法打开存档");
        try (var access = repo.validateAndCreateAccess(name)) {
            readMetadata(access);
            Band.process(grid, access, create);
        }
        Files.deleteIfExists(directory.lockFile());
        if (create) {
            Files.createDirectories(destination.getParent());
            Files.move(path, destination);
        }
        report("原版读回通过 %s", destination.toAbsolutePath());
    }

    public static void main(String[] args) {
        try {
            run(args[0], Path.of(args[1]), args[2], Path.of(args[3]));
        } catch (Throwable error) {
            error.printStackTrace(out);
            System.exit(1);
        }
        System.exit(0);
    }
}
