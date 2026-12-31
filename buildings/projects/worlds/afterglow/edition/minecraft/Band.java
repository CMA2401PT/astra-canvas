import java.io.IOException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.BitSet;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import net.minecraft.core.BlockPos;
import net.minecraft.core.SectionPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.LightLayer;
import net.minecraft.world.level.biome.Biomes;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.EntityBlock;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.*;
import net.minecraft.world.level.chunk.status.ChunkStatus;
import net.minecraft.world.level.chunk.storage.*;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.level.lighting.LevelLightEngine;
import net.minecraft.world.level.material.FluidState;
import net.minecraft.world.level.storage.LevelStorageSource;

/** 每次只展开八排区块。内圈邻居覆盖光的十五格传播范围，
 *  外圈让原版引擎也给紧邻实体的空区块节分配天空光，防止高处的薄云在交界处漏光。
 */
final class Band implements LightChunkGetter, BlockGetter {
    static final int ROWS = 8;
    static final int HALO = 2;
    final int x0, x1, z0, z1, width;
    final ProtoChunk[] chunks;
    final PalettedContainerFactory factory;
    final LevelLightEngine light;

    private Band(Sponge map, int z, PalettedContainerFactory factory) {
        x0 = map.minChunkX - HALO;
        x1 = map.maxChunkX + HALO;
        z0 = Math.max(map.minChunkZ, z) - HALO;
        z1 = Math.min(z + ROWS - 1, map.maxChunkZ) + HALO;
        width = x1 - x0 + 1;
        this.factory = factory;
        chunks = new ProtoChunk[width * (z1 - z0 + 1)];
        for (int v = z0; v <= z1; v++) {
            for (int u = x0; u <= x1; u++) {
                var chunk = new ProtoChunk(new ChunkPos(u, v), UpgradeData.EMPTY, this, factory, null);
                chunks[(v - z0) * width + u - x0] = chunk;
                var column = map.column(u, v);
                if (column == null) continue;
                for (int i = 0; i < column.size(); i++) {
                    int pack = column.getInt(i);
                    int pos = pack & Sponge.POSITION_MASK;
                    int a = pos & 15, b = (pos >>> 8) & 15, c = (pos >>> 4) & 15;
                    var state = map.palette[pack >>> Sponge.POSITION_BITS];
                    chunk.getSection(pos >>> 12).setBlockState(a, b, c, state, false);
                    if (state.hasBlockEntity()) {
                        var point = chunk.getPos().getBlockAt(a, (pos >>> 8) + getMinY(), c);
                        var block = (EntityBlock) state.getBlock();
                        var entity = block.newBlockEntity(point, state);
                        if (entity != null) chunk.setBlockEntity(entity);
                    }
                }
            }
        }
        light = new LevelLightEngine(this, true, true);
    }

    @Override public int getHeight() { return FirstLight.HEIGHT; }
    @Override public int getMinY() { return FirstLight.MIN_Y; }
    @Override public BlockGetter getLevel() { return this; }

    @Override public ProtoChunk getChunkForLighting(int x, int z) {
        if (x < x0 || z < z0 || x > x1 || z > z1) return null;
        return chunks[(z - z0) * width + (x - x0)];
    }

    @Override public BlockEntity getBlockEntity(BlockPos pos) {
        var c = getChunkForLighting(pos.getX() >> 4, pos.getZ() >> 4);
        return c == null ? null : c.getBlockEntities().get(pos);
    }

    @Override public BlockState getBlockState(BlockPos pos) {
        var c = getChunkForLighting(pos.getX() >> 4, pos.getZ() >> 4);
        return c == null ? Blocks.AIR.defaultBlockState() : c.getBlockState(pos);
    }

    @Override public FluidState getFluidState(BlockPos pos) { return getBlockState(pos).getFluidState(); }

