from common import *
# Three colours correspond to ram, lantern and koi. Order guards against an all-red solution.
prompts=[
 ("一根线，挑起一轮红月亮。夜越深，我越亮。","一线挑红月，夜深越明亮",2),
 ("我披一身碎锦，尾巴一扫，把月亮揉成了波纹。","身穿一领锦，摇碎水中月",3),
 ("两弯月，头上长。白云披在身，开口迎新春。","双月生头上，白云披身上",1)]
options=[t("红 · 羊   ",red),t("金 · 灯笼   ",gold),t("青 · 锦鲤",blue)]
ask=[];strip=[];check=[]
for i,(text,brief,answer) in enumerate(prompts):
 cond=f'if score @s yjStage matches {i}'
 ask.extend((do(cond,tell(t('灯谜 '+str(i+1)+'/3   ',gold),t(text))),do(cond,tell(*options))))
 strip.append(do(cond,bar(t(brief+"    ",ivory),*options)))
 check.append(do(cond+f' if score @s yjAnswer matches {answer}','return run '+call('quiz/yes')))
ask.append(do('if score @s yjStage matches 3..',tell(t("三谜都已解开。沿西街向南走，还有七星灯阵。",gold))))
write('quiz/ask',*ask)
write('quiz/strip',*strip)
write('quiz/yes','scoreboard players add @s yjStage 1',sound('block.note_block.chime',.76,1.53),
 do('if score @s yjStage matches ..2',tell(t("猜中了！离开这块踏板，再踩下一题。",blue))),
 do('if score @s yjStage matches 3 unless entity @s[tag=yj_riddle]',call("seal/riddle")),call('quiz/ask'))
write('quiz/check','tag @s add yj_pad',*check,sound('block.note_block.bass',.56,.68),
 tell(t("差一点。走下踏板再试，已经猜中的题会保留。",plum)),call('quiz/ask'))
quiz=[do("unless entity @s[tag=yj_quiz]",call("quiz/ask")),"tag @s add yj_quiz",
 do('if score #pulse yjSys matches 0',call("quiz/strip"))]
for i,(x,y,z) in enumerate(landmarks["answers"]):
 quiz.extend((do(onplate(x,y,z),f'scoreboard players set @s yjAnswer {i+1}'),
    do(onplate(x,y,z)+" unless entity @s[tag=yj_pad] if score @s yjStage matches ..2",call('quiz/check'))))
quiz.append(do('unless block ~ ~ ~ minecraft:mangrove_pressure_plate unless block ~ ~ ~ minecraft:light_weighted_pressure_plate unless block ~ ~ ~ minecraft:warped_pressure_plate','tag @s remove yj_pad'))
write('quiz/room',*quiz)
fortunes=[
 ("春信","先开一朵梅，再等满城春。今天就动手做一直想做的事。"),
 ("满帆","水阔千帆过，顺风送你回家。宜与故人重逢。"),
 ("灯暖","一扇小窗也能照亮归路。记得给想念的人留一盏灯。"),
 ("见山","台阶不用一气登完。走累了，转身看看来时的风景。"),
 ("得闲","一盏茶，一局棋。今日宜给自己留一段空白。"),
 ("跃龙门","锦鳞一跃三丈高。宜再试一次上回差一点就成的事。"),
 ("和鸣","一声钟，十里应。别把想说的感谢只留在心里。"),
 ("团圆","一桌热饭，一屋笑声。所念的人，愿都在身旁。")]
write("lot","tag @s add yj_tree","execute store result score @s yjLot run random value 1..8",
 sound("block.bamboo_wood_pressure_plate.click_on",.75,1.1),particles(),
 *[do(f'if score @s yjLot matches {i}',tell(t("年桔赠签  ",gold),t("〔"+name+"〕 ",red),t(line))) for i,(name,line) in enumerate(fortunes,1)])
# Use whole-block landing rectangles in descending order, so a single tick can only credit one lamp.
path=landmarks['course']
def target(i):
 x,y,z=path[i]; a,b,c=path[i+1]
 return dest(x,y+1,z,round(math.degrees(math.atan2(x-a,c-z)),2),-3)
write("fish/start","tag @s add yj_running","scoreboard players set @s yjStep 0",
 bar(t("逐鲤   0 / 27   ",gold),t("向东起跳，九盏一站。")),sound('block.note_block.chime',.5,.89))
write("fish/finish",
 "tag @s remove yj_running","scoreboard players set @s yjStep -1",
 'title @s times 5 40 10','title @s subtitle '+js(t("二十七跳  ·  步步生莲",gold)),'title @s title '+js(t("鱼跃龙门",blue)),
 do("unless entity @s[tag=yj_koi]",'give @s minecraft:tropical_fish[minecraft:custom_name={text:"锦鲤 · 高跳二十七盏",color:"gold",italic:false},minecraft:enchantment_glint_override=true] 1'),
 "tag @s add yj_koi",sound('entity.player.levelup',.86,1.32),particles("end_rod",16),
 tell(t("你在锦鲤身旁。跳进水中，或点青字离开。   ",gold),link("回城",2),link("再跳一次",9)))
fall=[]
for i in (0,9,18):
 write("fish/save"+str(i),
   'scoreboard players set @s yjStep '+str(i),target(i),do('at @s',sound("block.bubble_column.whirlpool_inside",.55,1.3)),
   bar(t("逐鲤   回到"+("起点" if not i else f"第 {i} 盏灯"),blue)))
 fall.append(do(f'if score @s yjStep matches {i}..{i+8}','return run '+call('fish/save'+str(i))))
write('fish/recover',*fall)
for n in (9,18):
 write(f"fish/post{n}",sound("entity.player.levelup",.57,1.2),particles("end_rod",9),
 tell(t("金钱灯   ",gold),t(f"已点亮第 {n} 盏灯，落水会从这里继续。")))
fish=[]
for i,(x,y,z) in reversed(list(enumerate(path))[1:]):
 r=3 if i%9==0 else 2
 area=feet(x,y+1,z,r)
 # AABB selectors use the entity bounds. The block under the feet must also be solid at the expected level.
 cond=f'if score @s yjStep matches {i-1} if entity @s[{area}] unless block ~ ~-0.09 ~ minecraft:air'
 if i==27:
  fish.append(do(cond,'return run '+call("fish/finish")))
 else:
  if i%9==0:fish.append(do(cond,call("fish/post"+str(i))))
  fish.append(do(cond,'scoreboard players set @s yjStep '+str(i)))
fish.extend([
 do('unless entity @s['+region(95,52,12,179,99,82)+']','tag @s remove yj_running'),
 'execute if entity @s[y=55,dy=8] run return run function yunjin:fish/recover',
 'execute if score @s yjStep matches 9..17 if entity @s[y=55,dy=14] run return run function yunjin:fish/recover',
 'execute if score @s yjStep matches 18..26 if entity @s[y=55,dy=21] run return run function yunjin:fish/recover',
 do('if score #pulse yjSys matches 0',bar(t("逐鲤   ",gold),{"score":{"name":"@s","objective":"yjStep"},"color":blue},t(" / 27   ·   九盏一站",gold)))])
write("fish/track",*fish)
