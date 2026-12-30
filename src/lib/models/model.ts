// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

// Definition of a controller model. The UI adapts to the hardware of each model
// only through this definition, so components do not need to check for
// specific models.

import { ConfigIndex } from 'lib/ctrl'
import { HID } from 'lib/hid'

export type ButtonTagIcon = 'view' | 'menu' | 'minus' | 'plus'

// Position of a section in the profile page.
export interface ButtonLayout {
  column?: number | string
  row?: number | string
  rect?: [number, number, number, number]  // x, y, width, height in template pixels.
  cls?: string
  tag?: string          // Button name, for buttons not drawn in the template image.
  tagIcon?: ButtonTagIcon  // Crisp vector silkscreen icon tag (e.g. View/Menu/Minus/Plus).
}

// Model specific button, using a section index that has no meaning (or a
// different one) on Alpakka. Uses the regular button section format.
export interface ExtraButton {
  section: number
  title: string  // Section title.
  layout: ButtonLayout
}

// Animation of the lit LEDs, steady when undefined.
// breathe: 2 s fade in and out. double: two short flashes every 1.2 s.
// flash: 4 Hz blinking.
export type LedBarAnimation = 'breathe' | 'double' | 'flash'

export interface LedBarPattern {
  mask: number  // LED groups that are lit.
  anim?: LedBarAnimation
}

// Profile LEDs laid out in a horizontal bar, instead of the Alpakka diamond.
export interface LedBar {
  positions: number[]  // Horizontal position of each LED (%).
  groups: number[]     // Pattern bit that drives each LED.
  rect: [number, number, number, number]  // Position in the profile page, template pixels.
  pattern: (profileIndex: number) => LedBarPattern
  // LEDs while adjusting a setting on the controller (protocol, sensitivity,
  // deadzone), by preset index.
  tunePattern: (presetIndex: number) => LedBarPattern
}

export interface TouchSensPreset {
  index: number
  name: string
  desc: string
  defaultValue: number
}

export interface TouchSensChannel {
  title: string
  desc?: string
  configIndex: ConfigIndex
  defaultValue?: number
  presets?: TouchSensPreset[]
}

// Custom touch sensitivity scale for models that use a dedicated touch IC
// instead of Alpakka's raw RC charge time in microseconds.
export interface TouchSensConfig {
  unit: string
  min: number
  max: number
  step: number
  slider?: boolean
  // Single continuous slider per channel without Low/Mid/High preset tiers.
  singleSlider?: boolean
  presets?: TouchSensPreset[]
  // Optional per-zone independent touch channels (e.g. Right stick CH0 + ABXY CH1).
  channels?: TouchSensChannel[]
}

export interface UsbDeviceId {
  vendorId: number
  productId: number
}

export interface GyroEngagePin {
  pin: number
  label: string
}

export interface ModelDefinition {
  name: string
  // Older firmware shows the "Firmware update required" dialog.
  minFirmware: number[]
  // Where to get the firmware, or a note when there is no link.
  firmwareLink?: string
  firmwareNote?: string
  // Ctrl protocol device id (byte 1), for models identified by it.
  deviceId?: number
  // USB VID/PID pairs that uniquely identify this controller model and UI.
  usbIds?: UsbDeviceId[]
  // USB product name, for controllers that do not report 'Alpakka'.
  usbProductName?: string
  // Scroll wheel (ROTARY_UP / ROTARY_DOWN sections).
  hasRotary: boolean
  extraButtons: ExtraButton[]
  // Different position (or tag) of Alpakka sections in the profile page.
  layoutOverrides: {[section: number]: ButtonLayout}
  // Optional model-specific section titles (e.g. L6/R6 back paddles on T3U).
  sectionTitles?: {[section: number]: string}
  // Optional custom list of gyro engage pins (surface/button picker).
  gyroEngagePins?: GyroEngagePin[]
  // Image drawn on top of the Alpakka profile template.
  profileTemplate?: string
  // Undefined for the Alpakka diamond LEDs.
  ledBar?: LedBar
  // Profiles order in the sidebar, profiles with similar LED patterns together.
  profileOrder: number[]
  // Supported polling rates in Hz, empty if not configurable.
  pollingRates: number[]
  // Global lighting settings (CONFIG LIGHT_*).
  hasLighting: boolean
  // Optional model-specific touch sensitivity scale (undefined = Alpakka μs).
  touchSens?: TouchSensConfig
  // Procedures not offered in the action picker.
  unsupportedProcs: HID[]
  // Settings not shown (advanced settings, and settings pages like SENS_TOUCH).
  unsupportedConfigs: ConfigIndex[]
}
