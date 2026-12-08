/**
 * cd apps/next && pnpm exec payload run ./scripts/run-jobs-shared-req.ts
 *
 * Queues a few jobs and runs them with one `payload.jobs.run()` call: by default the batch runs in
 * parallel (`Promise.all`), each job on the same request with only `transactionID` isolated.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import config from '@payload-config'
import { getPayload } from 'payload'

import { contextSeen } from '../helpers/jobs'

const mediaDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../media')
const payload = await getPayload({ config })

// 1. Four jobs, each storing its own file.
for (const name of ['report-a', 'report-b', 'report-c', 'report-d']) {
	await payload.jobs.queue({ task: 'exportReport', input: { name, text: `contents of ${name}` }, overrideAccess: true })
}
await payload.jobs.run({ overrideAccess: true, silent: true })

const { docs } = await payload.find({ collection: 'media', overrideAccess: true, sort: 'createdAt', limit: 100 })
console.log('1. files stored by four parallel jobs:')
for (const doc of docs) {
	const stored = await readFile(path.join(mediaDir, doc.filename!), 'utf8').catch(() => '(missing)')
	console.log(`   ${stored === doc.alt ? 'ok ' : 'BUG'}  ${doc.filename}: holds "${stored}", expected "${doc.alt}"`)
}

const failed = await payload.find({ collection: 'payload-jobs', overrideAccess: true, where: { hasError: { equals: true } } })
for (const job of failed.docs) {
	const error = (job.error as { message?: string } | null)?.message ?? JSON.stringify(job.log?.at(-1)?.error)
	console.log(`   BUG  job ${(job.input as { name: string }).name} failed: ${error}`)
}
// Leave the repo's media folder as it was.
await payload.delete({ collection: 'media', where: { id: { exists: true } }, overrideAccess: true })

// 2. Four jobs, each writing and reading req.context.owner.
for (const name of ['job-a', 'job-b', 'job-c', 'job-d']) {
	await payload.jobs.queue({ task: 'contextProbe', input: { name }, overrideAccess: true })
}
await payload.jobs.run({ overrideAccess: true, silent: true })
console.log('2. req.context.owner after an await:')
for (const { job, seen } of contextSeen) console.log(`   ${seen === job ? 'ok ' : 'BUG'}  ${job} reads "${seen}"`)

// 3. Control: the same four uploads with `sequential: true`.
for (const name of ['seq-a', 'seq-b', 'seq-c', 'seq-d']) {
	await payload.jobs.queue({ task: 'exportReport', input: { name, text: `contents of ${name}` }, overrideAccess: true })
}
await payload.jobs.run({ overrideAccess: true, sequential: true, silent: true })
const sequential = await payload.find({ collection: 'media', overrideAccess: true, sort: 'createdAt', limit: 100 })
console.log('3. control, sequential: true:')
for (const doc of sequential.docs) {
	const stored = await readFile(path.join(mediaDir, doc.filename!), 'utf8').catch(() => '(missing)')
	console.log(`   ${stored === doc.alt ? 'ok ' : 'BUG'}  ${doc.filename}: holds "${stored}", expected "${doc.alt}"`)
}
await payload.delete({ collection: 'media', where: { id: { exists: true } }, overrideAccess: true })

process.exit(0)
