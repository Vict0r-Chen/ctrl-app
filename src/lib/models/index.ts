// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

import { ModelDefinition } from 'lib/models/model'
import { ALPAKKA_V0, ALPAKKA_V1 } from 'lib/models/alpakka'
import { T3CE } from 'lib/models/t3ce'

export * from 'lib/models/model'
export { ALPAKKA_V0, ALPAKKA_V1 } from 'lib/models/alpakka'

// Models identified by the device id they report.
const MODELS_BY_DEVICE_ID: ModelDefinition[] = [T3CE]

export function getModelByDeviceId(deviceId: number): ModelDefinition | undefined {
  return MODELS_BY_DEVICE_ID.find((model) => model.deviceId == deviceId)
}

// Known before the first message, so it can tell controllers from dongles.
export function getModelByProductName(productName?: string): ModelDefinition | undefined {
  if (!productName) return undefined
  return MODELS_BY_DEVICE_ID.find((model) => model.usbProductName == productName)
}