    private void illuminate() {
        var biome = FirstLight.registries.lookupOrThrow(Registries.BIOME).getOrThrow(Biomes.THE_VOID);
        for (var chunk : chunks) {
            Heightmap.primeHeightmaps(chunk, ChunkStatus.FINAL_HEIGHTMAPS);
            chunk.fillBiomesFromNoise((x, y, z) -> biome);
            chunk.setLightEngine(light);
            chunk.initializeLightSources();
            for (int i = 0; i < getSectionsCount(); i++) {
                if (!chunk.getSection(i).hasOnlyAir())
                    light.updateSectionStatus(SectionPos.of(chunk.getPos(), getSectionYFromSectionIndex(i)), false);
            }
        }
        for (var chunk : chunks) light.setLightEnabled(chunk.getPos(), true);
        // 高频清空传播队列，避免整片云底和海港同时等待更新。
        for (int i = 0; i < chunks.length; i++) {
            light.propagateLightSources(chunks[i].getPos());
            if ((i & 31) == 31) light.runLightUpdates();
        }
        while (light.hasLightWork()) light.runLightUpdates();
        var sky = light.getLayerListener(LightLayer.SKY);
        var lamps = light.getLayerListener(LightLayer.BLOCK);
        for (var chunk : chunks) {
            chunk.setLightCorrect(true);
            int surface = chunk.getHeight(Heightmap.Types.WORLD_SURFACE, 8, 8) + 1;
            var p = chunk.getPos().getBlockAt(8, surface, 8);
            FirstLight.require(sky.getLightValue(p) == 15, "天空光不足 " + p);
            chunk.findBlockLightSources((pos, state) -> {
                if (lamps.getLightValue(pos) < state.getLightEmission())
                    throw new IllegalStateException("光源未点亮 " + pos + " " + state);
            });
        }
    }

    private Map<Heightmap.Types, long[]> heightmaps(ProtoChunk chunk) {
        var result = new EnumMap<Heightmap.Types, long[]>(Heightmap.Types.class);
        for (var type : ChunkStatus.FINAL_HEIGHTMAPS)
            result.put(type, chunk.getOrCreateHeightmapUnprimed(type).getRawData());
        return result;
    }

    /** 原版在可建造区域上下各保留一层照明数据。实际区块节只取维度内的部分。 */
    private CompoundTag encode(ProtoChunk chunk) {
        var sections = new ArrayList<SerializableChunkData.SectionData>();
        int min = light.getMinLightSection();
        for (int y = min; y < min + light.getLightSectionCount(); y++) {
            var p = SectionPos.of(chunk.getPos(), y);
            var block = light.getLayerListener(LightLayer.BLOCK).getDataLayerData(p);
            var sky = light.getLayerListener(LightLayer.SKY).getDataLayerData(p);
            int index = getSectionIndexFromSectionY(y);
            var section = index >= 0 && index < getSectionsCount() ? chunk.getSection(index) : null;
            if (section != null || block != null || sky != null)
                sections.add(new SerializableChunkData.SectionData(y, section, block, sky));
        }
        var entities = new ArrayList<CompoundTag>();
        for (var entity : chunk.getBlockEntities().values())
            entities.add(entity.saveWithFullMetadata(FirstLight.registries));
        var structures = new CompoundTag();
        structures.put("starts", new CompoundTag());
        structures.put("References", new CompoundTag());
        return new SerializableChunkData(factory, chunk.getPos(), getMinSectionY(), FirstLight.DAWN, 0L,
                ChunkStatus.FULL, null, null, UpgradeData.EMPTY, heightmaps(chunk),
                chunk.getTicksForSerialization(FirstLight.DAWN), chunk.getPostProcessing(), true,
                sections, List.of(), entities, structures).write();
    }

    private static RegionFileStorage storage(LevelStorageSource.LevelStorageAccess access) throws IOException {
        var path = access.getDimensionPath(Level.OVERWORLD).resolve("region");
        var info = new RegionStorageInfo(access.getLevelId(), Level.OVERWORLD, "chunk");
        return new RegionFileStorage(info, path, false);
    }

    private void write(LevelStorageSource.LevelStorageAccess access) throws IOException {
        try (var region = storage(access)) {
            for (int z = z0 + HALO; z <= z1 - HALO; z++) {
                for (int x = x0 + HALO; x <= x1 - HALO; x++) {
                    var chunk = getChunkForLighting(x, z);
                    region.write(chunk.getPos(), encode(chunk));
                }
            }
            region.flush();
        }
    }

    private static final class Counts {
        int chunks, blocks, sky, lamps, entities;
    }

