import java.util.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import javax.imageio.ImageIO;
import com.google.gson.*;
import net.minecraft.client.StringSplitter;
import net.minecraft.network.chat.Style;

/** Widths for the 26.3 default font used in this tour. Only measure glyphs in
 * memory. No assets from the game are copied into the world or its archive. */
final class BookMetrics {
  private final Map<Integer,Float> widths=new HashMap<>();
  final StringSplitter vanilla;
  final StringSplitter padded=new StringSplitter((code,style)->code==' '?4f:code<128?6f:10f);
  private InputStream resource(String name)throws IOException {
    var stream=BookMetrics.class.getResourceAsStream("/assets/minecraft/"+name);
    if(stream==null)throw new FileNotFoundException("Missing game font resource "+name);
    return stream;
  }
  BookMetrics()throws IOException {
    widths.put(32,4f);
    widths.put(10,0f);
    try(var stream=resource("font/include/default.json")) {
      var data=JsonParser.parseReader(new InputStreamReader(stream,StandardCharsets.UTF_8)).getAsJsonObject();
      for(var provider:data.getAsJsonArray("providers")){
        var p=provider.getAsJsonObject();
        if(!p.get("type").getAsString().equals("bitmap"))continue;
        var rows=p.getAsJsonArray("chars");
        var path=p.get("file").getAsString().replace("minecraft:","textures/");
        try(var in=resource(path)){
          var sheet=ImageIO.read(in);
          int cellHeight=sheet.getHeight()/rows.size();
          int cellWidth=sheet.getWidth()/rows.get(0).getAsString().codePointCount(0,rows.get(0).getAsString().length());
          float scale=(p.has("height")?p.get("height").getAsFloat():8f)/cellHeight;
          for(int r=0;r<rows.size();r++){
            var row=rows.get(r).getAsString().codePoints().toArray();
            for(int c=0;c<row.length;c++){
              if(row[c]==0)continue;
              int w=0;
              column:for(int i=cellWidth-1;i>=0;i--)for(int j=0;j<cellHeight;j++){
                if((sheet.getRGB(c*cellWidth+i,r*cellHeight+j)>>>24)!=0){w=i+1;break column;}
              }
              widths.putIfAbsent(row[c],Math.round(w*scale)+1f);
            }
          }
        }
      }
    }
    vanilla=new StringSplitter(this::advance);
  }
  private float advance(int code,Style style) {
    var bitmap=widths.get(code);
    if(bitmap!=null)return bitmap;
    // Vanilla's Unihex size overrides for CJK and punctuation are 0..15.
    // Its advance is width/2 + 1 = 9. These ranges include every non-bitmap
    // glyph in the nine letters. Unknown additions require a width check.
    if(code>=0x3001&&code<=0x30ff||code>=0x3200&&code<=0x9fff||code>=0xf900&&code<=0xfaff
        ||code>=0xff01&&code<=0xff5e)return 9f;
    throw new IllegalArgumentException("Unmeasured glyph U+"+Integer.toHexString(code));
  }
}
