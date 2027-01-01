# radio-module-baofeng

JSON radio module for Baofeng UV-5R, UV-5RE Plus, and UV-5R Plus (2-band, High/Low power). Clone-protocol memory read and write; no live CAT. Also includes **Baofeng DM-32UV** as a read-only driver: 819,200-byte codeplug backup with memory-channel, zone, and general radio settings decode (73 read-only fields on settings tag `0x04`; **52** with an on-radio `ui.menu` and **21** without; several offsets marked verify in the map); channel numbers display 1-based (no write). The 3-power UV-5R+ (CHIRP's BF-F8HP) and the Quansheng UV-5R Plus (CHIRP's UV-K5) are different radios and are not this driver.

### DM-32UV settings menu placement (hand-check)

**6-1-2 Key Functions** — `keyLockMode` 1 Key Lock; `sk1Short`–`p2Long` 2–9 Press SK1/SK2/P1/P2 Short/Long (labels as in the map). Item 10 Long Press Time is not decoded. `autoLockDelay` (Delay Time) is CPS-only under Programming software only → Keys (verify), not an on-radio menu item.

**6-1-3 Display Func** — field id → menu item → label: `backlightBrightness` 1 Back Light; `backlightDuration` 2 Light Time; `powerOnDisplay` 3 Start Display; `callFontColor` 4 CallSign Color; `standbyFontColor` 5 CHG Font Color; `channelAColor` 6 CH Color A; `channelBColor` 7 CH Color B; `zoneAColor` 8 Zone Color A; `zoneBColor` 9 Zone Color B; `vfoModeA`/`vfoModeB` 10 CH Mode Display A/B; `dualWatch` 11 Dual Watch; `disableLeds` 14 LED Indicator; `menuExitTime` 15 Menu Exit Time; `showClock`/`dateFormat` 16 (subgroup Time Set). `displayModeA`/`displayModeB` are CPS-only (no menu).

**6-1-4 Other Func** — `autoPowerOff` 1 Auto PowerOff; `txTimeout` 2 TX Timer; `totPreAlert` 3 TOT Predict; `voxLevel` 4 VOX; `voxDelay` 5 VOX Delay; `analogMicGain` 7 Ana MIC Gain; `digitalMicGain` 8 Giti MIC Gain; `powerSave` 10 PowerSave; `weatherAlarm` 13 Weather Alarm; `tbstFrequency` 14 TBST Sel; `steMode` 15 Tail. `smsFormat`, `privateCallMatch`, and `groupCallMatch` are under Programming software only → DMR (no menu).

**9 GNSS** — `gnssEnabled` 1 GNSS On/Off; `timeZone` 3 Time Zone; `positionFormat` 4 Disp Format; `gnssMode` 5 GNSS Mode. Item 2 (GNSS Info) is a status screen, not decoded. CPS subgroup **GNSS**: `distanceUnit`, `speedUnit`, `gpsReportInterval` (no menu).

**10 APRS** — `aprsInterval` 5 Intervals Set; `aprsUploadBeacon` 7 Upload Beacon. Items 1–4, 6, and 8 are not decoded. CPS subgroup **APRS fixed beacon**: `aprsFixedLat`, `aprsFixedLatDir`, `aprsFixedLon`, `aprsFixedLonDir` (no menu).

Install from HamBench (**Preferences → Radios**). Each radio is its own release zip on GitHub Releases, not an npm runtime dependency of the app.

Docs: [Install radios](https://springfield-ham-radio.github.io/ham-radio-docs/guide/install-radios.html) · [Create a module](https://springfield-ham-radio.github.io/ham-radio-docs/developer/radio-module-dev.html) · [UV-5R protocol](https://springfield-ham-radio.github.io/ham-radio-docs/developer/protocols/dsl.html)

```bash
yarn pack:release
yarn pack:beta baofeng-uv5r
```

`pack:beta` is the shared `ham-radio-pack-beta` command from `@springfield/ham-radio-utils`. `pack:beta <modelId> [n]` builds one local beta zip under `dist-release/` ([ADR 0010](https://springfield-ham-radio.github.io/ham-radio-docs/developer/adr/0010-local-beta-driver-zips.html)): same `$ref` closure as `pack:release` for that radio, with packed config version `<version>-beta.<n>`. It does not call GitHub, write `catalog-entries.json`, or remove other zips in `dist-release/`. Output is zip path, byte size, `sha256:` digest, and short git SHA when available. `pack:release` stays the local `scripts/pack-release-zip.mjs` script.

`pack:release` writes one zip per changed `configs/*.json` driver:

- `dist-release/radio-module-baofeng-uv5r-<config.version>.zip` (for example `radio-module-baofeng-uv5r-3.8.0.zip`)
- `dist-release/catalog-entries.json` — schema version 3 catalog rows for those zips

Each zip contains only that config file and the relative `$ref` files it needs (schemas and memory maps). The zip filename and catalog `version` use the config’s `version` field ([ADR 0006](https://springfield-ham-radio.github.io/ham-radio-docs/developer/adr/0006-per-driver-config-semver.html)). The GitHub Release tag is still the manufacturer repo version from `package.json` / semantic-release; `downloadUrl` points at `.../releases/download/v<repo-version>/radio-module-<model>-<config.version>.zip`.

Every config must set top-level `minApiVersion` (currently `18.0.1`). semantic-release uploads only `dist-release/radio-module-*.zip` files produced for configs whose driver version increased since the last published asset for that model.

Set `PACK_RELEASE_ALL=1` to force every config into the output (local testing).

## License

MIT / Bryan Hunt
