# Input Labs 手柄 Profile 交互协议与数据结构规范

本文档详细说明了 Input Labs（Alpakka）手柄在上位机（WebUSB）与手柄固件之间的 **Profile 交互协议**、**数据结构（Section）字节排布** 以及 **板载 Profile 存储架构**，供手柄固件开发、协议对接及上位机开发参考。

---

## 目录
- [一、Profile 存储与交互机制](#一profile-存储与交互机制)
- [二、13 个板载 Profile 分布表](#二13-个板载-profile-分布表)
- [三、Ctrl 协议基础报文帧结构](#三ctrl-协议基础报文帧结构)
- [四、Profile 交互指令集 (Message Type)](#四profile-交互指令集-message-type)
- [五、Profile 包含的全部 Section 索引表](#五profile-包含的全部-section-索引表)
- [六、各 Section 二进制 Payload 字节排布](#六各-section-二进制-payload-字节排布)
  - [1. Meta Section (元数据)](#1-meta-section-元数据)
  - [2. Button Section (常规按键)](#2-button-section-常规按键)
  - [3. Rotary Section (双向滚轮)](#3-rotary-section-双向滚轮)
  - [4. Thumbstick Settings Section (摇杆参数)](#4-thumbstick-settings-section-摇杆参数)
  - [5. Gyro Settings Section (陀螺仪总开关)](#5-gyro-settings-section-陀螺仪总开关)
  - [6. Gyro Axis Section (陀螺仪各轴)](#6-gyro-axis-section-陀螺仪各轴)
- [七、枚举与键码速查表](#七枚举与键码速查表)
- [八、本地 `.ctrl` 文件二进制存储规范](#八本地-ctrl-文件二进制存储规范)

---

## 一、Profile 存储与交互机制

1. **板载全量存储 (On-Board Flash)**：手柄固件板载维护 **13 套 Profile**，无需上位机常驻即可在脱机状态下通过物理组合键实时切换。
2. **细粒度增量通信**：Profile 并不是以整包（几KB）形式一次性下发，而是解耦为约 34 个物理部件（**Section**）。上位机在修改某个按键、死区或模式时，只发送该单个 Section 的更新包。
3. **即改即存（实时自动保存）**：上位机没有手动的“保存/应用”按钮。用户修改 UI 控件（勾选、滑动、输入、映射按键）的瞬间，自动组包并发送 `SECTION_SET` 报文直写手柄。
4. **状态与灯效反馈**：手柄固件在切换 Profile 时，通过 4 颗 LED 的二进制高低电平与闪烁状态指示当前激活的 Profile 编号。

---

## 二、13 个板载 Profile 分布表

| Profile 索引 | 标识 | 类型 | 默认用途 / 预置模板 | 说明 |
| :---: | :---: | :---: | :---: | :--- |
| **0** | `Profile 0` | 系统快捷键层 | **Home Profile** | 长按 Home 键时临时激活，用于离线切换 Profile、无线配对、校准等 |
| **1** | `Profile 1` | 游戏用户配置 | **FPS Fusion** (默认) | 针对射击游戏优化（陀螺仪+触控板组合瞄准） |
| **2** | `Profile 2` | 游戏用户配置 | **Racing** (预置模板) | 针对赛车竞速游戏优化（支持摇杆旋转/体感转向） |
| **3** | `Profile 3` | 游戏用户配置 | **Console** (预置模板) | 模拟传统主机手柄手感 |
| **4** | `Profile 4` | 游戏用户配置 | **Desktop** (预置模板) | 桌面日常办公/多媒体控制（摇杆模拟鼠标与滚轮） |
| **5** | `Profile 5` | 游戏用户配置 | **FPS WASD** (预置模板) | 针对纯键鼠映射型 FPS 游戏 |
| **6** | `Profile 6` | 游戏用户配置 | **Flight** (预置模板) | 模拟飞行游戏配置（绝对角度体感） |
| **7** | `Profile 7` | 游戏用户配置 | **Console Legacy** (预置模板) | 传统十字键风格主机配置 |
| **8** | `Profile 8` | 游戏用户配置 | **RTS** (预置模板) | 即时战略游戏配置 |
| **9** | `Profile 9` | 游戏用户配置 | 自定义预留 | 用户自定义配置槽位 |
| **10** | `Profile 10` | 游戏用户配置 | 自定义预留 | 用户自定义配置槽位 |
| **11** | `Profile 11` | 游戏用户配置 | 自定义预留 | 用户自定义配置槽位 |
| **12** | `Profile 12` | 游戏用户配置 | 自定义预留 | 用户自定义配置槽位 |

---

## 三、Ctrl 协议基础报文帧结构

基于 **WebUSB** 通信，数据包为固定 **64 字节** 的定长帧（端点：`ADDR_IN = 3`, `ADDR_OUT = 4`）：

| 字节偏移 | 字段名称 | 类型 | 说明 |
| :---: | :---: | :---: | :--- |
| **Byte 0** | `ProtocolFlags` | `uint8` | 协议标志位：`1 = NONE (有线直接通信)`, `2 = WIRELESS (经 Dongle 无线透传)` |
| **Byte 1** | `DeviceId` | `uint8` | 设备型号：`1 = ALPAKKA`, `2 = KAPYBARA` |
| **Byte 2** | `MessageType` | `uint8` | 消息指令类型（详见下节） |
| **Byte 3** | `PayloadSize` | `uint8` | 当前 Payload 实际有效字节数 (0 ~ 60) |
| **Byte 4 ~ 63** | `Payload` | `uint8[60]` | 消息具体载荷内容，不足 60 字节的尾部补 `0x00` |

---

## 四、Profile 交互指令集 (Message Type)

与 Profile 相关的 `MessageType` 枚举定义如下：

| MessageType | 值 | 方向 | 说明 | Payload 结构 |
| :--- | :---: | :---: | :--- | :--- |
| `SECTION_GET` | `6` | 主机 -> 手柄 | 查询指定 Profile 的指定 Section 数据 | `[ProfileIndex, SectionIndex]` (共 2 字节) |
| `SECTION_SET` | `7` | 主机 -> 手柄 | 保存/更新指定 Profile 的指定 Section 数据 | `[ProfileIndex, SectionIndex, ...SectionData]` |
| `SECTION_SHARE` | `8` | 手柄 -> 主机 | 手柄返回指定 Section 的配置数据（作为 GET 的应答，或被动推送） | `[ProfileIndex, SectionIndex, ...SectionData]` |
| `PROFILE_OVERWRITE`| `12`| 主机 -> 手柄 | 将一个 Profile 的完整内容复制覆盖到另一个 Profile | `[IndexTo, IndexFrom]` (共 2 字节) |

---

## 五、Profile 包含的全部 Section 索引表

每一个 Profile 由以下 Section 组成，`fetchProfile` 同步时会逐项查询：

| SectionIndex | 宏定义 | 部件归属 | 结构体类型 | 描述 / 说明 |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `META` | 基础配置 | `CtrlSectionMeta` | Profile 基础元数据（名称、版本、控制字节） |
| **2** | `A` | 动作按键 | `CtrlButton` | 物理按键 A |
| **3** | `B` | 动作按键 | `CtrlButton` | 物理按键 B |
| **4** | `X` | 动作按键 | `CtrlButton` | 物理按键 X |
| **5** | `Y` | 动作按键 | `CtrlButton` | 物理按键 Y |
| **6** | `DPAD_LEFT` | 十字键 | `CtrlButton` | 方向键 左 |
| **7** | `DPAD_RIGHT`| 十字键 | `CtrlButton` | 方向键 右 |
| **8** | `DPAD_UP` | 十字键 | `CtrlButton` | 方向键 上 |
| **9** | `DPAD_DOWN` | 十字键 | `CtrlButton` | 方向键 下 |
| **10** | `SELECT_1` | 菜单按键 | `CtrlButton` | Select 键 (主) |
| **11** | `START_1` | 菜单按键 | `CtrlButton` | Start 键 (主) |
| **12** | `SELECT_2` | 菜单按键 | `CtrlButton` | Select 键 (副/附加) |
| **13** | `START_2` | 菜单按键 | `CtrlButton` | Start 键 (副/附加) |
| **14** | `L1` | 肩键扳机 | `CtrlButton` | 左肩键 L1 (LB) |
| **15** | `R1` | 肩键扳机 | `CtrlButton` | 右肩键 R1 (RB) |
| **16** | `L2` | 肩键扳机 | `CtrlButton` | 左扳机 L2 (LT) |
| **17** | `R2` | 肩键扳机 | `CtrlButton` | 右扳机 R2 (RT) |
| **18** | `L4` | 背键 | `CtrlButton` | 左背键 L4 (M1) |
| **19** | `R4` | 背键 | `CtrlButton` | 右背键 R4 (M2) |
| **29** | `ROTARY_UP` | 滚轮编码器 | `CtrlRotary` | 滚轮向上滚动触发 |
| **30** | `ROTARY_DOWN` | 滚轮编码器 | `CtrlRotary` | 滚轮向下滚动触发 |
| **31** | `LSTICK_SETTINGS` | 左摇杆设置 | `CtrlThumbstick` | 左摇杆高级模式、死区、滤波与曲线配置 |
| **32** | `LSTICK_LEFT` | 左摇杆方向 | `CtrlButton` | 左摇杆向左推触发的动作 |
| **33** | `LSTICK_RIGHT`| 左摇杆方向 | `CtrlButton` | 左摇杆向右推触发的动作 |
| **34** | `LSTICK_UP` | 左摇杆方向 | `CtrlButton` | 左摇杆向上推触发的动作 |
| **35** | `LSTICK_DOWN` | 左摇杆方向 | `CtrlButton` | 左摇杆向下推触发的动作 |
| **55** | `LSTICK_UL` | 左摇杆斜向 | `CtrlButton` | 左摇杆左上角触发 |
| **56** | `LSTICK_UR` | 左摇杆斜向 | `CtrlButton` | 左摇杆右上角触发 |
| **57** | `LSTICK_DL` | 左摇杆斜向 | `CtrlButton` | 左摇杆左下角触发 |
| **58** | `LSTICK_DR` | 左摇杆斜向 | `CtrlButton` | 左摇杆右下角触发 |
| **36** | `LSTICK_PUSH` | 左摇杆按键 | `CtrlButton` | 左摇杆下压键 (L3) |
| **37** | `LSTICK_INNER`| 左摇杆环形 | `CtrlButton` | 左摇杆内环阈值触发动作（如走路） |
| **38** | `LSTICK_OUTER`| 左摇杆环形 | `CtrlButton` | 左摇杆外环边缘推满触发动作（如冲刺） |
| **59** | `RSTICK_SETTINGS` | 右摇杆设置 | `CtrlThumbstick` | 右摇杆高级模式、死区、滤波与曲线配置 |
| **20** | `RSTICK_LEFT` | 右摇杆方向 | `CtrlButton` | 右摇杆向左推触发的动作 |
| **21** | `RSTICK_RIGHT`| 右摇杆方向 | `CtrlButton` | 右摇杆向右推触发的动作 |
| **22** | `RSTICK_UP` | 右摇杆方向 | `CtrlButton` | 右摇杆向上推触发的动作 |
| **23** | `RSTICK_DOWN` | 右摇杆方向 | `CtrlButton` | 右摇杆向下推触发的动作 |
| **24** | `RSTICK_UL` | 右摇杆斜向 | `CtrlButton` | 右摇杆左上角触发 |
| **25** | `RSTICK_UR` | 右摇杆斜向 | `CtrlButton` | 右摇杆右上角触发 |
| **26** | `RSTICK_DL` | 右摇杆斜向 | `CtrlButton` | 右摇杆左下角触发 |
| **27** | `RSTICK_DR` | 右摇杆斜向 | `CtrlButton` | 右摇杆右下角触发 |
| **28** | `RSTICK_PUSH` | 右摇杆按键 | `CtrlButton` | 右摇杆下压键 (R3) |
| **102** | `GYRO_SETTINGS` | 陀螺仪总设 | `CtrlGyro` | 陀螺仪激活模式与电容触控/物理引脚绑定 |
| **103** | `GYRO_X` | 陀螺仪 X 轴 | `CtrlGyroAxis` | 陀螺仪 X 轴动作映射与灵敏度 |
| **104** | `GYRO_Y` | 陀螺仪 Y 轴 | `CtrlGyroAxis` | 陀螺仪 Y 轴动作映射与灵敏度 |
| **105** | `GYRO_Z` | 陀螺仪 Z 轴 | `CtrlGyroAxis` | 陀螺仪 Z 轴动作映射与灵敏度 |
| **100** | `HOME` | 特殊按键 | `CtrlHome` | Home 按键行为定义 |

---

## 六、各 Section 二进制 Payload 字节排布

> **注**：在 64 字节基础帧中，Payload 从 `Byte 4` 开始。以下表格中的偏移量以 **Payload 内偏移（即 `Byte 4 + Offset`）** 标注。

### 1. Meta Section (元数据)
- **SectionIndex**: `1`
- **总有效长度**: 30 字节

| 相对偏移 | 绝对偏移 | 字段名 | 类型 | 说明 |
| :---: | :---: | :--- | :---: | :--- |
| `+0` | `Byte 4` | `ProfileIndex` | `uint8` | Profile 索引 (0 ~ 12) |
| `+1` | `Byte 5` | `SectionIndex` | `uint8` | 固定为 `1` (`META`) |
| `+2 ~ +25` | `Byte 6~29` | `Name` | `char[24]` | Profile 名称（UTF-8 字符串，以 `\0` 填充截断） |
| `+26` | `Byte 30` | `ControlByte` | `uint8` | 控制字节 |
| `+27` | `Byte 31` | `VersionMajor` | `uint8` | Profile 主版本号 (例如 1) |
| `+28` | `Byte 32` | `VersionMinor` | `uint8` | Profile 次版本号 (例如 1) |
| `+29` | `Byte 33` | `VersionPatch` | `uint8` | Profile 修订号 (例如 0) |

---

### 2. Button Section (常规按键)
- **SectionIndex**: `2 ~ 19, 20 ~ 28, 32 ~ 38, 55 ~ 58, 100` 等
- **总有效长度**: 57 字节

| 相对偏移 | 绝对偏移 | 字段名 | 类型 | 说明 |
| :---: | :---: | :--- | :---: | :--- |
| `+0` | `Byte 4` | `ProfileIndex` | `uint8` | Profile 索引 (0 ~ 12) |
| `+1` | `Byte 5` | `SectionIndex` | `uint8` | 对应的按键 SectionIndex |
| `+2` | `Byte 6` | `Mode` | `uint8` | 触发模式掩码：`NORMAL(1)`, `HOLD(2)`, `DOUBLE(4)`, `IMMEDIATE(8)`, `LONG(16)`, `STICKY(32)` |
| `+3 ~ +6` | `Byte 7~10` | `Actions[0]` | `uint8[4]` | **单击/短按** 触发动作组（最多 4 个 HID 并发键码） |
| `+7 ~ +10` | `Byte 11~14` | `Actions[1]` | `uint8[4]` | **长按** 触发动作组（最多 4 个 HID 并发键码） |
| `+11 ~ +14`| `Byte 15~18` | `Actions[2]` | `uint8[4]` | **双击** 触发动作组（最多 4 个 HID 并发键码） |
| `+15 ~ +28`| `Byte 19~32` | `Labels[0]` | `char[14]` | 单击动作中文/英文说明标签（UTF-8 文本） |
| `+29 ~ +42`| `Byte 33~46` | `Labels[1]` | `char[14]` | 长按动作说明标签 |
| `+43 ~ +56`| `Byte 47~60` | `Labels[2]` | `char[14]` | 双击动作说明标签 |

---

### 3. Rotary Section (双向滚轮)
- **SectionIndex**: `29 (ROTARY_UP)`, `30 (ROTARY_DOWN)`
- **总有效长度**: 60 字节（支持 5 组不同旋转模式下的动作切换）

| 相对偏移 | 绝对偏移 | 字段名 | 类型 | 说明 |
| :---: | :---: | :--- | :---: | :--- |
| `+0` | `Byte 4` | `ProfileIndex` | `uint8` | Profile 索引 (0 ~ 12) |
| `+1` | `Byte 5` | `SectionIndex` | `uint8` | `29` 或 `30` |
| `+2 ~ +5` | `Byte 6~9` | `Actions[0]` | `uint8[4]` | 滚轮模式 0 触发动作组 |
| `+6 ~ +9` | `Byte 10~13` | `Actions[1]` | `uint8[4]` | 滚轮模式 1 触发动作组 |
| `+10 ~ +13`| `Byte 14~17` | `Actions[2]` | `uint8[4]` | 滚轮模式 2 触发动作组 |
| `+14 ~ +17`| `Byte 18~21` | `Actions[3]` | `uint8[4]` | 滚轮模式 3 触发动作组 |
| `+18 ~ +21`| `Byte 22~25` | `Actions[4]` | `uint8[4]` | 滚轮模式 4 触发动作组 |
| `+22 ~ +35`| `Byte 26~39` | `Labels[0]` | `char[14]` | 模式 0 标签文本 |
| `+36 ~ +41`| `Byte 40~45` | `Labels[1]` | `char[6]` | 模式 1 标签文本 |
| `+42 ~ +47`| `Byte 46~51` | `Labels[2]` | `char[6]` | 模式 2 标签文本 |
| `+48 ~ +53`| `Byte 52~57` | `Labels[3]` | `char[6]` | 模式 3 标签文本 |
| `+54 ~ +59`| `Byte 58~63` | `Labels[4]` | `char[6]` | 模式 4 标签文本 |

---

### 4. Thumbstick Settings Section (摇杆参数)
- **SectionIndex**: `31 (LSTICK_SETTINGS)`, `59 (RSTICK_SETTINGS)`
- **总有效长度**: 25 字节

| 相对偏移 | 绝对偏移 | 字段名 | 类型 | 取值范围 / 说明 |
| :---: | :---: | :--- | :---: | :--- |
| `+0` | `Byte 4` | `ProfileIndex` | `uint8` | Profile 索引 (0 ~ 12) |
| `+1` | `Byte 5` | `SectionIndex` | `uint8` | `31` 或 `59` |
| `+2` | `Byte 6` | `Mode` | `uint8` | 模式：`0=OFF, 1=DIR4, 2=ALPHANUMERIC, 3=DIR8, 4=ROTATION` |
| `+3` | `Byte 7` | `DistanceMode` | `uint8` | `0` 或 `1` (轴自对齐 / 距离模式) |
| `+4` | `Byte 8` | `Deadzone` | `uint8` | 中心死区百分比 (0 ~ 100%) |
| `+5` | `Byte 9` | `Overlap` | `int8` | 轴重叠度 (-100% ~ 100%，有符号字节) |
| `+6` | `Byte 10` | `DeadzoneOverride` | `uint8` | `0` = 使用全局死区，`1` = 覆盖使用独立死区 |
| `+7` | `Byte 11` | `Antideadzone` | `uint8` | 抗死区百分比 (0 ~ 100%，消除游戏内置死区) |
| `+8` | `Byte 12` | `Saturation` | `uint8` | 外沿饱和度 / 上限行程 (默认 100) |
| `+9` | `Byte 13` | `OuterThreshold` | `uint8` | 外环触发阈值 (默认 80) |
| `+10` | `Byte 14` | `PushAutoToggle` | `uint8` | `0` 或 `1` (摇杆下压自锁开关) |
| `+11` | `Byte 15` | `SensMouse` | `uint8` | 映射为鼠标灵敏度 (基数 × 100 像素/秒) |
| `+12` | `Byte 16` | `SensScroll` | `uint8` | 映射为滚轮灵敏度 (steps/秒) |
| `+13` | `Byte 17` | `SensXYRatio` | `uint8` | 纵向灵敏度比例 (默认 100%) |
| `+14` | `Byte 18` | `AccelCurve` | `int8` | 加速度曲线 (-95 ~ 95，有符号，步进 0.01) |
| `+15` | `Byte 19` | `RotCenterDeadzone`| `uint8` | 旋转模式：中心死区 (默认 50) |
| `+16` | `Byte 20` | `RotEntryDeadzone` | `uint8` | 旋转模式：入角死区 |
| `+17` | `Byte 21` | `RotAnticlockwise` | `uint8` | 旋转模式：`0` = 顺时针，`1` = 逆时针 |
| `+18` | `Byte 22` | `RotRelativeMode` | `uint8` | 旋转模式：`0` = 绝对模式，`1` = 相对模式 |
| `+19` | `Byte 23` | `RotRwsEnabled` | `uint8` | 旋转模式：是否启用 RWS (旋转方向盘模拟) |
| `+20` | `Byte 24` | `RotRws` | `uint8` | 旋转模式：RWS 转向灵敏度 (默认 80) |
| `+21` | `Byte 25` | `RotSensAxis` | `uint8` | 旋转模式：轴灵敏度 (% / 360°) |
| `+22` | `Byte 26` | `RotSmoothing` | `uint8` | 旋转模式：滤波平滑度 (取值 0~50，内部存储带 +1 偏移) |
| `+23` | `Byte 27` | `RotFlickTime` | `uint8` | 旋转模式：Flick 甩头回正时间 (ms) |
| `+24` | `Byte 28` | `RotKeepValue` | `uint8` | 旋转模式：摇杆回中时是否保持上一次的值 (`0/1`) |

---

### 5. Gyro Settings Section (陀螺仪总开关)
- **SectionIndex**: `102 (GYRO_SETTINGS)`
- **总有效长度**: 4 字节

| 相对偏移 | 绝对偏移 | 字段名 | 类型 | 说明 |
| :---: | :---: | :--- | :---: | :--- |
| `+0` | `Byte 4` | `ProfileIndex` | `uint8` | Profile 索引 (0 ~ 12) |
| `+1` | `Byte 5` | `SectionIndex` | `uint8` | 固定为 `102` |
| `+2` | `Byte 6` | `GyroMode` | `uint8` | `0=OFF`, `1=ALWAYS_ON`, `2=TOUCH_OFF`, `3=TOUCH_ON`, `4=AXIS_ABSOLUTE` |
| `+3` | `Byte 7` | `EngagePin` | `uint8` | 激活引脚绑定：电容触控表面 (`TOUCH_IN`) 或物理按键引脚值 |

---

### 6. Gyro Axis Section (陀螺仪各轴)
- **SectionIndex**: `103 (GYRO_X)`, `104 (GYRO_Y)`, `105 (GYRO_Z)`
- **总有效长度**: 41 字节

| 相对偏移 | 绝对偏移 | 字段名 | 类型 | 说明 |
| :---: | :---: | :--- | :---: | :--- |
| `+0` | `Byte 4` | `ProfileIndex` | `uint8` | Profile 索引 (0 ~ 12) |
| `+1` | `Byte 5` | `SectionIndex` | `uint8` | `103`, `104` 或 `105` |
| `+2 ~ +5` | `Byte 6~9` | `ActionsNegative` | `uint8[4]` | 轴负向旋转触发动作组 (最多 4 个并发键码) |
| `+6 ~ +9` | `Byte 10~13`| `ActionsPositive` | `uint8[4]` | 轴正向旋转触发动作组 (最多 4 个并发键码) |
| `+10` | `Byte 14` | `MinAngle` | `int8` | 绝对轴模式下的最小限制角度 (-90° ~ 90°) |
| `+11` | `Byte 15` | `MaxAngle` | `int8` | 绝对轴模式下的最大限制角度 (-90° ~ 90°) |
| `+12 ~ +25`| `Byte 16~29`| `LabelNegative` | `char[14]` | 负向旋转动作标签文本 |
| `+26 ~ +39`| `Byte 30~43`| `LabelPositive` | `char[14]` | 正向旋转动作标签文本 |
| `+40` | `Byte 44` | `Sens` | `uint8` | 相对于当前鼠标 DPI 的灵敏度百分比 (1 ~ 200%) |

---

## 七、枚举与键码速查表

在 Section 中配置映射动作时，填写的 1 字节整数键码对应如下范围：

| 键码区间 | 类别 | 包含内容示例 |
| :---: | :--- | :--- |
| **`0`** | `KEY_NONE` | 空动作 / 无映射 |
| **`4 ~ 153`** | 标准键盘按键 | `KEY_A ~ KEY_Z (4~29)`, `KEY_1 ~ KEY_0 (30~39)`, `ENTER(40)`, `SPACE(44)`, `F1~F12 (58~69)`, `小键盘按键(83~99)`, `F13~F24 (104~115)`, `多媒体音量/静音(127~129)` |
| **`154 ~ 161`** | 键盘修饰键 | `Ctrl_L(154)`, `Shift_L(155)`, `Alt_L(156)`, `Win_L(157)`, `Ctrl_R(158)`, `Shift_R(159)`, `Alt_R(160)`, `Win_R(161)` |
| **`162 ~ 173`** | 鼠标按键与轴 | `鼠标左键(162)`, `中键(163)`, `右键(164)`, `前进/后退(165~166)`, `滚轮上下(167~168)`, `鼠标移动模拟 X/Y (169~172)` |
| **`174 ~ 189`** | 游戏手柄标准键 | `DPAD_UP/DOWN/LEFT/RIGHT (174~177)`, `START(178)`, `SELECT(179)`, `L3(180)`, `R3(181)`, `L1(182)`, `R1(183)`, `GUIDE/HOME(184)`, `A/B/X/Y (186~189)` |
| **`190 ~ 201`** | 游戏手柄模拟轴 | `左摇杆轴 LX/LY/LZ (190~192)`, `右摇杆轴 RX/RY/RZ (193~195)`, 反向轴 `(196~201)` |
| **`202 ~ 264`** | 内部执行过程 (PROC) | `切换到 Profile 0~12 (202~214)`<br>`调参 UP/DOWN/DPI/死区 (215~220)`<br>`触发校准 CALIBRATE (221)`<br>`重启 RESTART (222)`<br>`进刷机模式 BOOTSEL (223)`<br>`恢复出厂 RESET_FACTORY (224)`<br>`执行宏 MACRO 1~8 (230~237)`<br>`切换滚轮模式 0~4 (238~242)`<br>`休眠 SLEEP (244)`<br>`无线配对 PAIR (245)` |

---

## 八、本地 `.ctrl` 文件二进制存储规范

上位机界面中点击 **"Save to file"** 导出的本地 `.ctrl` 文件是该 Profile 的完整二进制镜像：

1. **结构**：由该 Profile 包含的所有 Section（排除 `HOME` 按键）顺序平铺连接组成，共计约 34 个 Section 块。
2. **块长度**：每个 Section 块固定占用 **60 字节**。
3. **数据清洗**：导出时，截掉第 0 字节的 `ProfileIndex`（以允许将文件导入到任意其他编号的 Profile 槽位中），后续 Payload 逐字节填充至 60 字节。
4. **导入还原**：导入 `.ctrl` 文件时，上位机以 60 字节为步长切片，在头部拼上目标 `ProfileIndex`，通过调用 `SECTION_SET` 逐条写入手柄板载 Flash。
