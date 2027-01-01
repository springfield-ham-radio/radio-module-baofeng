import type { RadioMemoryConfig, RadioMemoryMap, RadioModelId } from '@springfield/ham-radio-api';
import {
  collectMemoryMapUiGroups,
  createMemoryMapCodec,
  decodeMemoryMap,
  encodeMemoryMap,
  SchemaValidator,
  type RadioMemoryMapUiGroup,
} from '@springfield/ham-radio-utils';
import { MockLogLayer } from 'loglayer';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const rootDirectory = join(dirname(fileURLToPath(import.meta.url)), '../..');
const memoryMap = JSON.parse(
  readFileSync(join(rootDirectory, 'src/shared/memory-maps/dm32uv-channels.json'), 'utf8'),
) as RadioMemoryMap;
const driverConfig = JSON.parse(readFileSync(join(rootDirectory, 'configs/baofeng-dm32uv.json'), 'utf8')) as {
  version: string;
  minApiVersion: string;
  memoryConfig: RadioMemoryConfig;
};
const memoryConfig = driverConfig.memoryConfig;
const modelId = 'baofeng-dm32uv' as RadioModelId;

const PAGE_SIZE = 4096;
const TAG_OFFSET = 4095;
const IMAGE_SIZE = 819_200;
const SETTINGS_BASE = 0x4000;
const SETTINGS_TAG = 0x04;
/** Arbitrary physical page for tag 0x04 (not equal to logical tag index). */
const SETTINGS_PHYSICAL_PAGE = 117;
/** Decoy page: wrong place for tag 0x04. */
const DECOY_PHYSICAL_PAGE = 4;

const KEY_FUNCTION_FM_RADIO = 22;
const KEY_FUNCTION_VOLT = 2;

// Button-function labels: MIT DM32-Protocol-Spec 05-DATA-STRUCTURES.md, codes 0–42 (43 labels including None).
// Backlight duration labels: CHIRP/qdmr agree (12 values, 0 = Always On); verify on hardware.

const ON_RADIO_MENU: Array<{ id: string; number: number; code: string }> = [
  { id: 'autoPowerOff', number: 1, code: '6-1-4 Other Func' },
  { id: 'radioSilent', number: 1, code: '6-1-1 Voice Func' },
  { id: 'keyTone', number: 3, code: '6-1-1 Voice Func' },
  { id: 'smsPromptTone', number: 4, code: '6-1-1 Voice Func' },
  { id: 'groupCallTone', number: 5, code: '6-1-1 Voice Func' },
  { id: 'privateCallTone', number: 6, code: '6-1-1 Voice Func' },
  { id: 'callEndTone', number: 7, code: '6-1-1 Voice Func' },
  { id: 'talkPermitTone', number: 8, code: '6-1-1 Voice Func' },
  { id: 'bootTone', number: 9, code: '6-1-1 Voice Func' },
  { id: 'voicePrompt', number: 10, code: '6-1-1 Voice Func' },
  { id: 'lowBatteryTone', number: 2, code: '6-1-1 Voice Func' },
  { id: 'keyLockMode', number: 1, code: '6-1-2 Key Functions' },
  { id: 'autoLockDelay', number: 1, code: '6-1-2 Key Functions › Key Lock' },
  { id: 'sk1Short', number: 2, code: '6-1-2 Key Functions' },
  { id: 'sk1Long', number: 3, code: '6-1-2 Key Functions' },
  { id: 'sk2Short', number: 4, code: '6-1-2 Key Functions' },
  { id: 'sk2Long', number: 5, code: '6-1-2 Key Functions' },
  { id: 'p1Short', number: 6, code: '6-1-2 Key Functions' },
  { id: 'p1Long', number: 7, code: '6-1-2 Key Functions' },
  { id: 'p2Short', number: 8, code: '6-1-2 Key Functions' },
  { id: 'p2Long', number: 9, code: '6-1-2 Key Functions' },
  { id: 'backlightBrightness', number: 1, code: '6-1-3 Display Func' },
  { id: 'backlightDuration', number: 2, code: '6-1-3 Display Func' },
  { id: 'powerOnDisplay', number: 3, code: '6-1-3 Display Func' },
  { id: 'callFontColor', number: 4, code: '6-1-3 Display Func' },
  { id: 'standbyFontColor', number: 5, code: '6-1-3 Display Func' },
  { id: 'channelAColor', number: 6, code: '6-1-3 Display Func' },
  { id: 'channelBColor', number: 7, code: '6-1-3 Display Func' },
  { id: 'zoneAColor', number: 8, code: '6-1-3 Display Func' },
  { id: 'zoneBColor', number: 9, code: '6-1-3 Display Func' },
  { id: 'vfoModeA', number: 10, code: '6-1-3 Display Func' },
  { id: 'vfoModeB', number: 10, code: '6-1-3 Display Func' },
  { id: 'dualWatch', number: 11, code: '6-1-3 Display Func' },
  { id: 'disableLeds', number: 14, code: '6-1-3 Display Func' },
  { id: 'menuExitTime', number: 15, code: '6-1-3 Display Func' },
  { id: 'showClock', number: 16, code: '6-1-3 Display Func › Time Set' },
  { id: 'dateFormat', number: 16, code: '6-1-3 Display Func › Time Set' },
  { id: 'gnssEnabled', number: 1, code: '9 GNSS' },
  { id: 'timeZone', number: 3, code: '9 GNSS' },
  { id: 'positionFormat', number: 4, code: '9 GNSS' },
  { id: 'gnssMode', number: 5, code: '9 GNSS' },
  { id: 'txTimeout', number: 2, code: '6-1-4 Other Func' },
  { id: 'totPreAlert', number: 3, code: '6-1-4 Other Func' },
  { id: 'voxLevel', number: 4, code: '6-1-4 Other Func' },
  { id: 'voxDelay', number: 5, code: '6-1-4 Other Func' },
  { id: 'powerSave', number: 10, code: '6-1-4 Other Func' },
  { id: 'weatherAlarm', number: 13, code: '6-1-4 Other Func' },
  { id: 'tbstFrequency', number: 14, code: '6-1-4 Other Func' },
  { id: 'steMode', number: 15, code: '6-1-4 Other Func' },
  { id: 'analogMicGain', number: 7, code: '6-1-4 Other Func' },
  { id: 'digitalMicGain', number: 8, code: '6-1-4 Other Func' },
  { id: 'aprsInterval', number: 5, code: '10 APRS' },
  { id: 'aprsUploadBeacon', number: 7, code: '10 APRS' },
];

const CPS_ONLY = [
  'powerOnLine1',
  'powerOnLine2',
  'allowMcuReset',
  'showVolumeChange',
  'disableVfoMode',
  'mainBand',
  'distanceUnit',
  'speedUnit',
  'gpsReportInterval',
  'knobLock',
  'sideKeyLock',
  'aprsFixedLat',
  'aprsFixedLatDir',
  'aprsFixedLon',
  'aprsFixedLonDir',
];

/** On-radio menu items (fields with ui.menu) after Bryan hand-check menu fixes. */
const CPS_DMR_FIELDS = ['smsFormat', 'privateCallMatch', 'groupCallMatch'];

const ON_RADIO_MENU_FIELD_COUNT = 53;
const CPS_ONLY_FIELD_COUNT = 15;
const SETTINGS_WITHOUT_MENU_COUNT = 20;

