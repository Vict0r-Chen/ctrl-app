// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

import { ModelDefinition } from 'lib/models/model'
import { MINUMUM_FIRMWARE_VERSION } from 'lib/version'

const ALPAKKA: ModelDefinition = {
  name: 'Alpakka',
  minFirmware: MINUMUM_FIRMWARE_VERSION,
  firmwareLink: 'https://github.com/inputlabs/alpakka_firmware/releases',
  hasRotary: true,
  extraButtons: [],
  layoutOverrides: {},
  profileOrder: [0, 1, 5, 2, 6, 3, 7, 4, 8, 9, 10, 11, 12],
  pollingRates: [],
  hasLighting: false,
  unsupportedProcs: [],
  unsupportedConfigs: [],
}

export const ALPAKKA_V0: ModelDefinition = {...ALPAKKA, name: 'Alpakka v0'}
export const ALPAKKA_V1: ModelDefinition = {...ALPAKKA, name: 'Alpakka v1'}
