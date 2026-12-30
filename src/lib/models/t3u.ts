// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

// GameSir-Tarantula Ultra (T3U) in Alpakka mode. Every difference with Alpakka
// is defined in this file so T3CE stays untouched.

import { SectionIndex, ConfigIndex } from 'lib/ctrl'
import { HID } from 'lib/hid'
import { PinV1 } from 'lib/pin'
import { ButtonLayout, ButtonTagIcon, LedBarPattern, ModelDefinition } from 'lib/models/model'

// Top center 6 faceplate buttons (3 rows x 2 columns above the cover art),
// leaving a center corridor (x=1535..1625) for T3's vertical callout line to
// the GAMESIR touchpad.
const TOP_X = [1125, 1625]
const TOP_Y = [180, 306, 432]
const TOP_W = 410
const TOP_H = 114
const top = (col: number, row: number, tag: string): ButtonLayout => {
  return {rect: [TOP_X[col], TOP_Y[row], TOP_W, TOP_H], tag}
}
const topIcon = (col: number, row: number, tagIcon: ButtonTagIcon): ButtonLayout => {
  return {rect: [TOP_X[col], TOP_Y[row], TOP_W, TOP_H], tagIcon}
}

// 5 white LEDs laid out as `x xxx x`, driven in 3 groups: bit 0 = center LED,
// bit 1 = inner pair, bit 2 = outer pair. Patterns light 1 to 5 LEDs, the
// first 4 match GameSir Connect profiles 1-4.
const LED_COUNT = [0b001, 0b010, 0b101, 0b110, 0b111]

function getProfileLed(profileIndex: number): LedBarPattern {
  if (profileIndex == 0) return {mask: 0b111}
  if (profileIndex < 1 || profileIndex > 12) return {mask: 0}
  const mask = LED_COUNT[(profileIndex - 1) % 4]
  if (profileIndex >= 9) return {mask, anim: 'double'}
  if (profileIndex >= 5) return {mask, anim: 'breathe'}
  return {mask}
}

function getTuneLed(presetIndex: number): LedBarPattern {
  return {mask: LED_COUNT[presetIndex] ?? 0, anim: 'flash'}
}

// T3 Ultra extra section indexes (64-67) matching firmware CtrlProfileData.h.
const SECTION_EX_L4 = 64
const SECTION_EX_R4 = 65
const SECTION_EX_L5 = 66
const SECTION_EX_R5 = 67

