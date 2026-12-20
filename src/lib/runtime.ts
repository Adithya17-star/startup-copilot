// Pages is selected only by the dedicated static build.
export const demo = import.meta.env?.MODE === 'pages'
export const draftPrefix = demo ? 'startup-copilot.pages.creation:' : 'creation:'
export const sampleModel = 'Sample · browser rules'
