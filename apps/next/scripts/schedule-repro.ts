/**
 * cd apps/next && pnpm exec payload run ./scripts/schedule-repro.ts
 *
 * Drives the job system's clock through three hours of an hourly schedule (`17 * * * *`, a task that
 * finishes at once) and counts its runs.
 *
 * MODE=separate (default): scheduling and running are separate cycles, as with the
 *   `jobs:handle-schedules` + `jobs:run` bin scripts or the `/handle-schedules` + `/run` endpoints on
 *   their own crons. Here the scheduler ticks at :05, :15, … and the runner at :01, :11, …
 * MODE=autorun: one cycle calls handleSchedules and then run, like `autoRun`.
 */
import config from '@payload-config'
import { _internal_jobSystemGlobals, getPayload } from 'payload'

import { runs } from '../helpers/jobs'

const mode = process.env.MODE === 'autorun' ? 'autorun' : 'separate'
let now = new Date('2026-08-01T00:00:00.000Z')
_internal_jobSystemGlobals.getCurrentDate = () => new Date(now)
_internal_jobSystemGlobals.shouldAutoRun = false
_internal_jobSystemGlobals.shouldAutoSchedule = false

const payload = await getPayload({ config })

// With no `lastScheduledRun` yet, `nextRun()` reads the real clock. Seed it at the start time.
await payload.db.createGlobal({
	slug: 'payload-jobs-stats',
	data: {
		stats: {
			scheduledRuns: { queues: { hourly: { tasks: { hourlyReport: { lastScheduledRun: now.toISOString() } } } } },
		},
	},
	returning: false,
})

const schedule = async () => {
	const { queued } = await payload.jobs.handleSchedules({ queue: 'hourly' })
	for (const q of queued) console.log(`${now.toISOString()}  queued a job, waitUntil ${q.waitUntil?.toISOString()}`)
}
const run = async () => {
	const before = runs.length
	await payload.jobs.run({ queue: 'hourly', overrideAccess: true, silent: true })
	if (runs.length > before) console.log(`${now.toISOString()}  ran the job`)
}

const end = new Date('2026-08-01T03:00:00.000Z')
for (let t = now.getTime(); t < end.getTime(); t += 1000) {
	now = new Date(t)
	const second = now.getUTCSeconds()
	if (mode === 'autorun' && second % 10 === 1) {
		await schedule()
		await run()
	}
	if (mode === 'separate' && second % 10 === 5) await schedule()
	if (mode === 'separate' && second % 10 === 1) await run()
}

console.log(`\nMODE=${mode}: slots 00:17, 01:17, 02:17 → expected 3 runs, got ${runs.length}`)
process.exit(0)
