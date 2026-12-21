---
name: wireless-hardware-attack
description: "Invoke this skill when the target contains WiFi/Bluetooth/wireless devices, IoT or physical hardware — the basic paths for wireless recon, WPA attack paths, Bluetooth/BLE, firmware extraction and hardware interface testing."
tags:
  cwe: [CWE-321, CWE-798, CWE-1188]
  attack: [T1465, T1557]
  class: [wireless, hardware, iot, firmware]
---

# Wireless and hardware quick reference

## WiFi

- Recon: `iw dev`, `airodump-ng <iface>` (see the APs/clients/encryption types);
- WPA/WPA2: capture the 4-way handshake → `aircrack-ng -w rockyou.txt cap`; WPS: `reaver` (authorization first!);
- Enterprise (802.1X): EAP downgrade/evil twin are high-risk tests, only do them in an authorized exercise;
- Conclusion: only obtaining the plaintext password / access to the internal network counts as L3.

## Bluetooth / BLE

- `bluetoothctl scan on`, `hcitool lescan`;
- BLE characteristic read/write: `gatttool -b <mac> --char-read`, a writable characteristic without authorization → device control;
- Pairing mode/default PIN (0000/1234) verification.

## IoT / firmware

- Firmware extraction: download from the official site / capture the upgrade interface traffic / read the Flash (`binwalk -e firmware.bin`);
- After unpacking, look for: `/etc/shadow`, hardcoded keys, debug interfaces (telnet/uart), `squashfs-root/www`;
- Emulation: start the firmware with `firmadyne`/`qemu` (use with care, isolated network);
- Hardware: identify the UART/JTAG pins (`picocom -b 115200 /dev/ttyUSB0`), read-only first.

## Boundaries

- Wireless attacks disturb other people, only do them in an explicitly authorized exercise/test window;
- Do not disturb production wireless, do not do deauth flooding;
- Firmware/hardware testing in an isolated environment, do not connect to the production network.