const DISPLAY_FUNC_MENU: Array<{
  id: string;
  item: number;
  label: string;
  order: number;
  subgroup?: string;
}> = [
  { id: 'backlightBrightness', item: 1, label: 'Back Light', order: 10 },
  { id: 'backlightDuration', item: 2, label: 'Light Time', order: 20 },
  { id: 'powerOnDisplay', item: 3, label: 'Start Display', order: 30 },
  { id: 'callFontColor', item: 4, label: 'CallSign Color', order: 40 },
  { id: 'standbyFontColor', item: 5, label: 'CHG Font Color', order: 50 },
  { id: 'channelAColor', item: 6, label: 'CH Color A', order: 60 },
  { id: 'channelBColor', item: 7, label: 'CH Color B', order: 70 },
  { id: 'zoneAColor', item: 8, label: 'Zone Color A', order: 80 },
  { id: 'zoneBColor', item: 9, label: 'Zone Color B', order: 90 },
  { id: 'vfoModeA', item: 10, label: 'CH Mode Display A', order: 100 },
  { id: 'vfoModeB', item: 10, label: 'CH Mode Display B', order: 101 },
  { id: 'dualWatch', item: 11, label: 'Dual Watch', order: 110 },
  { id: 'disableLeds', item: 14, label: 'LED Indicator', order: 140 },
  { id: 'menuExitTime', item: 15, label: 'Menu Exit Time', order: 150 },
  { id: 'showClock', item: 16, label: 'Standby Clock', order: 160, subgroup: 'time-set' },
  { id: 'dateFormat', item: 16, label: 'Date Format', order: 161, subgroup: 'time-set' },
];

const APRS_MENU: Array<{ id: string; item: number; label: string; order: number }> = [
  { id: 'aprsInterval', item: 5, label: 'Intervals Set', order: 50 },
  { id: 'aprsUploadBeacon', item: 7, label: 'Upload Beacon', order: 70 },
];

const GNSS_MENU: Array<{ id: string; item: number; label: string; order: number }> = [
  { id: 'gnssEnabled', item: 1, label: 'GNSS On/Off', order: 10 },
  { id: 'timeZone', item: 3, label: 'Time Zone', order: 30 },
  { id: 'positionFormat', item: 4, label: 'Disp Format', order: 40 },
  { id: 'gnssMode', item: 5, label: 'GNSS Mode', order: 50 },
];

const OTHER_FUNC_MENU: Array<{ id: string; item: number; label: string; order: number }> = [
  { id: 'autoPowerOff', item: 1, label: 'Auto PowerOff', order: 10 },
  { id: 'txTimeout', item: 2, label: 'TX Timer', order: 20 },
  { id: 'totPreAlert', item: 3, label: 'TOT Predict', order: 30 },
  { id: 'voxLevel', item: 4, label: 'VOX', order: 40 },
  { id: 'voxDelay', item: 5, label: 'VOX Delay', order: 50 },
  { id: 'analogMicGain', item: 7, label: 'Ana MIC Gain', order: 70 },
  { id: 'digitalMicGain', item: 8, label: 'Giti MIC Gain', order: 80 },
  { id: 'powerSave', item: 10, label: 'PowerSave', order: 100 },
  { id: 'weatherAlarm', item: 13, label: 'Weather Alarm', order: 130 },
  { id: 'tbstFrequency', item: 14, label: 'TBST Sel', order: 140 },
  { id: 'steMode', item: 15, label: 'Tail', order: 150 },
];

const VOICE_MENU_ITEM_ORDER = [
  'radioSilent',
  'lowBatteryTone',
  'keyTone',
  'smsPromptTone',
  'groupCallTone',
  'privateCallTone',
  'callEndTone',
  'talkPermitTone',
  'bootTone',
  'voicePrompt',
];

const KEYS_MENU_LAYOUT: Array<{
  id: string;
  label: string;
  number: number;
  code: string;
  order: number;
}> = [
  { id: 'keyLockMode', label: 'Key Lock', number: 1, code: '6-1-2 Key Functions', order: 10 },
  {
    id: 'autoLockDelay',
    label: 'Delay Time',
    number: 1,
    code: '6-1-2 Key Functions › Key Lock',
    order: 11,
  },
  { id: 'sk1Short', label: 'Press SK1 Short', number: 2, code: '6-1-2 Key Functions', order: 20 },
  { id: 'sk1Long', label: 'Press SK1 Long', number: 3, code: '6-1-2 Key Functions', order: 30 },
  { id: 'sk2Short', label: 'Press SK2 Short', number: 4, code: '6-1-2 Key Functions', order: 40 },
  { id: 'sk2Long', label: 'Press SK2 Long', number: 5, code: '6-1-2 Key Functions', order: 50 },
  { id: 'p1Short', label: 'Press P1 Short', number: 6, code: '6-1-2 Key Functions', order: 60 },
  { id: 'p1Long', label: 'Press P1 Long', number: 7, code: '6-1-2 Key Functions', order: 70 },
  { id: 'p2Short', label: 'Press P2 Short', number: 8, code: '6-1-2 Key Functions', order: 80 },
  { id: 'p2Long', label: 'Press P2 Long', number: 9, code: '6-1-2 Key Functions', order: 90 },
];

const MENU_LAYOUT_GROUP_IDS = ['voice', 'keys', 'display', 'other', 'gps', 'aprs'] as const;

const EXPECTED_MENU_ITEMS: Record<(typeof MENU_LAYOUT_GROUP_IDS)[number], unknown[]> = {
  voice: [{ number: 11, label: 'Ana Roger', placeholder: 'notDecoded' }],
  keys: [
    { number: 1, label: 'Key Lock' },
    { number: 10, label: 'Long Press Time', placeholder: 'notDecoded' },
  ],
  display: [
    { number: 10, label: 'CH Mode Display' },
    { number: 12, label: 'Language', placeholder: 'notDecoded' },
    { number: 13, label: 'Display DIR', placeholder: 'notDecoded' },
    { number: 16, label: 'Time Set' },
  ],
  other: [
    { number: 6, label: 'Talk Around', placeholder: 'notDecoded' },
    { number: 9, label: 'Freq Step', placeholder: 'notDecoded' },
    { number: 11, label: 'FM Radio', placeholder: 'notDecoded' },
    { number: 12, label: 'FM Radio Moni', placeholder: 'notDecoded' },
    { number: 16, label: 'Ana SQL Level', placeholder: 'notDecoded' },
  ],
  gps: [{ number: 2, label: 'GNSS Info', placeholder: 'noSetting' }],
  aprs: [
    { number: 1, label: 'APRS On/Off', placeholder: 'notDecoded' },
    { number: 2, label: 'Upload ID', placeholder: 'notDecoded' },
    { number: 3, label: 'Upload Type', placeholder: 'notDecoded' },
    { number: 4, label: 'Report Channel', placeholder: 'notDecoded' },
    { number: 6, label: 'APRS Info', placeholder: 'noSetting' },
    { number: 8, label: 'Delete All', placeholder: 'noSetting' },
  ],
};

const MENU_COVERAGE_MAX: Record<(typeof MENU_LAYOUT_GROUP_IDS)[number], number> = {
  voice: 11,
  keys: 10,
  display: 16,
  other: 16,
  gps: 5,
  aprs: 8,
};

const INTERNAL_DESCRIPTION_RE = /verify|chirp|qdmr|\bMIT\b|neonplug|cps-only/i;

const CPS_NO_MENU_LABEL = 'No radio menu';
const CPS_NO_MENU_DESCRIPTION =
  'These settings have no menu on the radio. They are set with the programming software.';

function declaredGroup(id: string) {
  return memoryMap.groups?.find((group) => group.id === id);
}

