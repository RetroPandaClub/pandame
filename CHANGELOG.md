# Changelog

## [0.0.11](https://github.com/RetroPandaClub/pandame/compare/v0.0.10...v0.0.11) (2026-12-13)


### Continuous Integration

* **checks:** install the prebuilt candid-extractor instead of building it ([#340](https://github.com/RetroPandaClub/pandame/issues/340)) ([d82f21a](https://github.com/RetroPandaClub/pandame/commit/d82f21a63d024cdafd97415d75627e28f725e5e0))
* **checks:** restore caches everywhere, save them only from main ([#337](https://github.com/RetroPandaClub/pandame/issues/337)) ([f4048d8](https://github.com/RetroPandaClub/pandame/commit/f4048d82d45b7f403c2067c995cf86e601ffa7d6))
* **checks:** run the format job with a read-only token ([#338](https://github.com/RetroPandaClub/pandame/issues/338)) ([8ad55eb](https://github.com/RetroPandaClub/pandame/commit/8ad55eb6298212d927db4fa63c4ff8892295a88c))

## [0.0.10](https://github.com/RetroPandaClub/pandame/compare/v0.0.9...v0.0.10) (2026-12-13)


### Bug Fixes

* **deals:** read every page of the caller's deals ([#335](https://github.com/RetroPandaClub/pandame/issues/335)) ([b2ac203](https://github.com/RetroPandaClub/pandame/commit/b2ac2037728b3d5ddac4880ab5ffe90a7471299e))

## [0.0.9](https://github.com/RetroPandaClub/pandame/compare/v0.0.8...v0.0.9) (2026-12-13)


### Features

* **deals:** show each deal in the token it was created in ([#329](https://github.com/RetroPandaClub/pandame/issues/329)) ([e140bdc](https://github.com/RetroPandaClub/pandame/commit/e140bdc5b1ce27769235ad13d27893d4551063a9))


### Bug Fixes

* **a11y:** read accessibility labels from the translations ([#328](https://github.com/RetroPandaClub/pandame/issues/328)) ([750961c](https://github.com/RetroPandaClub/pandame/commit/750961cd4720a6cbe338b452d6f354d6538f80e5))
* **copy:** replace long dashes with plain punctuation ([#327](https://github.com/RetroPandaClub/pandame/issues/327)) ([7b949d2](https://github.com/RetroPandaClub/pandame/commit/7b949d254b5033cb04aa6a56287cfd89dad44951))
* **disputes:** say that abstaining can get an arbitrator replaced ([#326](https://github.com/RetroPandaClub/pandame/issues/326)) ([07e48e4](https://github.com/RetroPandaClub/pandame/commit/07e48e4e0781eaaee7e0b53b97f2abcd5ddc754b))
* **history:** count down to the dispute deadline on a disputed deal card ([#333](https://github.com/RetroPandaClub/pandame/issues/333)) ([e9f10da](https://github.com/RetroPandaClub/pandame/commit/e9f10da74393bff476eb7ad2750da6bf8bef91be))
* **ui:** pop in what appears or changes state on the deal, dispute and create pages ([#334](https://github.com/RetroPandaClub/pandame/issues/334)) ([bee1381](https://github.com/RetroPandaClub/pandame/commit/bee13818a8dfa44c09f055e99b42f6bd3e6ead5f))


### Miscellaneous Chores

* **declarations:** import the escrow interface of v0.0.13 ([#331](https://github.com/RetroPandaClub/pandame/issues/331)) ([b99d6bc](https://github.com/RetroPandaClub/pandame/commit/b99d6bce95d5776770e8d9063c8a8195f9eca713))
* **declarations:** import the escrow interface of v0.0.14 ([#332](https://github.com/RetroPandaClub/pandame/issues/332)) ([fac7d6e](https://github.com/RetroPandaClub/pandame/commit/fac7d6e6b8a2829dbddcfc381cd5daf35ecbcfb5))

## [0.0.8](https://github.com/RetroPandaClub/pandame/compare/v0.0.7...v0.0.8) (2026-12-11)


### Features

* **claim:** pass the claim code to the claim preview ([#324](https://github.com/RetroPandaClub/pandame/issues/324)) ([c4c5d0b](https://github.com/RetroPandaClub/pandame/commit/c4c5d0b8ac7084ba92aff566c0cb0f1e846ff3ba))
* **escrow:** follow the escrow's new expiry and dispute rules ([#325](https://github.com/RetroPandaClub/pandame/issues/325)) ([2a5954c](https://github.com/RetroPandaClub/pandame/commit/2a5954cc6246a781d7cfc93bff39e33d5fe4e525))


### Bug Fixes

* **transactions:** reopen the tab the user left when coming back ([#321](https://github.com/RetroPandaClub/pandame/issues/321)) ([55478bb](https://github.com/RetroPandaClub/pandame/commit/55478bbad3659b097ce4d9c94418da676a8b391f))
* **ui:** keep a quick back from showing the page it left ([#322](https://github.com/RetroPandaClub/pandame/issues/322)) ([8c98892](https://github.com/RetroPandaClub/pandame/commit/8c988928bb6ed06ffca4654db09646ebdb1298d4))

## [0.0.7](https://github.com/RetroPandaClub/pandame/compare/v0.0.6...v0.0.7) (2026-12-10)


### Bug Fixes

* **deals:** correct the create summary, wallet label, closed-deal dates and tab title ([#318](https://github.com/RetroPandaClub/pandame/issues/318)) ([73b7e03](https://github.com/RetroPandaClub/pandame/commit/73b7e03696cb47536e4188795a7bd3441bbe3e65))
* **deals:** keep card actions out of the card link ([#317](https://github.com/RetroPandaClub/pandame/issues/317)) ([462d38c](https://github.com/RetroPandaClub/pandame/commit/462d38c4983e643bb31e76a45d9574fda8f825c5))
* **deals:** keep the deal page in step with the canister and hide tip-only actions ([#300](https://github.com/RetroPandaClub/pandame/issues/300)) ([2112207](https://github.com/RetroPandaClub/pandame/commit/2112207c1fef2eb8588d6177cc48a3b7b2fe6415))
* **dev:** update rolldown to 1.2.19 so dep pre-bundling starts in nested worktrees ([#301](https://github.com/RetroPandaClub/pandame/issues/301)) ([0b2d9d5](https://github.com/RetroPandaClub/pandame/commit/0b2d9d5a81851c3c5bba9e27c1e6bf3fd6f01986))
* **i18n:** run the types generator with node and drop the unused accept copy ([#303](https://github.com/RetroPandaClub/pandame/issues/303)) ([2a6eb75](https://github.com/RetroPandaClub/pandame/commit/2a6eb75275ad5d33afa797003f0ee93cb719efa3))
* **ui:** give icons a size so Safari draws them ([#316](https://github.com/RetroPandaClub/pandame/issues/316)) ([fa12c64](https://github.com/RetroPandaClub/pandame/commit/fa12c640af62594f113377e783c60d1176b03b5a))
* **ui:** keep the sheet still under reduced motion ([#315](https://github.com/RetroPandaClub/pandame/issues/315)) ([23b6caf](https://github.com/RetroPandaClub/pandame/commit/23b6caf6d92b3b93fa4c1414dfdd2fe488a53b4e))


### Documentation

* **ai:** document the merge queue and who merges ([#319](https://github.com/RetroPandaClub/pandame/issues/319)) ([4c622c5](https://github.com/RetroPandaClub/pandame/commit/4c622c5e7affd1e0325d2c01f0fabb6e57f1659a))


### Miscellaneous Chores

* **github-actions:** bump actions/setup-node from 4.3.0 to 7.2.0 ([#304](https://github.com/RetroPandaClub/pandame/issues/304)) ([9145dad](https://github.com/RetroPandaClub/pandame/commit/9145dad3b48613f017e809ae00b7ef3589a3b3b8))
* keep CHANGELOG.md out of prettier ([#320](https://github.com/RetroPandaClub/pandame/issues/320)) ([f517e6c](https://github.com/RetroPandaClub/pandame/commit/f517e6c55dd252818d5ac23f01a6b9e262e5a438))
* **npm-deps-dev:** bump @eslint-community/eslint-utils from 4.9.1 to 4.10.1 ([#309](https://github.com/RetroPandaClub/pandame/issues/309)) ([c9cffdc](https://github.com/RetroPandaClub/pandame/commit/c9cffdc9d7266c8f52eecc216db4712c2ad24f09))
* **npm-deps-dev:** bump @icp-sdk/icp-cli from 1.8.0 to 1.9.0 ([#310](https://github.com/RetroPandaClub/pandame/issues/310)) ([cca0ef4](https://github.com/RetroPandaClub/pandame/commit/cca0ef49e7c87eba02798c6cf1072eebb93b7aed))
* **npm-deps-dev:** bump @jridgewell/resolve-uri from 3.1.2 to 3.1.3 ([#307](https://github.com/RetroPandaClub/pandame/issues/307)) ([eee852a](https://github.com/RetroPandaClub/pandame/commit/eee852afbad1fbe9da9d57beca3ea3302ddb7207))
* **npm-deps-dev:** bump @types/estree from 1.0.9 to 1.0.11 ([#311](https://github.com/RetroPandaClub/pandame/issues/311)) ([25cd9de](https://github.com/RetroPandaClub/pandame/commit/25cd9deec3502366ae7967955af68a4ffd6796a9))
* **npm-deps-dev:** bump semver from 7.8.0 to 7.8.6 ([#312](https://github.com/RetroPandaClub/pandame/issues/312)) ([e8e52c1](https://github.com/RetroPandaClub/pandame/commit/e8e52c1762b633c429d010d8f2b012dbf987c66e))
* **npm-deps-dev:** bump the playwright-kit group across 1 directory with 2 updates ([10e6f88](https://github.com/RetroPandaClub/pandame/commit/10e6f88aa8a816dee6742e6e2bb4799bfcf5c27c))
* **npm-deps-dev:** bump vite from 8.3.5 to 8.4.1 ([#306](https://github.com/RetroPandaClub/pandame/issues/306)) ([e379b75](https://github.com/RetroPandaClub/pandame/commit/e379b7549745f5d9bebeeeafd855d3cc381d2d3d))
* **npm-deps-dev:** bump zimmerframe from 1.1.4 to 1.1.5 ([#313](https://github.com/RetroPandaClub/pandame/issues/313)) ([037ff53](https://github.com/RetroPandaClub/pandame/commit/037ff5389b35ffcfe108a8f7f38fcb6944e46874))
* **npm-deps:** bump @dfinity/cbor from 0.2.3 to 0.2.4 ([#308](https://github.com/RetroPandaClub/pandame/issues/308)) ([65b4cd6](https://github.com/RetroPandaClub/pandame/commit/65b4cd6409416e9628591dc7b691a25478f819a6))

## [0.0.6](https://github.com/RetroPandaClub/pandame/compare/v0.0.5...v0.0.6) (2026-12-10)

### Features

- **ui:** put the dispute and claim pages in a sheet ([#298](https://github.com/RetroPandaClub/pandame/issues/298)) ([de497e2](https://github.com/RetroPandaClub/pandame/commit/de497e2e622cd211a33914a542a95573e3e6db98))

## [0.0.5](https://github.com/RetroPandaClub/pandame/compare/v0.0.4...v0.0.5) (2026-12-10)

### Features

- **transactions:** count badges on the Pending, Active and Disputed tabs ([#292](https://github.com/RetroPandaClub/pandame/issues/292)) ([8bca44c](https://github.com/RetroPandaClub/pandame/commit/8bca44c3d825088b05d42dd00b760fe9dbc7e53e))
- **ui:** animate deal lists from loading to arrival ([#296](https://github.com/RetroPandaClub/pandame/issues/296)) ([f72ccbb](https://github.com/RetroPandaClub/pandame/commit/f72ccbb38fbe3417d3edb631fe3e74785871d951))
- **ui:** animate page changes with the brand sheet ([#295](https://github.com/RetroPandaClub/pandame/issues/295)) ([1546bdf](https://github.com/RetroPandaClub/pandame/commit/1546bdfdcf72ce78344b2bf391321b3eafe52375))
- **ui:** copy full principals wherever they are shortened ([#294](https://github.com/RetroPandaClub/pandame/issues/294)) ([720d40e](https://github.com/RetroPandaClub/pandame/commit/720d40e443bc6ff517dbf0ca8f10bec7c758d8e0))
- **ui:** spring feedback on taps, tabs and state changes ([#297](https://github.com/RetroPandaClub/pandame/issues/297)) ([041ba06](https://github.com/RetroPandaClub/pandame/commit/041ba06c6c0f43a7aab4ac593aeb3d27c584724d))

### Bug Fixes

- **ui:** copy the principal and show Copied! ([#291](https://github.com/RetroPandaClub/pandame/issues/291)) ([e69341c](https://github.com/RetroPandaClub/pandame/commit/e69341c8c5edf33d63cfb15679746c3eab15a95d))

## [0.0.4](https://github.com/RetroPandaClub/pandame/compare/v0.0.3...v0.0.4) (2026-12-08)

### Features

- **deals:** quote the creation fee as a multiple of the ledger fee ([#287](https://github.com/RetroPandaClub/pandame/issues/287)) ([ca3a9aa](https://github.com/RetroPandaClub/pandame/commit/ca3a9aaffe87fc3e7354ca07096d86a43b76f8c6))
- **tokens:** read symbol, name and decimals from the ledger ([#290](https://github.com/RetroPandaClub/pandame/issues/290)) ([b2764ff](https://github.com/RetroPandaClub/pandame/commit/b2764ffbc341621220859343bc8880fa0cd2d5ed))

### Bug Fixes

- **deals:** read the transfer fee from the ledger instead of the token constant ([#288](https://github.com/RetroPandaClub/pandame/issues/288)) ([059b732](https://github.com/RetroPandaClub/pandame/commit/059b732364710a37260dd0985676b33f088aa781))

## [0.0.3](https://github.com/RetroPandaClub/pandame/compare/v0.0.2...v0.0.3) (2026-12-07)

### Features

- **deals:** read the fee schedule from the escrow instead of copying it ([#272](https://github.com/RetroPandaClub/pandame/issues/272)) ([629f59f](https://github.com/RetroPandaClub/pandame/commit/629f59ff172e5663d870b83deead0a9fa7d8dbee))
- Detach from Juno ([#220](https://github.com/RetroPandaClub/pandame/issues/220)) ([29f5022](https://github.com/RetroPandaClub/pandame/commit/29f5022cd45771f8f272a15b285cd75a3864321d))

### Bug Fixes

- **deals:** approve the tip deposit before creating a tip ([#269](https://github.com/RetroPandaClub/pandame/issues/269)) ([cec698c](https://github.com/RetroPandaClub/pandame/commit/cec698cf758463a1cf4a71fa31313fba002b0a71))
- **deals:** hide actions the escrow refuses on an expired deal ([#270](https://github.com/RetroPandaClub/pandame/issues/270)) ([01c318c](https://github.com/RetroPandaClub/pandame/commit/01c318c6da53acb4f0f27b7309c3ed27547fedb0))
- **deals:** say what expiry does instead of promising a refund ([#271](https://github.com/RetroPandaClub/pandame/issues/271)) ([2de633a](https://github.com/RetroPandaClub/pandame/commit/2de633a8ead00e7b4591f4d473a2efe96e499fae))
- Record the live profiles canister, fix deep links, split CI deploys ([#238](https://github.com/RetroPandaClub/pandame/issues/238)) ([d452b41](https://github.com/RetroPandaClub/pandame/commit/d452b41e8b75c9b9789f0a433beb43159021467d))
- Transactions ([fd6876b](https://github.com/RetroPandaClub/pandame/commit/fd6876b85bfca2c448f88b94323ca3af1e32f9ce))

### Documentation

- **ai:** Keep the code standard in this repository ([#266](https://github.com/RetroPandaClub/pandame/issues/266)) ([e69a208](https://github.com/RetroPandaClub/pandame/commit/e69a2086234c760c31743d3a1b4597b853296061))
- **ai:** Point PR atomicity at the standard's scoped and parallel rules ([#253](https://github.com/RetroPandaClub/pandame/issues/253)) ([6184b7e](https://github.com/RetroPandaClub/pandame/commit/6184b7e220576fe7be189c03b7e96851576ca59a))
- **ai:** Reshape agent docs around the officina code standard ([#251](https://github.com/RetroPandaClub/pandame/issues/251)) ([34321be](https://github.com/RetroPandaClub/pandame/commit/34321be5490fa3c9a7f9ad52c26e30a473059089))
- **readme:** link escrow by its GitHub URL instead of a sibling path ([#265](https://github.com/RetroPandaClub/pandame/issues/265)) ([d208451](https://github.com/RetroPandaClub/pandame/commit/d2084510759e3fdd61ef188e0b1b104361ae3a72))

### Build System

- **kit:** bump the svelte-kit group and migrate to SvelteKit 3 ([#276](https://github.com/RetroPandaClub/pandame/issues/276)) ([5295e2f](https://github.com/RetroPandaClub/pandame/commit/5295e2ff6d37210288a64552776bd434afd8609d))
- **lint:** Add a quality gate with complexity, size and import-boundary rules ([#252](https://github.com/RetroPandaClub/pandame/issues/252)) ([4d8b9b1](https://github.com/RetroPandaClub/pandame/commit/4d8b9b1bf932794af54504a3c64153ecd7af32f1))

### Continuous Integration

- Regenerate bindings in the canister job and auto-commit with the org PAT ([#250](https://github.com/RetroPandaClub/pandame/issues/250)) ([d7beca4](https://github.com/RetroPandaClub/pandame/commit/d7beca41261e266caf984a525f678aebb6e76c29))
- Regenerate bindings in the format job and auto-commit them ([#249](https://github.com/RetroPandaClub/pandame/issues/249)) ([bbbaa1d](https://github.com/RetroPandaClub/pandame/commit/bbbaa1d777b6e9b69e9441223c24b6585fd892b3))
- **release:** manage versions and deploys with release-please ([#285](https://github.com/RetroPandaClub/pandame/issues/285)) ([bfef419](https://github.com/RetroPandaClub/pandame/commit/bfef419ebd44497b17fc508344e0c9db76d835a4))

### Tests

- **e2e:** refresh mobile device matrix ([#183](https://github.com/RetroPandaClub/pandame/issues/183)) ([63ca89d](https://github.com/RetroPandaClub/pandame/commit/63ca89d1515370ff69a9f4fa6a5f0c3d6e57045d))

### Miscellaneous Chores

- **dependabot:** Check for updates monthly ([#239](https://github.com/RetroPandaClub/pandame/issues/239)) ([ffa15a2](https://github.com/RetroPandaClub/pandame/commit/ffa15a2c2a672270c5ebae5a15051f8901bd194d))
- **github-actions:** bump actions/cache from 4 to 6 ([#222](https://github.com/RetroPandaClub/pandame/issues/222)) ([8d89ca4](https://github.com/RetroPandaClub/pandame/commit/8d89ca4d4669adbe098c2b54e43fee96b915c394))
- **github-actions:** bump actions/checkout from 6.0.2 to 7.0.1 ([#206](https://github.com/RetroPandaClub/pandame/issues/206)) ([3d1ff8a](https://github.com/RetroPandaClub/pandame/commit/3d1ff8ad8e28a04c253c5cbc337f563a595fcf5a))
- **github-actions:** bump actions/create-github-app-token from 3.1.1 to 3.2.0 ([#184](https://github.com/RetroPandaClub/pandame/issues/184)) ([04009fd](https://github.com/RetroPandaClub/pandame/commit/04009fd33b0e2cbdf5c56e6a483e74b1ee7528c8))
- **github-actions:** bump actions/create-github-app-token from 3.2.0 to 3.3.0 ([#223](https://github.com/RetroPandaClub/pandame/issues/223)) ([219d576](https://github.com/RetroPandaClub/pandame/commit/219d576ceac7e94ed0b7ca2d07aef2c17c22b3e3))
- **github-actions:** bump actions/setup-node from 4.3.0 to 7.1.0 ([#221](https://github.com/RetroPandaClub/pandame/issues/221)) ([624f695](https://github.com/RetroPandaClub/pandame/commit/624f695028d95c5be633de0f189c8915c74b63d5))
- **github-actions:** bump actions/upload-artifact from 7.0.1 to 7.0.2 ([#242](https://github.com/RetroPandaClub/pandame/issues/242)) ([4156a5e](https://github.com/RetroPandaClub/pandame/commit/4156a5e44e969e06a648b69f68cf465d9c5d43d1))
- **github-actions:** bump dorny/paths-filter from 4.0.1 to 4.0.3 ([#219](https://github.com/RetroPandaClub/pandame/issues/219)) ([cdca6b5](https://github.com/RetroPandaClub/pandame/commit/cdca6b58cbe39996109fdb92c08f0d87d9985d0b))
- **npm-deps-dev:** bump @adobe/css-tools from 4.4.4 to 4.5.0 ([#189](https://github.com/RetroPandaClub/pandame/issues/189)) ([d9582dc](https://github.com/RetroPandaClub/pandame/commit/d9582dc47548f56d73442ac7f8ff624692e63c05))
- **npm-deps-dev:** bump @csstools/color-helpers from 6.0.2 to 6.1.3 ([#262](https://github.com/RetroPandaClub/pandame/issues/262)) ([6cd0961](https://github.com/RetroPandaClub/pandame/commit/6cd0961685303b9b4afde7961db3a09a5c087d85))
- **npm-deps-dev:** bump @eslint/compat from 2.1.0 to 2.1.1 ([#281](https://github.com/RetroPandaClub/pandame/issues/281)) ([60c84d2](https://github.com/RetroPandaClub/pandame/commit/60c84d29b7f3f77f62a11906aee0ee98c9eb5fc5))
- **npm-deps-dev:** bump @icp-sdk/bindgen from 0.4.0 to 0.4.1 ([#248](https://github.com/RetroPandaClub/pandame/issues/248)) ([05f6474](https://github.com/RetroPandaClub/pandame/commit/05f647468a16ad80c448b94d45571878e1cdab50))
- **npm-deps-dev:** bump @icp-sdk/ic-wasm from 0.11.1 to 1.0.0 ([#282](https://github.com/RetroPandaClub/pandame/issues/282)) ([bf2b999](https://github.com/RetroPandaClub/pandame/commit/bf2b999c59519bb987f02708ffcc142673021157))
- **npm-deps-dev:** bump @jridgewell/sourcemap-codec from 1.5.5 to 1.6.0 ([#264](https://github.com/RetroPandaClub/pandame/issues/264)) ([42d6f9d](https://github.com/RetroPandaClub/pandame/commit/42d6f9d59ad76def3c745d31327a0845ed2f7997))
- **npm-deps-dev:** bump @sveltejs/acorn-typescript from 1.0.9 to 1.0.13 ([#229](https://github.com/RetroPandaClub/pandame/issues/229)) ([993a558](https://github.com/RetroPandaClub/pandame/commit/993a55849ac51b9591ed62eef8a9df8b3d7dbac4))
- **npm-deps-dev:** bump @types/node from 25.8.0 to 26.6.5 ([#231](https://github.com/RetroPandaClub/pandame/issues/231)) ([a1809d7](https://github.com/RetroPandaClub/pandame/commit/a1809d70fca93cc8b1e13b86a818122bc52d130f))
- **npm-deps-dev:** bump bidi-js from 1.0.3 to 1.1.0 ([#280](https://github.com/RetroPandaClub/pandame/issues/280)) ([b7855e7](https://github.com/RetroPandaClub/pandame/commit/b7855e7c91c786cb43b3205bd054a78778fc20f6))
- **npm-deps-dev:** bump brace-expansion from 1.1.14 to 1.1.21 ([#227](https://github.com/RetroPandaClub/pandame/issues/227)) ([7fe20d5](https://github.com/RetroPandaClub/pandame/commit/7fe20d5c8912dbf6cd3662069632c015c8f69be1))
- **npm-deps-dev:** bump cross-spawn from 7.0.6 to 7.1.2 ([#268](https://github.com/RetroPandaClub/pandame/issues/268)) ([a381d7c](https://github.com/RetroPandaClub/pandame/commit/a381d7ce5cc98b8d1d5d4a89149be1ea38e3e849))
- **npm-deps-dev:** bump entities from 8.0.0 to 8.1.0 ([#278](https://github.com/RetroPandaClub/pandame/issues/278)) ([0060d6d](https://github.com/RetroPandaClub/pandame/commit/0060d6d61df1f2612f8006ed24532dd6acdd8a53))
- **npm-deps-dev:** bump es-to-primitive from 1.3.0 to 1.3.4 ([#245](https://github.com/RetroPandaClub/pandame/issues/245)) ([837ff65](https://github.com/RetroPandaClub/pandame/commit/837ff65e411748af7d7a4cfaf9b255a2a2ac3781))
- **npm-deps-dev:** bump js-yaml from 4.1.1 to 4.3.2 ([#228](https://github.com/RetroPandaClub/pandame/issues/228)) ([9753702](https://github.com/RetroPandaClub/pandame/commit/975370287eaccf159868d795f92a6f6326ecd32d))
- **npm-deps-dev:** bump node-exports-info from 1.6.0 to 1.6.2 ([#247](https://github.com/RetroPandaClub/pandame/issues/247)) ([c0f0192](https://github.com/RetroPandaClub/pandame/commit/c0f0192f9b2f6c80121d0fe7469f0d825772d2be))
- **npm-deps-dev:** bump postcss from 8.5.14 to 8.5.31 ([#226](https://github.com/RetroPandaClub/pandame/issues/226)) ([8e81647](https://github.com/RetroPandaClub/pandame/commit/8e81647eed85a01b825c0fc8924582449dfd2e5f))
- **npm-deps-dev:** bump postcss-selector-parser from 7.1.1 to 7.1.7 ([#232](https://github.com/RetroPandaClub/pandame/issues/232)) ([282dc14](https://github.com/RetroPandaClub/pandame/commit/282dc14fc3ffab0d3e055e6d5ffe6a7f56674695))
- **npm-deps-dev:** bump side-channel from 1.1.0 to 1.1.1 ([#263](https://github.com/RetroPandaClub/pandame/issues/263)) ([5134a7d](https://github.com/RetroPandaClub/pandame/commit/5134a7d6942776e9fc1229dbff849f9a69360020))
- **npm-deps-dev:** bump the lint-kit group and move to eslint-plugin-import-x ([#277](https://github.com/RetroPandaClub/pandame/issues/277)) ([805d846](https://github.com/RetroPandaClub/pandame/commit/805d84696ca0d9f621ecdf578335d9970f8a52d0))
- **npm-deps-dev:** bump the prettier-kit group across 1 directory with 3 updates ([#207](https://github.com/RetroPandaClub/pandame/issues/207)) ([7ee3e81](https://github.com/RetroPandaClub/pandame/commit/7ee3e8130e434bf2272a6628af552e2974a8fa99))
- **npm-deps-dev:** bump the prettier-kit group with 2 updates ([#257](https://github.com/RetroPandaClub/pandame/issues/257)) ([10d0e66](https://github.com/RetroPandaClub/pandame/commit/10d0e66527c1548ec147eeeae3ff857fd5dd9d51))
- **npm-deps-dev:** bump the tailwind-kit group with 3 updates ([#243](https://github.com/RetroPandaClub/pandame/issues/243)) ([7c6126e](https://github.com/RetroPandaClub/pandame/commit/7c6126e5c82e7d9607d58a241ff4ac8b3796307d))
- **npm-deps-dev:** bump the vitest-kit group and Node to 24.23.0 ([#275](https://github.com/RetroPandaClub/pandame/issues/275)) ([adf4bcd](https://github.com/RetroPandaClub/pandame/commit/adf4bcda449bf7309b0e9f43b5fb6821198e1dcf))
- **npm-deps-dev:** bump tinyexec from 1.1.2 to 1.5.0 ([#279](https://github.com/RetroPandaClub/pandame/issues/279)) ([f691891](https://github.com/RetroPandaClub/pandame/commit/f69189143765c38b43820c043d9fcbba59d1ff2f))
- **npm-deps-dev:** bump undici from 7.25.0 to 7.30.1 ([#230](https://github.com/RetroPandaClub/pandame/issues/230)) ([86727fe](https://github.com/RetroPandaClub/pandame/commit/86727fe7de2a0c7b634c6e164bd98f92424a0510))
- **npm-deps-dev:** bump vite from 8.0.13 to 8.3.5 ([#225](https://github.com/RetroPandaClub/pandame/issues/225)) ([4ea3fb1](https://github.com/RetroPandaClub/pandame/commit/4ea3fb1c6f2a145580e55ec6e34ed7d4c7687f37))
- **npm-deps-dev:** bump vitest from 4.1.6 to 4.1.11 ([#241](https://github.com/RetroPandaClub/pandame/issues/241)) ([4bea4a8](https://github.com/RetroPandaClub/pandame/commit/4bea4a80f7d30a68a9b561e2cdb30e070bc15e01))
- **npm-deps:** bump devalue from 5.8.1 to 5.9.4 ([#237](https://github.com/RetroPandaClub/pandame/issues/237)) ([fd639ef](https://github.com/RetroPandaClub/pandame/commit/fd639ef8e473a1aef70244355aae4c6ba6fdac36))
- **npm-deps:** bump pvutils from 1.1.5 to 1.2.0 ([#246](https://github.com/RetroPandaClub/pandame/issues/246)) ([8f08d70](https://github.com/RetroPandaClub/pandame/commit/8f08d7009e1b973c7cfe5027bcb9bdf509ff2aff))
- **npm-deps:** bump source-map-js from 1.2.1 to 1.2.2 ([#235](https://github.com/RetroPandaClub/pandame/issues/235)) ([df64cfd](https://github.com/RetroPandaClub/pandame/commit/df64cfdacddb258ea105d7f22c06b8341f92201f))
