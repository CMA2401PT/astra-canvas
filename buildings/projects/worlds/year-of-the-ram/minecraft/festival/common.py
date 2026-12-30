"""Chinese text, player-only actions and stable entry points for the light festival."""
import json, math, pathlib
root=pathlib.Path(__file__).absolute().parent.parent
pack=root/"packs"/"Yunjin"
base=pack/"data"/"yunjin"/"function"
landmarks=json.loads((root/"inputs"/"landmarks.json").read_text())
def js(value):
 return json.dumps(value,ensure_ascii=False,separators=(',',':'))
def write(name,*lines):
 out=base/(name+'.mcfunction')
 out.parent.mkdir(exist_ok=True,parents=True)
 s='\n'.join(lines)
 assert s and not any(l.startswith('/') for l in s.splitlines())
 out.write_text(s+'\n',encoding="utf8")
gold='#FFE1A3'
red='#FF8873'
blue='#86F4E0'
ivory='#FFF1D8'
plum='#FFABCD'
muted='#CCD6E5'
def t(s,c=ivory,**kw):return dict(text=s,color=c,**kw)
def link(s,n):return t("〔"+s+"〕",blue,underlined=True,click_event={"action":"run_command","command":"/trigger yunjin set "+str(n)})
def tell(*a):return 'tellraw @s '+js(['',*a])
def bar(*a):return 'title @s actionbar '+js(['',*a])
def sound(k="block.amethyst_block.chime",v=".65",p="1.05"):
 return f'playsound minecraft:{k} master @s ~ ~ ~ {v} {p}'
def particles(k="cherry_leaves",n=10):
 return f"particle minecraft:{k} ~ ~1.5 ~ .68 .47 .68 .05 {n} normal @s"
def call(k):return 'function yunjin:'+k
def do(c,k):return 'execute '+c+' run '+k
def dest(x,y,z,yaw,pitch):return f'tp @s {x+.5} {y} {z+.5} {yaw} {pitch}'
def feet(x,y,z,r=0,dy=0):
 return f'x={x-r},y={y},z={z-r},dx={2*r},dy={dy},dz={2*r}'
def onplate(x,y,z):return f'positioned {x+.5} {y} {z+.5} if entity @s[distance=..0.84]'
def region(X,Y,Z,x,y,z):
 return f'x={X},y={Y},z={Z},dx={x-X},dy={y-Y},dz={z-Z}'
# All positions below are integer cells containing the player's feet, without a half-block offset.
places={
 2:("八方来春",0,65,58,180,-18,"正北是云津门，南面是年货街。"),
 3:("揽月金塔",-142,65,-39,180,-24,"进塔后转向西南，循木梯登上七层。"),
 4:("南岸观焰台",44,114,190,171,-7,"面朝金羊，向前踏上金板放烟花。"),
 5:("云津门",0,79,-161,180,-3,"由西往东，三座门通往塔顶、观焰台和逐鲤池。"),
 6:("新春市",0,65,193,180,-10,"七间年货铺，进门找木桶，沿街看爆竹。"),
 7:("报春鼓",126,70,-74,-118,-12,"走上鼓前的金板，报一声春。"),
 8:("走马灯谜",-100,65,21,180,6,"看题后踩一枚色板，答完请移步。"),
 9:("逐鲤池",99,65,38,-90,-1,"面向东方起跳。第九与第十八盏大灯能存进度。"),
 10:("梅汀龙舫",-156,65,192,0,-12,"走到船心取印，左看年夜宴，右上五音阁。"),
 11:("梅坞",145,65,145,0,0,"进月洞门，沿曲桥到茶案，站在案前取印。"),
 12:("七星莲灯",-150,65,79,180,1,"每个石钮能让左右两盏灯翻转，试着让七星齐亮。"),
 13:("许愿年桔",-184,65,38,90,-26,"往前踏上金板，抽一支丁未新年签。"),
 14:("东山编钟",203,65,38,-90,-18,"从北向南，八枚金键从低到高。"),
 15:("开泰门楼",0,105,-119,0,0,"站到栏边，回望八瓣花心与南市灯河。"),
 16:("悬瀑听松",-163,120,-201,-37,13,"从山亭向南下行，过栈道可回北门。"),
 17:("百工铺",-26,65,129,180,9,"北墙有铁砧、工作台、锻造台、切石机与高炉。"),
 18:("云津书坊",-60,65,131,-90,9,"附魔台旁可以借书，记得从木桶取青金石。"),
 19:("新声乐坊",56,65,129,-90,8,"右键唱片机，可以播放乐坊木桶里的唱片。"),
 22:("迎春渡",0,65,215,180,-14,"回头看乌篷船，往西登福字龙舫。"),
 23:("西岸观焰台",-44,114,190,-171,-7,"向前踏上金板，花火将沿水路依次绽开。"),
 24:("七层揽月",-131,145,-86,-48,18,"金塔最高层，转身可从西南角拾级而下。"),
}
