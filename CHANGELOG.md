# Changelog

All notable changes to `@agility/content-sync`. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

**Major versions follow the Fetch SDK (`@agility/content-fetch`) and the Management SDK:** 2.x is for instances on the Classic data model, 3.x is for the new data model and also works on Classic. See "Which version to use" in the README.

## [Unreleased]

## [3.0.0-beta.0] - 2026-12-09

A beta for trying the new data model and personalization. The variants and `guid` fields it carries come from a Fetch API that has the new data model and personalization changes (not on the production API yet); against today's API a sync gives what it gave before.

### What 3 means

3.x is the line that matches the new data model: it syncs a new-data-model instance (items and pages with `variants`, `properties.guid`) and still syncs a Classic instance exactly as 2.x does. It depends on `@agility/content-fetch` `^3.1.0-beta.0` (any 3.x from 3.1.0). If you are on a Classic instance and do not want to move, stay on 2.x, which will keep getting fixes.

### Added

- **Variants (personalization, PROD-3288).** When a content item carries `variants`, the links inside each variant's fields are expanded to the same depth as the item's own fields. The components in a page variant's zones are expanded too (`getPage` did not walk them before). An item or page without variants is untouched.
- **`source` setting (PROD-3288).** `getSyncClient({ ..., source: "nightly-build" })` names the app running the sync and is sent on every request as the `Agility-Source` header. At most 64 letters, digits, spaces and `_ . : / -`; anything else throws a `TypeError`. Unset sends no header.
- A CHANGELOG, and a release workflow that publishes from a version tag and writes the GitHub Release from this file.

### Changed

- **Depends on `@agility/content-fetch` `^3.1.0-beta.0`** (was `^1.0.0`). The client's calls (`getSyncContent`, `getSyncPages`, `getSitemapFlat`, `getSitemapNested`, `getUrlRedirections`) are unchanged. Content-fetch 2 and later use the platform `fetch`, so **Node 18 or later is required** (`engines` says so); a failed request that is not a 404 is returned as `undefined`, which the sync already treats as "busy, try again".
- `npm test` builds first, so the built-module export test runs on a clean checkout.
- The publish workflow runs on a version tag instead of on every push of `package.json` to `master`.

### Compatibility

- Tested against a Classic dev instance: a full sync with 3.0.0-beta.0 wrote the same 154 files as 1.2.6 (the only difference is the last-sync timestamp).
- Moving from 1.2.x needs no code change if you are on Node 18 or later.
