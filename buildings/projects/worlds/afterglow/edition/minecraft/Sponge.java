import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import it.unimi.dsi.fastutil.ints.IntArrayList;
import java.io.DataInputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.zip.GZIPInputStream;
import net.minecraft.commands.arguments.blocks.BlockStateParser;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.NbtAccounter;
import net.minecraft.nbt.Tag;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.ClipContext;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.material.FluidState;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.HitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.phys.shapes.CollisionContext;

/** 读取 AstraCanvas 的 Sponge v3 文件，只保存非空气格，按区块分栏。
 *  每个整数的低十九位记录区块内的 Y、Z、X，余下十三位是调色板下标。
 */
final class Sponge implements BlockGetter {
    static final int POSITION_BITS = 19;
    static final int POSITION_MASK = (1 << POSITION_BITS) - 1;
    final int minChunkX, minChunkZ, maxChunkX, maxChunkZ;
    final BlockState[] palette;
    final IntArrayList[] columns;
    int blocks, emitters;

    private Sponge(int[] origin, int width, int height, int depth, BlockState[] palette) {
        this.palette = palette;
        minChunkX = origin[0] >> 4;
        minChunkZ = origin[2] >> 4;
        maxChunkX = (origin[0] + width - 1) >> 4;
        maxChunkZ = (origin[2] + depth - 1) >> 4;
        FirstLight.require(isInsideBuildHeight(origin[1]) && isInsideBuildHeight(origin[1] + height - 1),
                "图纸超出了维度的高度");
        columns = new IntArrayList[(maxChunkX - minChunkX + 1) * (maxChunkZ - minChunkZ + 1)];
        Arrays.setAll(columns, i -> new IntArrayList());
    }

    IntArrayList column(int cx, int cz) {
        if (cx < minChunkX || cx > maxChunkX || cz < minChunkZ || cz > maxChunkZ) return null;
        return columns[(cz - minChunkZ) * (maxChunkX - minChunkX + 1) + cx - minChunkX];
    }

    private static void tag(DataInputStream input, int type, String key) throws IOException {
        if (input.readUnsignedByte() != type || !input.readUTF().equals(key))
            throw new IOException("需要 AstraCanvas 导出的 Sponge v3 格式，找不到 " + key);
    }

    static Sponge read(Path source) throws Exception {
        try (var input = new DataInputStream(new GZIPInputStream(Files.newInputStream(source), 65536))) {
            tag(input, Tag.TAG_COMPOUND, "");
            tag(input, Tag.TAG_COMPOUND, "Schematic");
            tag(input, Tag.TAG_INT, "Version");
            FirstLight.require(input.readInt() == 3, "需要 Sponge v3");
            tag(input, Tag.TAG_INT, "DataVersion");
            FirstLight.require(input.readInt() == FirstLight.VERSION, "图纸的 Java 版本不匹配");
            tag(input, Tag.TAG_SHORT, "Width");
            int width = input.readUnsignedShort();
            tag(input, Tag.TAG_SHORT, "Height");
            int height = input.readUnsignedShort();
            tag(input, Tag.TAG_SHORT, "Length");
            int depth = input.readUnsignedShort();
            tag(input, Tag.TAG_INT_ARRAY, "Offset");
            input.skipNBytes(input.readInt() * 4L);
            tag(input, Tag.TAG_COMPOUND, "Metadata");
            var metadata = CompoundTag.TYPE.load(input, NbtAccounter.unlimitedHeap());
            var origin = metadata.getCompound("AstraCanvas").orElseThrow().getIntArray("Min").orElseThrow();
            tag(input, Tag.TAG_COMPOUND, "Blocks");
            tag(input, Tag.TAG_COMPOUND, "Palette");
            var entries = CompoundTag.TYPE.load(input, NbtAccounter.unlimitedHeap());
            var registry = FirstLight.registries.lookupOrThrow(Registries.BLOCK);
            var palette = new BlockState[entries.size()];
            FirstLight.require(palette.length <= (1 << (32 - POSITION_BITS)), "调色板超过十三位");
            for (var state : entries.keySet()) {
                int id = entries.getInt(state).orElseThrow();
                palette[id] = BlockStateParser.parseForBlock(registry, state, false).blockState();
            }
            FirstLight.require(palette[0].isAir(), "空气必须排在第零位");
            tag(input, Tag.TAG_BYTE_ARRAY, "Data");
            var grid = new Sponge(origin, width, height, depth, palette);
            grid.readCells(input, width, height, depth, origin);
            for (int i = 0; i < 3; i++) FirstLight.require(input.readUnsignedByte() == Tag.TAG_END, "图纸未结束");
            FirstLight.require(input.read() == -1, "图纸末尾存在未读数据");
            FirstLight.report("读取 %d × %d × %d 格，原点 %s，%,d 个方块，%,d 个光源，%d 种状态",
                    width, height, depth, Arrays.toString(origin), grid.blocks, grid.emitters, palette.length);
            return grid;
        }
    }

    /** 单个可变长整数可能跨过两次读取的边界，余数和位移都要保留。 */
    private void readCells(DataInputStream input, int width, int height, int depth, int[] origin) throws IOException {
        int remaining = input.readInt();
        int index = 0, state = 0, shift = 0;
        var bytes = new byte[256 * 1024];
        while (remaining > 0) {
            int size = Math.min(remaining, bytes.length);
            input.readFully(bytes, 0, size);
            remaining -= size;
            for (int i = 0; i < size; i++) {
                int b = bytes[i] & 255;
                if (b == 0 && shift == 0) {
                    index++;
                    continue;
                }
                state |= (b & 127) << shift;
                if (b >= 128) {
                    shift += 7;
                    continue;
                }
                int quotient = index / width;
                int x = origin[0] + index % width;
                int z = origin[2] + quotient % depth;
                int y = origin[1] + quotient / depth;
                int position = ((y - getMinY()) << 8) | ((z & 15) << 4) | (x & 15);
                column(x >> 4, z >> 4).add((state << POSITION_BITS) | position);
                if (palette[state].getLightEmission() > 0) emitters++;
                blocks++;
                index++;
                state = shift = 0;
            }
        }
        FirstLight.require(shift == 0 && index == (long) width * height * depth, "格数与包围盒不符");
    }