function coveredMenuNumbers(groupId: string): Set<number> {
  const group = declaredGroup(groupId);
  const fromFields = settingsStruct()
    .fields.filter((field) => !field.reserved && field.ui?.group === groupId && field.ui.menu)
    .map((field) => field.ui!.menu!.number);
  const fromItems = (group?.menuItems ?? []).map((item) => item.number);
  return new Set([...fromFields, ...fromItems]);
}

function expectContiguousMenuCoverage(groupId: (typeof MENU_LAYOUT_GROUP_IDS)[number]): void {
  const covered = coveredMenuNumbers(groupId);
  const max = MENU_COVERAGE_MAX[groupId];
  expect([...covered].sort((left, right) => left - right)).toEqual(
    Array.from({ length: max }, (_, index) => index + 1),
  );
}

const KEY_FUNCTION_BY_CODE: Record<number, string> = {
  0: 'None',
  1: 'Power Select',
  2: 'Volt',
  3: 'Talkaround',
  4: 'Digital Encrypt',
  5: 'Call',
  6: 'VOX',
  7: 'V/M',
  8: 'Alarm',
  9: 'One Touch Call 1',
  10: 'One Touch Call 2',
  11: 'One Touch Call 3',
  12: 'One Touch Call 4',
  13: 'One Touch Call 5',
  14: 'SMS',
  15: 'CSV Contacts',
  16: 'Zone Up',
  17: 'Zone Down',
  18: 'Scan',
  19: 'Record Switch',
  20: 'Previous Record',
  21: 'Next Record',
  22: 'FM Radio',
  23: 'FM Search',
  24: 'GPS Information',
  25: 'Monitor',
  26: 'Switch Main Channel',
  27: 'Lone Work',
  28: 'Keypad Lock',
  29: 'Nuisance Channel Delete',
  30: 'TBST Send',
  31: 'APRS Send',
  32: 'Channel Type',
  33: 'Display Mode',
  34: 'CTC Scan',
  35: 'CTC Setting',
  36: 'Silent Tone',
  37: 'Roaming',
  38: 'Sub-PTT',
  39: 'Analog Scramble Switch',
  40: 'One Key Scan Freq',
  41: 'Flashlight',
  42: 'Man Down Alarm',
};
const KEY_FUNCTION_COUNT = 43;

/** Architect UI regrouping for PR #66 (menu paths as group labels). */
const SETTINGS_UI_GROUP_IDS = ['voice', 'keys', 'display', 'other', 'gps', 'aprs', 'cps'] as const;

type SettingsUiSpec = { group: (typeof SETTINGS_UI_GROUP_IDS)[number]; subgroup?: string; order: number };

const SETTINGS_UI_LAYOUT: Record<string, SettingsUiSpec> = {
  radioSilent: { group: 'voice', order: 10 },
  lowBatteryTone: { group: 'voice', order: 20 },
  keyTone: { group: 'voice', order: 30 },
  smsPromptTone: { group: 'voice', order: 40 },
  groupCallTone: { group: 'voice', order: 50 },
  privateCallTone: { group: 'voice', order: 60 },
  callEndTone: { group: 'voice', order: 70 },
  talkPermitTone: { group: 'voice', order: 80 },
  bootTone: { group: 'voice', order: 90 },
  voicePrompt: { group: 'voice', order: 100 },
  keyLockMode: { group: 'keys', order: 10 },
  autoLockDelay: { group: 'keys', order: 11 },
  sk1Short: { group: 'keys', order: 20 },
  sk1Long: { group: 'keys', order: 30 },
  sk2Short: { group: 'keys', order: 40 },
  sk2Long: { group: 'keys', order: 50 },
  p1Short: { group: 'keys', order: 60 },
  p1Long: { group: 'keys', order: 70 },
  p2Short: { group: 'keys', order: 80 },
  p2Long: { group: 'keys', order: 90 },
  backlightBrightness: { group: 'display', order: 10 },
  backlightDuration: { group: 'display', order: 20 },
  powerOnDisplay: { group: 'display', order: 30 },
  callFontColor: { group: 'display', order: 40 },
  standbyFontColor: { group: 'display', order: 50 },
  channelAColor: { group: 'display', order: 60 },
  channelBColor: { group: 'display', order: 70 },
  zoneAColor: { group: 'display', order: 80 },
  zoneBColor: { group: 'display', order: 90 },
  vfoModeA: { group: 'display', order: 100 },
  vfoModeB: { group: 'display', order: 101 },
  dualWatch: { group: 'display', order: 110 },
  disableLeds: { group: 'display', order: 140 },
  menuExitTime: { group: 'display', order: 150 },
  showClock: { group: 'display', subgroup: 'time-set', order: 160 },
  dateFormat: { group: 'display', subgroup: 'time-set', order: 161 },
  displayModeA: { group: 'cps', subgroup: 'cps-display', order: 20 },
  displayModeB: { group: 'cps', subgroup: 'cps-display', order: 30 },
  autoPowerOff: { group: 'other', order: 10 },
  txTimeout: { group: 'other', order: 20 },
  totPreAlert: { group: 'other', order: 30 },
  voxLevel: { group: 'other', order: 40 },
  voxDelay: { group: 'other', order: 50 },
  analogMicGain: { group: 'other', order: 70 },
  digitalMicGain: { group: 'other', order: 80 },
  powerSave: { group: 'other', order: 100 },
  weatherAlarm: { group: 'other', order: 130 },
  tbstFrequency: { group: 'other', order: 140 },
  steMode: { group: 'other', order: 150 },
  smsFormat: { group: 'cps', subgroup: 'cps-dmr', order: 10 },
  privateCallMatch: { group: 'cps', subgroup: 'cps-dmr', order: 20 },
  groupCallMatch: { group: 'cps', subgroup: 'cps-dmr', order: 30 },
  gnssEnabled: { group: 'gps', order: 10 },
  timeZone: { group: 'gps', order: 30 },
  positionFormat: { group: 'gps', order: 40 },
  gnssMode: { group: 'gps', order: 50 },
  aprsInterval: { group: 'aprs', order: 50 },
  aprsUploadBeacon: { group: 'aprs', order: 70 },
  powerOnLine1: { group: 'cps', subgroup: 'cps-startup', order: 10 },
  powerOnLine2: { group: 'cps', subgroup: 'cps-startup', order: 20 },
  allowMcuReset: { group: 'cps', subgroup: 'cps-startup', order: 30 },
  knobLock: { group: 'cps', subgroup: 'cps-keys', order: 10 },
  sideKeyLock: { group: 'cps', subgroup: 'cps-keys', order: 20 },
  showVolumeChange: { group: 'cps', subgroup: 'cps-display', order: 10 },
  disableVfoMode: { group: 'cps', subgroup: 'cps-display', order: 40 },
  mainBand: { group: 'cps', subgroup: 'cps-display', order: 50 },
  distanceUnit: { group: 'cps', subgroup: 'cps-gps', order: 10 },
  speedUnit: { group: 'cps', subgroup: 'cps-gps', order: 20 },
  gpsReportInterval: { group: 'cps', subgroup: 'cps-gps', order: 30 },
  aprsFixedLat: { group: 'cps', subgroup: 'cps-aprs', order: 10 },
  aprsFixedLatDir: { group: 'cps', subgroup: 'cps-aprs', order: 20 },
  aprsFixedLon: { group: 'cps', subgroup: 'cps-aprs', order: 30 },
  aprsFixedLonDir: { group: 'cps', subgroup: 'cps-aprs', order: 40 },
};

