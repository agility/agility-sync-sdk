# Changelog

All notable changes to `@agility/content-sync`. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

**Major versions follow the Fetch SDK (`@agility/content-fetch`) and the Management SDK:** 2.x is for instances on the Classic data model, 3.x is for the new data model and also works on Classic. See "Which version to use" in the README. This branch (`release/2.x`) is the Classic line: fixes for the Classic data model ship from here.

## [Unreleased]

## [2.0.0] - 2026-12-09

The release. 2.0.0-beta.0 (npm `beta-2.x`) was tried on a Classic dev instance and gave the same files as 1.2.6; nothing else changed since the beta.

## [2.0.0-beta.0] - 2026-12-09

A beta of the 2.x line. **The code is the same as 1.2.6**; 2.0.0 gives the Classic line its place in the matching major versions (the new data model's sync is 3.x). Nothing changes for a Classic instance, and there is nothing to migrate.

### Changed

- Version 2.0.0, so the major matches the Classic data model (Fetch SDK 2.x, Management SDK 2.x).
- `npm test` builds first, so the built-module export test runs on a clean checkout.
- Releases are made by pushing a version tag: the workflow builds, tests, publishes to npm and writes the GitHub Release from this file. It used to publish on every push of `package.json` to `master`. A prerelease of 2.x publishes under the `beta-2.x` dist-tag while 3.x holds `beta`, and a 2.x release publishes under `release-2.x` once 3.x is `latest`.
- Still depends on `@agility/content-fetch` `^1.0.0`. For a new-data-model instance use `@agility/content-sync` 3.x.

### Compatibility

- Tested against a Classic dev instance: a full sync with this build wrote the same 154 files as 1.2.6 (the only difference is the last-sync timestamp).
