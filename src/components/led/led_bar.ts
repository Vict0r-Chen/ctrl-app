// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026, GameSir.

import { Component, Input } from '@angular/core'
import { CommonModule } from '@angular/common'
import { LedBar, LedBarPattern } from 'lib/models'

// Profile LEDs laid out in a horizontal bar (see ModelDefinition.ledBar).
// Animated patterns (breathe, double flash, flash) are animated like the
// controller does, the dots are too small (eg. sidebar) for static markers
// to be noticeable.
@Component({
  selector: 'app-led-bar',
  standalone: true,
  templateUrl: './led_bar.html',
  styleUrls: ['./led_bar.sass'],
  imports: [CommonModule],
})
export class LedBarComponent {
  @Input('bar') bar!: LedBar
  @Input('pattern') pattern: LedBarPattern = {mask: 0}
  @Input('dotsize') dotsize = 12
  @Input('colorOn') colorOn = '#fff'
  @Input('colorOff') colorOff = '#000'

  isOn(index: number) {
    return !!(this.bar.groups[index] & this.pattern.mask)
  }

  getStyle(index: number) {
    const offset = this.dotsize / 2
    return {
      left: `${this.bar.positions[index] - offset}%`,
      top: '50%',
      transform: 'translateY(-50%)',
      width: `${this.dotsize}%`,
      'background-color': this.colorOff,
      '--color-on': this.colorOn,
    }
  }

  getClass(index: number) {
    if (!this.isOn(index)) return ''
    return this.pattern.anim ? `on ${this.pattern.anim}` : 'on'
  }
}
