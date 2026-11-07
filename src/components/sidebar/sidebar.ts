// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2023, Input Labs Oy.

import { Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { RouterLink, RouterLinkActive, Router, NavigationEnd} from '@angular/router'
import { LedComponent, LED, getProfileLed } from 'components/led/led'
import { LedBarComponent } from 'components/led/led_bar'
import { ALPAKKA_V1 } from 'lib/models'
import { ConfigIndex } from 'lib/ctrl'
import { WebusbService } from 'services/webusb'
import { VERSION, COMMIT } from 'lib/version'

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
  styleUrls: ['./sidebar.sass'],
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    LedComponent,
    LedBarComponent,
  ]
})
export class SidebarComponent {
  route: string = ''
  ledColorOff = '#555'
  // Template aliases.
  LED = LED
  VERSION = VERSION.split('/').pop()  // If version is a branch name from git, keep only the tail.
  COMMIT = COMMIT.slice(0, 12)  // Keep only the first 12 hash characters.
  getProfileLed = getProfileLed

  constructor(
    private router: Router,
    public webusb: WebusbService,
  ) {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.route = event.urlAfterRedirects
      }
    })
  }

  isSettings() {
    return this.route == '/' || this.route.startsWith('/settings')
  }

  isProfiles() {
    return this.route.startsWith('/profiles')
  }

  isHelp() {
    return this.route.startsWith('/help')
  }

  getModel() {
    if (!this.webusb.isController()) return ALPAKKA_V1
    return this.webusb.selectedDevice?.getModel() || ALPAKKA_V1
  }

  hasPollingRate() {
    return this.webusb.isController() && this.getModel().pollingRates.length > 0
  }

  hasLighting() {
    return this.webusb.isController() && this.getModel().hasLighting
  }

  hasTouchSens() {
    return this.webusb.isController() && !this.getModel().unsupportedConfigs.includes(ConfigIndex.SENS_TOUCH)
  }

  getProfileName(index: number) {
    if (!this.webusb.isController()) return ''
    let profiles = this.webusb.getProfiles()
    if (!profiles) return ''
    return profiles.getProfile(index).meta.name
  }
}
