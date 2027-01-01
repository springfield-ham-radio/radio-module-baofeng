# radio-module-baofeng

JSON radio module for Baofeng UV-5R, UV-5RE Plus, and UV-5R Plus (2-band, High/Low power). Clone-protocol memory read and write; no live CAT. Also includes **Baofeng DM-32UV** as a read-only driver: 819,200-byte codeplug backup with memory-channel, zone, and general radio settings decode (73 read-only fields on settings tag `0x04`; **53** with an on-radio `ui.menu` and **20** without); channel numbers display 1-based (no write). On-radio settings groups use `layout: "menu"` with `menuItems` placeholders for undecoded slots and status/action screens. The 3-power UV-5R+ (CHIRP's BF-F8HP) and the Quansheng UV-5R Plus (CHIRP's UV-K5) are different radios and are not this driver.

### DM-32UV settings menu placement (hand-check)

**6-1-3 Display Func** (menu items 1–16) — field id → menu item → label: `backlightBrightness` 1 Back Light; `backlightDuration` 2 Light Time; `powerOnDisplay` 3 Start Display; `callFontColor` 4 CallSign Color; `standbyFontColor` 5 CHG Font Color; `channelAColor` 6 CH Color A; `channelBColor` 7 CH Color B; `zoneAColor` 8 Zone Color A; `zoneBColor` 9 Zone Color B; `vfoModeA`/`vfoModeB` 10 CH Mode Display (sub-settings); 12 Language and 13 Display DIR placeholders; `dualWatch` 11 Dual Watch; `disableLeds` 14 LED Indicator; `menuExitTime` 15 Menu Exit Time; `showClock`/`dateFormat` 16 Time Set (sub-settings). `displayModeA`/`displayModeB` are in **No radio menu** (no on-radio item).

**6-1-4 Other Func** (menu items 1–16) — `autoPowerOff` 1 Auto PowerOff; `txTimeout` 2 TX Timer; `totPreAlert` 3 TOT Predict; `voxLevel` 4 VOX; `voxDelay` 5 VOX Delay; item 6 Talk Around placeholder; `analogMicGain` 7 Ana MIC Gain; `digitalMicGain` 8 Giti MIC Gain; item 9 Freq Step placeholder; `powerSave` 10 PowerSave; items 11–12 FM Radio placeholders; `weatherAlarm` 13 Weather Alarm; `tbstFrequency` 14 TBST Sel; `steMode` 15 Tail; item 16 Ana SQL Level placeholder. `smsFormat`, `privateCallMatch`, and `groupCallMatch` are under **No radio menu** → DMR.

**9 GNSS** (menu items 1–5) — `gnssEnabled` 1 GNSS On/Off; 2 GNSS Info (`noSetting` placeholder); `timeZone` 3 Time Zone; `positionFormat` 4 Disp Format; `gnssMode` 5 GNSS Mode. **No radio menu** subgroup **GNSS**: `distanceUnit`, `speedUnit`, `gpsReportInterval`.

**10 APRS** (menu items 1–8) — items 1–4 placeholders (APRS On/Off, Upload ID, Upload Type, Report Channel); `aprsInterval` 5 Intervals Set; 6 APRS Info (`noSetting`); `aprsUploadBeacon` 7 Upload Beacon; 8 Delete All (`noSetting`). **No radio menu** subgroup **APRS fixed beacon**: `aprsFixedLat`, `aprsFixedLatDir`, `aprsFixedLon`, `aprsFixedLonDir`.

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
