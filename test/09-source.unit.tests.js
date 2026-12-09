import chai from 'chai'
const assert = chai.assert;

import * as agilitySync from '../src/sync-client'

// The `source` setting: validated in getSyncClient and handed to content-fetch as the
// Agility-Source header. No network: these only inspect the client that is built.
describe('source:', function () {

    const create = (extra) => agilitySync.getSyncClient({ guid: 'some-guid-u', apiKey: 'some-access-token', ...extra });

    it('passes a valid source to the Fetch client as the Agility-Source header', function () {
        const syncClient = create({ source: 'nightly-build' });
        assert.strictEqual(syncClient.config.source, 'nightly-build');
        assert.deepEqual(syncClient.agilityClient.config.headers, { 'Agility-Source': 'nightly-build' });
    })

    it('sends no header when source is not set, null or empty', function () {
        for (const extra of [{}, { source: null }, { source: '' }]) {
            const syncClient = create(extra);
            assert.deepEqual(syncClient.agilityClient.config.headers, {});
        }
    })

    it('accepts 64 characters of the allowed set', function () {
        const value = 'Ab0 _.:/-'.repeat(8).slice(0, 64);
        assert.strictEqual(value.length, 64);
        assert.strictEqual(create({ source: value }).agilityClient.config.headers['Agility-Source'], value);
    })

    for (const [name, value] of [
        ['too long', 'a'.repeat(65)],
        ['quote', 'prod"site'],
        ['angle brackets', '<script>'],
        ['newline', 'prod\nsite'],
        ['non-ASCII', 'prodé'],
        ['comma', 'a,b'],
        ['not a string', 42],
    ]) {
        it(`throws a TypeError for an invalid source (${name})`, function () {
            assert.throws(() => create({ source: value }), TypeError, 'When specifying a source');
        })
    }
})
