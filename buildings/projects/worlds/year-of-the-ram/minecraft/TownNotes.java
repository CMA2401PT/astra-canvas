import java.io.*;
import java.nio.file.*;
import java.util.*;
import com.google.gson.*;
import net.minecraft.core.*;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.*;
import net.minecraft.nbt.*;
import net.minecraft.util.ProblemReporter;
import net.minecraft.world.item.*;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.block.entity.*;
import net.minecraft.world.level.storage.TagValueInput;

final class TownNotes {
  record Marker(int x,int y,int z,String face,List<String> lines){}
  record Inputs(List<Marker> markers,List<int[]> course,List<int[]> answers, int[] entrance){}
  final Yunjin.Terrain terrain;
  final Map<BlockPos,CompoundTag> expected=new LinkedHashMap<>();
  final HashSet<BlockPos> seen=new HashSet<>();
  final BookMetrics metrics;
  final SaveLevel view;
  int signs,desks,presents;
  void check(boolean ok,String s){Yunjin.require(ok,s);}
  TownNotes(Yunjin.Terrain terrain) throws IOException {
    this.terrain=terrain;
    metrics=new BookMetrics();
    view=new SaveLevel(terrain);
    Inputs inputs;
    try(var src=Files.newBufferedReader(Path.of("inputs/landmarks.json"))){
      inputs=new Gson().fromJson(src,Inputs.class);
    }
    for(var marker:inputs.markers) write(marker);
    for(var step:inputs.course)terrain.spawnCheck(new BlockPos(step[0],step[1]+1,step[2]));
    for(var p:inputs.answers){
      var s=terrain.getBlockState(new BlockPos(p[0],p[1],p[2]));
      check(s.getBlock() instanceof BasePressurePlateBlock,"Missing answer plate "+Arrays.toString(p));
    }
    for(var c:terrain.sections)for(var be:c.getBlockEntities().values()){
      if(be instanceof LecternBlockEntity l) {
        var p=l.getBlockPos();
        check(l.getBlockState().getValue(LecternBlock.HAS_BOOK),"Missing book property "+p);
        var main=p.getZ()==56;
        var high=p.getZ()==192;
        var book=new LanternBook();
        String title=LanternBook.TITLE;
        if(high){
          title="南岸 · 看花火";
          book.deck();
        }else if(!main){
          title="南浦 · 画舫记";
          book.ship();
        }
        book.guide();
        var item=book.item(title);
        l.setBook(item);
        check(l.hasBook()&&l.getPage()==0,"Book did not bind at "+p);
        remember(l);desks++;
      }else if(be instanceof SignBlockEntity s) {
        check(expected.containsKey(s.getBlockPos()),"Unexpected sign "+s.getBlockPos());
      }
    }
    // Seven shops. Each table has one themed, finite display of gifts.
    store(-25,65,178,s(Items.HONEY_BOTTLE,4,"岁寒桂蜜"),s(Items.COOKIE,16,"桂花酥"),s(Items.PUMPKIN_PIE,8,"团圆饼"));
    store(26,65,173,s(Items.APPLE,16,"平安果"),s(Items.GOLDEN_APPLE,2,"大吉金果"),s(Items.SWEET_BERRIES,16,"一串红"));
    store(-26,65,132,s(Items.IRON_INGOT,24,"百炼银"),s(Items.DIAMOND,5,"碧玉"),s(Items.STICK,16,"桃木"));
    store(27,65,129,s(Items.LANTERN,10,"元夕花灯"),s(Items.FIREWORK_STAR,2,"花火余烬"),s(lookup("red_candle"),18,"岁烛"));
    store(-63,65,131,s(Items.BOOK,9,"待题诗册"),s(Items.LAPIS_LAZULI,24,"青金石"),s(Items.EXPERIENCE_BOTTLE,32,"文昌墨"));
    store(62,65,180,s(lookup("white_banner"),6,"缣帛"),s(lookup("red_dye"),16,"丹砂色"),s(lookup("yellow_dye"),16,"明黄色"));
    store(53,65,129,s(Items.MUSIC_DISC_CHIRP,1,"新市 · 春鸣"),s(Items.MUSIC_DISC_CREATOR,1,"新曲 · 岁朝"),s(Items.MUSIC_DISC_CAT,1,"新声 · 花灯"));
    store(157,65,180,s(Items.PINK_PETALS,8,"落梅"),s(Items.CHERRY_SAPLING,3,"一枝春"),s(Items.PAPER,6,"花笺"));
    store(159,65,180,s(Items.HONEY_BOTTLE,2,"梅花饮"),s(Items.COOKIE,12,"松仁饼"),s(Items.CAKE,1,"蒸春糕"));
    store(161,65,180,s(Items.BREAD,6,"酥皮点心"),s(Items.GLOW_BERRIES,16,"夜明珠"),s(Items.SUGAR,6,"杏花糖"));
    store(172,65,173,s(Items.FLINT,12,"棋子 · 墨"),s(Items.QUARTZ,12,"棋子 · 雪"),s(Items.AMETHYST_SHARD,1,"玲珑子"));
    store(-164,65,203,s(Items.MAP,3,"江行图"),s(Items.SPYGLASS,1,"听潮远镜"),s(Items.PAPER,12,"拓印纸"));
    store(-172,71,203,s(Items.AMETHYST_SHARD,6,"余音"),s(Items.SPYGLASS,1,"望春镜"),s(Items.COOKIE,12,"芝麻酥"));
    for(int z:new int[]{204,208})store(-140,65,z,s(Items.COOKED_COD,8,"年年有余"),s(Items.COOKED_CHICKEN,8,"大吉大利"),s(Items.PUMPKIN_PIE,8,"花好月圆"));
    check(desks==5&&presents==15&&signs==inputs.markers.size(),"Guide count mismatch");
    terrain.report("Populated "+signs+" signs, "+desks+" lecterns, "+presents+" gift barrels.");
  }

