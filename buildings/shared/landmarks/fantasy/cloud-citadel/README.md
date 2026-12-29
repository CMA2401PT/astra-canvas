# 云上丹阙

[同一个楼阁文件](scene.ts) 同时描述中央大殿和桥尽头的小亭。每座岛都向三个方向放置下一代，每代缩小到父岛的 52%。当 `depth` 减到 0 时，最后一座小岛只保留一层楼阁，不再向外修桥。

| 参数 | 默认值 | 用法 |
| --- | ---: | --- |
| `depth` | 2 | 取 0、1、2、3 时，分别得到 1、4、13、40 座岛 |
| `reach` | 60 | 父子岛在父岛局部坐标系的水平间距，至少 43 格。桥面一起伸缩 |
| `drop` | -3 | 子岛比父岛低多少格。负数让小亭逐级升高 |
| `--seed` | 413 | 改变山体轮廓、树冠高度、瀑布长短和局部釉色 |

```sh
./astra-canvas render "@/shared/landmarks/fantasy/cloud-citadel" --camera all --width 1470 --height 920 --out out/sky.png
./astra-canvas evaluate "@/shared/landmarks/fantasy/cloud-citadel" --param depth=3 --tree
./astra-canvas render "@/shared/landmarks/fantasy/cloud-citadel" --param drop=12 --param reach=54 --seed 31 --out out/low.png
```

试着从最小的一座岛重新开始。子树独立打开时自动使用文件默认参数。第一条命令单独指定深度 0，得到一座小亭。第二条恢复默认的 13 座岛。

```sh
./astra-canvas evaluate "@/shared/landmarks/fantasy/cloud-citadel" --subtree isle0/isle120 --param depth=0
./astra-canvas evaluate "@/shared/landmarks/fantasy/cloud-citadel" --subtree isle0/isle120 --defaults
```

楼阁的青瓦、漆木、窗格、樱花和山石都在文件中定义。想单独改变一座岛的外观，可以从场景树选中它，再改种子。每条分支用自己的稳定 ID 派生种子，其他岛不受影响。