const SETTINGS_UI_DISPLAY_TOP_LEVEL: string[] = [
  'backlightBrightness',
  'backlightDuration',
  'powerOnDisplay',
  'callFontColor',
  'standbyFontColor',
  'channelAColor',
  'channelBColor',
  'zoneAColor',
  'zoneBColor',
  'vfoModeA',
  'vfoModeB',
  'dualWatch',
  'disableLeds',
  'menuExitTime',
];

const SETTINGS_UI_CPS_SUBGROUPS: Record<string, string[]> = {
  'cps-startup': ['powerOnLine1', 'powerOnLine2', 'allowMcuReset'],
  'cps-keys': ['knobLock', 'sideKeyLock'],
  'cps-display': ['showVolumeChange', 'displayModeA', 'displayModeB', 'disableVfoMode', 'mainBand'],
  'cps-gps': ['distanceUnit', 'speedUnit', 'gpsReportInterval'],
  'cps-aprs': ['aprsFixedLat', 'aprsFixedLatDir', 'aprsFixedLon', 'aprsFixedLonDir'],
  'cps-dmr': CPS_DMR_FIELDS,
};

const SETTINGS_UI_ORDER_BY_GROUP: Record<
  Exclude<(typeof SETTINGS_UI_GROUP_IDS)[number], 'display' | 'cps'>,
  string[]
> = {
  voice: VOICE_MENU_ITEM_ORDER,
  keys: KEYS_MENU_LAYOUT.map((entry) => entry.id),
  other: OTHER_FUNC_MENU.map((entry) => entry.id),
  gps: GNSS_MENU.map((entry) => entry.id),
  aprs: APRS_MENU.map((entry) => entry.id),
};

function settingsUiGroups(): RadioMemoryMapUiGroup[] {
  return collectMemoryMapUiGroups(memoryMap).filter((group) =>
    (SETTINGS_UI_GROUP_IDS as readonly string[]).includes(group.id),
  );
}

function topLevelFieldIds(group: RadioMemoryMapUiGroup): string[] {
  return group.fields.filter((field) => !field.ui.subgroup).map((field) => field.fieldId);
}

function subgroupFieldIds(group: RadioMemoryMapUiGroup, subgroupId: string): string[] {
  return group.groups.find((entry) => entry.id === subgroupId)?.fields.map((field) => field.fieldId) ?? [];
}

const KEY_FIELD_OFFSETS: Array<[string, number]> = [
  ['sk1Short', 0x4087],
  ['sk1Long', 0x4088],
  ['sk2Short', 0x4089],
  ['sk2Long', 0x408a],
  ['p1Short', 0x408d],
  ['p1Long', 0x408e],
  ['p2Short', 0x408f],
  ['p2Long', 0x4090],
];

/** [field, logical byte, shift, width, value count, label at the highest index]. */
const ENUM_LAYOUT: Array<[string, number, number, number, number, string]> = [
  ['powerOnDisplay', 0x4000, 0, 8, 3, 'Battery Voltage'],
  ['autoPowerOff', 0x401e, 0, 8, 6, '480 min'],
  ['backlightDuration', 0x4031, 0, 8, 12, '5 min'],
  ['menuExitTime', 0x4032, 0, 8, 13, '60 s'],
  ['dateFormat', 0x4033, 3, 1, 2, 'DD/MM/YYYY'],
  ['callFontColor', 0x4034, 0, 4, 8, 'Blue'],
  ['standbyFontColor', 0x4035, 0, 4, 8, 'Blue'],
  ['channelAColor', 0x4038, 0, 4, 8, 'Blue'],
  ['channelBColor', 0x4039, 0, 4, 8, 'Blue'],
  ['zoneAColor', 0x403a, 0, 4, 8, 'Blue'],
  ['zoneBColor', 0x403b, 0, 4, 8, 'Blue'],
  ['positionFormat', 0x4040, 6, 1, 2, 'DMS'],
  ['speedUnit', 0x4040, 4, 2, 3, 'knots'],
  ['gnssMode', 0x4040, 2, 2, 3, 'GPS + BeiDou'],
  ['distanceUnit', 0x4040, 1, 1, 2, 'Imperial'],
  ['timeZone', 0x4041, 0, 8, 26, 'UTC+13:00'],
  ['smsFormat', 0x4065, 1, 2, 3, 'D-SMS'],
  ['dualWatch', 0x4080, 6, 2, 3, 'Single Wait'],
  ['mainBand', 0x4080, 5, 1, 2, 'Band B'],
  ['displayModeB', 0x4080, 4, 1, 2, 'Frequency'],
  ['displayModeA', 0x4080, 3, 1, 2, 'Frequency'],
  ['vfoModeB', 0x4080, 2, 1, 2, 'VFO'],
  ['vfoModeA', 0x4080, 1, 1, 2, 'VFO'],
  ['keyLockMode', 0x4085, 0, 1, 2, 'Auto'],
  ['sk1Short', 0x4087, 0, 8, KEY_FUNCTION_COUNT, 'Man Down Alarm'],
  ['txTimeout', 0x40a0, 0, 8, 34, '495 s'],
  ['powerSave', 0x40a4, 4, 2, 4, '1:4'],
  ['tbstFrequency', 0x40a5, 4, 2, 4, '2100 Hz'],
  ['steMode', 0x40a5, 0, 2, 4, '55 Hz'],
  ['aprsUploadBeacon', 0x4302, 0, 1, 2, 'Fixed Beacon'],
];

const DUAL_WATCH_LABELS = ['Single Mode', 'Double Wait', 'Single Wait'];
const STE_MODE_LABELS = ['Off', '120°', '180°', '55 Hz'];
const SPEED_UNIT_LABELS = ['km/h', 'mph', 'knots'];

/** [mask, fieldId] on logical byte 0x4040 (MSB-first bit declaration in the map). */
const GPS_040_WALK: Array<[number, string]> = [
  [1 << 0, 'gnssEnabled'],
  [1 << 1, 'distanceUnit'],
  [1 << 6, 'positionFormat'],
];

const BOOLEAN_WALK: Array<[number, number, string]> = [
  [0x401d, 1 << 0, 'allowMcuReset'],
  [0x4020, 1 << 7, 'radioSilent'],
  [0x4020, 1 << 6, 'keyTone'],
  [0x4020, 1 << 5, 'smsPromptTone'],
  [0x4020, 1 << 4, 'groupCallTone'],
  [0x4020, 1 << 3, 'privateCallTone'],
  [0x4020, 1 << 2, 'callEndTone'],
  [0x4020, 1 << 1, 'talkPermitTone'],
  [0x4020, 1 << 0, 'bootTone'],
  [0x4021, 1 << 7, 'voicePrompt'],
  [0x4021, 1 << 6, 'lowBatteryTone'],
  [0x4033, 1 << 4, 'showVolumeChange'],
  [0x4033, 1 << 0, 'showClock'],
  [0x4040, 1 << 0, 'gnssEnabled'],
  [0x4060, 1 << 0, 'privateCallMatch'],
  [0x4060, 1 << 1, 'groupCallMatch'],
  [0x4080, 1 << 0, 'disableVfoMode'],
  [0x4085, 1 << 2, 'sideKeyLock'],
  [0x4085, 1 << 1, 'knobLock'],
  [0x40a4, 1 << 0, 'disableLeds'],
  [0x40a4, 1 << 2, 'weatherAlarm'],
];

function settingsStruct(): RadioMemoryMap['structs'][number] {
  const struct = memoryMap.structs.find((entry) => entry.id === 'radioSettings');
  if (!struct) {
    throw new Error('missing radioSettings struct');
  }
  return struct;
}

