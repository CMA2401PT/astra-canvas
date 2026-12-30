import com.mojang.serialization.Lifecycle;
import java.util.*;
import net.minecraft.core.*;
import net.minecraft.core.particles.*;
import net.minecraft.core.registries.Registries;
import net.minecraft.sounds.*;
import net.minecraft.util.random.WeightedList;
import net.minecraft.world.*;
import net.minecraft.world.attribute.EnvironmentAttributeSystem;
import net.minecraft.world.clock.*;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.boss.enderdragon.EnderDragonPart;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.flag.FeatureFlagSet;
import net.minecraft.world.item.crafting.RecipeAccess;
import net.minecraft.world.level.*;
import net.minecraft.world.level.biome.Biome;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.border.WorldBorder;
import net.minecraft.world.level.chunk.ChunkSource;
import net.minecraft.world.level.dimension.BuiltinDimensionTypes;
import net.minecraft.world.level.entity.LevelEntityGetter;
import net.minecraft.world.level.gameevent.GameEvent;
import net.minecraft.world.level.material.*;
import net.minecraft.world.level.saveddata.maps.*;
import net.minecraft.world.level.storage.*;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.scores.Scoreboard;
import net.minecraft.world.ticks.LevelTickAccess;

/**
 * Offline Level context for vanilla entity constructors and codecs.
 * Has no server, player, tick loop or write operations.
 */
final class SaveLevel extends Level {
  private final Yunjin.Terrain terrain;
  private final WorldBorder border=new WorldBorder();
  private final Scoreboard board=new Scoreboard();
  private final TickRateManager rates=new TickRateManager();
  private final EnvironmentAttributeSystem attributes=EnvironmentAttributeSystem.builder().build();
  private record FixedTime(long totalTicks, float partialTick, float rate, boolean isPaused) implements ClockInstance {}
  private final ClockManager clocks=key->new FixedTime(Yunjin.SUN,0f,1f,true);

  private static PrimaryLevelData data() {
    var settings=new LevelSettings("Offline",GameType.ADVENTURE,
      new LevelSettings.DifficultySettings(Difficulty.PEACEFUL,false,false),true,Yunjin.config);
    return new PrimaryLevelData(settings,PrimaryLevelData.SpecialWorldProperty.FLAT,Lifecycle.stable());
  }
  SaveLevel(Yunjin.Terrain terrain) {
    super(data(),Level.OVERWORLD,Yunjin.registries,
        Yunjin.registries.lookupOrThrow(Registries.DIMENSION_TYPE).getOrThrow(BuiltinDimensionTypes.OVERWORLD),
        false,false,20261230L,512);
    this.terrain=terrain;
  }
  @Override public BlockState getBlockState(BlockPos p){return terrain.getBlockState(p);}
  @Override public FluidState getFluidState(BlockPos p){return terrain.getFluidState(p);}
  @Override public Holder<Biome> getUncachedNoiseBiome(int x,int y,int z) {
    var chunk=terrain.getChunkForLighting(x>>2,z>>2);
    return chunk==null?terrain.climate.empty:chunk.getSection(terrain.getSectionIndex(y<<2)).getNoiseBiome(x&3,y&3,z&3);
  }
  @Override public Holder<Biome> getBiome(BlockPos p){return getUncachedNoiseBiome(p.getX()>>2,p.getY()>>2,p.getZ()>>2);}
  @Override public net.minecraft.world.level.lighting.LevelLightEngine getLightEngine(){return terrain.light;}
  @Override public int getSeaLevel(){return 61;}
  @Override public FeatureFlagSet enabledFeatures(){return Yunjin.config.enabledFeatures();}
  @Override public WorldBorder getWorldBorder(){return border;}
  @Override public Scoreboard getScoreboard(){return board;}
  @Override public ClockManager clockManager(){return clocks;}
  @Override public TickRateManager tickRateManager(){return rates;}
  @Override public EnvironmentAttributeSystem environmentAttributes(){return attributes;}
  @Override public List<? extends Player> players(){return List.of();}
  @Override public Collection<EnderDragonPart> dragonParts(){return List.of();}
  @Override public Entity getEntity(int id){return null;}
  @Override public LevelData.RespawnData getRespawnData(){return LevelData.RespawnData.DEFAULT;}
  @Override public MapItemSavedData getMapData(MapId id){return null;}
  @Override public String gatherChunkSourceStats(){return "offline";}
  private static UnsupportedOperationException offline(){return new UnsupportedOperationException("No live level");}
  @Override protected LevelEntityGetter<Entity> getEntities(){throw offline();}
  @Override public RecipeAccess recipeAccess(){throw offline();}
  @Override public ChunkSource getChunkSource(){throw offline();}
  @Override public void setRespawnData(LevelData.RespawnData d){throw offline();}
  @Override public LevelTickAccess<Block> getBlockTicks(){throw offline();}
  @Override public LevelTickAccess<Fluid> getFluidTicks(){throw offline();}
  @Override public void sendBlockUpdated(BlockPos p,BlockState a,BlockState b,int flags){throw offline();}
  @Override public void playSeededSound(Entity e,double x,double y,double z,Holder<SoundEvent> sound,SoundSource src,float v,float pitch,long seed){throw offline();}
  @Override public void playSeededSound(Entity e,Entity target,Holder<SoundEvent> sound,SoundSource src,float v,float pitch,long seed){throw offline();}
  @Override public void explode(Entity e,DamageSource damage,ExplosionDamageCalculator calc,double x,double y,double z,float r,boolean fire,Level.ExplosionInteraction mode,ParticleOptions p1,ParticleOptions p2,WeightedList<ExplosionParticleInfo> effects,Holder<SoundEvent> sound){throw offline();}
  @Override public void destroyBlockProgress(int id,BlockPos p,int progress){throw offline();}
  @Override public void gameEvent(Holder<GameEvent> event,Vec3 pos,GameEvent.Context context){throw offline();}
  @Override public void levelEvent(Entity e,int event,BlockPos p,int data){throw offline();}
}
