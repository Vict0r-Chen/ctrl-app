// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

// Definition of a controller model. The UI adapts to the hardware of each model
// only through this definition, so components do not need to check for
// specific models.

// Position of a section in the profile page.
export interface ButtonLayout {
  column?: number | string
  row?: number | string
  rect?: [number, number, number, number]  // x, y, width, height in template pixels.
  cls?: string
  tag?: string  // Button name, for buttons not drawn in the template image.
}

// Model specific button, using a section index that has no meaning (or a
// different one) on Alpakka. Uses the regular button section format.
export interface ExtraButton {
  section: number
  title: string  // Section title.
  layout: ButtonLayout
}

export interface ModelDefinition {
  name: string
  // Ctrl protocol device id (byte 1), for models identified by it.
  deviceId?: number
  // Scroll wheel (ROTARY_UP / ROTARY_DOWN sections).
  hasRotary: boolean
  extraButtons: ExtraButton[]
}
