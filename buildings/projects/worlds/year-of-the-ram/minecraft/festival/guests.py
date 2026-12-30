from common import *
init=[
 'scoreboard objectives add yunjin trigger',
 'scoreboard objectives add yjhome trigger',
 *[f'scoreboard objectives add {key} dummy' for key in ('yjSys','yjCount','yjStage','yjAnswer','yjStep','yjLock','yjLot')],
 'scoreboard players set #clock yjSys 0',
 'scoreboard players set #pulse yjSys 0',
]
write('load',*init)
write('arrive',
 'tag @s add yj_visitor',
 'scoreboard players add @s yjCount 0',
 'scoreboard players add @s yjStage 0',
 'scoreboard players set @s yjStep -1',
 'scoreboard players set @s yjLock 0',
 dest(*places[2][1:6]),call('book'),
 'title @s times 12 50 18',
 'title @s subtitle '+js(t("瑞羊踏云   ·   丁未灯会",ivory)),
 'title @s title '+js(t("花火云津",gold)),
 tell(t('灯社  ',gold,bold=True),t('右键打开手中的《灯会帖》，点青字出发。')),
 tell(t('随时输入 ',muted),t('/trigger yunjin',blue),t(' 看路引，或点这里 ',muted),link("回城",2)),
 sound('block.bell.resonate',.75,.94))
write("spare",do('unless items entity @s inventory.* minecraft:written_book[minecraft:custom_data~{yunjin_guide:1b}] unless items entity @s hotbar.* minecraft:written_book[minecraft:custom_data~{yunjin_guide:1b}]',call("book")),
 tell(t("灯社  ",gold),t("请在背包中寻找《花火云津 · 灯会帖》。")))
for n,(title,x,y,z,yaw,pitch,hint) in places.items():
 lines=['tag @s remove yj_running','scoreboard players set @s yjStep -1','scoreboard players set @s yjLock 10',
 dest(x,y,z,yaw,pitch),do('at @s',sound('block.amethyst_block.chime',.72,1.16)),tell(t("「"+title+"」 ",gold),t(hint))]
 if n==9:lines.append(do('at @s',call("fish/start")))
 if n==8:lines.append(do('at @s',call('quiz/ask')))
 write('go/'+str(n),*lines)
write('menu',tell(t('   花火云津   ',gold,bold=True),t('丁未灯会  ',plum),link('回城',2),link('补领灯会帖',20)),
 tell(link('天门',5),link('观焰',4),link('登塔',3),link('春鼓',7),link('逛街',6)),
 tell(link('灯谜',8),link('点莲',12),link('抽签',13),link('逐鲤',9),link('编钟',14)),
 tell(link('龙舫',10),link('梅坞',11),link('山径',16),link('集印进度',21)))
write('guide',
 do('if score @s yunjin matches 1',call('menu')),
 *[do(f'if score @s yunjin matches {n}',call('go/'+str(n))) for n in places],
 do('if score @s yunjin matches 20',call('spare')),
 do('if score @s yunjin matches 21',call('seal/show')),
 do('if score @s yunjin matches 25..',call('menu')),
 'scoreboard players set @s yunjin 0')
seals=[
 ("tower","望月","登揽月塔七层",3),("drum","鸣春","上鼓台踏金板",7),("riddle","解灯","答对三道灯谜",8),
 ("ship","归帆","踏上画舫中甲板",10),("tea","闻香","在梅坞案前喝茶",11)]
total={"score":{"name":"@s","objective":"yjCount"},"color":gold}
status=[tell(t("   五福集印    ",gold),total,t(" / 5",gold))]
for key,name,goal,n in seals:
 write('seal/'+key,
  'tag @s add yj_'+key,
  'scoreboard players add @s yjCount 1',
  particles('cherry_leaves',25),sound('entity.player.levelup',.54,1.21),
  bar(t("得印  ",gold),t(name+"     ",plum,bold=True),total,t(" / 5",gold)),
  tell(t('新春城印   ',gold),t('【'+name+'】',plum),total,t('/5  ',muted),link("查看进度",21)),
  do('if score @s yjCount matches 5 unless entity @s[tag=yj_blessed]',call('seal/finish')))
 status.extend([do('if entity @s[tag=yj_'+key+']',tell(t('已集   ',gold),t(name+'   '+goal,ivory))),
  do('unless entity @s[tag=yj_'+key+']',tell(t('待集   ',muted),link(name,n),t(' '+goal,muted)))])
write('seal/show',*status)
write('seal/finish','tag @s add yj_blessed',
 'title @s times 8 66 17','title @s subtitle '+js(t("五印团圆  ·  岁岁安康",ivory)),
 'title @s title '+js(t("三阳开泰",gold)),
 'give @s minecraft:goat_horn[minecraft:instrument="minecraft:sing_goat_horn",minecraft:custom_name={text:"金羊角 · 云津五福",color:"gold",italic:false},minecraft:enchantment_glint_override=true] 1',
 tell(t("五印已齐。把金羊角举到唇边，让整座城听听你的新春第一声。",gold)),
 sound('ui.toast.challenge_complete',.48,.98),particles("totem_of_undying",24))
