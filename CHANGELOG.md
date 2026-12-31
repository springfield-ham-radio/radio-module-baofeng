## [4.2.4](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v4.2.3...v4.2.4) (2026-12-31)

### Bug Fixes

* **deps:** pin minimatch 11.0.31 for GHSA-p9q2-3w37-w9wr ([#64](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/64)) ([acc938c](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/acc938c18110c592b5ce72bafe25b219d3fa6b05))

## [4.2.3](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v4.2.2...v4.2.3) (2026-12-15)

### Bug Fixes

* **uv5r:** menu 33 BAND as a VHF/UHF select ([#51](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/51)) ([#52](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/52)) ([c29d647](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/c29d647d796a01c724df40b4e2cc2d627f7ecf01))

## [4.2.2](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v4.2.1...v4.2.2) (2026-12-14)

### Bug Fixes

* **deps:** bump cross-spawn from 7.0.6 to 7.1.2 ([a560e5e](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/a560e5e030e4ede4b0597ffaf1e1e45302e68dbc))

## [4.2.1](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v4.2.0...v4.2.1) (2026-12-14)

### Bug Fixes

* **deps:** bump undici from 6.28.0 to 6.29.2 ([f920432](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/f920432024d537fe5cc33f44a63cb05c5039cd73))

## [4.2.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v4.1.1...v4.2.0) (2026-11-15)

### Features

* list the 2-band UV-5R Plus on the UV-5R driver ([#40](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/40)) ([8d14b1a](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/8d14b1aa12948472214b6da42e04ed8d996bc9db))

### Bug Fixes

* **deps:** bump lodash-es from 4.17.21 to 4.18.1 ([#38](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/38)) ([3a85837](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/3a858373e5e9b65b18a5cc86791427021ef0edcb))

## [4.1.1](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v4.1.0...v4.1.1) (2026-11-07)

### Bug Fixes

* **deps:** bump fast-uri from 3.1.7 to 3.1.9 ([#34](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/34)) ([3615113](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/3615113b65f41c4c6e2ed47a22e183f3d238ba00))

## [4.1.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v4.0.0...v4.1.0) (2026-10-16)

### Features

* add pack:beta for single-radio beta zips ([#30](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/30)) ([c781c75](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/c781c7569ea5bbd99f1f51523128111660c57dfe))

## [4.0.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.7.2...v4.0.0) (2026-10-13)

### ⚠ BREAKING CHANGES

* releases publish radio-module-<modelId>-<version>.zip per radio instead of one manufacturer zip. Implements ADR 0009.

### Features

* publish one module zip per radio ([#28](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/28)) ([563b6f2](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/563b6f24d08fcef92808f260dac789b5ee494d27))

### Bug Fixes

* **deps:** bump handlebars from 4.7.8 to 4.7.10 ([#22](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/22)) ([eefbac4](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/eefbac4b5d2186f5fce6cd0dadb57c1300cde84f))
* **deps:** bump source-map-js from 1.2.1 to 1.2.2 ([#23](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/23)) ([f66f5cc](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/f66f5ccddf9a53d3b370dabec383dbcc1c0c00b1))
* treat the unreleased per-radio major commit as major on main ([#29](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/29)) ([9187a38](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/9187a38d86075602821fb283f78e4ce59610064b))

## [3.7.2](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.7.1...v3.7.2) (2026-10-04)

### Bug Fixes

* **release:** dedupe @semantic-release/github so release zips upload on Node 26 ([#18](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/18)) ([0771014](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/0771014ee95faa76db35e1de5ee7d4d09be91b7a))

## [3.7.1](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.7.0...v3.7.1) (2026-10-03)

### Bug Fixes

* **deps:** bump brace-expansion from 2.1.4 to 2.1.7 ([#15](https://github.com/springfield-ham-radio/radio-module-baofeng/issues/15)) ([502f9d2](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/502f9d2df2b81e8b62e7e270b1d28f565501063e))

## [3.7.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.6.2...v3.7.0) (2026-10-03)

### Features

* **uv5r:** declare 2 m and 70 cm transmit bands ([1704cfa](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/1704cfa8e0d55eae134b59b1d08e832404eb3eb5))

## [3.6.2](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.6.1...v3.6.2) (2026-09-25)

### Bug Fixes

* keep radio driver versions independent of the module zip ([00e938a](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/00e938a8ade4f07cdc3af8636d9d4674a35f583b))

## [3.6.1](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.6.0...v3.6.1) (2026-09-25)

### Bug Fixes

* continue a UV-5R read when the block ack stays silent ([658bf99](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/658bf9905aae46284d4258e8fb917e3773ba2baf))

## [3.6.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.5.0...v3.6.0) (2026-09-24)

### Features

* add UV-5R menu numbers and setting descriptions ([5035b01](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/5035b01cc22f2545a2af7e67b7ff1743f97f2e65))

## [3.5.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.4.1...v3.5.0) (2026-09-13)

### Features

* generate catalog-module.json from configs ([aa80715](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/aa80715a728b63defd9a40192ad380f000e4bb71))

## [3.4.1](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.4.0...v3.4.1) (2026-09-13)

### Bug Fixes

* drop Settings suffix from UV-5R group labels ([fc9d75d](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/fc9d75d0121e71adb038ef2585d136c6a8d8cd2b))

## [3.4.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.3.0...v3.4.0) (2026-09-13)

### Features

* move UV-5R DTMF after Other and reorder Band Limits ([80d71fc](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/80d71fc1841a3129e303cfe4f25666b9476909a1))

## [3.3.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.2.0...v3.3.0) (2026-09-13)

### Features

* declare UV-5R settings groups and sub-groups ([85bdb8a](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/85bdb8a9d56d583037c222dbf9ee1f8ae2d4d77c))

## [3.2.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.1.1...v3.2.0) (2026-09-12)

### Features

* stamp radio JSON version from the module release ([8e91f9e](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/8e91f9e60bdfb1393f2f8c84b8c9e76939062ad4))

## [3.1.1](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.1.0...v3.1.1) (2026-09-08)

### Bug Fixes

* rename UV-5R scode labels from PTT ID to S-CODE ([a4a04d7](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/a4a04d7c0b0397c76ff1dea300f0c204a8f09bd2))

## [3.1.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v3.0.0...v3.1.0) (2026-08-27)

### Features

* publish JSON-only module zip on GitHub Releases for in-app install ([715f2bc](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/715f2bc886249c6c35490ebbc864bf6b2b445e8b))

## [3.0.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v2.4.1...v3.0.0) (2026-08-23)

### ⚠ BREAKING CHANGES

* @springfield/radio-module-baofeng no longer exports CodecFactory
or other TypeScript entry points. Import createMemoryMapCodec from
@springfield/ham-radio-utils and load JSON configs/memory maps instead.

Co-authored-by: Cursor <cursoragent@cursor.com>

### Features

* ship Baofeng UV-5R as DSL JSON only ([dd61e5e](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/dd61e5eb427014ab99d25b02cf08baee61edcd1c))

### Bug Fixes

* lint test TypeScript in the JSON-only Baofeng module ([2148a7b](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/2148a7b54a0b701f41d28ec03d2fbc309039e6b1))

## [2.4.1](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v2.4.0...v2.4.1) (2026-08-23)

### Bug Fixes

* update @springfield/ham-radio-api to ^17.3.0 ([5bb0ecc](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/5bb0ecc521392a61b98fdffce89a2a38b86ebb4b))

## [2.4.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v2.3.0...v2.4.0) (2026-08-23)

### Features

* add Chirp-faithful UV-5R write protocol ([7022687](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/7022687947eeed6486cc8f41662c2ee5c5e5aee8))

## [2.3.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v2.2.0...v2.3.0) (2026-08-22)

### Features

* add UI metadata for UV-5R channel table columns ([da32b72](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/da32b72bcfbde2a1b6f7385b3c7ced54b942ecaa))

## [2.2.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v2.1.0...v2.2.0) (2026-08-22)

### Features

* decode UV-5R channels via memory-map bindings ([543d28d](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/543d28d3ec512c509474d87f1a1b91cbed237944))

## [2.1.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v2.0.1...v2.1.0) (2026-08-22)

### Features

* decode UV-5R settings with a JSON memory map ([6b1fd74](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/6b1fd74ef858bdfc6e0d22777069023ef5f30f83))

## [2.0.1](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v2.0.0...v2.0.1) (2026-08-22)

### Bug Fixes

* update @springfield/ham-radio-utils to 4.1.1 ([b4e91df](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/b4e91dfd353f9ba767be93735fd4ea860f933a72))

## [2.0.0](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v1.3.6...v2.0.0) (2026-08-22)

### ⚠ BREAKING CHANGES

* Baofeng protocol configs are incompatible with driver &lt; 3.0.0.

Co-authored-by: Cursor <cursoragent@cursor.com>

### Features

* migrate UV-5R protocol config to send/expect DSL ([6072141](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/607214129ae05632e9245e3b3fee5f8fdc2dfee7))

## [1.3.6](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v1.3.5...v1.3.6) (2026-08-22)

### Bug Fixes

* update dependencies ([d579036](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/d5790369d30a1abe516c78f951fd69f810041ffd))

## [1.3.5](https://github.com/springfield-ham-radio/radio-module-baofeng/compare/v1.3.4...v1.3.5) (2026-08-22)

### Bug Fixes

* migrate to TypeScript 7 and update dependencies ([0badc00](https://github.com/springfield-ham-radio/radio-module-baofeng/commit/0badc00a4b1015f2d4e151c8c4409daaadf0aae3))

## <small>1.3.4 (2025-12-17)</small>

* Merge branch 'main' of https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng ([770f81b](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/770f81b))
* fix: add exports field to package.json for module resolution ([da77ba9](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/da77ba9))

## <small>1.3.3 (2025-12-17)</small>

* fix: update dependencies ([b2ac1cf](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/b2ac1cf))

## <small>1.3.2 (2025-11-15)</small>

* Merge branch 'renovate/chai-6.x' into 'main' ([55882fa](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/55882fa))
* Merge branch 'renovate/springfield-ham-radio-utils-3.x' into 'main' ([c55e6bd](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/c55e6bd))
* Merge branch 'renovate/typescript-5.x' into 'main' ([f770345](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/f770345))
* Merge branch 'renovate/yarn-monorepo' into 'main' ([9c46dac](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/9c46dac))
* chore(deps): update dependency chai to v6.2.1 ([e5b92e2](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/e5b92e2))
* chore(deps): update dependency typescript to v5.9.3 ([d963a1f](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/d963a1f))
* chore(deps): update yarn to v4.11.0 ([5aa2365](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/5aa2365))
* fix(deps): update dependency @springfield/ham-radio-utils to ^3.2.2 ([c78ae18](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/c78ae18))

## <small>1.3.1 (2025-11-01)</small>

* Merge branch 'renovate/chai-5.x' into 'main' ([979cb74](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/979cb74))
* Merge branch 'renovate/chai-6.x' into 'main' ([8f567e4](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/8f567e4))
* Merge branch 'renovate/oxlint-1.x' into 'main' ([a5df795](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/a5df795))
* Merge branch 'renovate/oxlint-1.x' into 'main' ([7292073](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/7292073))
* Merge branch 'renovate/semantic-release-monorepo' into 'main' ([665171e](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/665171e))
* Merge branch 'renovate/springfield-ham-radio-api-16.x' into 'main' ([66a341d](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/66a341d))
* Merge branch 'renovate/tsx-4.x' into 'main' ([ec791a6](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/ec791a6))
* fix(deps): update dependency @springfield/ham-radio-api to ^16.3.2 ([fbff58b](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/fbff58b))
* chore(deps): update dependency @semantic-release/gitlab to v13.2.9 ([625d0dc](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/625d0dc))
* chore(deps): update dependency @types/chai to v5.2.3 ([56ad065](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/56ad065))
* chore(deps): update dependency chai to v6.2.0 ([3551ffe](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/3551ffe))
* chore(deps): update dependency oxlint to v1.19.0 ([ef8fc1e](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/ef8fc1e))
* chore(deps): update dependency oxlint to v1.23.0 ([79f32b0](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/79f32b0))
* chore(deps): update dependency tsx to v4.20.6 ([3d75761](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/3d75761))

## 1.3.0 (2025-09-14)

* feat: update dependencies and configuration ([41d6839](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/41d6839))

## <small>1.2.7 (2025-09-13)</small>

* fix: update dependencies and configuration ([6f5923c](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/6f5923c))

## <small>1.2.6 (2025-09-12)</small>

* Merge branch 'renovate/springfield-ham-radio-api-16.x' into 'main' ([c30c063](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/c30c063))
* fix(deps): update dependency @springfield/ham-radio-api to ^16.1.4 ([57d6fd7](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/57d6fd7))

## <small>1.2.5 (2025-09-12)</small>

* fix: swap descriptions and segments for read settings and channels in baofeng-uv5r.json ([81b8975](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/81b8975))

## <small>1.2.4 (2025-09-12)</small>

* Merge branch 'main' of https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng ([d0c1d9e](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/d0c1d9e))
* fix: correct codec reference to point to CodecFactory ([245a56c](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/245a56c))

## <small>1.2.3 (2025-09-12)</small>

* fix: update codec reference to use compiled JavaScript file ([c3d346e](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/c3d346e))

## <small>1.2.2 (2025-09-11)</small>

* fix(deps): update dependencies and versions in package.json and yarn.lock ([e4f048a](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/e4f048a))
* Merge branch 'renovate/oxlint-1.x' into 'main' ([9e31661](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/9e31661))
* Merge branch 'renovate/semantic-release-monorepo' into 'main' ([47dc90c](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/47dc90c))
* Merge branch 'renovate/semantic-release-monorepo' into 'main' ([f1dd79b](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/f1dd79b))
* Merge branch 'renovate/tsx-4.x' into 'main' ([af7323d](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/af7323d))
* Merge branch 'renovate/yarn-monorepo' into 'main' ([c987c3e](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/c987c3e))
* chore(deps): update dependency @semantic-release/gitlab to v13.2.7 ([46d29e7](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/46d29e7))
* chore(deps): update dependency @semantic-release/gitlab to v13.2.8 ([760f617](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/760f617))
* chore(deps): update dependency oxlint to v1.14.0 ([0879678](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/0879678))
* chore(deps): update dependency tsx to v4.20.5 ([6f7d29a](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/6f7d29a))
* chore(deps): update yarn to v4.9.4 ([4c5c60c](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/4c5c60c))

## <small>1.2.1 (2025-08-18)</small>

* fix: update schema and codec references in baofeng-uv5r.json ([d36c8a0](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/d36c8a0))

## 1.2.0 (2025-08-18)

* feat: remove supported models from index.ts ([dff52fe](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/dff52fe))

## 1.1.0 (2025-08-18)

* feat: enhance configuration and model support for Baofeng radios ([6a380d7](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/6a380d7))

## <small>1.0.6 (2025-08-18)</small>

* fix: correct channel name decoding logic in BaofengDecoder ([3b82935](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/3b82935))
* chore: better oxlint config ([6a38281](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/6a38281))
* chore: update .oxlintrc.json and package.json for linting and dependency management ([a230ed2](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/a230ed2))

## <small>1.0.5 (2025-08-15)</small>

* Merge branch 'renovate/springfield-ham-radio-utils-2.x' into 'main' ([6fa407c](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/6fa407c))
* Merge branch 'renovate/tsx-4.x' into 'main' ([722338f](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/722338f))
* Merge branch 'renovate/typescript-5.x' into 'main' ([e8cea74](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/e8cea74))
* fix(deps): update dependency @springfield/ham-radio-utils to ^2.2.2 ([251a99b](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/251a99b))
* chore: add documentation for coding standards and practices across various aspects including convent ([b1f1331](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/b1f1331))
* chore: update .oxlintrc.json configuration to enhance linting rules and add new plugins ([8ed1d84](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/8ed1d84))
* chore(deps): update dependency tsx to v4.20.4 ([da068cd](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/da068cd))
* chore(deps): update dependency typescript to v5.9.2 ([1f9b9b0](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/1f9b9b0))
* refactor: change config type to Record<string, unknown> in createCodec method ([4f41bec](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/4f41bec))

## <small>1.0.4 (2025-08-01)</small>

* Merge branch 'renovate/loglayer-6.x' into 'main' ([51b9c8c](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/51b9c8c))
* fix(deps): update dependency loglayer to ^6.6.0 ([11d0c5a](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/11d0c5a))

## <small>1.0.3 (2025-07-25)</small>

* Merge branch 'renovate/springfield-ham-radio-utils-2.x' into 'main' ([554b6c4](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/554b6c4))
* fix(deps): update dependency @springfield/ham-radio-utils to ^2.2.1 ([5aa2bfa](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/5aa2bfa))

## <small>1.0.2 (2025-07-18)</small>

* Merge branch 'renovate/chai-5.x' into 'main' ([9b4f2f1](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/9b4f2f1))
* Merge branch 'renovate/oxlint-1.x' into 'main' ([028f467](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/028f467))
* Merge branch 'renovate/oxlint-1.x' into 'main' ([5da8aa5](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/5da8aa5))
* Merge branch 'renovate/pin-dependencies' into 'main' ([0b941c6](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/0b941c6))
* Merge branch 'renovate/springfield-ham-radio-api-16.x' into 'main' ([80dd675](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/80dd675))
* Merge branch 'renovate/yarn-monorepo' into 'main' ([e065ee7](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/e065ee7))
* fix(deps): update dependency @springfield/ham-radio-api to ^16.1.2 ([fe8e9ff](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/fe8e9ff))
* chore(deps): pin dependencies ([0035e0d](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/0035e0d))
* chore(deps): update dependency chai to v5.2.1 ([06ae801](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/06ae801))
* chore(deps): update dependency oxlint to v1.5.0 ([4ecb58a](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/4ecb58a))
* chore(deps): update dependency oxlint to v1.6.0 ([b8cd025](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/b8cd025))
* chore(deps): update yarn to v4.9.2 ([230358a](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/230358a))

## <small>1.0.1 (2025-06-24)</small>

* fix: rename package and update version to @springfield/radio-module-baofeng@0.1.0 ([8a9fb13](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/8a9fb13))

## 1.0.0 (2025-06-24)

* chore: add configuration files for CI, code formatting, and commit linting ([e800442](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/e800442))
* chore: initial commit ([a97eac5](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/a97eac5))
* feat: update package version and dependencies ([36b019c](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/36b019c))
* Initial commit ([4115915](https://gitlab.com/springfield-ham-radio/drivers/radio-module-baofeng/commit/4115915))
