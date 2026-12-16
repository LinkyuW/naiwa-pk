# 奶蛙出击 · NAI WA BRAWL

奶蛙 VS 奶鼠的单关卡像素风 2D 横版格斗小游戏。纯 HTML / CSS / JavaScript，无依赖、无构建步骤。

**在线试玩：<https://linkyuw.github.io/naiwa-pk/>**

![游戏预览](preview.png)

## 开玩

- 双击打开 [index.html](index.html)。
- 若浏览器限制本地文件访问，在本目录运行 `python -m http.server 8765`，再访问 `http://127.0.0.1:8765/`。
- 桌面浏览器推荐 Edge / Chrome。手机端进入战斗时会自动尝试全屏并锁定横屏；若浏览器不支持锁定，竖屏会提示将手机横过来。

## 操作

| 按键 | 动作 |
| --- | --- |
| `A` / `D` | 左右移动 |
| `空格` | 高跳（最高约 103px，够越过奶鼠；空中也能挥拳、踢腿） |
| `S` | 格挡，按住生效，挡下 80% 伤害 |
| `J` | 挥拳，连按打出三连拳 |
| `K` | 踢腿 |
| `L` | 杀招「光子球」：能量满 100 且站在地面时可用 |
| `Esc` / `P` | 暂停 / 继续 |
| `M` | 静音 / 恢复全部音效与背景音乐 |
| `Enter` | 标题开始战斗；结算界面触发主按钮 |

触屏操作：左侧是半透明虚拟摇杆（左右移动、上推跳跃、下推格挡）；右侧是半透明按键「跳 / 杀 / 脚 / 拳」。右上角有小号静音和暂停按钮。手机端画面整屏自适应，不需要上下滑动。

## 规则

- 只有一关「晨光擂台」，三局两胜；先赢两局者胜出。
- 首页可选择「奶鼠难度」：**普通（默认）** 的奶鼠反应更慢、连拳/格挡/跳跃/杀招都更少，适合先熟悉招式；**困难** 保留原来的强奶鼠参数。标题页按 `1` 选普通、`2` 选困难。
- 跳跃高度已调到能直接从奶鼠头顶越过；起跳后可以继续用 `A/D` 调整空中位置。
- 每回合 60 秒；时间到后血量高者获胜，血量相同则加赛一回合。
- 命中会积攒能量，被打也会少量增加；能量满后按 `L` 放光子球，消耗 100 能量，命中造成 25 伤害。
- 奶鼠由电脑控制，会靠近、跳起出招、贴身连拳、格挡与放光子球。
- 结算界面按 `Enter` 或点按钮可再打一场；`Esc` 或「返回标题」回标题。

## 音效

| 触发 | 文件 |
| --- | --- |
| 双方挥拳 | `assets/audio/punch.mp3`（原 `D:\download\gagadilashui.mp3`） |
| 双方踢腿 | `assets/audio/kick.mp3`（原 `D:\download\gajiaosai.mp3`） |
| 双方杀招 | `assets/audio/special.mp3`（原 `D:\download\hola_ganbadie.mp3`） |
| 奶蛙胜利 | `assets/audio/victory.mp3`（原 `D:\download\nailong_laugh.mp3`） |
| 循环背景音乐 | `assets/audio/bgm.mp3`（由 `D:\download\bgm.mp3` 复制） |

背景音乐循环播放；结算时暂停让胜利笑声响起，点「再打一场」会继续播放。受浏览器自动播放策略限制，第一次点击或按键后才会发声。静音按钮会暂停背景音乐和所有音效。

## 角色与动作帧

- 主角是 **奶蛙**，对手是 **奶鼠**。外形与全部动作均从提供的 12 张动作参考表逐帧提取并像素化。
- 每名角色 24 张 156×104 的动作帧，脚底锚点 `(60, 96)`：`idle`、挥拳 `punch_wind / punch_hit / punch_hold / punch_retract`、踢腿 `kick_wind / kick_hit / kick_hold / kick_retract`、`walk1–4`、跳跃 `jump_up / jump_apex / jump_fall / land`、`guard / guard2`、`crouch`、蓄力与杀招 `charge_wind / charge / cast`、受击 `hurt`；奶鼠另有 `punch_hit_alt` 重拳帧。
- 游戏按状态切换对应帧（`fighterPose()`），左右朝向用镜像翻转；受击闪白、KO 旋转和格挡光弧是额外程序效果。
- 像素化时按各参考表分别归一化角色身高（奶蛙站高约 84px、奶鼠约 64px），再缩小并限定色板（奶蛙 32 色、奶鼠 28 色），清理白底、灰影和杂点。

## 文件结构

```text
index.html                  页面入口与标题 / 操作说明 / 暂停 / 结算界面
styles.css                  街机框体、界面和响应式样式
js/audio.js                 小型 WebAudio 合成音效（跳跃、命中、格挡、UI 等）
js/stages.js                程序化像素背景（本作使用晨光擂台 dawn）
js/media-audio.js           MP3 音效与循环 BGM 管理（HTMLAudio）
js/game.js                  单关三局两胜、AI、输入、战斗、HUD、粒子与结算
assets/audio/               punch / kick / special / victory / bgm 五个 MP3
assets/sprites/             奶蛙、奶鼠各 24 帧动作 PNG
assets/hero-portrait.png    奶蛙头像
assets/foe-portrait.png     奶鼠头像
assets/favicon.png          页面图标
preview.png                 四格游戏预览
README.md                   本说明
```

## 备注

- 无服务器、无存档、无联网依赖。静音偏好保存在浏览器本地。
- 角色动作来自提供的参考图；声音素材版权归原制作者，公开发布或商用前请确认音频授权，或自行替换 `assets/audio/` 内同名文件。
