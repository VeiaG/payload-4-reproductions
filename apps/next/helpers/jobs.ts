import type { JobsConfig } from 'payload'

/** What each `contextProbe` job saw in `req.context.owner` after a short await. */
export const contextSeen: { job: string; seen: unknown }[] = []

export const jobs: JobsConfig = {
	tasks: [
		{
			// Stores a generated file, like an export or a PDF print: one upload per job, on the job's req.
			slug: 'exportReport',
			inputSchema: [
				{ name: 'name', type: 'text', required: true },
				{ name: 'text', type: 'text', required: true },
			],
			handler: async ({ input, req }) => {
				const data = Buffer.from(input.text)
				await req.payload.create({
					collection: 'media',
					data: { alt: input.text },
					file: { name: `${input.name}.txt`, data, mimetype: 'text/plain', size: data.length },
					overrideAccess: true,
					req,
				})
				return { output: {} }
			},
		},
		{
			// Puts a value on req.context, awaits something, and reads it back.
			slug: 'contextProbe',
			inputSchema: [{ name: 'name', type: 'text', required: true }],
			handler: async ({ input, req }) => {
				req.context.owner = input.name
				await new Promise((resolve) => setTimeout(resolve, 20))
				contextSeen.push({ job: input.name, seen: req.context.owner })
				return { output: {} }
			},
		},
	],
}
