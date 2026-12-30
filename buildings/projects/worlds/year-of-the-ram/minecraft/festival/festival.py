"""Build deterministic, single-world Java 26.3 festival functions."""
from common import *
import guests,games,petals
def within(box):return 'if entity @s['+box+']'
def havetag(key,negative=False):return ('unless' if negative else 'if')+' entity @s[tag=yj_'+key+']'
def lack(key):return havetag(key,True)
quiz=region(-106,64,13,-94,66,23)
tree=onplate(-191,65,38)
write("street",
 do('unless entity @s[y=54,dy=282] unless entity @s[gamemode=creative]',"return run "+call('go/2')),
 *[do('if score @s yjLock matches 0 '+within(region(x-2,79,-185,x+2,82,-183)),'return run '+call('go/'+str(n))) for x,n in [(-32,24),(0,4),(32,9)]],
 do(lack("tower")+' '+within(region(-157,145,-101,-127,147,-71)),call("seal/tower")),
 do(lack("tea")+' '+within(region(156,65,173,161,66,175)),call('seal/tea')),
 do(lack("ship")+' '+within(region(-159,65,202,-153,66,210)),call("seal/ship")),
 do(within(quiz),call('quiz/room')),
 do(havetag('quiz')+' unless entity @s['+quiz+']','tag @s remove yj_quiz'),
 do(havetag('pad')+' unless entity @s['+quiz+']','tag @s remove yj_pad'),
 do(lack('running')+' '+within(region(98,65,36,101,65,40)),call("fish/start")),
 do(havetag("running"),call("fish/track")),
 do(lack("tree")+' '+tree,call("lot")),
 do(havetag("tree")+' positioned -190.5 65 38.5 unless entity @s[distance=..1.15]',"tag @s remove yj_tree"),
 do(lack('flare')+' '+onplate(135,70,-78),call('show/drum')),
 *[do(lack('flare')+' '+onplate(x,114,188),call('show/plate')) for x in (-44,44)],
 do(havetag('flare')+' unless block ~ ~ ~ minecraft:light_weighted_pressure_plate','tag @s remove yj_flare'))
write("tick",
 'scoreboard players add #pulse yjSys 1',do("if score #pulse yjSys matches 28..","scoreboard players set #pulse yjSys 0"),
 'scoreboard players remove @a[scores={yjLock=1..}] yjLock 1',
 do("as @a[tag=!yj_visitor,gamemode=!spectator] at @s if dimension minecraft:overworld",call('arrive')),
 do("as @a[scores={yjhome=1..}] at @s if dimension minecraft:overworld","scoreboard players set @s yunjin 2"),
 'scoreboard players set @a[scores={yjhome=1..}] yjhome 0','scoreboard players set @a[scores={yjhome=..-1}] yjhome 0',
 'scoreboard players set @a[scores={yunjin=..-1}] yunjin 0',
 do("as @a[scores={yunjin=1..}] at @s if dimension minecraft:overworld",call('guide')),
 "scoreboard players enable @a yunjin","scoreboard players enable @a yjhome",
 do('as @a[gamemode=!spectator] at @s if dimension minecraft:overworld',call("street")),
 do('if score #clock yjSys matches 1..',call("show/beat")))
(root/"inputs"/"places.json").write_text(js(places)+"\n")
print(len(list(base.rglob("*.mcfunction"))),"functions",len(petals.rockets),"launches in",len(petals.measures),"movements")