    /** 关闭写入通道后重新读取区域文件，以原生编解码器逐节比较方块、群系与光照。 */
    private void verify(LevelStorageSource.LevelStorageAccess access, Counts counts) throws IOException {
        try (var region = storage(access)) {
            for (int z = z0 + HALO; z <= z1 - HALO; z++) {
                for (int x = x0 + HALO; x <= x1 - HALO; x++) {
                    var chunk = getChunkForLighting(x, z);
                    var pos = chunk.getPos();
                    var root = region.read(pos);
                    FirstLight.require(root != null && root.getIntOr("DataVersion", 0) == FirstLight.VERSION,
                            "区块缺失或版本错误 " + pos);
                    var data = SerializableChunkData.parse(this, factory, root);
                    FirstLight.require(data != null && data.chunkPos().equals(pos) && data.chunkStatus() == ChunkStatus.FULL
                            && data.minSectionY() == getMinSectionY() && data.lightCorrect(), "区块不完整 " + pos);
                    FirstLight.require(data.packedTicks().blocks().isEmpty() && data.packedTicks().fluids().isEmpty(),
                            "区块含有待执行的方块更新 " + pos);
                    FirstLight.require(data.blockEntities().size() == chunk.getBlockEntities().size(), "方块实体数量不符 " + pos);
                    for (var entity : chunk.getBlockEntities().values()) {
                        FirstLight.require(data.blockEntities().contains(entity.saveWithFullMetadata(FirstLight.registries)),
                                "方块实体不符 " + entity.getBlockPos());
                        counts.entities++;
                    }
                    for (var entry : heightmaps(chunk).entrySet())
                        FirstLight.require(Arrays.equals(entry.getValue(), data.heightmaps().get(entry.getKey())), "高度图不符 " + pos);
                    var seen = new BitSet(getSectionsCount());
                    for (var section : data.sectionData()) {
                        if (section.blockLight() != null) counts.lamps++;
                        if (section.skyLight() != null) counts.sky++;
                        var p = SectionPos.of(pos, section.y());
                        for (var layer : LightLayer.values()) {
                            var got = layer == LightLayer.SKY ? section.skyLight() : section.blockLight();
                            var want = light.getLayerListener(layer).getDataLayerData(p);
                            // 全零光照可由延迟分配的空层表示，比较实际数值。
                            if (want == null ? got != null : got == null || !Arrays.equals(want.getData(), got.getData()))
                                throw new IllegalStateException("光照不符 " + p + " " + layer);
                        }
                        int i = getSectionIndexFromSectionY(section.y());
                        if (i < 0 || i >= getSectionsCount()) continue;
                        var got = section.chunkSection();
                        var want = chunk.getSection(i);
                        if (got == null || seen.get(i)) throw new IllegalStateException("区块节缺失或重复 " + p);
                        seen.set(i);
                        for (int k = 0; k < 64; k++) {
                            int u = k & 3, v = k >>> 4, w = (k >>> 2) & 3;
                            if (got.getNoiseBiome(u, v, w).value() != want.getNoiseBiome(u, v, w).value())
                                throw new IllegalStateException("群系不符 " + p);
                        }
                        if (got.hasOnlyAir() && want.hasOnlyAir()) continue;
                        for (int k = 0; k < 4096; k++) {
                            int u = k & 15, v = k >>> 8, w = (k >>> 4) & 15;
                            var state = got.getBlockState(u, v, w);
                            if (state != want.getBlockState(u, v, w))
                                throw new IllegalStateException("方块不符 " + pos.getBlockAt(u, (section.y() << 4) + v, w));
                            if (!state.isAir()) counts.blocks++;
                        }
                    }
                    FirstLight.require(seen.cardinality() == getSectionsCount(), "区块节数不符 " + pos);
                    counts.chunks++;
                }
            }
        }
    }

    static void process(Sponge grid, LevelStorageSource.LevelStorageAccess access, boolean create) throws IOException {
        var factory = PalettedContainerFactory.create(FirstLight.registries);
        var counts = new Counts();
        // 独立复查时把边界挪半条带，原来交接的区块会落在正中，能发现跨带漏光。
        int first = create ? grid.minChunkZ : grid.minChunkZ - ROWS / 2;
        for (int z = first; z <= grid.maxChunkZ; z += ROWS) {
            var band = new Band(grid, z, factory);
            band.illuminate();
            if (create) band.write(access);
            band.verify(access, counts);
            FirstLight.report("已读回 %,d / %,d 个区块，累计 %,d 格", counts.chunks, grid.columns.length, counts.blocks);
        }
        FirstLight.require(counts.blocks == grid.blocks && counts.chunks == grid.columns.length, "方块或区块总数不符");
        FirstLight.require(counts.sky > 0 && (grid.emitters == 0 || counts.lamps > 0), "未保存光照");
        FirstLight.report("天空光 %,d 节，方块光 %,d 节，方块实体 %,d 个", counts.sky, counts.lamps, counts.entities);
    }
}
