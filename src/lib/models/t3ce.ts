// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

// GameSir Tarantula 3 CE in Alpakka mode. Every difference with Alpakka is
// defined in this file.

import { ButtonLayout, ModelDefinition } from 'lib/models/model'

// Top center buttons, 3 rows x 2 columns above the cover art, in the same
// order as on the controller: C1 C4 / C2 C3 / View Menu.
const TOP_X = [1080, 1600]
const TOP_Y = [20, 200, 380]
const TOP_W = 480
const TOP_H = 150
const top = (col: number, row: number, tag: string): ButtonLayout => {
  return {rect: [TOP_X[col], TOP_Y[row], TOP_W, TOP_H], tag}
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
}
