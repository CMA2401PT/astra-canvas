import net.minecraft.core.*;
import net.minecraft.world.level.*;
import net.minecraft.world.level.block.*;
import net.minecraft.world.level.block.state.*;
import java.util.*;
class Diagnostics {
  static void inspect(Yunjin.Terrain terrain) {
    var level=new SaveLevel(terrain);
    var fail=new TreeMap<String,List<String>>();
    var counts=new TreeMap<String,Integer>();
    var dims=new BlockPos.MutableBlockPos();
    for(var c:terrain.sections){
      var cp=c.getPos();
      for(int i=0;i<c.getSections().length;i++){
        var s=c.getSection(i);
        if(s.hasOnlyAir())continue;
        for(int j=0;j<4096;j++){
          int x=j&15,z=(j>>4)&15,y=j>>8;
          var state=s.getBlockState(x,y,z);
          if(state.isAir())continue;
          var p=dims.set(cp.getMinBlockX()+x,terrain.getSectionYFromSectionIndex(i)*16+y,cp.getMinBlockZ()+z);
          if(!state.canSurvive(level,p)){
            String key=state.toString();
            counts.merge(key,1,Integer::sum);
            fail.computeIfAbsent(key,k->new ArrayList<>()).add(p.toShortString()+" / "+level.getBlockState(p.below()).getBlock());
          }
          if(state.is(Blocks.NOTE_BLOCK) && !level.getBlockState(p.above()).isAir())
            Yunjin.out.println("Muffled note "+p.toShortString()+" "+state);
        }
      }
    }
    counts.forEach((k,n)->Yunjin.out.println("Unsupported "+k+" "+n+": "+String.join(" | ",fail.get(k).stream().limit(12).toList())));
    terrain.report("Block support inspection. "+counts.values().stream().mapToInt(i->i).sum()+" would break.");
  }
}