export const T3U: ModelDefinition = {
  name: 'GameSir-Tarantula Ultra',
  deviceId: 5,
  usbIds: [
    {vendorId: 0x3537, productId: 0xAC81},
    {vendorId: 0x3537, productId: 0xAA81},
  ],
  usbProductName: 'GameSir-Tarantula Ultra',
  minFirmware: [9, 0, 1],
  firmwareNote: 'Update the firmware with the GameSir tools.',
  hasRotary: false,
  // All 9 extra programmable buttons beyond the 18 base sections (C2/C3/L6/R6
  // reuse SELECT_2/START_2/L4/R4 for full Alpakka default profile compatibility).
  // Plan B layout: 2x2 shoulder blocks (LT/L4 + LB/T1 on left, R4/RT + T2/RB on
  // right) directly above the matching shoulder cutouts, T3 centered above the
  // GAMESIR touchpad, and the 6 faceplate silkscreen icons in 2x3 below T3.
  extraButtons: [
    {section: 0,             title: 'Button View (C1)', layout: topIcon(0, 0, 'view')},
    {section: 62,            title: 'Button Menu (C4)', layout: topIcon(1, 0, 'menu')},
    {section: SECTION_EX_L4, title: 'Shoulder L4',      layout: {rect: [420, 20, 635, 116], tag: 'L4'}},
    {section: SECTION_EX_R4, title: 'Shoulder R4',      layout: {rect: [2055, 20, 630, 116], tag: 'R4'}},
    {section: SECTION_EX_L5, title: 'Back L5',          layout: {rect: [0, 1110, 480, 130], tag: 'L5', cls: 'overflow'}},
    {section: SECTION_EX_R5, title: 'Back R5',          layout: {rect: [2680, 1110, 480, 130], tag: 'R5'}},
    {section: 63,            title: 'Touchpad T1 (TL)', layout: {rect: [420, 180, 635, 116], tag: 'T1'}},
    {section: 29,            title: 'Touchpad T2 (TR)', layout: {rect: [2055, 180, 630, 116], tag: 'T2'}},
    {section: 30,            title: 'Touchpad T3',      layout: {rect: [1340, 20, 480, 116], tag: 'T3', cls: 'centered-tag'}},
  ],
  layoutOverrides: {
    [SectionIndex.SELECT_2]: top(0, 1, 'LC'),
    [SectionIndex.START_2]:  top(1, 1, 'RC'),
    [SectionIndex.SELECT_1]: topIcon(0, 2, 'minus'),
    [SectionIndex.START_1]:  topIcon(1, 2, 'plus'),
    // Lower back paddles L6/R6 map to Alpakka L4/R4 slots so default Jump/Crouch presets work out of the box.
    [SectionIndex.L4]:       {rect: [0, 1335, 480, 130], tag: 'L6', cls: 'overflow'},
    [SectionIndex.R4]:       {rect: [2680, 1335, 480, 130], tag: 'R6'},
  },
  sectionTitles: {
    [SectionIndex.SELECT_1]: 'Button Minus (-)',
    [SectionIndex.START_1]:  'Button Plus (+)',
    [SectionIndex.SELECT_2]: 'Button LC (C2)',
    [SectionIndex.START_2]:  'Button RC (C3)',
    [SectionIndex.L1]:       'Bumper LB (L1)',
    [SectionIndex.R1]:       'Bumper RB (R1)',
    [SectionIndex.L2]:       'Trigger LT (L2)',
    [SectionIndex.R2]:       'Trigger RT (R2)',
    [SectionIndex.L4]:       'Back L6',
    [SectionIndex.R4]:       'Back R6',
  },
  gyroEngagePins: [
    {pin: PinV1.NONE,       label: 'None'},
    {pin: PinV1.TOUCH_IN,   label: 'Touch (Right stick + ABXY)'},
    {pin: 229,              label: 'Right stick touch'},
    {pin: 230,              label: 'ABXY touch'},
    {pin: PinV1.A,          label: 'A'},
    {pin: PinV1.B,          label: 'B'},
    {pin: PinV1.X,          label: 'X'},
    {pin: PinV1.Y,          label: 'Y'},
    {pin: PinV1.DPAD_LEFT,  label: 'DPad Left'},
    {pin: PinV1.DPAD_RIGHT, label: 'DPad Right'},
    {pin: PinV1.DPAD_UP,    label: 'DPad Up'},
    {pin: PinV1.DPAD_DOWN,  label: 'DPad Down'},
    {pin: PinV1.L1,         label: 'LB (L1)'},
    {pin: PinV1.L2,         label: 'LT (L2)'},
    {pin: PinV1.L3,         label: 'LS (L3)'},
    {pin: 220,              label: 'L4 (Shoulder)'},
    {pin: 222,              label: 'L5 (Back)'},
    {pin: PinV1.L4,         label: 'L6 (Back)'},
    {pin: PinV1.R1,         label: 'RB (R1)'},
    {pin: PinV1.R2,         label: 'RT (R2)'},
    {pin: PinV1.R3,         label: 'RS (R3)'},
    {pin: 221,              label: 'R4 (Shoulder)'},
    {pin: 223,              label: 'R5 (Back)'},
    {pin: PinV1.R4,         label: 'R6 (Back)'},
    {pin: PinV1.SELECT_1,   label: 'Minus (-)'},
    {pin: PinV1.START_1,    label: 'Plus (+)'},
    {pin: 224,              label: 'View (C1)'},
    {pin: PinV1.SELECT_2,   label: 'LC (C2)'},
    {pin: PinV1.START_2,    label: 'RC (C3)'},
    {pin: 225,              label: 'Menu (C4)'},
    {pin: 226,              label: 'T1 (TL)'},
    {pin: 227,              label: 'T2 (TR)'},
    {pin: 228,              label: 'T3 (Touchpad)'},
  ],
  profileTemplate: '/assets/profile_template_t3u.svg',
  ledBar: {
    // Aligned to the 5 white LED slots in profile_template_t3u.svg.
    positions: [6.2, 35.4, 50, 64.6, 93.8],
    groups: [0b100, 0b010, 0b001, 0b010, 0b100],
    rect: [1441, 886, 277, 68],
    pattern: getProfileLed,
    tunePattern: getTuneLed,
  },
  profileOrder: [0, 1, 5, 2, 6, 3, 7, 4, 8, 9, 10, 11, 12],
  pollingRates: [250, 1000, 4000, 8000],
  hasLighting: true,
  // Touch212 independent dual-channel sensitivity (0-100 single slider per zone, maps to threshold 2000-200).
  touchSens: {
    unit: '',
    min: 0,
    max: 100,
    step: 1,
    slider: true,
    singleSlider: true,
    channels: [
      {
        title: 'Right stick touch',
        desc: 'Right thumbstick capacitive touch (CH0)',
        configIndex: ConfigIndex.SENS_TOUCH,
        defaultValue: 50,
      },
      {
        title: 'ABXY touch',
        desc: 'ABXY buttons capacitive touch (CH1)',
        configIndex: ConfigIndex.SENS_TOUCH_ABXY,
        defaultValue: 50,
      },
    ],
  },
  unsupportedProcs: [HID.PROC_BOOTSEL, HID.PROC_PAIR],
  unsupportedConfigs: [
    ConfigIndex.SWAP_GYROS,
    ConfigIndex.TOUCH_INVERT_POLARITY,
  ],
}