function bufferIndex(logical: number): number {
  if (logical >>> 12 !== SETTINGS_TAG) {
    throw new Error(`logical 0x${logical.toString(16)} is not on settings page`);
  }
  return SETTINGS_PHYSICAL_PAGE * PAGE_SIZE + (logical & (PAGE_SIZE - 1));
}

function writeByte(image: Uint8Array, logical: number, value: number): void {
  image[bufferIndex(logical)] = value & 0xff;
}

function writeAscii(image: Uint8Array, logical: number, text: string, length: number): void {
  const bytes = [...Buffer.from(text.padEnd(length, '\0').slice(0, length), 'latin1')];
  for (let index = 0; index < length; index += 1) {
    writeByte(image, logical + index, bytes[index] ?? 0);
  }
}

function blankSettingsImage(fill: number): Uint8Array {
  const image = new Uint8Array(IMAGE_SIZE).fill(0xff);
  const pageStart = SETTINGS_PHYSICAL_PAGE * PAGE_SIZE;
  image.fill(fill, pageStart, pageStart + TAG_OFFSET);
  image[pageStart + TAG_OFFSET] = SETTINGS_TAG;
  return image;
}

/** Independent fixture bytes for tag 0x04 (logical 0x4000+). */
function buildSettingsImage(): Uint8Array {
  const image = new Uint8Array(IMAGE_SIZE).fill(0xff);
  const pageCount = IMAGE_SIZE / PAGE_SIZE;
  for (let physical = 0; physical < pageCount; physical += 1) {
    image[physical * PAGE_SIZE + TAG_OFFSET] = 0xfe;
  }
  for (let offset = 0; offset < PAGE_SIZE - 1; offset += 1) {
    image[DECOY_PHYSICAL_PAGE * PAGE_SIZE + offset] = 0xa5;
  }
  image[DECOY_PHYSICAL_PAGE * PAGE_SIZE + TAG_OFFSET] = 0x03;
  image[SETTINGS_PHYSICAL_PAGE * PAGE_SIZE + TAG_OFFSET] = SETTINGS_TAG;

  const pageStart = SETTINGS_PHYSICAL_PAGE * PAGE_SIZE;
  for (let offset = 0; offset < PAGE_SIZE - 1; offset += 1) {
    image[pageStart + offset] = 0x5a;
  }

  writeByte(image, SETTINGS_BASE + 0x000, 1);
  writeAscii(image, SETTINGS_BASE + 0x001, 'HAMBENCH-LINE1', 14);
  writeAscii(image, SETTINGS_BASE + 0x00f, 'TEST-32-LINE-2', 14);
  writeByte(image, SETTINGS_BASE + 0x01d, 0x01);
  writeByte(image, SETTINGS_BASE + 0x01e, 2);
  writeByte(image, SETTINGS_BASE + 0x020, 0x6d);
  writeByte(image, SETTINGS_BASE + 0x021, 0xc0);
  writeByte(image, SETTINGS_BASE + 0x030, 3);
  writeByte(image, SETTINGS_BASE + 0x031, 6);
  writeByte(image, SETTINGS_BASE + 0x032, 2);
  writeByte(image, SETTINGS_BASE + 0x033, 0x11);
  writeByte(image, SETTINGS_BASE + 0x034, 0x03);
  writeByte(image, SETTINGS_BASE + 0x035, 0x07);
  writeByte(image, SETTINGS_BASE + 0x038, 0x05);
  writeByte(image, SETTINGS_BASE + 0x039, 0x02);
  writeByte(image, SETTINGS_BASE + 0x03a, 0x06);
  writeByte(image, SETTINGS_BASE + 0x03b, 0x01);
  writeByte(image, SETTINGS_BASE + 0x040, 0x48);
  writeByte(image, SETTINGS_BASE + 0x041, 17);
  writeByte(image, SETTINGS_BASE + 0x042, 30);
  writeByte(image, SETTINGS_BASE + 0x060, 0x03);
  writeByte(image, SETTINGS_BASE + 0x065, 0x02);
  writeByte(image, SETTINGS_BASE + 0x080, 0xbe);
  writeByte(image, SETTINGS_BASE + 0x085, 0x07);
  writeByte(image, SETTINGS_BASE + 0x086, 25);
  writeByte(image, SETTINGS_BASE + 0x087, KEY_FUNCTION_FM_RADIO);
  writeByte(image, SETTINGS_BASE + 0x088, 24);
  writeByte(image, SETTINGS_BASE + 0x089, 25);
  writeByte(image, SETTINGS_BASE + 0x08a, 1);
  writeByte(image, SETTINGS_BASE + 0x08d, KEY_FUNCTION_VOLT);
  writeByte(image, SETTINGS_BASE + 0x08e, 15);
  writeByte(image, SETTINGS_BASE + 0x08f, 7);
  writeByte(image, SETTINGS_BASE + 0x090, 40);
  writeByte(image, SETTINGS_BASE + 0x0a0, 4);
  writeByte(image, SETTINGS_BASE + 0x0a1, 5);
  writeByte(image, SETTINGS_BASE + 0x0a2, 6);
  writeByte(image, SETTINGS_BASE + 0x0a3, 25);
  writeByte(image, SETTINGS_BASE + 0x0a4, 0x14);
  writeByte(image, SETTINGS_BASE + 0x0a5, 0x23);
  writeByte(image, SETTINGS_BASE + 0x0a6, 4);
  writeByte(image, SETTINGS_BASE + 0x0a7, 2);
  writeByte(image, SETTINGS_BASE + 0x301, 10);
  writeByte(image, SETTINGS_BASE + 0x302, 0x01);
  writeAscii(image, SETTINGS_BASE + 0x306, '00.000001', 9);
  writeByte(image, SETTINGS_BASE + 0x30f, 0x4e);
  writeAscii(image, SETTINGS_BASE + 0x310, '000.00002', 9);
  writeByte(image, SETTINGS_BASE + 0x319, 0x45);

  return image;
}

/** Expected decode: derived from fixture bytes and published field encodings, not from the map. */
function expectedFromFixture(): Record<string, unknown> {
  return {
    powerOnDisplay: 'Character String',
    powerOnLine1: 'HAMBENCH-LINE1',
    powerOnLine2: 'TEST-32-LINE-2',
    allowMcuReset: true,
    autoPowerOff: '60 min',
    radioSilent: false,
    keyTone: true,
    smsPromptTone: true,
    groupCallTone: false,
    privateCallTone: true,
    callEndTone: true,
    talkPermitTone: false,
    bootTone: true,
    voicePrompt: true,
    lowBatteryTone: true,
    backlightBrightness: 3,
    backlightDuration: '30 s',
    menuExitTime: '10 s',
    showVolumeChange: true,
    dateFormat: 'YYYY/MM/DD',
    showClock: true,
    callFontColor: 'Red',
    standbyFontColor: 'Blue',
    channelAColor: 'Green',
    channelBColor: 'Orange',
    zoneAColor: 'Cyan',
    zoneBColor: 'Black',
    gnssEnabled: false,
    distanceUnit: 'Metric',
    gnssMode: 'GPS + BeiDou',
    speedUnit: 'km/h',
    positionFormat: 'DMS',
    timeZone: 'UTC+05:00',
    gpsReportInterval: 30,
    privateCallMatch: true,
    groupCallMatch: true,
    smsFormat: 'M-SMS',
    dualWatch: 'Single Wait',
    mainBand: 'Band B',
    displayModeB: 'Frequency',
    displayModeA: 'Frequency',
    vfoModeB: 'VFO',
    vfoModeA: 'VFO',
    disableVfoMode: false,
    keyLockMode: 'Auto',
    knobLock: true,
    sideKeyLock: true,
    autoLockDelay: 25,
    sk1Short: 'FM Radio',
    sk1Long: 'GPS Information',
    sk2Short: 'Monitor',
    sk2Long: 'Power Select',
    p1Short: 'Volt',
    p1Long: 'CSV Contacts',
    p2Short: 'V/M',
    p2Long: 'One Key Scan Freq',
    txTimeout: '60 s',
    totPreAlert: 5,
    voxLevel: 6,
    voxDelay: 25,
    disableLeds: false,
    weatherAlarm: true,
    powerSave: '1:1',
    steMode: '55 Hz',
    tbstFrequency: '1750 Hz',
    analogMicGain: 4,
    digitalMicGain: 2,
    aprsInterval: 300,
    aprsUploadBeacon: 'Fixed Beacon',
    aprsFixedLat: '00.000001',
    aprsFixedLatDir: 'N',
    aprsFixedLon: '000.00002',
    aprsFixedLonDir: 'E',
  };
}