  void write(Marker m){
    var p=new BlockPos(m.x,m.y,m.z);
    var s=terrain.getBlockEntity(p);
    check(s instanceof SignBlockEntity,"No sign at "+p);
    var sign=(SignBlockEntity)s;
    var face=sign.getBlockState().getValue(WallSignBlock.FACING);
    check(face.getName().equals(m.face)&&sign.getBlockState().canSurvive(view,p),"Sign support/direction "+p);
    var lines=new ArrayList<Component>();
    for(String text:m.lines){
      check(metrics.vanilla.stringWidth(text)<=sign.getMaxTextLineWidth(),"Sign too wide "+p+" "+text);
      lines.add(Component.literal(text));
    }
    check(lines.size()==4,"Sign needs 4 lines at "+p);
    var color=m.z==12?(m.x== -100?DyeColor.RED:m.x== -98?DyeColor.LIGHT_BLUE:DyeColor.YELLOW):DyeColor.YELLOW;
    var front=new SignText(lines,lines,color,true);
    var data=sign.saveCustomOnly(Yunjin.registries);
    data.put("front_text",SignText.CODEC.encodeStart(Yunjin.registries.createSerializationContext(NbtOps.INSTANCE),front).getOrThrow());
    data.putBoolean("is_waxed",true);
    sign.loadCustomOnly(TagValueInput.create(ProblemReporter.DISCARDING,Yunjin.registries,data));
    check(sign.isWaxed()&&sign.getText(SignTextSlot.FRONT).getMessages(false).equals(lines),"Sign text mismatch "+p);
    signs++;remember(sign);
  }
  Item lookup(String name) {
    var id=net.minecraft.resources.Identifier.withDefaultNamespace(name);
    return net.minecraft.core.registries.BuiltInRegistries.ITEM.getOptional(id).orElseThrow();
  }
  ItemStack s(Item type,int q,String label) {
    var a=new ItemStack(type,q);
    a.set(DataComponents.CUSTOM_NAME,Component.literal(label).withStyle(st->st.withItalic(false).withColor(0xFFD38C)));
    return a;
  }
  void store(int x,int y,int z,ItemStack... offers) {
    var p=new BlockPos(x,y,z);
    var entity=terrain.getBlockEntity(p);
    check(entity instanceof BarrelBlockEntity,"Gift barrel missing "+p);
    var bin=(BarrelBlockEntity)entity;
    for(int i=0;i<offers.length;i++)bin.setItem(11+i*2,offers[i]);
    presents++;remember(bin);
  }
  void remember(BlockEntity be){
    var p=be.getBlockPos();
    check(expected.put(p,be.saveCustomOnly(Yunjin.registries))==null,"Duplicate "+p);
  }
  void verifyBlockEntity(CompoundTag tag) {
    var p=new BlockPos(tag.getInt("x").orElseThrow(),tag.getInt("y").orElseThrow(),tag.getInt("z").orElseThrow());
    var be=BlockEntity.loadStatic(p,terrain.getBlockState(p),tag,Yunjin.registries);
    check(be!=null,"Unreadable block entity "+p);
    if(!expected.containsKey(p))return;
    check(seen.add(p),"Duplicate block entity "+p);
    check(be.saveCustomOnly(Yunjin.registries).equals(expected.get(p)),"Block entity data changed "+p);
  }
  void finish(){
    check(seen.equals(expected.keySet()),"Missing notes or gifts.");
    terrain.report("All annotated entities read back and compared equal. "+seen.size()+" locations.");
  }
}
