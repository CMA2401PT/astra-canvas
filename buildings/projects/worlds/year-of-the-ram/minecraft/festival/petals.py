"""Eighteen seconds of cues. The high relief is always visible; rockets are local to audiences."""
from common import *
redGold=[0xe63326,0xff742c,0xffc749]
warm=[0xffae2c,0xffdf61,0xfff1b2]
jade=[0x38d7c5,0x8edfff,0xf6faff]
pink=[0xff4874,0xff9dce,0xffe7dc]
# Cue, lateral spread, number of rockets, height, palette, shape.
measures=[
 (12,0,1,20,redGold,"small_ball"), (35,11,2,18,warm,"star"),
 (58,18,2,24,pink,"small_ball"),(70,0,1,29,warm,"large_ball"),
 (97,16,2,19,jade,"burst"),(107,10,2,22,jade,"burst"),(117,5,2,25,warm,"star"),
 (147,0,1,28,redGold,"large_ball"),(169,17,2,22,pink,"star"),(183,0,1,17,warm,"small_ball"),
 (208,18,2,17,redGold,"burst"),(220,13,2,21,warm,"burst"),(233,6,2,25,jade,"small_ball"),
 (255,0,1,31,pink,"large_ball"),(284,19,2,19,jade,"star"),
 (296,12,2,23,pink,"star"), (314,6,2,24,redGold,"small_ball"),
 (329,18,2,21,warm,"large_ball"),(340,0,1,30,redGold+warm,"large_ball")]
end=366
# Each group 38-43 blocks ahead of the viewer, kept within firework network tracking distance.
views=[(44,114,190,-7,-40),(-44,114,190,7,-40),(0,65,58,0,-40),(135,70,-78,-24,33)]
cues={}
rockets=[]
def cue(tick,cmd):cues.setdefault(tick,[]).append(cmd)
def pigments(colors):return '[I;'+','.join(map(str,colors))+']'
def item(shape,colors,trail,twinkle):
 return ('{id:"minecraft:firework_rocket",count:1,components:{"minecraft:fireworks":{flight_duration:1,explosions:[{shape:"'+shape+
 '",colors:'+pigments(colors)+',fade_colors:'+pigments(warm if colors!=warm else redGold)+',has_trail:'+str(trail).lower()+',has_twinkle:'+str(twinkle).lower()+'}]}}}')
for i,(tick,width,num,h,col,shape) in enumerate(measures):
 for j,(a,b,c,dx,dz) in enumerate(views):
  for s in [-1,1] if num==2 else [0]:
   x=round(a+dx+width*s*dz/math.hypot(dx,dz))+.5
   z=round(c+dz-width*s*dx/math.hypot(dx,dz))+.5
   y=b+h
   if j==2:y+=6
   if j==3:y+=4
   n=10 if i%3 else 12
   obj='{Life:0,LifeTime:'+str(n)+',Motion:[0.0d,0.37d,0.0d],Tags:["yj_spark"],FireworksItem:'+item(shape,col,i%3!=1,i%2==0)+'}'
   # Skip a burst if no one can see it, the column is unloaded or a flyer is nearby.
   clauses=f'positioned {x} {y} {z} if entity @a[distance=..63] if loaded ~ ~ ~ unless entity @a[distance=..18]'
   cue(tick,do(clauses,'summon minecraft:firework_rocket ~ ~ ~ '+obj))
   rockets.append([tick,x,y,z,n])
   for u in (0,4,8):
    cue(tick+u,do(f'positioned {x} {y+u*.56} {z} if entity @a[distance=..75]','particle minecraft:firework ~ ~ ~ .22 .57 .22 .055 5 force @a[distance=..75]'))
 # A pair of high smoke-free flares echoes the gilded arch for those beyond the rocket range.
 if i in (0,5,9,14,18):
  for side in (-1,1):
   X=side*(58 if i%2==0 else 102)
   Y=154 if abs(X)>70 else 138
   for branch in range(14):
    a=math.tau*branch/14
    for j,r in enumerate((3,6,9,11)):
     x=X+r*math.cos(a);y=Y+r*math.sin(a)-.21*j*j
     zz=-102+math.cos(a*3)*r*.42
     color=col[branch%len(col)]
     pigment=','.join(f'{((color>>s)&255)/255:.3f}f' for s in (16,8,0))
     cmd='particle minecraft:dust{color:['+pigment+'],scale:2.11f} '
     cue(tick+11+j*2,cmd+f'{x:.2f} {y:.2f} {zz:.2f} .1 .1 .1 0 2 force @a[distance=..490]')
# Hook one launch to a global score. Repeated input joins the ongoing performance.
write("show/start","scoreboard players set #clock yjSys 1",
  "execute as @a at @s run "+bar(t("云津灯会    ",gold),t("花火照长夜",plum)),
  "execute as @a at @s run "+sound("block.bell.resonate",.5,1.18))
write("show/plate","tag @s add yj_flare",
 do("if score #clock yjSys matches 1..",tell(t("花火正在盛放。曲终后重新踏上金板，可再赏一场。",gold))),
 do("if score #clock yjSys matches 0",call("show/start")))
write("show/drum",do("unless entity @s[tag=yj_drum]",call("seal/drum")),
 sound("block.note_block.basedrum",1,.64),
 'tp @s ~ ~ ~ 36 -35',call("show/plate"))
for tick,cmds in sorted(cues.items()):write("show/t"+str(tick),*cmds)
write("show/beat",
 *[do(f"if score #clock yjSys matches {tick}",call("show/t"+str(tick))) for tick in sorted(cues)],
 'scoreboard players add #clock yjSys 1',do(f"if score #clock yjSys matches {end}..","scoreboard players set #clock yjSys 0"))
(root/"inputs"/"cues.json").write_text(js(rockets))
