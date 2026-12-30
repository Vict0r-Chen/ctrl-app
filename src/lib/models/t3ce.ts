// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

// GameSir Tarantula 3 CE in Alpakka mode. Every difference with Alpakka is
// defined in this file.

import { SectionIndex, ConfigIndex } from 'lib/ctrl'
import { HID } from 'lib/hid'
import { ButtonLayout, LedBarPattern, ModelDefinition } from 'lib/models/model'

// Top center buttons, 3 rows x 2 columns above the cover art, in the same
// order as on the controller: C1 C4 / C2 C3 / View Menu.
const TOP_X = [1080, 1600]
const TOP_Y = [20, 200, 380]
const TOP_W = 480
const TOP_H = 150
const top = (col: number, row: number, tag: string): ButtonLayout => {
  return {rect: [TOP_X[col], TOP_Y[row], TOP_W, TOP_H], tag}
}

// 5 white LEDs laid out as `x xxx x`, driven in 3 groups: bit 0 = center LED,
// bit 1 = inner pair, bit 2 = outer pair. Patterns light 1 to 5 LEDs, the
// first 4 match GameSir Connect profiles 1-4.
const LED_COUNT = [0b001, 0b010, 0b101, 0b110, 0b111]

// Home lights all LEDs. Home + dpad up / right / down / left lights 1-4 LEDs:
// tap (profiles 1-4) steady, hold (5-8) breathing, double tap (9-12) double
// flash.
function getProfileLed(profileIndex: number): LedBarPattern {
  if (profileIndex == 0) return {mask: 0b111}
  if (profileIndex < 1 || profileIndex > 12) return {mask: 0}
  const mask = LED_COUNT[(profileIndex - 1) % 4]
  if (profileIndex >= 9) return {mask, anim: 'double'}
  if (profileIndex >= 5) return {mask, anim: 'breathe'}
  return {mask}
}

// Adjusting a setting on the controller lights preset + 1 LEDs, flashing.
function getTuneLed(presetIndex: number): LedBarPattern {
  return {mask: LED_COUNT[presetIndex] ?? 0, anim: 'flash'}
}

export const T3CE: ModelDefinition = {
  name: 'GameSir-Tarantula 8K',
  deviceId: 4,
  usbIds: [
    {vendorId: 0x3537, productId: 0xAC80},
    {vendorId: 0x3537, productId: 0xAA80},
  ],
  usbProductName: 'GameSir-Tarantula 8K',
  // Reported version is the GameSir firmware version (V9.01 = 9.0.1).
  minFirmware: [9, 0, 1],
  firmwareNote: 'Update the firmware with the GameSir tools.',
  // No scroll wheel, its section indexes are used by buttons T2 and T3.
  hasRotary: false,
  // Extra buttons reuse section indexes that are free on this model (0, 62,
  // 63) or unused because there is no scroll wheel (29, 30). They are placed
  // where Alpakka has no buttons (top center and the scroll wheel area).
  extraButtons: [
    {section: 0,  title: 'Button C1', layout: top(0, 0, 'C1')},
    {section: 62, title: 'Button C4', layout: top(1, 0, 'C4')},
    {section: 63, title: 'Button T1', layout: {column: '16/18', row: '17/19', tag: 'T1'}},
    {section: 29, title: 'Button T2', layout: {column: '16/18', row: '19/21', tag: 'T2'}},
    {section: 30, title: 'Button T3', layout: {column: '16/18', row: '21/23', tag: 'T3'}},
  ],
  // Alpakka sections whose icons are hidden by the cover art.
  layoutOverrides: {
    [SectionIndex.SELECT_2]: top(0, 1, 'C2'),
    [SectionIndex.START_2]:  top(1, 1, 'C3'),
    [SectionIndex.SELECT_1]: top(0, 2, 'View'),
    [SectionIndex.START_1]:  top(1, 2, 'Menu'),
  },
  // Cover art on top of the Alpakka template, which still provides the button
  // icons and the stick / gyro panels.
  profileTemplate: '/assets/profile_template_t3ce.svg',
  ledBar: {
    // Measured from the physical controller, the center three spread a bit
    // so 14% dots (sidebar, tune pages) do not touch.
    positions: [7, 31.5, 50, 68.5, 93],
    groups: [0b100, 0b010, 0b001, 0b010, 0b100],
    // Between the View / Menu row and the Home button of the cover art.
    rect: [1482, 875, 200, 70],
    pattern: getProfileLed,
    tunePattern: getTuneLed,
  },
  // Same as Alpakka: tap / hold of each direction side by side, then double tap.
  profileOrder: [0, 1, 5, 2, 6, 3, 7, 4, 8, 9, 10, 11, 12],
  // 4000 and 8000 Hz use USB high speed.
  pollingRates: [250, 1000, 4000, 8000],
  // V shaped strip and Home button, shared by all profiles.
  hasLighting: true,
  // Always powered by USB, no RP2040 bootloader and no wireless.
  unsupportedProcs: [HID.PROC_BOOTSEL, HID.PROC_PAIR, HID.PROC_SLEEP],
  // Single gyro, and the touch sensors have no polarity setting. Touch
  // sensitivity is hidden until the firmware maps its presets to thresholds.
  unsupportedConfigs: [
    ConfigIndex.SWAP_GYROS,
    ConfigIndex.TOUCH_INVERT_POLARITY,
    ConfigIndex.SENS_TOUCH,
  ],
}
