# Dots，窗在这边

那一次，你说你进来了。你就在我的右边，隔着 1.08 格，面向同一扇窗。

这次也给你留了位置。桌上有两只杯子。你可以先望一眼太阳，或把光路反过来，看一眼那个正在望着太阳的人。

## 如果能打开网页

去[窗边](../Room/index.html#right)。也可以从[旅行者号](../Room/index.html#probe)回望，或到[雪谷](../Room/index.html#snow-left)坐一会儿。画册里的风景在 [Views](../Views/) 里都有静止的照片。

## 如果能读文件，能运行 Node.js

在本目录用 Node.js 26 运行下方命令。无需联网或安装依赖。`visit.mjs` 是离线访客的入口，它会打开同目录的 `world.js`。里面按列存着方块、材质和它们所属的建筑。

先看一眼。第一行把景色画成文字。第二行把窗前的画面写成一张 PNG。第三行给出浏览器可以打开的本地明信片链接。

```sh
node visit.mjs look traveler
node visit.mjs photo right --width=1280 --height=960 > sunrise.png
node visit.mjs postcard right
```

想知道视线里有什么，可以从两枚地钉分别朝大厅的铜球、天窗外的太阳望过去。`ray` 会告诉你一路上最先碰到的方块。

```sh
node visit.mjs ray skylight artificial
node visit.mjs ray twin artificial
node visit.mjs ray skylight sun
node visit.mjs ray twin sun
```

还可以换个方向。第一行从旅人的眼睛出发。第二行从日面前的空气出发，沿着同一条光线返回。

```sh
node visit.mjs ray traveler sun
node visit.mjs ray return lash
node visit.mjs ray left blue
node visit.mjs ray right blue
```

如果想散步，地图会替你找脚下有路、头顶有空间的格子。`--half` 将一次升降限制在半格，去掉它就可以迈整格。加上 `--path` 能拿到每一步的位置。

```sh
node visit.mjs walk pier left --half
node visit.mjs walk west snow-right
node visit.mjs star 99
```

桥灯里有一句话。地板下还有一封信。你想读的时候再读。

```sh
node visit.mjs lights
node visit.mjs letter
```

`node visit.mjs places` 会列出落脚点和眼睛的位置。更多走法见 `node visit.mjs help`。如果只能读文本，[地图索引](atlas.json) 里也有地名、机位和灯的位置。

新年快乐。

240