function createCodec() {
  return createMemoryMapCodec({
    radioModel: modelId,
    memoryMap,
    memoryConfig,
    logger: new MockLogLayer(),
  });
}

describe('Baofeng DM-32UV radio settings (tag 0x04)', () => {
  it('passes memory-map schema validation', () => {
    expect(new SchemaValidator().validateMemoryMap(memoryMap).valid).toBe(true);
  });

  it('decodes all 73 settings fields from a synthetic tag 0x04 page', () => {
    const image = buildSettingsImage();
    const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
    expect(decoded).toEqual(expectedFromFixture());
  });

  it('groups radio settings UI by radio menu path and sort order', () => {
    expect(Object.keys(SETTINGS_UI_LAYOUT).sort()).toEqual(
      settingsStruct()
        .fields.filter((field) => !field.reserved)
        .map((field) => field.id)
        .sort(),
    );

    expect(memoryMap.groups?.map((group) => group.id)).toEqual([...SETTINGS_UI_GROUP_IDS]);
    expect(memoryMap.groups?.find((group) => group.id === 'display')?.groups?.map((sub) => sub.id)).toEqual([
      'time-set',
    ]);
    const cpsGroup = memoryMap.groups?.find((group) => group.id === 'cps');
    expect(cpsGroup?.description).toBe(
      'Set with the programming software; the radio has no menu for these.',
    );
    expect(cpsGroup?.groups?.map((subgroup) => subgroup.id)).toEqual([
      'cps-startup',
      'cps-keys',
      'cps-display',
      'cps-gps',
      'cps-aprs',
      'cps-dmr',
    ]);
    expect(
      settingsStruct()
        .fields.filter((field) => field.ui?.subgroup === 'cps-voice')
        .map((field) => field.id),
    ).toEqual([]);

    const uiGroups = settingsUiGroups();
    expect(uiGroups.map((group) => group.id)).toEqual([...SETTINGS_UI_GROUP_IDS]);

    for (const field of settingsStruct().fields.filter((entry) => !entry.reserved)) {
      const expected = SETTINGS_UI_LAYOUT[field.id];
      expect(field.ui?.group, field.id).toBe(expected.group);
      if (expected.subgroup) {
        expect(field.ui?.subgroup, field.id).toBe(expected.subgroup);
      } else {
        expect(field.ui?.subgroup, field.id).toBeUndefined();
      }
      expect(field.ui?.order, field.id).toBe(expected.order);
    }

    const display = uiGroups.find((entry) => entry.id === 'display')!;
    expect(topLevelFieldIds(display)).toEqual(SETTINGS_UI_DISPLAY_TOP_LEVEL);
    expect(subgroupFieldIds(display, 'time-set')).toEqual(['showClock', 'dateFormat']);

    for (const groupId of ['voice', 'keys', 'other', 'gps', 'aprs'] as const) {
      const group = uiGroups.find((entry) => entry.id === groupId)!;
      expect(group.fields.map((field) => field.fieldId), groupId).toEqual(SETTINGS_UI_ORDER_BY_GROUP[groupId]);
    }

    const cps = uiGroups.find((entry) => entry.id === 'cps')!;
    expect(topLevelFieldIds(cps)).toEqual([]);
    for (const [subgroupId, expectedIds] of Object.entries(SETTINGS_UI_CPS_SUBGROUPS)) {
      expect(subgroupFieldIds(cps, subgroupId), subgroupId).toEqual(expectedIds);
    }
  });

  it('marks every field read-only and maps menu metadata', () => {
    const struct = settingsStruct();
    const fields = struct.fields.filter((field) => !field.reserved);
    expect(fields).toHaveLength(73);
    expect(fields.every((field) => field.ui?.writable === false)).toBe(true);
    expect(struct.ui).toEqual({ label: 'Radio Settings', group: 'radio' });

    const fieldById = new Map(fields.map((field) => [field.id, field]));
    for (const { id, number, code } of ON_RADIO_MENU) {
      expect(fieldById.get(id)?.ui?.menu, id).toEqual({ number, code });
    }

    const withMenu = fields.filter((field) => field.ui?.menu).map((field) => field.id);
    expect(withMenu.sort()).toEqual(ON_RADIO_MENU.map((entry) => entry.id).sort());

    const cpsOnly = fields.filter((field) => field.ui?.description?.includes('CPS-only (no on-radio menu).'));
    expect(cpsOnly.map((field) => field.id).sort()).toEqual([...CPS_ONLY].sort());

    expect(ON_RADIO_MENU.length).toBe(ON_RADIO_MENU_FIELD_COUNT);
    expect(CPS_ONLY.length).toBe(CPS_ONLY_FIELD_COUNT);
    expect(ON_RADIO_MENU_FIELD_COUNT + SETTINGS_WITHOUT_MENU_COUNT).toBe(73);
    const withoutMenu = fields.filter((field) => !field.ui?.menu).map((field) => field.id);
    expect(withoutMenu).toHaveLength(SETTINGS_WITHOUT_MENU_COUNT);
    expect(withoutMenu.sort()).toEqual(
      [...CPS_ONLY, 'displayModeA', 'displayModeB', ...CPS_DMR_FIELDS].sort(),
    );
    expect(fieldById.has('longPressTime')).toBe(false);
  });

  it('maps voice menu items 1–10 and Key Functions per on-radio hand check', () => {
    const fieldById = new Map(
      settingsStruct()
        .fields.filter((field) => !field.reserved)
        .map((field) => [field.id, field]),
    );
    const voice = settingsUiGroups().find((group) => group.id === 'voice')!;
    expect(voice.fields.map((field) => field.fieldId)).toEqual(VOICE_MENU_ITEM_ORDER);
    for (let index = 0; index < VOICE_MENU_ITEM_ORDER.length; index += 1) {
      const id = VOICE_MENU_ITEM_ORDER[index]!;
      const ui = fieldById.get(id)?.ui;
      expect(ui?.menu?.number, id).toBe(index + 1);
      expect(ui?.menu?.code, id).toBe('6-1-1 Voice Func');
    }
    expect(fieldById.get('bootTone')?.ui?.label).toBe('StartUp Sound');
    expect(fieldById.get('bootTone')?.ui?.description).toContain(BOOT_VOICE_VERIFY);
    expect(fieldById.get('bootTone')?.ui?.description).not.toContain('CPS-only');
    expect(fieldById.get('voicePrompt')?.ui?.description).toContain(BOOT_VOICE_VERIFY);
    expect(fieldById.get('voicePrompt')?.ui?.description).not.toContain('CPS-only');

    const keys = settingsUiGroups().find((group) => group.id === 'keys')!;
    expect(keys.fields.map((field) => field.fieldId)).toEqual(KEYS_MENU_LAYOUT.map((entry) => entry.id));
    for (const { id, label, number, code, order } of KEYS_MENU_LAYOUT) {
      const ui = fieldById.get(id)?.ui;
      expect(ui?.label, id).toBe(label);
      expect(ui?.menu, id).toEqual({ number, code });
      expect(ui?.order, id).toBe(order);
      expect(ui?.subgroup, id).toBeUndefined();
      expect(ui?.description ?? '', id).not.toContain('CPS-only');
      expect(ui?.description ?? '', id).not.toContain('Radio menu: 6-1-2 Key Functions');
    }
    expect(fieldById.get('autoLockDelay')?.ui?.description).toContain('verify');
  });

  it('maps 6-1-3 Display Func menu items per Bryan on-radio hand check', () => {
    const fieldById = new Map(
      settingsStruct()
        .fields.filter((field) => !field.reserved)
        .map((field) => [field.id, field]),
    );
    const topIds = DISPLAY_FUNC_MENU.filter((entry) => !entry.subgroup).map((entry) => entry.id);
    const display = settingsUiGroups().find((group) => group.id === 'display')!;
    expect(topLevelFieldIds(display)).toEqual(topIds);
    expect(subgroupFieldIds(display, 'time-set')).toEqual(['showClock', 'dateFormat']);

    const timeSetCode = '6-1-3 Display Func › Time Set';
    for (const { id, item, label, order, subgroup } of DISPLAY_FUNC_MENU) {
      const ui = fieldById.get(id)?.ui;
      expect(ui?.group, id).toBe('display');
      expect(ui?.label, id).toBe(label);
      expect(ui?.order, id).toBe(order);
      expect(ui?.menu?.number, id).toBe(item);
      expect(ui?.menu?.code, id).toBe(subgroup ? timeSetCode : '6-1-3 Display Func');
      if (subgroup) {
        expect(ui?.subgroup, id).toBe(subgroup);
      } else {
        expect(ui?.subgroup, id).toBeUndefined();
      }
    }
    expect(fieldById.get('standbyFontColor')?.ui?.description).not.toContain('CPS-only');

    for (const id of ['displayModeA', 'displayModeB'] as const) {
      const ui = fieldById.get(id)?.ui;
      expect(ui?.group, id).toBe('cps');
      expect(ui?.subgroup, id).toBe('cps-display');
      expect(ui?.menu, id).toBeUndefined();
    }
  });

  it('maps menu 10 APRS per Bryan on-radio hand check', () => {
    expect(memoryMap.groups?.find((group) => group.id === 'aprs')?.label).toBe('10 APRS');

    const fieldById = new Map(
      settingsStruct()
        .fields.filter((field) => !field.reserved)
        .map((field) => [field.id, field]),
    );
    const aprsFields = settingsStruct().fields.filter((field) => !field.reserved && field.ui?.group === 'aprs');
    expect(aprsFields.every((field) => APRS_MENU.some((entry) => entry.id === field.id))).toBe(true);
    expect(aprsFields.every((field) => field.ui?.menu)).toBe(true);

    const aprs = settingsUiGroups().find((group) => group.id === 'aprs')!;
    expect(aprs.fields.map((field) => field.fieldId)).toEqual(APRS_MENU.map((entry) => entry.id));

    for (const { id, item, label, order } of APRS_MENU) {
      const ui = fieldById.get(id)?.ui;
      expect(ui?.label, id).toBe(label);
      expect(ui?.order, id).toBe(order);
      expect(ui?.menu, id).toEqual({ number: item, code: '10 APRS' });
    }
  });

  it('maps menu 9 GNSS per Bryan on-radio hand check', () => {
    expect(memoryMap.groups?.find((group) => group.id === 'gps')?.label).toBe('9 GNSS');
    expect(memoryMap.groups?.find((group) => group.id === 'cps')?.groups?.find((sub) => sub.id === 'cps-gps')?.label).toBe(
      'GNSS',
    );

    const fieldById = new Map(
      settingsStruct()
        .fields.filter((field) => !field.reserved)
        .map((field) => [field.id, field]),
    );
    const gnss = settingsUiGroups().find((group) => group.id === 'gps')!;
    expect(gnss.fields.map((field) => field.fieldId)).toEqual(GNSS_MENU.map((entry) => entry.id));

    for (const { id, item, label, order } of GNSS_MENU) {
      const ui = fieldById.get(id)?.ui;
      expect(ui?.group, id).toBe('gps');
      expect(ui?.label, id).toBe(label);
      expect(ui?.order, id).toBe(order);
      expect(ui?.menu, id).toEqual({ number: item, code: '9 GNSS' });
    }
  });

  it('maps 6-1-4 Other Func menu items per Bryan on-radio hand check', () => {
    const fieldById = new Map(
      settingsStruct()
        .fields.filter((field) => !field.reserved)
        .map((field) => [field.id, field]),
    );
    const other = settingsUiGroups().find((group) => group.id === 'other')!;
    expect(other.fields.map((field) => field.fieldId)).toEqual(OTHER_FUNC_MENU.map((entry) => entry.id));

    for (const { id, item, label, order } of OTHER_FUNC_MENU) {
      const ui = fieldById.get(id)?.ui;
      expect(ui?.group, id).toBe('other');
      expect(ui?.label, id).toBe(label);
      expect(ui?.order, id).toBe(order);
      expect(ui?.menu, id).toEqual({ number: item, code: '6-1-4 Other Func' });
    }

    const cps = settingsUiGroups().find((group) => group.id === 'cps')!;
    expect(subgroupFieldIds(cps, 'cps-dmr')).toEqual(CPS_DMR_FIELDS);
    for (const id of CPS_DMR_FIELDS) {
      const ui = fieldById.get(id)?.ui;
      expect(ui?.group, id).toBe('cps');
      expect(ui?.subgroup, id).toBe('cps-dmr');
      expect(ui?.menu, id).toBeUndefined();
    }
  });

  it('labels every MIT key-function code and decodes it at each key byte', () => {
    expect(Object.keys(KEY_FUNCTION_BY_CODE)).toHaveLength(KEY_FUNCTION_COUNT);
    for (const [fieldId, logical] of KEY_FIELD_OFFSETS) {
      for (const [code, label] of Object.entries(KEY_FUNCTION_BY_CODE)) {
        const image = blankSettingsImage(0x00);
        writeByte(image, logical, Number(code));
        const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
        expect(decoded[fieldId], `${fieldId} code ${code}`).toBe(label);
      }
    }
  });

  it('walks GPS flags and enums on byte 0x040', () => {
    for (const [mask, fieldId] of GPS_040_WALK) {
      const image = blankSettingsImage(0x00);
      writeByte(image, 0x4040, mask);
      const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
      if (fieldId === 'distanceUnit') {
        expect(decoded.distanceUnit).toBe('Imperial');
        expect(decoded.gnssEnabled).toBe(false);
      } else if (fieldId === 'positionFormat') {
        expect(decoded.positionFormat).toBe('DMS');
      } else {
        expect(decoded[fieldId]).toBe(true);
      }
    }

    const gnssModes = ['GPS', 'BeiDou', 'GPS + BeiDou'] as const;
    for (let raw = 0; raw < gnssModes.length; raw += 1) {
      const image = blankSettingsImage(0x00);
      writeByte(image, 0x4040, raw << 2);
      const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
      expect(decoded.gnssMode).toBe(gnssModes[raw]);
    }

    for (let raw = 0; raw < SPEED_UNIT_LABELS.length; raw += 1) {
      const image = blankSettingsImage(0x00);
      writeByte(image, 0x4040, raw << 4);
      const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
      expect(decoded.speedUnit).toBe(SPEED_UNIT_LABELS[raw]);
    }
    const speedFallback = blankSettingsImage(0x00);
    writeByte(speedFallback, 0x4040, 3 << 4);
    expect(
      (decodeMemoryMap(memoryMap, speedFallback, memoryConfig).radioSettings as Record<string, unknown>).speedUnit,
    ).toBe('km/h');
  });

  it('decodes every dualWatch, steMode, and APRS direction raw', () => {
    for (let raw = 0; raw < DUAL_WATCH_LABELS.length; raw += 1) {
      const image = blankSettingsImage(0x00);
      writeByte(image, 0x4080, raw << 6);
      const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
      expect(decoded.dualWatch).toBe(DUAL_WATCH_LABELS[raw]);
    }
    for (let raw = 0; raw < STE_MODE_LABELS.length; raw += 1) {
      const image = blankSettingsImage(0x00);
      writeByte(image, 0x40a5, raw);
      const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
      expect(decoded.steMode).toBe(STE_MODE_LABELS[raw]);
    }
    const unset = decodeMemoryMap(memoryMap, blankSettingsImage(0x00), memoryConfig).radioSettings as Record<
      string,
      unknown
    >;
    expect(unset.aprsFixedLatDir).toBe('');
    expect(unset.aprsFixedLonDir).toBe('');
    for (const [logical, byte, letter] of [
      [0x430f, 0x4e, 'N'],
      [0x430f, 0x53, 'S'],
      [0x4319, 0x45, 'E'],
      [0x4319, 0x57, 'W'],
    ] as const) {
      const image = blankSettingsImage(0x00);
      writeByte(image, logical, byte);
      const field = logical === 0x430f ? 'aprsFixedLatDir' : 'aprsFixedLonDir';
      expect((decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>)[field]).toBe(
        letter,
      );
    }
  });

  it('places every enum at its byte and bits with the full value list', () => {
    for (const [fieldId, logical, shift, width, count, lastLabel] of ENUM_LAYOUT) {
      const field = settingsStruct().fields.find((entry) => entry.id === fieldId);
      expect(field?.value?.kind === 'enum' && field.value.values.length, fieldId).toBe(count);

      const image = blankSettingsImage(0x00);
      writeByte(image, logical, (count - 1) << shift);
      const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
      expect(decoded[fieldId], fieldId).toBe(lastLabel);

      if (width < 8) {
        const others = blankSettingsImage(0x00);
        writeByte(others, logical, 0xff & ~(((1 << width) - 1) << shift));
        const zero = decodeMemoryMap(memoryMap, others, memoryConfig).radioSettings as Record<string, unknown>;
        expect(zero[fieldId], `${fieldId} ignores neighbouring bits`).toBe(
          (field?.value?.kind === 'enum' && field.value.values[0]) || undefined,
        );
      }
    }
  });

  it('walks each boolean bit in isolation', () => {
    const booleanIds = settingsStruct()
      .fields.filter((field) => !field.reserved && field.value?.kind === 'boolean')
      .map((field) => field.id);
    expect(BOOLEAN_WALK.map(([, , fieldId]) => fieldId).sort()).toEqual(booleanIds.sort());

    for (const [logical, mask, fieldId] of BOOLEAN_WALK) {
      const sameByte = BOOLEAN_WALK.filter(([address, , id]) => address === logical && id !== fieldId);

      const imageOn = blankSettingsImage(0x00);
      writeByte(imageOn, logical, mask);
      const on = decodeMemoryMap(memoryMap, imageOn, memoryConfig).radioSettings as Record<string, unknown>;
      expect(on[fieldId], fieldId).toBe(true);
      for (const [, , otherId] of sameByte) {
        expect(on[otherId], `${otherId} with only ${fieldId} set`).toBe(false);
      }

      const imageOff = blankSettingsImage(0x00);
      writeByte(imageOff, logical, 0xff & ~mask);
      const off = decodeMemoryMap(memoryMap, imageOff, memoryConfig).radioSettings as Record<string, unknown>;
      expect(off[fieldId], fieldId).toBe(false);
      for (const [, , otherId] of sameByte) {
        expect(off[otherId], `${otherId} with only ${fieldId} clear`).toBe(true);
      }
    }
  });

  it('returns the image unchanged from encodeMemoryMap and the program codec', () => {
    const image = buildSettingsImage();
    const before = Buffer.from(image);
    const decoded = decodeMemoryMap(memoryMap, image, memoryConfig);
    expect(encodeMemoryMap(memoryMap, decoded, image, memoryConfig)).toBe(image);
    expect(Buffer.compare(Buffer.from(image), before)).toBe(0);

    const codec = createCodec();
    const program = codec.decode({ contents: image, radioModel: modelId });
    expect(program.settings.radioSettings).toBeDefined();
    const encoded = codec.encode(program, { contents: image.slice(), radioModel: modelId });
    expect(Buffer.compare(Buffer.from(encoded.contents), before)).toBe(0);
  });

  it('uses independent fixture layout so a wrong page tag fails decode', () => {
    const image = buildSettingsImage();
    image[SETTINGS_PHYSICAL_PAGE * PAGE_SIZE + TAG_OFFSET] = 0xff;
    const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
    expect(decoded.powerOnLine1).not.toBe('HAMBENCH-LINE1');
  });

  it('declares menu layout on the six on-radio settings groups', () => {
    for (const groupId of MENU_LAYOUT_GROUP_IDS) {
      const group = declaredGroup(groupId);
      expect(group?.layout, groupId).toBe('menu');
      expect(group?.menuItems, groupId).toEqual(EXPECTED_MENU_ITEMS[groupId]);
      expectContiguousMenuCoverage(groupId);
    }
  });

  it('uses user-facing descriptions without internal map notes', () => {
    const offenders = settingsStruct()
      .fields.filter((field) => !field.reserved)
      .filter((field) => INTERNAL_DESCRIPTION_RE.test(field.ui?.description ?? ''))
      .map((field) => field.id);
    expect(offenders).toEqual([]);
  });

  it('labels the CPS rail as No radio menu', () => {
    const cps = declaredGroup('cps');
    expect(cps?.label).toBe(CPS_NO_MENU_LABEL);
    expect(cps?.description).toBe(CPS_NO_MENU_DESCRIPTION);
    expect(declaredGroup('display')?.groups?.some((sub) => sub.id === 'time-set')).toBe(false);
    expect(
      settingsStruct()
        .fields.filter((field) => field.ui?.subgroup === 'time-set')
        .map((field) => field.id),
    ).toEqual([]);
  });

  it('requires driver 1.2.0 and minApiVersion 18.16.0 for menu layout keys', () => {
    expect(driverConfig.version).toBe('1.2.0');
    expect(driverConfig.minApiVersion).toBe('18.16.0');
  });

  it('validates the memory map schema and menu consistency without errors', () => {
    const result = new SchemaValidator().validateMemoryMap(memoryMap);
    expect(result.valid).toBe(true);
    expect(result.errors ?? []).toEqual([]);
  });
});