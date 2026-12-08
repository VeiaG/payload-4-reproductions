/**
 * cd apps/next && pnpm exec payload run ./scripts/cloud-storage-repro.ts
 *
 * Local API writes against plugin-cloud-storage with an in-memory adapter (helpers/memoryStorage.ts).
 */
import config from '@payload-config'
import { createPayloadRequest, getPayload } from 'payload'

import { objects, uploads } from '../helpers/memoryStorage'

const payload = await getPayload({ config })

const file = (name: string, text: string) => {
	const data = Buffer.from(text)
	return { name, data, mimetype: 'text/plain', size: data.length }
}
// Storage paths are `<_objectKey>/<filename>`.
const stored = (filename: string) =>
	[...objects].find(([key]) => key.endsWith(`/${filename}`))?.[1].toString() ?? '(no object)'
const check = (label: string, ok: boolean, detail: string) => console.log(`${ok ? 'ok ' : 'BUG'}  ${label}: ${detail}`)
const media = (alt: string, name: string, text: string, extra: object = {}) =>
	payload.create({ collection: 'media', data: { alt }, file: file(name, text), overrideAccess: true, ...extra })

// A. One request: an upload, then a data-only update of ANOTHER upload document.
const b = await media('b', 'b.txt', 'B BYTES')
{
	const req = await createPayloadRequest({ payload })
	await media('a', 'a.txt', 'A BYTES', { req })
	await payload.update({ collection: 'media', id: b.id, data: { alt: 'b renamed' }, overrideAccess: true, req })
	check('A. update another document on the same req', stored('b.txt') === 'B BYTES', `b.txt holds "${stored('b.txt')}"`)
}

// A2. The same through a context object reused across Local API calls (seed scripts do this).
const d = await media('d', 'd.txt', 'D BYTES')
{
	const context = { disableRevalidate: true }
	await media('c', 'c.txt', 'C BYTES', { context })
	console.log('     context after the upload:', Object.keys(context))
	await payload.update({ collection: 'media', id: d.id, data: { alt: 'd renamed' }, overrideAccess: true, context })
	check('A2. update another document with the reused context', stored('d.txt') === 'D BYTES', `d.txt holds "${stored('d.txt')}"`)
}

// A3. One request: an upload, then the same document goes to the trash.
{
	const req = await createPayloadRequest({ payload })
	const e = await media('e', 'e.txt', 'E BYTES', { req })
	uploads.length = 0
	try {
		await payload.update({ collection: 'media', id: e.id, data: { deletedAt: new Date().toISOString() }, overrideAccess: true, req })
		check('A3. trash the uploaded document on the same req', uploads.length === 0, `uploads during the trash write: ${JSON.stringify(uploads)}`)
	} catch (err) {
		check('A3. trash the uploaded document on the same req', false, `uploads: ${JSON.stringify(uploads)}, then threw ${(err as Error).name}: ${(err as Error).message}`)
	}
}

// B. Two uploads sharing one context object (#17546 / #18191).
{
	const context = { disableRevalidate: true }
	await media('f1', 'f1.txt', 'F1 BYTES', { context })
	await media('f2', 'f2.txt', 'F2 BYTES', { context })
	check('B. second upload with a reused context', stored('f2.txt') === 'F2 BYTES', `f2.txt holds "${stored('f2.txt')}", context keys ${JSON.stringify(Object.keys(context))}`)
}

process.exit(0)
