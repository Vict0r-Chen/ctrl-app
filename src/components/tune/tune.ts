// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2023, Input Labs Oy.

import { Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { Router, ActivatedRoute } from '@angular/router'
import { LedComponent } from 'components/led/led'
import { LedBarComponent } from 'components/led/led_bar'
import { InputNumberComponent } from 'components/input_number/input_number'
import { WebusbService } from 'services/webusb'
import { ConfigIndex } from 'lib/ctrl'
import { Device } from 'lib/device'
import { ModelDefinition } from 'lib/models'

interface Modes {
  [key: string]: Mode
}

interface ChannelGroup {
  title: string
  desc?: string
  configIndex: ConfigIndex
  presets: Preset[]
}

interface Mode {
  url: string,
  title: string,
  unit: string,
  min: number,
  max: number,
  step: number,
  decimals?: number,
  factor?: number,
  displayReversed: boolean,
  configIndex: ConfigIndex,
  presets: Preset[]
  channels?: ChannelGroup[]
  isSupported?: (model: ModelDefinition) => boolean  // Only for some models.
  getPresets?: (model: ModelDefinition) => Preset[]  // Presets depending on the model.
  slider?: boolean       // Show an inline range slider alongside the number stepper.
  singleSlider?: boolean // Single continuous slider per channel without preset buttons.
  fixedOnly?: boolean    // Presets have no editable values.
  confirmTitle?: string  // Confirmation before changing the preset.
  confirm?: string
  // Only confirm some changes (eg. polling rate: only when the USB speed changes).
  confirmIf?: (from: number | undefined, to: number) => boolean
}

interface Preset {
  index: number,
  name: string,
  desc: string,
  value?: number,
  fixed?: string,
  invalid?: boolean,
  leds?: number,   // Alpakka LED animation, not shown when undefined.
  blink?: number,
  readonly?: boolean,
  hidden?: boolean,
}

interface PendingWrite {
  configIndex: ConfigIndex
  preset: Preset
  presets: Preset[]
}

@Component({
  selector: 'app-tune',
  standalone: true,
  imports: [
    CommonModule,
    LedComponent,
    LedBarComponent,
    InputNumberComponent,
  ],
  templateUrl: './tune.html',
  styleUrls: ['./tune.sass']
})
export class TuneComponent {
  device?: Device
  modes: Modes = modes
  mode: Mode
  title: string = ''
  dialogProtocol: any
  dialogProtocolConfirmFunc: any
  pendingWrites = new Map<ConfigIndex, PendingWrite>()
  saving = false

  constructor(
    private router: Router,
    private activatedRoute: ActivatedRoute,
    public webusb: WebusbService,
  ) {
    this.mode = this.modes['protocol']  // Default to avoid compiler complains.
    activatedRoute.data.subscribe((data) => {
      this.mode = this.modes[data['mode'] as string]
    })
  }

  ngOnInit() {
    if (!this.webusb.selectedDevice) return
    this.device = this.webusb.selectedDevice
    // Avoid tune options not in dongle.
    if (this.webusb.isDongle()) {
      if (['protocol', 'mouse_sens', 'touch_sens', 'deadzone', 'polling_rate'].includes(this.mode.url)) {
        this.router.navigate(['/'])
      }
    }
    const model = this.device.getModel()
    if (this.mode.isSupported && !this.mode.isSupported(model)) {
      this.router.navigate(['/'])
      return
    }
    if (this.mode.configIndex == ConfigIndex.SENS_TOUCH && model.touchSens) {
      const cfg = model.touchSens
      const channels = cfg.channels?.map((ch) => ({
        title: ch.title,
        desc: ch.desc,
        configIndex: ch.configIndex,
        presets: cfg.singleSlider
          ? [{
              index: 0,
              name: ch.title,
              desc: '',
              value: ch.defaultValue ?? 50,
            }]
          : (ch.presets ?? []).map((p) => ({
              index: p.index,
              name: p.name,
              desc: p.desc,
              value: p.defaultValue,
              leds: 0b0010,
              blink: 0,
            })),
      }))
      const singlePresets = (cfg.presets ?? []).map((p) => ({
        index: p.index,
        name: p.name,
        desc: p.desc,
        value: p.defaultValue,
        leds: 0b0010,
        blink: 0,
      }))
      this.mode = {
        ...this.mode,
        unit: cfg.unit,
        min: cfg.min,
        max: cfg.max,
        step: cfg.step,
        factor: 1,
        decimals: 0,
        slider: !!cfg.slider,
        singleSlider: !!cfg.singleSlider,
        channels: channels && channels.length > 0 ? channels : undefined,
        presets: channels && channels.length > 0 ? channels[0].presets : singlePresets,
      }
    } else if (this.mode.getPresets) {
      this.mode = {...this.mode, presets: this.mode.getPresets(model)}
    } else {
      this.mode = {...this.mode, presets: this.mode.presets.map((p) => ({...p}))}
    }
    this.init()
  }

  async init() {
    // Wait until the device is ready.
    await this.device!.waitUntilReady()
    // Fetch.
    await this.getPreset()
  }

  hasChannels() {
    return !!(this.mode.channels && this.mode.channels.length > 0)
  }

  getPresets(presets: Preset[] = this.mode.presets) {
    if (this.mode.displayReversed) return presets.slice().reverse()
    else return presets
  }

  async fetchConfigInto(configIndex: ConfigIndex, presets: Preset[]) {
    const tunes = this.webusb.selectedDevice!.tunes
    const presetWithValues = await tunes.getPreset(configIndex)
    if (!this.mode.fixedOnly) {
      const factor = this.mode.factor || 1
      const rawMin = Math.round(this.mode.min / factor)
      const rawMax = Math.round(this.mode.max / factor)
      if (this.mode.singleSlider && presets.length > 0) {
        const activeIdx = presetWithValues.presetIndex
        const val = presetWithValues.values[activeIdx] ?? presetWithValues.values[0]
        if (val !== undefined && val >= rawMin && val <= rawMax) {
          presets[0].value = val
        }
        return
      }
      for (let [index, preset] of presets.entries()) {
        const val = presetWithValues.values[index]
        if (this.mode.slider && (val === undefined || val < rawMin || val > rawMax)) {
          continue
        }
        preset.value = val
      }
    }
  }

  async getPreset() {
    if (this.mode.channels && this.mode.channels.length > 0) {
      for (const channel of this.mode.channels) {
        try {
          await this.fetchConfigInto(channel.configIndex, channel.presets)
        } catch (error) {
          console.warn(`Failed to fetch touch channel ${channel.title}:`, error)
        }
      }
      return
    }
    await this.fetchConfigInto(this.mode.configIndex, this.mode.presets)
  }

  setPresetConfirm(
    preset: Preset,
    configIndex: ConfigIndex = this.mode.configIndex,
    presets: Preset[] = this.mode.presets,
  ) {
    const from = this.getActive(configIndex, presets)?.index
    if (this.mode.confirm && (!this.mode.confirmIf || this.mode.confirmIf(from, preset.index))) {
      this.dialogProtocolConfirmFunc = () => this.queuePresetWrite(configIndex, preset, presets)
      this.showDialogProtocol()
    }
    else this.queuePresetWrite(configIndex, preset, presets)
  }

  async setPreset(configIndex: ConfigIndex, preset: Preset, presets: Preset[]) {
    const tunes = this.webusb.selectedDevice!.tunes
    if (this.mode.singleSlider) {
      const val = preset.value ?? this.mode.min
      await tunes.setPreset(configIndex, 0, [val, val, val])
      return
    }
    await tunes.setPreset(
      configIndex,
      preset.index,
      presets.map((p) => p.value ?? this.mode.min),
    )
  }

  setValue(
    preset: Preset,
    value: number,
    configIndex: ConfigIndex = this.mode.configIndex,
    presets: Preset[] = this.mode.presets,
  ) {
    preset.value = value
    this.queuePresetWrite(configIndex, preset, presets)
  }

  setSliderValue(
    preset: Preset,
    event: Event,
    configIndex: ConfigIndex = this.mode.configIndex,
    presets: Preset[] = this.mode.presets,
  ) {
    const raw = Number((event.target as HTMLInputElement).value)
    const factor = this.mode.factor || 1
    const clamped = Math.min(
      Math.max(Math.round(raw / factor), Math.round(this.mode.min / factor)),
      Math.round(this.mode.max / factor),
    )
    preset.value = clamped
    this.queuePresetWrite(configIndex, preset, presets)
  }

  queuePresetWrite(configIndex: ConfigIndex, preset: Preset, presets: Preset[]) {
    this.pendingWrites.set(configIndex, {configIndex, preset, presets})
    if (!this.saving) this.flushPresetWrites()
  }

  async flushPresetWrites() {
    this.saving = true
    try {
      while (this.pendingWrites.size > 0) {
        const nextEntry = this.pendingWrites.entries().next().value as [ConfigIndex, PendingWrite]
        this.pendingWrites.delete(nextEntry[0])
        const write = nextEntry[1]
        await this.setPreset(write.configIndex, write.preset, write.presets)
      }
    } finally {
      this.saving = false
    }
  }

  getActive(
    configIndex: ConfigIndex = this.mode.configIndex,
    presets: Preset[] = this.mode.presets,
  ) {
    const tunes = this.webusb.selectedDevice!.tunes
    const preset = tunes.presets[configIndex]
    if (preset === undefined) return undefined
    const presetIndex = preset!.presetIndex
    return presets.filter((p) => p.index === presetIndex).pop() as Preset
  }

  getModel() {
    return this.device?.getModel()
  }

  isActive(
    preset: Preset,
    configIndex: ConfigIndex = this.mode.configIndex,
    presets: Preset[] = this.mode.presets,
  ) {
    return preset === this.getActive(configIndex, presets) ? 'selected' : ''
  }

  showDialogProtocol() {
    this.dialogProtocol = document.getElementById('dialog-protocol')
    this.dialogProtocol.showModal()
  }

  hideDialogProtocol(): boolean {
    this.dialogProtocol.close()
    return true
  }

  confirmDialogProtocol() {
    this.dialogProtocolConfirmFunc()
  }
}

// Polling rate (GLOBAL_POLLING_RATE in protocol v2), preset is the rate in
// steps of 125 Hz. Rates above 1000 Hz use USB high speed.
const POLLING_RATE_STEP = 125
const isHighSpeed = (presetIndex: number) => presetIndex * POLLING_RATE_STEP > 1000

function getPollingRatePresets(model: ModelDefinition): Preset[] {
  return model.pollingRates.map((rate) => {
    const index = rate / POLLING_RATE_STEP
    const interval = 1000000 / rate  // Microseconds.
    return {
      index,
      name: `${rate} Hz`,
      desc: isHighSpeed(index) ? 'High speed' : 'Full speed',
      fixed: interval >= 1000 ? `${interval / 1000} ms` : `${interval} µs`,
      readonly: true,
    }
  })
}

const modes: Modes = {
  protocol: {
    configIndex: ConfigIndex.PROTOCOL,
    url: 'protocol',
    title: 'Communication protocol',
    fixedOnly: true,
    confirmTitle: 'Protocol change',
    confirm: 'The device will restart using a different protocol, you may have to pair the device again.',
    unit: '',
    min: 0,
    max: 0,
    step: 0,
    displayReversed: false,
    presets: [
      {index: 0, name: 'Windows', desc:'',                fixed:'XInput', leds:0b0001, blink:0b1000, readonly:true},
      {index: 1, name: 'Linux',   desc:'and Steam Deck',  fixed:'XPad',   leds:0b0001, blink:0b0100, readonly:true},
      {index: 2, name: 'Generic', desc:'aka DirectInput', fixed:'HID',    leds:0b0001, blink:0b0010, readonly:true},
    ]
  },
  polling_rate: {
    configIndex: ConfigIndex.POLLING_RATE,
    url: 'polling_rate',
    title: 'Polling rate',
    unit: '',
    min: 0,
    max: 0,
    step: 0,
    displayReversed: false,
    isSupported: (model) => model.pollingRates.length > 0,
    getPresets: getPollingRatePresets,
    fixedOnly: true,
    confirmTitle: 'Polling rate change',
    confirm: 'Switching between USB full speed (up to 1000 Hz) and high speed (above 1000 Hz) makes the controller reconnect (when not holding Home).',
    // Rates within the same USB speed apply immediately, without reconnecting.
    confirmIf: (from, to) => from === undefined || isHighSpeed(from) != isHighSpeed(to),
    presets: []
  },
  touch_sens: {
    configIndex: ConfigIndex.SENS_TOUCH,
    url: 'touch_sens',
    title: 'Touch sensitivity',
    isSupported: (model) => !model.unsupportedConfigs.includes(ConfigIndex.SENS_TOUCH),
    unit: 'μs',
    min: 0,
    max: 25,
    step: 0.1,
    factor: 0.1,
    decimals: 1,
    displayReversed: true,
    presets: [
      {index: 0, name: 'Auto low',  desc: 'More stable',     leds:0b0010, blink:0b0100, hidden:true},
      {index: 1, name: 'Auto mid',  desc: 'Default',         leds:0b0010, blink:0b1000, hidden:true},
      {index: 2, name: 'Auto high', desc: 'More responsive', leds:0b0010, blink:0b0001, hidden:true},
      {index: 3, name: 'Custom 2',  desc: '',                leds:0b0010, blink:0b1100},
      {index: 4, name: 'Custom 1',  desc: '',                leds:0b0010, blink:0b1001},
    ]
  },
  mouse_sens: {
    configIndex: ConfigIndex.SENS_MOUSE,
    url: 'mouse_sens',
    title: 'Mouse sensitivity',
    unit: 'DPI',
    min: 80,
    max: 4000,
    step: 80,
    factor: 80,
    decimals: 0,
    displayReversed: true,
    presets: [
      {index: 0, name: 'Low',  desc: 'Recommended for 1080p', leds:0b0100, blink:0b1000},
      {index: 1, name: 'Mid',  desc: 'Recommended for 1440p', leds:0b0100, blink:0b0001},
      {index: 2, name: 'High', desc: 'Recommended for 4K',    leds:0b0100, blink:0b0010},
    ]
  },
  deadzone: {
    configIndex: ConfigIndex.DEADZONE,
    url: 'deadzone',
    title: 'Thumbstick deadzone',
    unit: '%',
    min: 0,
    max: 99,
    step: 1,
    displayReversed: true,
    presets: [
      {index: 0, name: 'Low',  desc: 'Smaller center radius', leds:0b1000, blink:0b0100},
      {index: 1, name: 'Mid',  desc: '',                      leds:0b1000, blink:0b0010},
      {index: 2, name: 'High', desc: 'Bigger center radius',  leds:0b1000, blink:0b0001},
    ]
  }
}
