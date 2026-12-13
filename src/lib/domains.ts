export interface Guidance {
  match: RegExp
  headline: string
  pilot: string
  constraint: string
  costs: string[]
  revenue: string[]
  validate: string
  measure: string
}

export const domains = {
  software: {
    match: /\b(saas|software|technology|developer tools?|cloud platform|api platform)\b/i,
    headline: 'Simplify your daily workflow',
    pilot: 'Prototype one workflow for a design partner before building integrations.',
    constraint: 'Check access to data, permissions and support capacity.',
    costs: ['Hosting', 'Development time', 'Support'],
    revenue: ['Subscription', 'Usage fees'],
    validate: 'Watch target users complete one task with a clickable prototype.',
    measure: 'successful task completions per trial',
  },
  food: {
    match: /\b(food|delivery|meals?|restaurants?|tiffin|catering|kitchen|bakery)\b/i,
    headline: 'Discover local food options',
    pilot: 'Test a limited menu in one area with manual orders and scheduled handoffs.',
    constraint: 'Check kitchen capacity, food handling, packaging and handoff times.',
    costs: ['Packaging', 'Fulfilment per order', 'Refunds and partner payouts'],
    revenue: ['Order margin or commission', 'Delivery fees where applicable'],
    validate: 'Interview diners and test preorders separately from restaurant onboarding.',
    measure: 'repeat orders per first-time buyer',
  },
  retail: {
    match: /\b(retail|e-?commerce|shops?|stores?|boutique|resale|online marketplace)\b/i,
    headline: 'Explore the collection',
    pilot: 'Publish a small catalogue and test preorders before buying inventory.',
    constraint: 'Verify supplier lead times, returns and stock risk.',
    costs: ['Stock', 'Shipping', 'Returns'], revenue: ['Product sales', 'Bundles'],
    validate: 'Show samples to target shoppers and ask for purchase commitments.',
    measure: 'paid preorders per catalogue visit',
  },
  services: {
    match: /\b(consulting|consultancy|professional services|agency|accounting|design studio|freelance|coaching)\b/i,
    headline: 'Get help with your next project',
    pilot: 'Offer a fixed-scope session before adding staff.',
    constraint: 'Check available billable hours and scope creep.',
    costs: ['Delivery time', 'Tools', 'Client acquisition'], revenue: ['Project fees', 'Retainers'],
    validate: 'Offer a sample engagement to decision makers and record objections.',
    measure: 'paid pilots per discovery call',
  },
  general: {
    match: /./, headline: 'Explore a new way to get started',
    pilot: 'Test one core outcome manually before automating.',
    constraint: 'Check delivery capacity and upfront commitments.',
    costs: ['Setup', 'Fulfilment', 'Acquisition'], revenue: ['Sales', 'Service fees'],
    validate: 'Interview likely buyers about an existing problem and ask for a trial.',
    measure: 'accepted trials per invitation',
  },
} satisfies Record<string, Guidance>

export type Domain = keyof typeof domains
export const domainNames = Object.keys(domains) as Domain[]
export function domainFor(value: string): Domain {
  return domainNames.find(name => domains[name].match.test(value)) ?? 'general'
}
