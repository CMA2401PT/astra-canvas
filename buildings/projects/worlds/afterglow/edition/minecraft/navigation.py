"""把导览书、聊天路标和原生传送命令对齐到同一份 AstraCanvas 机位表。"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path
from zipfile import ZipFile


# 书与聊天栏沿用同一组路标。最后一页是专为飞行保留的机位。
PAGES = [
    (
        "从一颗球开始",
        "球落进海里以前，\n还能往前多远？",
        ["landing", "ball", "catch", "pier", "scope"],
    ),
    (
        "把海印进书里",
        "书页很轻。\n叠起来，就成了山。",
        ["printer", "paper", "bookroom", "second", "third", "clock"],
    ),
    (
        "一万册书",
        "想看天窗外的日光，\n请翻到末页。",
        ["east", "reading", "skylight", "twin"],
    ),
    (
        "相隔一小步",
        "两人挨着坐下，\n各自看见几颗星？",
        ["shell-left", "shell-right", "snow-left", "snow-right"],
    ),
    (
        "临海的灯",
        "你住过的山谷，\n今年也下雪了吗？",
        ["west", "wharf", "bell", "beacon", "garden"],
    ),
    (
        "从海边上楼",
        "回头看时，\n海岸弯成了弧。",
        ["court", "stone", "start", "alley", "fork"],
    ),
    (
        "追赶晨昏线",
        "今天从这里出发，\n赶得上昨天吗？",
        ["cabin", "faster", "mate"],
    ),
    (
        "纸页的背面",
        "顺着弧线走，\n天就一点点亮了。",
        ["entry", "before", "line", "dawn"],
    ),
    (
        "抵达清晨",
        "这里有两个座位。\n想一起看吗？",
        ["scarf", "door", "left", "right"],
    ),
    (
        "在空中看",
        "点聊天里的回港，\n就能回到创造模式。",
        ["through", "probe", "golden", "traveler", "return", "above"],
    ),
]


def station(key: str, atlas: dict, cameras: dict, landing: str) -> dict:
    """地面点使用真实脚位的高度。双人座位的眼睛保留连续坐标，不吸附到格心。"""
    stops = atlas["stops"]
    sun = atlas["targets"]["sun"]
    feet = None
    if key == "through":
        # 从地钉到太阳有八百多格。沿原光路穿进云隙，把日面移入客户端视距。
        label = "穿过天窗"
        near = stops["skylight"]["eye"]
        t = (638 - near[1]) / (sun[1] - near[1])
        eye = [v + (q - v) * t for v, q in zip(near, sun)]
        view = sun
    elif key == "above":
        label = "日面上空"
        eye = [s + d for s, d in zip(sun, (26, 158, 159))]
        view = [(s + e) / 2 for s, e in zip(sun, stops["left"]["eye"])]
    elif key in ("probe", "golden"):
        label = cameras[key]["name"]
        eye, view = cameras[key]["eye"], cameras[key]["target"]
    else:
        stop = stops[landing if key == "landing" else key]
        label = stop["name"]
        eye = stop["eye"]
        feet = stop["feet"]
        view = cameras[stop["camera"]]["target"]
        if key in ("ball", "catch"):
            view = atlas["targets"]["red"]

    x, y, z = eye
    a, b, c = view
    bottom = y - 1.62 if feet is None else feet[1]
    dx, dy, dz = a - x, b - bottom - 1.62, c - z
    return {
        "label": label,
        "id": key,
        "air": feet is None,
        "pos": [round(v, 6) for v in (x, bottom, z)],
        "yaw": round(math.degrees(math.atan2(-dx, dz)), 5),
        "pitch": round(-math.degrees(math.atan2(dy, math.hypot(dx, dz))), 5),
    }


def write_pack(game: Path, atlas: dict, folder: Path, landing: str) -> None:
    """在隔离目录生成数据包。维度和群系属性从安装的同版游戏读取。"""
    root = folder / "packs" / "FirstLight"

    def put(path: Path, data: object) -> None:
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    with ZipFile(game) as jar:
        overworld = json.loads(jar.read("data/minecraft/dimension_type/overworld.json"))
        biome = json.loads(jar.read("data/minecraft/worldgen/biome/the_void.json"))
        ver = json.loads(jar.read("version.json"))["pack_version"]

    # 真实云层都由方块组成，避免原版平云穿过穹顶。保留原生太阳的晨光。
    overworld.update(height=1152, min_y=-64, logical_height=1152, ambient_light=0.15)
    attrs = overworld["attributes"]
    attrs.pop("minecraft:audio/ambient_sounds")
    attrs.update({
        "minecraft:visual/cloud_color": "#00000000",
        "minecraft:visual/cloud_height": 1800.0,
        "minecraft:visual/fog_color": "#ffd7b6",
        "minecraft:visual/fog_start_distance": 136.0,
        "minecraft:visual/fog_end_distance": 1450.0,
        "minecraft:visual/ambient_light_color": "#382b29",
        "minecraft:visual/sky_light_color": "#ffebcc",
    })
    biome["attributes"]["minecraft:visual/sky_color"] = "#90b8db"
    biome["effects"]["water_color"] = "#2f849c"
    biome["features"] = []
    version = [ver["data_major"], ver["data_minor"]]
    put(root / "pack.mcmeta", {"pack": {
        "description": "日光总馆 · 第一万零一页",
        "min_format": version,
        "max_format": version,
    }})
    put(root / "data/minecraft/dimension_type/overworld.json", overworld)
    put(root / "data/minecraft/worldgen/biome/the_void.json", biome)
    for tag in ("load", "tick"):
        put(root / f"data/minecraft/tags/function/{tag}.json", {"values": ["firstlight:" + tag]})

    functions = root / "data/firstlight/function"

    def write(name: str, *lines: str) -> None:
        file = functions / (name + ".mcfunction")
        file.parent.mkdir(exist_ok=True, parents=True)
        file.write_text("\n".join(lines) + "\n", encoding="utf-8")

    def text(body: str, color: str = "#fff1d4", **style: object) -> dict:
        return {"text": body, "color": color, **style}

    def link(label: str, index: int, *, book: bool = False) -> dict:
        event = {"action": "run_command", "command": f"/trigger dawn set {index}"}
        return text("〔" + label + "〕", "#176768" if book else "#83eedc",
                    click_event=event, underlined=True)

    def compact(obj: object) -> str:
        return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))

    def tell(*items: dict) -> str:
        return "tellraw @s " + compact(["", *items])

    def page(*parts: dict) -> dict:
        return {"text": "", "extra": list(parts)}

    # 所有链接都由玩家触发自己的记分项，不需要管理员命令权限。
    write("load", "scoreboard objectives add dawn trigger")
    write("tick",
          "execute as @a[tag=!firstlight_guest] at @s run function firstlight:arrive",
          "execute as @a[scores={dawn=1..}] at @s run function firstlight:go",
          "scoreboard players enable @a dawn")

    ink, seal, amber = "#38253a", "#9e332d", "#ffce79"
    header = tell(text("第一万零一页   ", amber), link("港湾", 1), link("天空", 101), link("补领书册", 2))
    menus = [[header], [header]]
    guide = [page(
        text("第一万零一页\n\n", seal, bold=True),
        text("给 Dots\n\n有人把球扔向海面，\n有人把它扔向星空。\n\n新年快乐。\n\n点青字出发。\n聊天栏可随时输入\n/trigger dawn\n", ink),
        link("回到港湾", 3, book=True),
    )]
    switch = [
        "execute if score @s dawn matches 1 run function firstlight:menu",
        "execute if score @s dawn matches 2 run function firstlight:book",
        "execute if score @s dawn matches 101 run function firstlight:flight",
    ]
    cameras = {entry["id"]: entry for entry in atlas["cameras"]}
    stations = []
    indexes = {}
    for index, (title, verse, routes) in enumerate(PAGES):
        parts = [text(title + "\n\n", seal, bold=True), text(verse + "\n\n", ink)]
        row = []
        for key in routes:
            stop = station(key=key, atlas=atlas, cameras=cameras, landing=landing)
            label = stop["label"]
            stations.append(stop)
            number = 2 + len(stations)
            x, y, z = stop["pos"]
            yaw, pitch = stop["yaw"], stop["pitch"]
            warp = f"execute in minecraft:overworld run tp @s {x:.6f} {y:.6f} {z:.6f} {yaw} {pitch}"
            stop["warp"] = warp
            indexes[key] = number
            path = "visit/" + stop["id"]
            switch.append(f"execute if score @s dawn matches {number} run function firstlight:{path}")
            mode = "spectator" if stop["air"] else "creative"
            note = "   空中旁观  " if stop["air"] else "   "
            write(path,
                  "gamemode " + mode + " @s",
                  warp,
                  tell(text(label + note, amber), link("路标", 1 if index < 5 else 101), link("回港", 3)))
            row.append(link(label, number))
            parts.extend((link(label, number, book=True), text("\n", ink)))
        guide.append(page(*parts, text("\n", ink), link("回到港湾", 3, book=True)))
        menus[index // 5].append(tell(*row))

    # 旁观位可以停在半空。落地的选项会恢复创造模式，便于继续带着书走。
    write("go", *switch, "scoreboard players set @s dawn 0")
    write("menu", *menus[0], tell(text("下一页   "), link("飞向昨天", 101)))
    write("flight", *menus[1], tell(link("回港", 3), text("  回到地面可恢复创造模式。")))
    content = compact({"title": "第一万零一页", "author": "日光总馆", "pages": guide})
    write("book", "give @s minecraft:written_book[minecraft:written_book_content=" + content + "] 1")
    write("arrive",
          "tag @s add firstlight_guest",
          stations[0]["warp"],
          "function firstlight:book",
          tell(text("新年快乐，Dots。   ", amber), link("打开路标", 1), link("去窗边", indexes["left"])),
          tell(text("翻开手中的书，或在聊天栏输入 "), text("/trigger dawn", "#83eedc"), text("。")))
    put(folder / "journey.json", {
        "title": atlas["title"],
        "stations": stations,
        "targets": {key: atlas["targets"][key] for key in ("sun", "artificial")},
    })


if __name__ == "__main__":
    write_pack(
        game=Path(sys.argv[1]),
        atlas=json.loads(Path(sys.argv[2]).read_text(encoding="utf-8")),
        folder=Path(sys.argv[3]),
        landing=sys.argv[4],
    )
