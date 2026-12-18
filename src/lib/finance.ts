export type Scenario = {
  model:string, rate:number, churn:number, capacity:number,
  name:string, cash:number, setup:number, units:number, growth:number, price:number,
  variable:number, fixed:number, fee:number, months:number
}

export function currency(amount:number) {
  return amount.toLocaleString('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2})
}

// Round fees to paise per transaction. Cash sales and costs settle the same month.
export function forecast(s:Scenario) {
  const paise = (x:number) => Math.round(x*100)
  const amount = (n:number) => {
    if (!Number.isSafeInteger(n)) throw Error('Scenario exceeds safe monetary precision.')
    return n/100
  }
  if (![s.cash,s.setup,s.price,s.variable,s.fixed,s.units].every(x => Number.isFinite(x) && x >= 0) ||
      !Number.isInteger(s.units) || !Number.isInteger(s.months) || s.months < 1 || s.months > 60 ||
      !(s.growth >= -100 && s.growth <= 100) || !(s.fee >= 0 && s.fee <= 100)) throw Error('Check scenario ranges.')
  if (!Number.isSafeInteger(s.capacity) || s.capacity<1 || ![s.rate,s.churn].every(n=>n>=0 && n<=100))
    throw Error('Check capacity and percentages.')
  const price = s.model==='Commission' ? Math.round(paise(s.price)*Math.round(s.rate*100)/10000) : paise(s.price)
  const cost = paise(s.variable) + Math.round(price * Math.round(s.fee*100)/10000)
  const contribution = price - cost
  const fixed = paise(s.fixed)
  let balance = paise(s.cash) - paise(s.setup)
  let minimum = balance
  let shortfall:number|null = balance < 0 ? 0 : null
  let total = 0, revenue = 0, prior = 0
  const rows = Array.from({length:s.months},(_,i) => {
    const demand = Math.round(s.units * Math.pow(1+s.growth/100,i)) +
      (s.model==='Subscription' ? prior-Math.round(prior*s.churn/100) : 0)
    if (!Number.isSafeInteger(demand)) throw Error('Reduce growth or forecast horizon.')
    const units = Math.min(s.capacity,demand)
    prior = units
    const sales = price*units
    const expenses = cost*units + fixed
    const profit = sales-expenses
    balance += profit
    minimum = Math.min(minimum,balance)
    if (balance < 0 && shortfall === null) shortfall = i+1
    revenue += sales
    total += profit
    return {month:i+1,demand,units,lost:demand-units,sales:amount(sales),expenses:amount(expenses),profit:amount(profit),cash:amount(balance)}
  })
  return {rows,unitRevenue:amount(price),contribution:amount(contribution),margin:price ? 100*contribution/price : null,
    breakEven:contribution>0 ? Math.ceil(fixed/contribution) : null,shortfall,
    fundingGap:amount(Math.max(0,-minimum)),profit:amount(total),revenue:amount(revenue),closingCash:amount(balance)}
}

export type Sizing = {buyers:number,spend:number,reachable:number,capture:number}
export function marketSize(s:Sizing) {
  if (!Number.isSafeInteger(s.buyers) || s.buyers<0 || !Number.isFinite(s.spend) || s.spend<0 ||
      ![s.reachable,s.capture].every(x => x>=0 && x<=100)) throw Error('Check market estimates.')
  const total = s.buyers*Math.round(s.spend*100)
  if (!Number.isSafeInteger(total)) throw Error('Market estimate exceeds safe precision.')
  const serviceable = Math.round(total*(s.reachable/100))
  return {tam:total/100,sam:serviceable/100,som:Math.round(serviceable*(s.capture/100))/100}
}