    @Override public int getHeight() { return FirstLight.HEIGHT; }
    @Override public int getMinY() { return FirstLight.MIN_Y; }
    @Override public BlockEntity getBlockEntity(BlockPos pos) { return null; }
    @Override public FluidState getFluidState(BlockPos pos) { return getBlockState(pos).getFluidState(); }

    /** 图纸的原顺序就是区块内的 YZX 顺序，可以直接二分查找来验证导航落脚处。 */
    @Override public BlockState getBlockState(BlockPos p) {
        int x = p.getX(), z = p.getZ();
        var cells = column(x >> 4, z >> 4);
        if (cells == null) return Blocks.AIR.defaultBlockState();
        int target = ((p.getY() - getMinY()) << 8) | ((z & 15) << 4) | (x & 15);
        int lo = 0, hi = cells.size();
        while (lo < hi) {
            int i = (lo + hi) >>> 1;
            int value = cells.getInt(i);
            int offset = value & POSITION_MASK;
            if (offset < target) lo = i + 1;
            else if (offset > target) hi = i;
            else return palette[value >>> POSITION_BITS];
        }
        return Blocks.AIR.defaultBlockState();
    }

    private static Vec3 vector(JsonArray a) {
        return new Vec3(a.get(0).getAsDouble(), a.get(1).getAsDouble(), a.get(2).getAsDouble());
    }

    /** 沿原版视线穿过透明舷窗。交点必须落在日轮表面，才算真正通过测试。 */
    private BlockPos sunlight(String name, Vec3 eye, Vec3 center, double radius) {
        var hit = clip(new ClipContext(eye, center, ClipContext.Block.VISUAL, ClipContext.Fluid.NONE,
                CollisionContext.empty()));
        var point = hit.getBlockPos();
        FirstLight.require(hit.getType() == HitResult.Type.BLOCK && hit.getLocation().distanceTo(center) <= radius + 1,
                name + " 的日光被挡在 " + point + " " + getBlockState(point));
        return point.immutable();
    }

    void checkSight(JsonArray stops, JsonObject targets) {
        var eyes = new HashMap<String, Vec3>();
        for (var entry : stops) {
            var stop = entry.getAsJsonObject();
            eyes.put(stop.get("id").getAsString(), vector(stop.getAsJsonArray("pos")).add(0, 1.62, 0));
        }
        var sun = vector(targets.getAsJsonArray("sun"));
        var globe = vector(targets.getAsJsonArray("artificial"));
        var rays = new HashMap<String, BlockPos>();
        for (var name : List.of("skylight", "twin", "through", "above", "faster", "mate", "dawn", "traveler", "left", "right")) {
            rays.put(name, sunlight(name, eyes.get(name), sun, 26));
        }
        var gold = sunlight("金钉", eyes.get("skylight"), globe, 14.7);
        var blue = sunlight("蓝钉", eyes.get("twin"), globe, 14.7);
        FirstLight.require(gold.distManhattan(blue) == 1 && rays.get("skylight").equals(rays.get("twin")),
                "两枚地钉的日面视差改变");
        FirstLight.report("%d 道光线到达日面。馆内相差一格，两人望见同一格 %s", rays.size(), rays.get("skylight"));
    }

    /** 按玩家站立时的实体宽高核验地面机位，台阶和栏杆用原版碰撞箱判断。 */
    void checkTravel(JsonArray stops) {
        int land = 0, air = 0;
        for (var entry : stops) {
            var station = entry.getAsJsonObject();
            var coords = station.getAsJsonArray("pos");
            double x = coords.get(0).getAsDouble(), y = coords.get(1).getAsDouble(), z = coords.get(2).getAsDouble();
            String name = station.get("label").getAsString();
            var eye = BlockPos.containing(x, y + 1.62, z);
            FirstLight.require(isInsideBuildHeight(eye), "眼睛超出维度边界 " + name);
            if (station.get("air").getAsBoolean()) {
                FirstLight.require(!getBlockState(eye).isSolidRender(), "旁观机位在实体内 " + name + " " + eye);
                air++;
                continue;
            }
            var body = new AABB(x - .3, y, z - .3, x + .3, y + 1.8, z + .3);
            boolean supported = false;
            for (var p : BlockPos.betweenClosed(BlockPos.containing(x - .3, y - 1.5, z - .3),
                                               BlockPos.containing(x + .3, y + 1.8, z + .3))) {
                var state = getBlockState(p);
                for (var box : state.getCollisionShape(this, p).toAabbs()) {
                    var world = box.move(p.getX(), p.getY(), p.getZ());
                    FirstLight.require(!world.intersects(body), name + " 落脚处被挡住 " + p + " " + state);
                    if (world.intersects(body.move(0, -0.001, 0))) supported = true;
                }
            }
            FirstLight.require(supported, "落脚处没有支撑 " + name + " " + coords);
            land++;
        }
        var spawn = FirstLight.spawn.pos();
        FirstLight.require(getBlockState(spawn.below()).isCollisionShapeFullBlock(this, spawn.below()),
                "出生点正下方应放一整块地面 " + spawn);
        FirstLight.report("通过 %d 处落脚测试、%d 处旁观机位测试。出生点 %s", land, air, spawn);
    }
}
