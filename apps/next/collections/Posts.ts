import type { CollectionConfig } from 'payload'

export const Posts: CollectionConfig = {
	slug: 'posts',
	admin: { useAsTitle: 'title' },
	fields: [
		{ name: 'title', type: 'text', required: true },
		{ name: 'content', type: 'richText' },
		// Control: no label, no description. No header, fields start at the top.
		{
			name: 'plain',
			type: 'group',
			label: false,
			fields: [{ name: 'a', type: 'text', label: 'No description (control)' }],
		},
		// A custom Description that renders nothing: an empty header with an empty <h3>, 24px lower.
		{
			name: 'withEmptyDescription',
			type: 'group',
			label: false,
			admin: { components: { Description: '/components/OptionalHelp#OptionalHelp' } },
			fields: [{ name: 'b', type: 'text', label: 'Custom Description that renders nothing' }],
		},
		// A function description: rendered, but below an empty <h3>.
		{
			name: 'withFunctionDescription',
			type: 'group',
			label: false,
			admin: { description: () => 'Function description' },
			fields: [{ name: 'c', type: 'text', label: 'Function description' }],
		},
		// A static description: not rendered at all.
		{
			name: 'withStaticDescription',
			type: 'group',
			label: false,
			admin: { description: 'Static description' },
			fields: [{ name: 'd', type: 'text', label: 'Static description' }],
		},
	],
}
