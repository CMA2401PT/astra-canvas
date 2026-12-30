import com.mojang.serialization.Lifecycle;
import java.io.*;
import java.nio.file.*;
import java.util.*;

import net.minecraft.SharedConstants;
import net.minecraft.commands.Commands;
import net.minecraft.commands.arguments.blocks.BlockStateParser;
import net.minecraft.core.*;
import net.minecraft.core.registries.*;
import net.minecraft.nbt.*;
import net.minecraft.server.Bootstrap;
import net.minecraft.server.WorldLoader;
import net.minecraft.server.packs.repository.ServerPacksSource;
import net.minecraft.server.permissions.PermissionSet;

import net.minecraft.util.datafix.DataFixers;
import net.minecraft.world.Difficulty;
import net.minecraft.world.clock.*;
import net.minecraft.world.level.*;
import net.minecraft.world.level.biome.*;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.block.state.*;
import net.minecraft.world.level.chunk.*;
import net.minecraft.world.level.chunk.status.ChunkStatus;
import net.minecraft.world.level.chunk.storage.*;
import net.minecraft.world.level.dimension.*;
import net.minecraft.world.level.gamerules.*;
import net.minecraft.world.level.levelgen.*;
import net.minecraft.world.level.levelgen.flat.*;
import net.minecraft.world.level.levelgen.presets.*;
import net.minecraft.world.level.saveddata.*;
import net.minecraft.world.level.lighting.LevelLightEngine;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.material.FluidState;
import net.minecraft.world.level.storage.*;

