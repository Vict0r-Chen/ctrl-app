// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

import { ModelDefinition } from 'lib/models/model'
import { ALPAKKA_V0, ALPAKKA_V1 } from 'lib/models/alpakka'
import { T3CE } from 'lib/models/t3ce'
import { T3U } from 'lib/models/t3u'

export * from 'lib/models/model'
export { ALPAKKA_V0, ALPAKKA_V1 } from 'lib/models/alpakka'

// Models identified by USB VID/PID or Ctrl protocol device id.
const MODELS_BY_DEVICE_ID: ModelDefinition[] = [T3CE, T3U]

export function getModelByUsbId(vendorId?: number, productId?: number): ModelDefinition | undefined {
  if (vendorId === undefined || productId === undefined) return undefined
  return MODELS_BY_DEVICE_ID.find((model) =>
    model.usbIds?.some((id) => id.vendorId === vendorId && id.productId === productId)
  )
}

export function getModelByDeviceId(deviceId: number): ModelDefinition | undefined {
  return MODELS_BY_DEVICE_ID.find((model) => model.deviceId == deviceId)
}

// Known before the first message, so it can tell controllers from dongles.
export function getModelByProductName(productName?: string): ModelDefinition | undefined {
  if (!productName) return undefined
  return MODELS_BY_DEVICE_ID.find((model) => model.usbProductName == productName)
}
