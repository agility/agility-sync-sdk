// These files sync a live instance (see test/_syncClients.config.js), so they need a Fetch API that
// serves the /v3/ routes and an instance on the new data model. They run only when
// SYNC_LIVE_TESTS=1 (`npm run test:live`). `npm test`, and the publish workflow, run the rest.
const liveTests = [
    "01-getSyncClient",
    "02-runSync",
    "03-store.getContentItem",
    "04-store.getContentList",
    "05-store.getPage",
    "06-store.getRedirects",
    "99-clearSync",
];

module.exports =
    process.env.SYNC_LIVE_TESTS === "1"
        ? {}
        : { ignore: liveTests.map((name) => `test/${name}.tests.js`) };
