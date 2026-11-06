// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

import { ModelDefinition } from 'lib/models/model'

const ALPAKKA: ModelDefinition = {
  name: 'Alpakka',
  hasRotary: true,
  extraButtons: [],
}

export const ALPAKKA_V0: ModelDefinition = {...ALPAKKA, name: 'Alpakka v0'}
export const ALPAKKA_V1: ModelDefinition = {...ALPAKKA, name: 'Alpakka v1'}
