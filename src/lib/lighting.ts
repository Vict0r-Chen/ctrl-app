// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

// Global lighting (light strip + Home button), stored in the controller as 20
// bytes in GameSir lighting format, and exchanged as 4 configs (LIGHT_MODE,
// LIGHT_SPEED, LIGHT_COLOR, LIGHT_HOME_COLOR).

import { ConfigIndex } from 'lib/ctrl'
import { PresetWithValues } from 'lib/tunes'

export enum LightMode {
  OFF = 0,
  SOLID = 1,
  BREATHING = 2,
  PHANTOM = 3,
  RAINBOW = 4,
  RADAR = 5,
}

export interface HSV {
  h: number  // 0-360.
  s: number  // 0-100.
  v: number  // 0-100.
}

export interface Lighting {
  mode: LightMode
  brightness: number[]  // Per mode SOLID..RADAR (index = mode - 1), 0-100.
  speed: number[]       // Per mode BREATHING..RADAR (index = mode - 2), 0-100.
  hueOffset: number[]   // PHANTOM, RAINBOW, 0-100.
  color: HSV            // V strip.
  home: HSV             // Home button.
}

export interface LightModeInfo {
  mode: LightMode
  name: string
  color: boolean        // Strip color is used.
  brightness: boolean
  speed: boolean
  hueOffset: boolean
}

// Which settings apply to each mode, same as GameSir Connect.
export const LIGHT_MODES: LightModeInfo[] = [
  {mode: LightMode.OFF,       name: 'Off',       color: false, brightness: false, speed: false, hueOffset: false},
  {mode: LightMode.SOLID,     name: 'Solid',     color: true,  brightness: true,  speed: false, hueOffset: false},
  {mode: LightMode.BREATHING, name: 'Breathing', color: true,  brightness: true,  speed: true,  hueOffset: false},
  {mode: LightMode.PHANTOM,   name: 'Phantom',   color: false, brightness: true,  speed: true,  hueOffset: true},
  {mode: LightMode.RAINBOW,   name: 'Rainbow',   color: false, brightness: true,  speed: true,  hueOffset: true},
  {mode: LightMode.RADAR,     name: 'Radar',     color: true,  brightness: true,  speed: false, hueOffset: false},
]

export const LIGHT_CONFIGS = [
  ConfigIndex.LIGHT_MODE,
  ConfigIndex.LIGHT_SPEED,
  ConfigIndex.LIGHT_COLOR,
  ConfigIndex.LIGHT_HOME_COLOR,
]

// Configs in LIGHT_CONFIGS order -> Lighting.
export function lightingFromConfigs(configs: PresetWithValues[]): Lighting {
  const bytes: number[] = []
  for (let config of configs) bytes.push(config.presetIndex, ...config.values)
  const hsv = (offset: number) => ({
    h: (bytes[offset] << 8) | bytes[offset + 1],
    s: bytes[offset + 2],
    v: bytes[offset + 3],
  })
  return {
    mode: bytes[0],
    brightness: bytes.slice(1, 6),
    speed: bytes.slice(6, 10),
    hueOffset: bytes.slice(10, 12),
    color: hsv(12),
    home: hsv(18),  // LIGHT_COLOR is padded to 6 bytes.
  }
}

// Lighting -> preset and values for one of LIGHT_CONFIGS.
export function lightingToConfig(lighting: Lighting, index: ConfigIndex): PresetWithValues {
  const hsv = (color: HSV) => [color.h >> 8, color.h & 0xff, color.s, color.v]
  let bytes: number[] = []
  if (index == ConfigIndex.LIGHT_MODE) bytes = [lighting.mode, ...lighting.brightness]
  if (index == ConfigIndex.LIGHT_SPEED) bytes = [...lighting.speed, ...lighting.hueOffset]
  if (index == ConfigIndex.LIGHT_COLOR) bytes = hsv(lighting.color)
  if (index == ConfigIndex.LIGHT_HOME_COLOR) bytes = hsv(lighting.home)
  return {presetIndex: bytes[0], values: bytes.slice(1)}
}

// Config that stores each setting.
export function lightingConfigOf(setting: 'mode' | 'brightness' | 'speed' | 'hueOffset' | 'color' | 'home') {
  if (setting == 'mode' || setting == 'brightness') return ConfigIndex.LIGHT_MODE
  if (setting == 'speed' || setting == 'hueOffset') return ConfigIndex.LIGHT_SPEED
  if (setting == 'color') return ConfigIndex.LIGHT_COLOR
  return ConfigIndex.LIGHT_HOME_COLOR
}

// CSS color of an HSV value, for previews.
export function hsvToCss(color: HSV, brightness = 100) {
  const s = color.s / 100
  const v = (color.v / 100) * (brightness / 100)
  const l = v * (1 - s / 2)
  const sl = (l == 0 || l == 1) ? 0 : (v - l) / Math.min(l, 1 - l)
  return `hsl(${color.h}deg, ${Math.round(sl * 100)}%, ${Math.round(l * 100)}%)`
}
