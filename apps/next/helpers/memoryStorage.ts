import type { Adapter } from '@payloadcms/plugin-cloud-storage/types'

/**
 * A storage adapter that keeps objects in memory, so the repro needs no bucket.
 * `objects` maps the storage path to the bytes the plugin handed to `handleUpload`, `uploads` logs every call.
 */
export const objects = new Map<string, Buffer>()
export const uploads: string[] = []

export const memoryAdapter: Adapter = () => ({
	name: 'memory',
	handleUpload: ({ data, file, storageFilePath }) => {
		objects.set(storageFilePath, Buffer.from(file.buffer))
		uploads.push(`${file.filename}=${Buffer.from(file.buffer).toString()}`)
		// Like storage-s3, return `data`: the plugin then writes it back as upload metadata.
		return data
	},
	handleDelete: ({ storageFilePath }) => {
		objects.delete(storageFilePath)
	},
	deleteFile: ({ storageFilePath }) => {
		objects.delete(storageFilePath)
	},
	copyFile: ({ from, to }) => {
		const bytes = objects.get(from)
		if (bytes) objects.set(to, bytes)
		return Promise.resolve()
	},
	staticHandler: (_req, { params }) => {
		const bytes = [...objects].find(([key]) => key.endsWith(`/${params.filename}`))?.[1]
		return bytes ? new Response(new Uint8Array(bytes)) : new Response('Not found', { status: 404 })
	},
})
