// Content item variants live in the item's own JSON, as a top-level variants[] with a full field set each.
// Expanding an item or a page must expand the links inside them as far as it expands the item's own.
// No network: the store is an in-memory fake.

import chai from 'chai'
import { StoreInterface } from '../src/store-interface'

const assert = chai.assert

const languageCode = 'en-us'

const post = (contentID, title, extra = {}) => ({ contentID, fields: { title, ...extra } })

// Control links picked posts 12 and 14; the "cfo" variant links item 77 instead and the "smb" variant a whole list.
// 77 links a deeper item, 78, so each depth reaches one more level.
const hero = () => ({
	contentID: 620,
	properties: { referenceName: 'heroes' },
	fields: { title: 'Welcome', related: { sortids: '12,14', referencename: 'posts', fulllist: false } },
	variants: [
		{ id: 1, key: 'cfo', fields: { title: 'Built for finance', related: { contentid: 77, fulllist: false } } },
		{ id: 4, key: 'smb', fields: { title: 'Built for small teams', related: { referencename: 'smb_posts', fulllist: true } } },
	],
})

const plain = () => ({ contentID: 621, fields: { title: 'No variants here', related: { contentid: 77, fulllist: false } } })

const data = () => ({
	'item/620': hero(),
	'item/621': plain(),
	'item/12': post(12, 'Twelve'),
	'item/14': post(14, 'Fourteen'),
	'item/77': post(77, 'Seventy-seven', { more: { contentid: 78, fulllist: false } }),
	'item/78': post(78, 'Seventy-eight'),
	'list/smb_posts': [post(14, 'Fourteen')],
	'page/50': {
		pageID: 50,
		zones: { main: [{ module: 'Hero', item: { contentid: 620 } }], side: [] },
		variants: [
			{ id: 1, key: 'same', title: 'Same', zones: { main: [{ module: 'Hero', item: { contentid: 620 } }], side: [] } },
			{ id: 2, key: 'cfo', title: 'CFO', zones: { main: [{ module: 'Hero', item: { contentid: 621 } }], side: null } },
		],
	},
	'page/51': { pageID: 51, zones: { main: [{ module: 'Hero', item: { contentid: 621 } }] } },
})

// the store hands out a fresh copy on every read, as the file store does
const storeInterface = () => {
	const blobs = data()
	return new StoreInterface({
		getItem: async ({ itemType, itemID }) => {
			const value = blobs[`${itemType}/${itemID}`]
			return value === undefined ? null : JSON.parse(JSON.stringify(value))
		},
	}, {})
}

