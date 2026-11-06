// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

import { Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { Router } from '@angular/router'
import { WebusbService } from 'services/webusb'
import { ConfigIndex } from 'lib/ctrl'
import { Device } from 'lib/device'
import {
  Lighting, LightMode, LightModeInfo, HSV, LIGHT_MODES, LIGHT_CONFIGS,
  lightingFromConfigs, lightingToConfig, hsvToCss,
} from 'lib/lighting'

// Global lighting settings (see ModelDefinition.hasLighting).
@Component({
  selector: 'app-lighting',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './lighting.html',
  styleUrls: ['./lighting.sass'],
})
export class LightingComponent {
  device?: Device
  lighting?: Lighting
  modes = LIGHT_MODES
  ConfigIndex = ConfigIndex  // Template alias.
  // Writes are serialized (the device handles one config request at a time),
  // and only the latest value of each config is sent while dragging sliders.
  pending = new Set<ConfigIndex>()
  busy = false

  constructor(
    private router: Router,
    public webusb: WebusbService,
  ) {}

  ngOnInit() {
    this.device = this.webusb.selectedDevice
    if (!this.device || !this.webusb.isController() || !this.device.getModel().hasLighting) {
      this.router.navigate(['/'])
      return
    }
    this.init()
  }

  async init() {
    await this.device!.waitUntilReady()
    const tunes = this.device!.tunes
    const configs = []
    for (let index of LIGHT_CONFIGS) configs.push(await tunes.getPreset(index))
    this.lighting = lightingFromConfigs(configs)
  }

  getModeInfo(): LightModeInfo {
    return this.modes.filter((x) => x.mode == this.lighting!.mode)[0] || this.modes[0]
  }

  setMode(mode: LightMode) {
    this.lighting!.mode = mode
    this.save(ConfigIndex.LIGHT_MODE)
  }

  getBrightness() {
    return this.lighting!.brightness[this.lighting!.mode - LightMode.SOLID]
  }

  setBrightness(value: number) {
    this.lighting!.brightness[this.lighting!.mode - LightMode.SOLID] = value
    this.save(ConfigIndex.LIGHT_MODE)
  }

  getSpeed() {
    return this.lighting!.speed[this.lighting!.mode - LightMode.BREATHING]
  }

  setSpeed(value: number) {
    this.lighting!.speed[this.lighting!.mode - LightMode.BREATHING] = value
    this.save(ConfigIndex.LIGHT_SPEED)
  }

  getHueOffset() {
    return this.lighting!.hueOffset[this.lighting!.mode - LightMode.PHANTOM]
  }

  setHueOffset(value: number) {
    this.lighting!.hueOffset[this.lighting!.mode - LightMode.PHANTOM] = value
    this.save(ConfigIndex.LIGHT_SPEED)
  }

  setColor(color: HSV, key: 'h' | 's' | 'v', value: number, index: ConfigIndex) {
    color[key] = value
    this.save(index)
  }

  asNumber(event: Event) {
    return Number((event.target as HTMLInputElement).value)
  }

  save(index: ConfigIndex) {
    this.pending.add(index)
    if (!this.busy) this.flush()
  }

  async flush() {
    this.busy = true
    try {
      while (this.pending.size) {
        const index = this.pending.values().next().value as ConfigIndex
        this.pending.delete(index)
        const config = lightingToConfig(this.lighting!, index)
        await this.device!.tunes.setPreset(index, config.presetIndex, config.values)
      }
    } finally {
      this.busy = false
    }
  }

  // Previews.

  getStripBackground() {
    const lighting = this.lighting!
    const info = this.getModeInfo()
    if (lighting.mode == LightMode.OFF) return 'hsl(0deg, 0%, 12%)'
    if (!info.color) {
      const l = 15 + this.getBrightness() * 0.35
      const stops = [0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h}deg, 100%, ${l}%)`)
      return `linear-gradient(to right, ${stops.join(', ')})`
    }
    return hsvToCss(lighting.color, this.getBrightness())
  }

  getHomeBackground() {
    return hsvToCss(this.lighting!.home)
  }

  getHueTrack() {
    const stops = [0, 60, 120, 180, 240, 300, 360].map((h) => `hsl(${h}deg, 100%, 50%)`)
    return `linear-gradient(to right, ${stops.join(', ')})`
  }

  getSaturationTrack(color: HSV) {
    return `linear-gradient(to right, hsl(${color.h}deg, 0%, 50%), hsl(${color.h}deg, 100%, 50%))`
  }

  getValueTrack(color: HSV) {
    return `linear-gradient(to right, black, ${hsvToCss({h: color.h, s: color.s, v: 100})})`
  }
}
