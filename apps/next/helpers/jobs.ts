import type { JobsConfig } from 'payload'
import { _internal_jobSystemGlobals } from 'payload'

/** Every run of the scheduled task, by the job system's clock. */
export const runs: string[] = []

export const jobs: JobsConfig = {
	// `DELETE_ON_COMPLETE=0` keeps completed jobs; it happens either way.
	deleteJobOnComplete: process.env.DELETE_ON_COMPLETE !== '0',
	tasks: [
		{
			slug: 'hourlyReport',
			// Every hour at minute 17. The task finishes at once.
			schedule: [{ cron: '17 * * * *', queue: 'hourly' }],
			handler: () => {
				runs.push(_internal_jobSystemGlobals.getCurrentDate().toISOString())
				return { output: {} }
			},
		},
	],
}