describe('item variants (expansion):', function () {

	it('expands the links inside each variant as far as the items own, at depth 1', async function () {
		const item = await storeInterface().getContentItem({ contentID: 620, languageCode, depth: 1 })

		// the variant's single item came in, and what is inside it is still a reference
		assert.strictEqual(item.variants[0].fields.related.fields.title, 'Seventy-seven')
		assert.deepEqual(item.variants[0].fields.related.fields.more, { contentid: 78, fulllist: false })
		// Control's picked list, as before
		assert.deepEqual(item.fields.related.map(i => i.fields.title), ['Twelve', 'Fourteen'])
	})

	it('expands one more level at depth 2', async function () {
		const item = await storeInterface().getContentItem({ contentID: 620, languageCode, depth: 2 })

		assert.strictEqual(item.variants[0].fields.related.fields.more.fields.title, 'Seventy-eight')
	})

	it('leaves variant links alone when the depth is 0, as it leaves the items own', async function () {
		const item = await storeInterface().getContentItem({ contentID: 620, languageCode, depth: 0 })

		assert.deepEqual(item.variants[0].fields.related, { contentid: 77, fulllist: false })
		assert.deepEqual(item.fields.related, { sortids: '12,14', referencename: 'posts', fulllist: false })
	})

	it('expands a variants whole list only when expandAllContentLinks is true, as for the item', async function () {
		const notAsked = await storeInterface().getContentItem({ contentID: 620, languageCode, depth: 1 })
		assert.deepEqual(notAsked.variants[1].fields.related, { referencename: 'smb_posts', fulllist: true })

		const asked = await storeInterface().getContentItem({ contentID: 620, languageCode, depth: 1, expandAllContentLinks: true })
		assert.deepEqual(asked.variants[1].fields.related.map(i => i.fields.title), ['Fourteen'])
	})

	it('keeps variants intact: id, key, order and the other fields', async function () {
		const item = await storeInterface().getContentItem({ contentID: 620, languageCode, depth: 2 })

		assert.deepEqual(item.variants.map(v => [v.id, v.key]), [[1, 'cfo'], [4, 'smb']])
		assert.strictEqual(item.variants[0].fields.title, 'Built for finance')
		assert.strictEqual(item.fields.title, 'Welcome')
	})

	it('leaves an item without variants as it was', async function () {
		const item = await storeInterface().getContentItem({ contentID: 621, languageCode, depth: 1 })

		assert.notProperty(item, 'variants')
		assert.strictEqual(item.fields.related.fields.title, 'Seventy-seven')
	})

	it('copes with an empty variants list and a variant without fields', async function () {
		const store = new StoreInterface({
			getItem: async () => ({ contentID: 1, fields: { title: 'x' }, variants: [null, { id: 1, key: 'a' }] }),
		}, {})
		const item = await store.getContentItem({ contentID: 1, languageCode, depth: 1 })
		assert.strictEqual(item.variants.length, 2)

		const empty = await new StoreInterface({ getItem: async () => ({ contentID: 1, fields: {}, variants: [] }) }, {})
			.getContentItem({ contentID: 1, languageCode, depth: 1 })
		assert.deepEqual(empty.variants, [])
	})

	it('expands the variants of the items in a list', async function () {
		const store = new StoreInterface({
			getItem: async ({ itemType, itemID }) => {
				if (itemType === 'list') return [JSON.parse(JSON.stringify(hero())), JSON.parse(JSON.stringify(plain()))]
				return JSON.parse(JSON.stringify(data()[`${itemType}/${itemID}`] || null))
			},
		}, {})

		const list = await store.getContentList({ referenceName: 'heroes', languageCode, depth: 2, take: 10 })

		assert.strictEqual(list.items[0].variants[0].fields.related.fields.title, 'Seventy-seven')
		assert.notProperty(list.items[1], 'variants')
	})
})

describe('page variants (expansion):', function () {

	it('expands the components in a page variants zones as the pages own, and variants on those components too', async function () {
		const page = await storeInterface().getPage({ pageID: 50, languageCode, depth: 2 })

		const control = page.zones.main[0].item
		const same = page.variants[0].zones.main[0].item
		assert.strictEqual(control.fields.title, 'Welcome')
		assert.deepEqual(same, control)

		const cfo = page.variants[1].zones.main[0].item
		assert.strictEqual(cfo.fields.title, 'No variants here')
		// a zone the variant does not have is left alone
		assert.isNull(page.variants[1].zones.side)

		// and the component's own variants came through, expanded to the depth that was left
		assert.strictEqual(control.variants[0].fields.related.fields.title, 'Seventy-seven')
	})

	it('leaves the page as it was when there are no page variants', async function () {
		const page = await storeInterface().getPage({ pageID: 51, languageCode, depth: 2 })

		assert.notProperty(page, 'variants')
		assert.strictEqual(page.zones.main[0].item.fields.title, 'No variants here')
	})

	it('leaves the page alone at depth 0', async function () {
		const page = await storeInterface().getPage({ pageID: 50, languageCode, depth: 0 })

		assert.deepEqual(page.zones.main[0].item, { contentid: 620 })
		assert.deepEqual(page.variants[1].zones.main[0].item, { contentid: 621 })
	})
})
