import type { CollectionConfig } from 'payload'

export const Posts: CollectionConfig = {
	slug: 'posts',
	admin: { useAsTitle: 'title' },
	fields: [
		{ name: 'title', type: 'text', required: true },
		{ name: 'content', type: 'richText' },
		// Payload adds a `publishedAt_tz` select next to this field with `admin.hidden: true`.
		// It is hidden in the edit form, but offered in the list's Columns, Filters, Group by and bulk edit.
		{ name: 'publishedAt', type: 'date', timezone: true },
	],
}