public final class Yunjin {
  static RegistryAccess.Frozen registries;
  static Registry<LevelStem> seeds;
  static WorldDataConfiguration config;
  static final java.io.PrintStream out=System.out;
  static void require(boolean value,String message) {
    if(!value) throw new IllegalStateException(message);
  }
  static void init() {
    SharedConstants.tryDetectVersion();
    Bootstrap.bootStrap();
    out.println("Minecraft "+SharedConstants.getCurrentVersion());
    var dataPath=Path.of("packs");
    var packs=ServerPacksSource.createPackRepository(dataPath,new net.minecraft.world.level.validation.DirectoryValidator(p->false));
    var active=new WorldDataConfiguration(new DataPackConfig(List.of("vanilla","file/Yunjin"),List.of()), WorldDataConfiguration.DEFAULT.enabledFeatures());
    var load=new WorldLoader.InitConfig(
      new WorldLoader.PackConfig(packs,active,false,false),
      Commands.CommandSelection.INTEGRATED,PermissionSet.ALL_PERMISSIONS);
    registries=WorldLoader.load(load,ctx->{
      config=ctx.dataConfiguration();
      seeds=ctx.datapackDimensions().lookupOrThrow(Registries.LEVEL_STEM);
      return new WorldLoader.DataLoadOutput<>("local",ctx.datapackDimensions());
    },(manager,serverResources,layers,cookie)->{
      var lib=serverResources.getFunctionLibrary();
      var functions=lib.getFunctions().keySet().stream().filter(k->k.getNamespace().equals("yunjin")).map(k->k.getPath()).toList();
      try(var walk=Files.walk(dataPath.resolve("Yunjin/data/yunjin/function"))){
        for(Path file:walk.filter(f->f.toString().endsWith(".mcfunction")).toList()){
          String name=dataPath.resolve("Yunjin/data/yunjin/function").relativize(file).toString().replace(".mcfunction","");
          require(functions.contains(name),"Function parse failed "+name);
        }
      }catch(IOException e){throw new UncheckedIOException(e);}
      require(!lib.getTag(net.minecraft.resources.Identifier.withDefaultNamespace("load")).isEmpty(),"Missing load tag");
      require(!lib.getTag(net.minecraft.resources.Identifier.withDefaultNamespace("tick")).isEmpty(),"Missing tick tag");
      out.println("Native datapack load OK. "+functions.size()+" functions. "+config.dataPacks().getEnabled());
      manager.close();
      return layers.compositeAccess();
    }, Runnable::run,Runnable::run).join();
    out.println("Registered "+registries.listRegistryKeys().count()+" registry keys.");
  }
  static WorldGenSettings generator() {
    var biome=registries.lookupOrThrow(Registries.BIOME).getOrThrow(Biomes.THE_VOID);
    var flat=new FlatLevelGeneratorSettings(Optional.of(HolderSet.empty()),biome,List.of());
    flat.getLayersInfo().add(new FlatLayerInfo(1,Blocks.AIR));
    flat.updateLayers();
    var dimensions=WorldPresets.createNormalWorldDimensions(registries)
      .replaceOverworldGenerator(registries,new FlatLevelSource(flat));
    return new WorldGenSettings(new WorldOptions(20270206L,false,false),dimensions);
  }
  static final long SUN=17200;
  static GameRuleMap rules() {
    var r=GameRuleMap.of();
    r.set(GameRules.ADVANCE_TIME,false);
    r.set(GameRules.ADVANCE_WEATHER,false);
    r.set(GameRules.RANDOM_TICK_SPEED,0);
    r.set(GameRules.RESPAWN_RADIUS,0);
    r.set(GameRules.FIRE_SPREAD_RADIUS_AROUND_PLAYER,0);
    r.set(GameRules.MAX_SNOW_ACCUMULATION_HEIGHT,0);
    r.set(GameRules.SPAWN_MOBS,false);
    r.set(GameRules.SPAWN_MONSTERS,false);
    r.set(GameRules.SPAWN_WANDERING_TRADERS,false);
    r.set(GameRules.SPAWN_PATROLS,false);
    r.set(GameRules.MOB_GRIEFING,false);
    r.set(GameRules.FALL_DAMAGE,false);
    r.set(GameRules.PVP,false);
    r.set(GameRules.DROWNING_DAMAGE,false);
    r.set(GameRules.FIRE_DAMAGE,false);
    r.set(GameRules.KEEP_INVENTORY,true);
    r.set(GameRules.RAIDS,false);
    return r;
  }
  static Holder<WorldClock> clock() {
    return registries.lookupOrThrow(Registries.WORLD_CLOCK).getOrThrow(WorldClocks.OVERWORLD);
  }
  // Offline build. Clock instances are only attached to a running server.
  // Write the public PackedClockStates payload using the vanilla SavedData type.
  static final class Times extends SavedData {
    final PackedClockStates states;
    Times(PackedClockStates states){this.states=states;}
    static final SavedDataType<Times> TYPE=new SavedDataType<>(ServerClockManager.TYPE.id(),
      ()->new Times(PackedClockStates.EMPTY),
      PackedClockStates.CODEC.xmap(Times::new,t->t.states),ServerClockManager.TYPE.dataFixType());
  }
  static Times clocks() {
    return new Times(new PackedClockStates(Map.of(clock(),new ClockState(SUN,0,1,false))));
  }
  static void metadata(LevelStorageSource.LevelStorageAccess access,String title,BlockPos spawn) throws IOException {
    var gen=generator();
    var complete=gen.dimensions().bake(seeds);
    var settings=new LevelSettings(title,GameType.ADVENTURE,
      new LevelSettings.DifficultySettings(Difficulty.PEACEFUL,false,false),true,config);
    var level=new PrimaryLevelData(settings,complete.specialWorldProperty(),complete.lifecycle());
    level.setInitialized(true);
    level.setSpawn(LevelData.RespawnData.of(Level.OVERWORLD,spawn,180f,-18f));
    level.setGameTime(SUN);
    var weather=new WeatherData();
    weather.setClearWeatherTime(1000000);
    var data=access.getLevelPath(LevelResource.DATA);
    Files.createDirectories(data);
    try(var saved=new SavedDataStorage(data,DataFixers.getDataFixer(),registries)) {
      saved.set(WorldGenSettings.TYPE,gen);
      saved.set(GameRuleMap.TYPE,rules());
      saved.set(WeatherData.TYPE,weather);
      saved.set(Times.TYPE,clocks());
      saved.saveAndJoin();
    }
    access.saveDataTag(level);
  }
  static void readMetadata(LevelStorageSource.LevelStorageAccess access,BlockPos spawn) throws IOException {
    var summary=access.fixAndGetSummary();
    require(summary.isCompatible()&&!summary.isExperimental()&&!summary.requiresFileFixing()&&!summary.requiresManualConversion(),"Incompatible save "+summary.getInfo().getString());
    var tag=access.getUnfixedDataTag(false);
    var cfg=LevelStorageSource.readDataConfig(tag);
    require(cfg.dataPacks().getEnabled().contains("file/Yunjin"),"Festival datapack not in save settings");
    var bundle=LevelStorageSource.getLevelDataAndDimensions(access,tag,cfg,seeds,registries);
    var fields=bundle.worldDataAndGenSettings();
    var level=fields.data();
    var g=fields.genSettings();
    require(level.getGameType()==GameType.ADVENTURE && level.getDifficulty()==Difficulty.PEACEFUL &&level.isAllowCommands(),"Unexpected game mode");
    require(level.overworldData().getRespawnData().equals(LevelData.RespawnData.of(Level.OVERWORLD,spawn,180f,-18f)),"Spawn did not survive");
    require(g.dimensions().overworld() instanceof FlatLevelSource f && f.settings().getLayers().stream().allMatch(BlockState::isAir),"Not a void world");
    require(!g.options().generateStructures(),"Structures enabled");
    var r=LevelStorageSource.readExistingSavedData(access,registries,GameRuleMap.TYPE).getOrThrow();
    require(r.equals(rules()), "Rule mismatch "+r);
    out.println("World rules verified "+r.size()+" overrides "+r);
    out.println("Difficulty "+level.getDifficulty()+", respawn radius "+r.get(GameRules.RESPAWN_RADIUS)+
        ", random ticks "+r.get(GameRules.RANDOM_TICK_SPEED)+", advance time "+r.get(GameRules.ADVANCE_TIME)+
        ", advance weather "+r.get(GameRules.ADVANCE_WEATHER)+", structures "+g.options().generateStructures());
    var weather=LevelStorageSource.readExistingSavedData(access,registries,WeatherData.TYPE).getOrThrow();
    require(!weather.isRaining()&&!weather.isThundering(),"Bad weather");
    LevelStorageSource.readExistingSavedData(access,registries,ServerClockManager.TYPE).getOrThrow();
    var c=LevelStorageSource.readExistingSavedData(access,registries,Times.TYPE).getOrThrow();
    require(c.states.equals(clocks().states),"Clock changed");
    out.println("Verified "+summary.getLevelName()+" "+summary.getInfo().getString()+" "+level.overworldData().getRespawnData()+" Sun "+SUN+" Weather clear. "+g.dimensions().levels());
  }
  // Keep the interior foliage vivid and the water blue. The surrounding generator
  // uses THE_VOID, preserving the 501-square silhouette outside the build.
  static final class Climate {
    final Registry<Biome> registry=registries.lookupOrThrow(Registries.BIOME);
    final Holder<Biome> empty=registry.getOrThrow(Biomes.THE_VOID);
    final Holder<Biome> spring=registry.getOrThrow(Biomes.CHERRY_GROVE);
    final Holder<Biome> conifer=registry.getOrThrow(Biomes.TAIGA);
    final Holder<Biome> bamboo=registry.getOrThrow(Biomes.BAMBOO_JUNGLE);
    final Map<String,Integer> totals=new TreeMap<>();
    Holder<Biome> pick(ProtoChunk c,int u,int v) {
      int x=4*u+2,z=4*v+2;
      boolean outside=Math.abs(x)>250||Math.abs(z)>250;
      var k=outside?empty:Math.abs(x)>216||z< -221?conifer:
        Math.abs(x)<65&&z<98&&z> -35?bamboo:spring;
      totals.merge(k.getRegisteredName(),1,Integer::sum);
      return k;
    }
    Holder<Biome> atHeight(Holder<Biome> b,int x,int y,int z){ return b; }
  }
  static final class Terrain implements LightChunkGetter,BlockGetter {
    final int x0,z0,nx,nz;
    int x1,z1;
    final LevelHeightAccessor height;
    final PalettedContainerFactory factory;
    final ProtoChunk[] sections;
    LevelLightEngine light;
    long occupied, emitters, fluids;
    TownNotes notes;
    final Climate climate;
    final long start=System.currentTimeMillis();
    Terrain(int x,int z,int width,int depth) throws IOException {
      var dim=registries.lookupOrThrow(Registries.DIMENSION_TYPE).getValueOrThrow(BuiltinDimensionTypes.OVERWORLD);
      this.height=LevelHeightAccessor.create(dim.minY(),dim.height());
      this.factory=PalettedContainerFactory.create(registries);
      this.climate=new Climate();
      x0=(x>>4)-1;
      x1=((x+width-1)>>4)+1;
      z0=(z>>4)-1;
      z1=((z+depth-1)>>4)+1;
      nx=x1-x0+1;
      nz=z1-z0+1;
      sections=new ProtoChunk[nx*nz];
      for(int v=z0;v<=z1;v++) for(int u=x0;u<=x1;u++) {
        var c=new ProtoChunk(new ChunkPos(u,v),UpgradeData.EMPTY,height,factory,null);
        sections[(v-z0)*nx+u-x0]=c;
      }
    }
    int count(){return (nx-2)*(nz-2);}
    void report(String message){
      var r=Runtime.getRuntime();
      out.printf(Locale.ROOT,"[%6.1fs %4dMiB] %s%n",(System.currentTimeMillis()-start)/1000.,(r.totalMemory()-r.freeMemory())>>20,message);
    }
    public int getHeight(){return height.getHeight();}
    public int getMinY(){return height.getMinY();}
    public ProtoChunk getChunkForLighting(int x,int z) {
      if(x<x0 || z<z0 || x>x1 || z>z1) return null;
      return sections[(z-z0)*nx+(x-x0)];
    }
    public BlockGetter getLevel(){return this;}
    public BlockEntity getBlockEntity(BlockPos pos){
      var chunk=getChunkForLighting(pos.getX()>>4,pos.getZ()>>4);
      return chunk==null?null:chunk.getBlockEntities().get(pos);
    }
    public BlockState getBlockState(BlockPos pos) {
      var section=getChunkForLighting(pos.getX()>>4,pos.getZ()>>4);
      return section==null ? Blocks.AIR.defaultBlockState(): section.getBlockState(pos);
    }
    public FluidState getFluidState(BlockPos pos){return getBlockState(pos).getFluidState();}
    void place(int x,int y,int z,BlockState state) {
      var c=getChunkForLighting(x>>4,z>>4);
      if(state.is(Blocks.LECTERN)) state=state.setValue(LecternBlock.HAS_BOOK,true);
      c.getSection(getSectionIndex(y)).setBlockState(x&15,y&15,z&15,state,false);
      occupied++;
      if(state.getLightEmission()>0) emitters++;
      if(!state.getFluidState().isEmpty())fluids++;
      if(state.hasBlockEntity()) {
        var position=new BlockPos(x,y,z);
        var be=((EntityBlock)state.getBlock()).newBlockEntity(position,state);
        if(be!=null)c.setBlockEntity(be);
      }
    }
    void spawnCheck(BlockPos p){
      out.println("Spawn "+p+" support "+getBlockState(p.below())+" feet "+getBlockState(p)+" head "+getBlockState(p.above()));
      require(getBlockState(p.below()).isCollisionShapeFullBlock(this,p.below()),"No full spawn platform");
      for(var q:List.of(p,p.above())) require(getBlockState(q).getCollisionShape(this,q).isEmpty() && getFluidState(q).isEmpty(),"Blocked spawn");
    }
    void prepare(BlockPos spawn,boolean illuminate) {
      // The one-chunk halo models the surrounding void for natural light at the map boundary.
      if(illuminate)light=new LevelLightEngine(this,true,true);
      for(var c:sections) {
        Heightmap.primeHeightmaps(c,ChunkStatus.FINAL_HEIGHTMAPS);
        int qx=c.getPos().x()*4,qz=c.getPos().z()*4;
        var values=new ArrayList<Holder<Biome>>(16);
        for(int j=0;j<4;j++) for(int i=0;i<4;i++) {
          values.add(climate.pick(c,qx+i,qz+j));
        }
        c.fillBiomesFromNoise((x,y,z)->climate.atHeight(values.get((x&3)+(z&3)*4),x,y,z));
        if(illuminate){
          c.setLightEngine(light);
          c.initializeLightSources();
          for(int i=0;i<c.getSections().length;i++) {
            if(!c.getSection(i).hasOnlyAir())
              light.updateSectionStatus(SectionPos.of(c.getPos(),getSectionYFromSectionIndex(i)),false);
          }
        }
      }
      report("Heightmaps ready. Festival biome quarts incl void halo "+climate.totals);
      if(!illuminate) return;
      for(var c:sections) light.setLightEnabled(c.getPos(),true);
      long updates=0;
      for(int i=0;i<sections.length;i++) {
        var c=sections[i];
        light.propagateLightSources(c.getPos());
        if ((i&255)==255) updates+=light.runLightUpdates();
        if ((i&2047)==2047) report("Lighting "+(i+1)+"/"+sections.length+" columns");
      }
      while(light.hasLightWork())updates+=light.runLightUpdates();
      for(var c:sections)c.setLightCorrect(true);
      report("Native lighting complete. "+updates+" updates. Spawn sky "+light.getLayerListener(LightLayer.SKY).getLightValue(spawn)+", block "+light.getLayerListener(LightLayer.BLOCK).getLightValue(spawn));
      int checked=0;
      for(var c:sections) {
        BlockPos surface=c.getPos().getBlockAt(8,c.getHeight(Heightmap.Types.WORLD_SURFACE,8,8)+1,8);
        require(light.getLayerListener(LightLayer.SKY).getLightValue(surface)==15,"Missing sunlight at "+surface);
        c.findBlockLightSources((p,state)->{
          if(light.getLayerListener(LightLayer.BLOCK).getLightValue(p)<state.getLightEmission())
            throw new IllegalStateException("Missing block light "+p+" "+state);
        });
        checked++;
      }
      report("Checked sky in "+checked+" chunk columns and emission at every source");
    }
    Map<Heightmap.Types,long[]> heights(ProtoChunk c) {
      var h=new EnumMap<Heightmap.Types,long[]>(Heightmap.Types.class);
      for(var type:ChunkStatus.FINAL_HEIGHTMAPS) h.put(type,c.getOrCreateHeightmapUnprimed(type).getRawData());
      return h;
    }
    CompoundTag chunkTag(ProtoChunk c) {
      var entries=new ArrayList<SerializableChunkData.SectionData>();
      int min=light.getMinLightSection();
      for(int y=min;y<min+light.getLightSectionCount();y++){
        var pos=SectionPos.of(c.getPos(),y);
        var block=light.getLayerListener(LightLayer.BLOCK).getDataLayerData(pos);
        var sky=light.getLayerListener(LightLayer.SKY).getDataLayerData(pos);
        int index=getSectionIndexFromSectionY(y);
        var s=(index>=0 && index<getSectionsCount())? c.getSection(index) : null;
        if(s!=null || block!=null || sky!=null)
          entries.add(new SerializableChunkData.SectionData(y,s,block,sky));
      }
      var entityList=new ArrayList<CompoundTag>();
      for(var be:c.getBlockEntities().values()) entityList.add(be.saveWithFullMetadata(registries));
      var structures=new CompoundTag();
      structures.put("starts",new CompoundTag());
      structures.put("References",new CompoundTag());
      var serialized=new SerializableChunkData(factory,c.getPos(),getMinSectionY(),SUN,0L,ChunkStatus.FULL,
          null,null,UpgradeData.EMPTY,heights(c),c.getTicksForSerialization(SUN),c.getPostProcessing(),true,
          entries,List.of(),entityList,structures);
      return serialized.write();
    }
    RegionFileStorage storage(LevelStorageSource.LevelStorageAccess access) throws IOException {
      var region=access.getDimensionPath(Level.OVERWORLD).resolve("region");
      var info=new RegionStorageInfo(access.getLevelId(),Level.OVERWORLD,"chunk");
      return new RegionFileStorage(info,region,false);
    }
    void write(LevelStorageSource.LevelStorageAccess access) throws IOException {
      int n=0;
      try(var region=storage(access)) {
        for(int z=z0+1;z<z1;z++)for(int x=x0+1;x<x1;x++) {
          var c=getChunkForLighting(x,z);
          var t=chunkTag(c);
          region.write(c.getPos(),t);
          n++;
          if(n%1024==0)report("Wrote "+n+"/"+count()+" chunks");
        }
        region.flush();
      }
      report("Wrote "+n+" chunks ["+(x0+1)+".."+(x1-1)+", "+(z0+1)+".."+(z1-1)+"]");
    }
    void verify(LevelStorageSource.LevelStorageAccess access) throws IOException {
      long blocks=0,biomes=0,skylights=0,blocklights=0;
      int n=0;
      try(var region=storage(access)) {
        for(int z=z0+1;z<z1;z++)for(int x=x0+1;x<x1;x++) {
          var c=getChunkForLighting(x,z);
          var pos=c.getPos();
          var t=region.read(pos);
          require(t!=null && t.getIntOr("DataVersion",0)==5023,"Missing chunk "+pos);
          var test=SerializableChunkData.parse(height,factory,t);
          require(test!=null && test.chunkPos().equals(pos)&&test.chunkStatus()==ChunkStatus.FULL&&test.minSectionY()==getMinSectionY()&&test.lightCorrect(),"Bad chunk "+pos);
          require(test.packedTicks().blocks().isEmpty() && test.packedTicks().fluids().isEmpty(),"Scheduled changes found");
          require(test.blockEntities().size()==c.getBlockEntities().size(),"Block entities at "+pos);
          for(var tag:test.blockEntities())notes.verifyBlockEntity(tag);
          for(var entry:heights(c).entrySet())require(Arrays.equals(entry.getValue(),test.heightmaps().get(entry.getKey())),"Bad heightmap "+pos);
          var checked=new BitSet(getSectionsCount());
          for(var sec:test.sectionData()) {
            if(sec.blockLight()!=null)blocklights++;
            if(sec.skyLight()!=null)skylights++;
            if(light!=null) {
              var sp=SectionPos.of(pos,sec.y());
              for(var layer:LightLayer.values()){
                var got=layer==LightLayer.SKY ? sec.skyLight(): sec.blockLight();
                var want=light.getLayerListener(layer).getDataLayerData(sp);
                // A fresh DataLayer can be an unallocated, uniform zero field.
                // Its serialized form is 2048 zero bytes. Compare values, not
                // the allocation state reported by isEmpty().
                require((want==null&&got==null)||(want!=null&&got!=null&&Arrays.equals(got.getData(),want.getData())),
                    "Light mismatch "+sp+" "+layer);
              }
            }
            int i=getSectionIndexFromSectionY(sec.y());
            if(i<0||i>=getSectionsCount())continue;
            var actual=sec.chunkSection();
            var expected=c.getSection(i);
            require(actual!=null&&!checked.get(i),"Invalid or duplicate section "+pos);
            checked.set(i);
            for(int j=0;j<64;j++) {
              int u=j&3,v=j>>4,w=(j>>2)&3;
              if(actual.getNoiseBiome(u,v,w).value()!=expected.getNoiseBiome(u,v,w).value())
                throw new IllegalStateException("Biome mismatch at "+pos);
              biomes++;
            }
            if(actual.hasOnlyAir()&&expected.hasOnlyAir())continue;
            for(int j=0;j<4096;j++) {
              int u=j&15,v=j>>8,w=(j>>4)&15;
              var state=actual.getBlockState(u,v,w);
              if(state!=expected.getBlockState(u,v,w))throw new IllegalStateException("Block mismatch "+pos.getBlockAt(u,(sec.y()<<4)+v,w));
              if(!state.isAir())blocks++;
            }
          }
          require(checked.cardinality()==getSectionsCount(),"Not all sections read: "+checked+" at "+pos);
          n++;
          if(n%1024==0) report("Verified "+n+"/"+count()+" chunks");
        }
      }
      notes.finish();
      require(blocks==occupied,"Block total mismatch: "+blocks+" != "+occupied);
      require(n==count(),"Chunk total mismatch");
      require(skylights>0 && (emitters==0||blocklights>0),"Missing lighting in world");
      report("Native readback OK. "+n+" full chunks, "+blocks+" occupied blocks, "+biomes+" biome cells, "+skylights+" sky and "+blocklights+" block-light sections.");
    }
  }

