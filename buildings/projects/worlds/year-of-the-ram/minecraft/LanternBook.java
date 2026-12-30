import java.util.*;
import java.io.*;
import java.nio.file.*;
import net.minecraft.nbt.*;
import net.minecraft.network.chat.*;
import net.minecraft.server.network.Filterable;
import net.minecraft.world.item.component.WrittenBookContent;
import net.minecraft.world.item.*;
import net.minecraft.core.component.DataComponents;

/** The same signed guide can be used from the square, from a viewing deck,
 * or from the reader's own inventory. All links are unprivileged triggers. */
final class LanternBook {
  static final int RUBY=0x99262B,JADE=0x116166,INK=0x342427,SEPIA=0x824923;
  static final String TITLE="花火云津 · 灯会帖";
  private final BookMetrics metrics;
  private final ArrayList<Component> pages=new ArrayList<>();
  LanternBook() throws IOException {metrics=new BookMetrics();}
  static MutableComponent words(String s,int col){
    return Component.literal(s).withStyle(style->style.withColor(col));
  }
  static MutableComponent route(String text,int code){
    return Component.literal("["+text+"]").withStyle(s->s.withColor(JADE).withUnderlined(true)
      .withClickEvent(new ClickEvent.RunCommand("/trigger yunjin set "+code)));
  }
  LanternBook add(String heading,Object... lines) {
    var text=words(heading,RUBY).withStyle(s->s.withBold(true));
    // Each appended line gets an explicit style to prevent bold headings from leaking.
    for(Object line:lines){
      var part=line instanceof MutableComponent c?c:words(line.toString(),INK);
      text.append("\n").append(part.withStyle(s->s.withBold(false)));
    }
    for(var line:text.getString().split("\\n",-1)){
      float width=metrics.vanilla.stringWidth(line);
      if(width>114)throw new IllegalStateException("Line width "+width+" in "+heading+" / "+line);
    }
    var count=metrics.vanilla.splitLines(text,114,Style.EMPTY).size();
    int padded=metrics.padded.splitLines(text,114,Style.EMPTY).size();
    if(count>14||padded>14)throw new IllegalStateException("Too many lines in "+heading+" "+count+" "+padded);
    pages.add(text);return this;
  }
  LanternBook guide(){
    add("花火云津","丁未年 · 正月灯会","",
      "抬头，金羊正跃城门。","沿着八瓣花心出发，","这座城邀你来过年。","",
      words("点青字可直接前往",SEPIA),route("登高看烟花",4),route("先去逛年货街",6),
      route("回到花心广场",2),"","翻页找集印与玩法");
    add("五福集印","五枚城印，次序随心。","",
      route("望月",3).append(words("  登塔七层",INK)),route("鸣春",7).append(words("  踩金擂鼓",INK)),
      route("解灯",8).append(words("  连猜三谜",INK)),route("归帆",10).append(words("  登福字船",INK)),
      route("闻香",11).append(words("  在梅坞喝茶",INK)),"",
      "集齐便得一支金羊角。",route("查看我的城印",21));
    add("满城寻乐",route("云津门 · 传送庭",5),route("逐鲤 · 灯上跑酷",9),
      route("七星莲灯 · 铜灯阵",12),route("年桔树 · 抽新年签",13),route("钟磬 · 东山八音",14),
      route("登楼 · 进门楼内殿",15),route("山径 · 悬瀑听松",16),"",
      route("回到花心广场",2));
    add("灯火入户","南市七铺皆可入内。","留意门旁的年货桶。","",
      route("匠铺",17).append(words("  铁砧与锻台",INK)),route("书坊",18).append(words("  附魔与藏书",INK)),
      route("乐坊",19).append(words("  唱片机与琴",INK)),"",
      "茶楼有炉，绸庄有机。","末影箱可存随身物。","",
      route("从南门开始逛",6));
    add("逐鲤 · 步步高","踏金圈，向东起跳。","顺花灯绕池一圈，","红灯在最高处等你。","",
      "共二十七跳。第九与","第十八盏大灯可存程。","失足就回上一处。","",
      route("从头开始",9),route("暂离池面",2));
    add("灯下有谜","谜台在西市北头。","看题后踩红金青三色","踏板，走开再答下题。",route("来猜灯谜",8),"",
      "七星灯阵在西市南头。","按石钮能同时翻转","它左右的两盏灯。","目标是让七盏齐亮。",route("去点七星灯",12));
    add("门庭与水路","进北门，西侧去金塔，","中门到南岸观焰台，","东侧去逐鲤池。","",
      "从南岸往西是龙舫。","登船后右转，沿梯上楼，","可以敲一曲五音。","",
      route("去南岸渡口",22),route("去西侧观焰台",23));
    add("新岁平安","不慎落水，可翻开本帖","点下方青字回城。","",
      "收起书也可在聊天栏","输入 /trigger yunjin","唤出路引与补领选项。","",
      route("回到花心广场",2),"",words("愿你所行，皆有灯火。",SEPIA));
    return this;
  }
  LanternBook deck(){
    add("一城花火","面向北方的云津门。","向前踏上金色踏板，","等第一声春雷响起。","",
      "看两簇金柳在水上合拢，","再找一找羊角旁的星。","",
      route("换到另一边",23),route("回城",2));
    return this;
  }
  LanternBook ship(){
    add("梅汀龙舫","朝南出会馆，穿过两排","灯柱，就能登上福字船。","",
      "东舱开年夜宴，西舱","可制图、取物、登高。","二楼朝北的五只音盒","由西向东是宫商角徵羽。","",
      route("去登船",10),route("回城",2));
    return this;
  }
  ItemStack item(String title){
    var pages=this.pages.stream().map(c->Filterable.passThrough(c)).toList();
    var content=new WrittenBookContent(Filterable.passThrough(title),"云津灯社",0,pages,true);
    var stack=new ItemStack(Items.WRITTEN_BOOK);
    stack.set(DataComponents.WRITTEN_BOOK_CONTENT,content);
    return stack;
  }
  static void export()throws IOException {
    var stack=new LanternBook().guide().item(TITLE);
    var content=stack.get(DataComponents.WRITTEN_BOOK_CONTENT);
    var ops=Yunjin.registries.createSerializationContext(NbtOps.INSTANCE);
    var raw=WrittenBookContent.CODEC.encodeStart(ops,content).getOrThrow();
    String cmd="give @s minecraft:written_book[minecraft:custom_data={yunjin_guide:1b},minecraft:written_book_content="+raw+"] 1";
    Files.writeString(Path.of("packs/Yunjin/data/yunjin/function/book.mcfunction"),cmd+"\n");
    Yunjin.out.println("Generated signed guide "+content.pages().size()+" pages, "+cmd.length()+" characters.");
  }
}
