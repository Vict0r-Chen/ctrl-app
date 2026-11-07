// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2023, Input Labs Oy.

import { Component } from '@angular/core'
import { CommonModule } from '@angular/common'
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router'
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker'
import { interval, Subscription } from 'rxjs';
import { WebusbService } from 'services/webusb'
import { MINUMUM_FIRMWARE_VERSION } from 'lib/version'


const APP_RELEASES_LINK = 'https://github.com/inputlabs/ctrl/releases'
const FIRMWARE_ACK = 'firmware_ack'
const PWA_UPDATE_CHECK_FREQ = 1000 * 60 * 5  // 5 Minutes.

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
  ],
  templateUrl: './header.html',
  styleUrls: ['./header.sass']
})
export class HeaderComponent {
  route: string = ''
  dialog: any
  lastRouteForTools = ''
  lastRouteForProfiles = '/profiles/0'
  lastRouteForSettings = '/'
  PWAUpdateAvailable = false
  PWATimerSub!: Subscription
  // Template aliases.
  APP_RELEASES_LINK = APP_RELEASES_LINK

  constructor(
    private router: Router,
    public webusb: WebusbService,
    private swUpdate: SwUpdate,
  ) {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.route = event.urlAfterRedirects
        // Remember route.
        if (this.route.startsWith('/profiles')) {
          this.lastRouteForProfiles = this.route
        }
        if (this.route.startsWith('/settings') || this.route == '/') {
          this.lastRouteForSettings = this.route
        }
        // Check for PWA updates on each router navigation.
        if (this.swUpdate.isEnabled) {
          this.swUpdate.checkForUpdate()
        }
      }
    })
  }

  ngOnInit() {
    this.PWAUpdateWatch()
  }

  PWAUpdateWatch() {
    // Check for new PWA versions regularly (in case no router navigation).
    this.PWATimerSub = interval(PWA_UPDATE_CHECK_FREQ).subscribe(() => {
      if (this.swUpdate.isEnabled) {
        this.swUpdate.checkForUpdate()
      }
    })
    // Subscribe to PWA version changes.
    this.swUpdate.versionUpdates.subscribe(evt => {
      console.log('PWA update event', evt.type, evt)
      if (evt.type === 'VERSION_READY') {
        this.PWAUpdateAvailable = true
      }
    })
  }

  ngOnDestroy() {
    this.PWATimerSub.unsubscribe()
  }

  ngAfterViewChecked() {
    if (this.shouldWarningFirmware()) this.showDialog('firmware')
  }

  routeIsSettings() {
    return this.route == '/' || this.route.startsWith('/settings')  ? 'active' : ''
  }

  showDialog(id: string) {
    this.dialog = document.getElementById(`dialog-${id}`)
    this.dialog.showModal()
  }

  hideDialog(): boolean {
    this.dialog.close()
    return true
  }

  firmwareAsNumber(version: number[]) {
    return (version[0] * 1000000) + (version[1] * 1000) + version[2]
  }

  firmwareAsString(version: number[]) {
    return `${version[0]}.${version[1]}.${version[2]}`
  }

  // Minimum firmware of the connected model (versions differ between models).
  getMinimumFirmware() {
    return this.webusb.selectedDevice?.getModel().minFirmware ?? MINUMUM_FIRMWARE_VERSION
  }

  getModel() {
    return this.webusb.selectedDevice?.getModel()
  }

  // Acknowledgement is stored per model, so the version of a model does not
  // hide the warning of another one.
  firmwareAckKey() {
    const deviceId = this.getModel()?.deviceId
    return deviceId === undefined ? FIRMWARE_ACK : `${FIRMWARE_ACK}_${deviceId}`
  }

  firmwareAck() {
    const fwValue = this.firmwareAsNumber(this.getMinimumFirmware()).toString()
    localStorage.setItem(this.firmwareAckKey(), fwValue)
  }

  shouldWarningFirmware() {
    // Should display a Forced modal window?.
    if (!this.webusb.isConnectedRaw()) return false
    if (this.webusb.getFirmwareAsString() === '0.0.0') return
    const minimumVersion = this.firmwareAsNumber(this.getMinimumFirmware())
    const deviceVersion = this.firmwareAsNumber(this.webusb.getFirmwareVersion())
    const ackVersion = Number(localStorage.getItem(this.firmwareAckKey()))
    if (!deviceVersion) return 0
    return (deviceVersion < minimumVersion) && (ackVersion < minimumVersion)
  }

  shouldNotifyFirmware() {
    // Should notify as an icon in the header?.
    if (!this.webusb.isConnectedRaw()) return false
    if (this.webusb.getFirmwareAsString() === '0.0.0') return
    const minimumVersion = this.firmwareAsNumber(this.getMinimumFirmware())
    const deviceVersion = this.firmwareAsNumber(this.webusb.getFirmwareVersion())
    return deviceVersion < minimumVersion
  }

  shouldNotifySerial() {
    if (!this.webusb.selectedDevice) return false
    if (!this.webusb.selectedDevice.isConnected) return false
    if (!this.webusb.selectedDevice.isController()) return false
    return !this.webusb.selectedDevice.canReadSerialNumber()
  }

  pwaRefresh() {
    document.location.reload()
  }
}
