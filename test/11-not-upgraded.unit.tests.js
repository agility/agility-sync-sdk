// A 409 (the instance is not on the new data model) stops a sync at once; busy and failed requests
// are still retried. No network: global fetch is replaced.

import chai from 'chai'
import fs from 'fs'
import path from 'path'
import * as agilitySync from '../src/sync-client'
import storeInterfaceFileSystem from '../src/store-interface-filesystem'
import { makeItem, makeTmpRoot } from './_fakeFetch'

const assert = chai.assert

const REFUSAL = 'This instance is not on the new data model. Use the v1 routes or the 2.x SDK, or upgrade the instance.'
const refused = () => ({ status: 409, body: { error: REFUSAL, statusCode: 409, exceptionMessage: REFUSAL } })
const ok = (body) => ({ status: 200, body })

const listFiles = (dir) => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true })
	.flatMap((e) => e.isDirectory() ? listFiles(path.join(dir, e.name)) : [e.name])

describe('an instance that is not on the new data model (unit):', function () {
	this.timeout('30s')

	const realFetch = global.fetch
	let rootPath
	let urls

	beforeEach(() => {
		rootPath = makeTmpRoot()
		urls = []
	})
	afterEach(() => {
		global.fetch = realFetch
		fs.rmSync(rootPath, { recursive: true, force: true })
	})

	const fakeApi = (respond) => {
		global.fetch = async (url) => {
			urls.push(String(url))
			const { status, body } = respond(String(url))
			return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
		}
	}

	const client = () => agilitySync.getSyncClient({
		guid: 'test-guid-d',
		apiKey: 'test-key',
		logLevel: 'none',
		channels: ['website'],
		languages: ['en-us', 'fr-ca'],
		store: { interface: storeInterfaceFileSystem, options: { rootPath } },
	})

	const assertRefusal = async (promise) => {
		const err = await promise.then(() => null, (e) => e)
		assert.isNotNull(err, 'it should have thrown')
		assert.strictEqual(err.status, 409)
		assert.include(err.message, REFUSAL)
	}

	it('runSync stops on the first request, for every language, and stores nothing', async function () {
		fakeApi(refused)
		await assertRefusal(client().runSync())
		assert.lengthOf(urls, 1)
		assert.include(urls[0], '/v3/test-guid-d/fetch/en-us/sync/items')
		assert.deepEqual(listFiles(rootPath), [])
	})

	for (const method of ['syncContent', 'syncPages']) {
		it(`${method} throws without retrying`, async function () {
			fakeApi(refused)
			await assertRefusal(client()[method]('en-us', 0))
			assert.lengthOf(urls, 1)
			assert.deepEqual(listFiles(rootPath), [])
		})
	}

	for (const route of ['/sync/pages', '/sitemap/flat', '/sitemap/nested', '/urlredirection']) {
		it(`a refusal on ${route} fails the sync and does not save the sync state`, async function () {
			fakeApi((url) => {
				if (url.includes(route)) return refused()
				if (url.includes('/sync/items')) return ok(url.includes('syncToken=0') ? { syncToken: 1, items: [makeItem(1, 'a')] } : { syncToken: 1, items: [] })
				if (url.includes('/sync/pages')) return ok({ syncToken: 0, items: [] })
				if (url.includes('/urlredirection')) return ok({ isUpToDate: true, items: [] })
				return ok({})
			})
			await assertRefusal(client().runSync())
			assert.lengthOf(urls.filter((u) => u.includes(route)), 1)
			assert.notInclude(listFiles(rootPath), 'sync.json')
			assert.isEmpty(urls.filter((u) => u.includes('/fr-ca/')))
		})
	}

	const retried = {
		'a busy repository (200, busy: true)': ok({ syncToken: 0, items: [], busy: true }),
		'a 503': { status: 503, body: { error: 'Retry shortly.' } },
	}
	for (const [name, first] of Object.entries(retried)) {
		it(`${name} is still retried`, async function () {
			fakeApi(() => urls.length === 1 ? first : ok({ syncToken: 0, items: [] }))
			await client().syncContent('en-us', 0)
			assert.lengthOf(urls, 2)
		})
	}

	it('leaves the public agilityClient as it was: a 409 there returns undefined', async function () {
		fakeApi(refused)
		const api = client().agilityClient
		assert.isUndefined(await api.getSyncContent({ syncToken: 0, languageCode: 'en-us' }))
		assert.notStrictEqual(api.config.throwOnError, true)
	})
})
