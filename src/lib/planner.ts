import type { Context } from './context.ts'
import { budgetLabel, schedule } from './context.ts'
import type { Knowledge } from './knowledge.ts'
import type { Plan } from './response.ts'

// Plans are proposals, not evidence of demand, availability or credentials.
export function groundedPlan(c: Context, k: Knowledge): Plan {
  const fact = (key: keyof Knowledge) => k[key].state !== 'unknown' ? k[key].value.trim() : ''
  const offering = fact('offering') || 'the proposed offering'
  const audience = fact('customers') || 'prospective customers (not yet identified)'
  const segments = audience.split(/\s+and\s+|[,;]\s*/i).filter(Boolean)
  const planned = fact('planned')
  const revenue = fact('revenue')
  const g = c.guidance
  const manual = /manual|whatsapp/i.test(planned + ' ' + fact('operations'))
  const food = c.fields.domain === 'food'
  const software = c.fields.domain === 'software' && !manual
  const messaging = /whatsapp/i.test(planned)
  const intake = messaging ? 'WhatsApp Business app' : 'Manual enquiry form'
  const workflow = food ? ['Order intake','Restaurant confirmation','Delivery assignment','Order status and feedback'] : ['Enquiry intake','Scope and availability confirmation','Fulfilment tracking','Customer feedback']
  const features = [...(planned ? [planned] : []), ...workflow.filter(name => !planned.toLowerCase().includes(name.toLowerCase()))]
  const descriptions = food ? ['Capture meal selection and delivery preferences.','Confirm availability and preparation estimates.','Assign fulfilment according to available capacity.','Communicate progress and record complaints.'] : ['Capture customer requirements.','Confirm scope and availability.','Track completion and exceptions.','Record feedback and improvement requests.']
  const commission = /commission/i.test(revenue)
  const goal = fact('objective') || 'Assess whether the venture is viable'
  const phases = [
    ['Discovery','Validate demand and feasibility',g.validate,'Record buyer commitments and delivery constraints.'],
    ['Pilot','Test the core workflow',g.pilot,'Record actual revenue, direct costs and customer feedback.'],
    ['Review','Assess economics and next decision','Review contribution margin, repeat demand and operational capacity.','Compare evidence with objective: ' + goal + '. Continue only if demand, costs and capacity justify further spending.'],
  ]
  return {
    pitch: {oneLiner: 'Proposed ' + offering + ' for ' + audience + (fact('location') ? ' in ' + fact('location') : ''), problem: 'Hypothesis: ' + audience + ' may benefit from a more convenient way to access ' + offering + '.', solution: 'Proposed workflow: ' + (planned || workflow.join(', ')), uvp: 'Aim to simplify access to ' + offering + '.', differentiators: ['Test whether the proposed workflow is preferable to existing alternatives.'], risks: [g.constraint,'Demand and contribution margin remain unverified.'], viabilityScore:null,scoreBreakdown:[]},
    market: {metrics:[{label:'Market size',value:'Unknown'}],segments:segments.map(name=>({name,size:'Unknown',description:'Hypothesis: this audience may have unmet needs related to ' + offering + '. Ask about current alternatives, purchase frequency and willingness to pay; seek pilot commitments.'})), competitors:[], alternatives:food?['Existing delivery apps','Direct restaurant ordering']:['Existing providers','Current manual or substitute solutions'], competitiveSummary:'Compare existing alternatives on price, convenience and availability; verify findings with prospective buyers.',trends:['Investigate changes in buyer demand and willingness to pay.']},
    product: {features:features.map(name=>({name,priority:'MVP',description: name === planned ? 'Test the proposed operating workflow with pilot users.' : descriptions[workflow.indexOf(name)] || 'Validate this capability during the pilot.'})),revenueStreams:revenue?[revenue]:g.revenue,pricing:commission?'Test partner willingness to pay commission and measure net revenue per transaction.':revenue?'Test willingness to pay and contribution margin for '+revenue+'.':'Test willingness to pay before choosing a price.',kpis:[g.measure,'Contribution margin per completed transaction','Completion and complaint rates']},
    roadmap: {phases:phases.map(([phase,title,description,milestone],i)=>({phase,title,description,timeline:schedule(c,i,phases.length),milestones:[milestone]})),team:['Founder: own customer research, spending and pilot review','Delivery or service coordinator: confirm capacity and track fulfilment (role, not hiring commitment)'],funding:'Estimate pilot costs and reserve working capital before committing to expansion.'},
    tech: {stack:[{role:'Pilot intake',tech:software?'Clickable prototype':intake,reason:'Test the workflow before committing to automation.'},{role:'Pilot records',tech:'Spreadsheet',reason:'Track requests, costs and status with minimal infrastructure.'}],architecture:'Capture requests → record in spreadsheet → confirm capacity → assign fulfilment → update status → collect feedback',mvpTimeline:schedule(c,0,3),challenges:[g.constraint,'Restrict access to customer records and maintain secure backups.'],services:['Evaluate messaging and spreadsheet tools; no API integration assumed.']},
    finance: {metrics:[{label:'Founder capital',value:budgetLabel(c)},{label:'Revenue',value:'Unknown'}],projections:[],costs:food?['Packaging','Delivery cost per order',commission?'Payment processing costs':'Restaurant payouts where applicable','Refunds','Customer acquisition']:g.costs,revenueOptions:revenue?[revenue]:g.revenue,missing:commission?['Average transaction value','Commission rate','Completed transaction volume','Variable cost per transaction','Fixed costs']:['Revenue per transaction','Sales volume','Variable cost per transaction','Fixed costs'],fundingStrategy:'Allocate capital only after estimating pilot expenses, working capital and contingency; funding gap unknown.',pitchPoints:['What contribution margin remains after variable costs?','What sales volume covers fixed costs?','How much capital is needed before cash receipts?']},
    gtm: {launchStrategy:g.pilot,channels:[{name:'Direct outreach to target buyers',priority:'Primary',description:'Contact '+segments[0]+' through relevant workplaces, communities or professional networks; track enquiries and pilot commitments.'},{name:'Relevant community or professional groups',priority:'Secondary',description:'Request permission to share the concept with '+(segments[1] || audience)+' in relevant groups; track qualified enquiries separately.'}],partnerships:fact('partners')?[fact('partners')]:['Identify complementary providers; no partnership confirmed.'],actionPlan:[g.validate,'Record acquisition cost and completed transactions.','Measure '+g.measure+' before expansion.']},
  }
}