  static Terrain decode(Path source) throws Exception {
    var s=NbtIo.readCompressed(source,NbtAccounter.unlimitedHeap()).getCompound("Schematic").orElseThrow();
    require(s.getIntOr("Version",0)==3&&s.getIntOr("DataVersion",0)==5023,"AstraCanvas Sponge v3 / Java 26.3 required");
    int width=s.getShort("Width").orElseThrow()&0xffff;
    int height=s.getShort("Height").orElseThrow()&0xffff;
    int depth=s.getShort("Length").orElseThrow()&0xffff;
    int[] min=s.getCompound("Metadata").orElseThrow().getCompound("AstraCanvas").orElseThrow().getIntArray("Min").orElseThrow();
    require(min.length==3 && (long)width*height*depth<=Integer.MAX_VALUE,"Invalid geometry");
    out.printf(Locale.ROOT,"Schematic %d x %d x %d at %s%n",width,height,depth,Arrays.toString(min));
    var b=s.getCompound("Blocks").orElseThrow();
    var palette=b.getCompound("Palette").orElseThrow();
    var blocks=registries.lookupOrThrow(Registries.BLOCK);
    var table=new BlockState[palette.size()];
    for(var key:palette.keySet()){
      int id=palette.getInt(key).orElseThrow();
      require(table[id]==null,"Duplicate state "+id);
      table[id]=BlockStateParser.parseForBlock(blocks,key,false).blockState();
    }
    require(table[0].isAir(),"State zero must be air");
    byte[] raw=b.getByteArray("Data").orElseThrow();
    var world=new Terrain(min[0],min[2],width,depth);
    require(world.isInsideBuildHeight(min[1])&&world.isInsideBuildHeight(min[1]+height-1),"Height outside overworld");
    int p=0;
    for(int y=min[1];y<min[1]+height;y++)for(int z=min[2];z<min[2]+depth;z++)for(int x=min[0];x<min[0]+width;x++){
      int first=raw[p++]&255;
      if(first==0)continue;
      int id=first&127,bits=7;
      while((first&128)!=0) {
        if(bits>28)throw new IOException("Invalid varint in "+source);
        first=raw[p++]&255;
        id|=(first&127)<<bits;
        bits+=7;
      }
      world.place(x,y,z,table[id]);
    }
    require(p==raw.length,"Unexpected trailing byte data");
    world.report("Decoded "+world.occupied+" blocks, "+table.length+" states, "+world.emitters+" light sources, "+world.fluids+" fluids");
    return world;
  }

