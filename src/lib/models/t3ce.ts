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
// bit 1 = inner pair, bit 2 = outer pair. Home shows all LEDs, profiles 1-6
// are steady and 7-12 repeat the same patterns breathing. Patterns 1-4 match
// GameSir Connect.
const LED_PATTERNS = [0b001, 0b010, 0b101, 0b110, 0b011, 0b100]

function getProfileLed(profileIndex: number): LedBarPattern {
  if (profileIndex == 0) return {mask: 0b111, breathe: false}
  if (profileIndex < 1 || profileIndex > 12) return {mask: 0, breathe: false}
  return {
    mask: LED_PATTERNS[(profileIndex - 1) % 6],
    breathe: profileIndex >= 7,
  }
}

export const T3CE: ModelDefinition = {
  name: 'GameSir T3CE',
  deviceId: 4,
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
    // Measured from the physical controller.
    positions: [10, 36.5, 50, 63.5, 90],
    groups: [0b100, 0b010, 0b001, 0b010, 0b100],
    // Between the View / Menu row and the Home button of the cover art.
    rect: [1482, 875, 200, 70],
    pattern: getProfileLed,
  },
  profileOrder: [0, 1, 7, 2, 8, 3, 9, 4, 10, 5, 11, 6, 12],
  // 4000 and 8000 Hz use USB high speed.
  pollingRates: [250, 1000, 4000, 8000],
  // V shaped strip and Home button, shared by all profiles.
  hasLighting: true,
  // Always powered by USB, no RP2040 bootloader and no wireless.
  unsupportedProcs: [HID.PROC_BOOTSEL, HID.PROC_PAIR, HID.PROC_SLEEP],
  // Single gyro, and the touch sensors have no polarity setting.
  unsupportedConfigs: [ConfigIndex.SWAP_GYROS, ConfigIndex.TOUCH_INVERT_POLARITY],
}