  public static void main(String[] args) {
    try { run(args); } catch (Throwable error) { error.printStackTrace(out); System.exit(1); }
    System.exit(0);
  }
  static void run(String[] args) throws Exception {
    require(args.length>=2,"check|build|verify file.schem [world directory name]");
    init();
    if(args[0].equals("book")) { LanternBook.export(); return; }
    var world=decode(Path.of(args[1]));
    var spawn=new BlockPos(0,65,58);
    world.spawnCheck(spawn);
    if("audit".equals(args[0])) {
      Diagnostics.inspect(world);
      return;
    }
    world.notes=new TownNotes(world);
    world.prepare(spawn,true);
    if("check".equals(args[0])) {
      Diagnostics.inspect(world);
      return;
    }
    var folder=Path.of("generated");
    var name=args[2];
    var title="花火云津 · 2027 丁未灯会";
    require(name.matches("[A-Za-z0-9_-]+"),"Bad directory name");
    var path=folder.resolve(name);
    boolean create="build".equals(args[0]);
    require(create||args[0].equals("verify"),"build or verify");
    require(create!=Files.exists(path),"Build requires a fresh folder. Verify requires a previous build.");
    var repo=LevelStorageSource.createDefault(folder);
    if(create)try(var access=repo.createAccess(name)){
      var from=Path.of("packs/Yunjin");
      var dest=path.resolve("datapacks/Yunjin");
      try(var stream=Files.walk(from)) {
        for(Path p:stream.toList()){
          var target=dest.resolve(from.relativize(p));
          if(Files.isDirectory(p))Files.createDirectories(target);
          else Files.copy(p,target);
        }
      }
      metadata(access,title,spawn);
      world.write(access);
    }
    var levelDirectory=new LevelStorageSource.LevelDirectory(path);
    var summaries=repo.loadLevelSummaries(new LevelStorageSource.LevelCandidates(List.of(levelDirectory))).join();
    require(summaries.size()==1&&summaries.getFirst().primaryActionActive()&&summaries.getFirst().getLevelName().equals(title),"Cannot open game save");
    try(var access=repo.validateAndCreateAccess(name)) {
      readMetadata(access,spawn);
      world.verify(access);
    }
    Files.deleteIfExists(levelDirectory.lockFile());
    out.println("Verified "+path.toAbsolutePath());
  }
}
