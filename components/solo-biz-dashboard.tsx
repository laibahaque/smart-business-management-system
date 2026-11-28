'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, CalendarDays, Check, CheckCircle2, ChevronDown, CircleDollarSign, Clipboard, Clock3, DollarSign, Eye, FileText, MoreHorizontal, PackageCheck, Plus, Search, ShoppingBag, Sparkles, Users, Wallet, X } from 'lucide-react'

type OrderStatus = 'Pending' | 'In Progress' | 'Ready' | 'Completed'
type Payment = { amount: number; paidAt: string }
type Customer = { id: string; name: string; phone: string }
type Order = { id: number; customerId: string; client: string; phone: string; description: string; due: string; total: number; deposit: number; status: OrderStatus; payments: Payment[] }
type OrderForm = { customerId: string; client: string; phone: string; description: string; due: string; total: string; deposit: string }

const STORAGE_KEY = 'solobiz-manager-mvp-v1'
const today = () => new Date().toISOString().slice(0, 10)
const initialCustomers: Customer[] = [
  { id: 'cust-1048', name: 'Olivia Chen', phone: '+92 300 555 0132' },
  { id: 'cust-1047', name: 'Marcus Johnson', phone: '+92 301 555 0188' },
  { id: 'cust-1046', name: 'Priya Patel', phone: '+92 302 555 0161' },
  { id: 'cust-1045', name: 'Sofia Rivera', phone: '+92 303 555 0147' },
  { id: 'cust-1044', name: 'Ethan Brooks', phone: '+92 304 555 0193' },
]
const seedDate = today()
const initialOrders: Order[] = [
  { id: 1048, customerId: 'cust-1048', client: 'Olivia Chen', phone: initialCustomers[0].phone, description: 'Custom ceramic dinner set · 8 pieces', due: '2026-11-30', total: 42000, deposit: 20000, status: 'In Progress', payments: [{ amount: 20000, paidAt: seedDate }] },
  { id: 1047, customerId: 'cust-1047', client: 'Marcus Johnson', phone: initialCustomers[1].phone, description: 'Hand-stitched leather tote', due: '2026-11-29', total: 28500, deposit: 0, status: 'Pending', payments: [] },
  { id: 1046, customerId: 'cust-1046', client: 'Priya Patel', phone: initialCustomers[2].phone, description: 'Personalized holiday gift box', due: '2026-11-28', total: 16000, deposit: 16000, status: 'Ready', payments: [{ amount: 16000, paidAt: seedDate }] },
  { id: 1045, customerId: 'cust-1045', client: 'Sofia Rivera', phone: initialCustomers[3].phone, description: 'Botanical wedding place cards · 60 pcs', due: '2026-12-04', total: 34000, deposit: 12000, status: 'In Progress', payments: [{ amount: 12000, paidAt: seedDate }] },
  { id: 1044, customerId: 'cust-1044', client: 'Ethan Brooks', phone: initialCustomers[4].phone, description: 'Small-batch candle trio · cedar & fig', due: '2026-11-27', total: 9600, deposit: 4800, status: 'Completed', payments: [{ amount: 4800, paidAt: seedDate }] },
]
const emptyForm: OrderForm = { customerId: '', client: '', phone: '', description: '', due: '', total: '', deposit: '' }
const money = (value: number) => new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(value)
const isStatus = (value: unknown): value is OrderStatus => ['Pending', 'In Progress', 'Ready', 'Completed'].includes(String(value))
function loadSavedData(): { orders: Order[]; customers: Customer[] } | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed.orders) || !Array.isArray(parsed.customers)) return null
    const validCustomers = parsed.customers.filter((item: Customer) => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.phone === 'string') as Customer[]
    const customerIds = new Set(validCustomers.map(customer => customer.id))
    const validOrders = parsed.orders.filter((item: Order) => item && Number.isInteger(item.id) && customerIds.has(item.customerId) && typeof item.client === 'string' && typeof item.phone === 'string' && typeof item.description === 'string' && typeof item.due === 'string' && Number.isFinite(item.total) && item.total > 0 && Number.isFinite(item.deposit) && item.deposit >= 0 && item.deposit <= item.total && isStatus(item.status)) as Order[]
    return { orders: validOrders, customers: validCustomers }
  } catch {
    return null
  }
}

export function SoloBizDashboard() {
  const [orders, setOrders] = useState<Order[]>(initialOrders)
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers)
  const [loaded, setLoaded] = useState(false)
  const [filter, setFilter] = useState('All orders')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<'new' | 'receipt' | 'customers' | 'payment' | null>(null)
  const [selected, setSelected] = useState<Order | null>(null)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const [paymentValue, setPaymentValue] = useState('')
  const [form, setForm] = useState<OrderForm>(emptyForm)

  useEffect(() => {
    const saved = loadSavedData()
    if (saved) { setOrders(saved.orders); setCustomers(saved.customers) }
    setLoaded(true)
  }, [])
  useEffect(() => {
    if (!loaded) return
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ orders, customers })) } catch { /* Storage may be unavailable or full; the current session still works. */ }
  }, [orders, customers, loaded])

  const active = orders.filter(order => order.status !== 'Completed')
  const unpaid = orders.reduce((sum, order) => sum + Math.max(0, order.total - order.deposit), 0)
  const revenue = orders.reduce((sum, order) => sum + order.payments.filter(payment => payment.paidAt.slice(0, 7) === today().slice(0, 7)).reduce((paymentSum, payment) => paymentSum + payment.amount, 0), 0)
  const visible = useMemo(() => orders.filter(order => {
    const matchesSearch = `${order.client} ${order.phone} ${order.description}`.toLowerCase().includes(search.toLowerCase())
    const matchesFilter = filter === 'All orders' || (filter === 'In progress' && order.status === 'In Progress') || (filter === 'Ready for pickup' && order.status === 'Ready') || (filter === 'Unpaid balances' && order.total > order.deposit)
    return matchesSearch && matchesFilter
  }), [orders, filter, search])

  function openNew(order?: Order) {
    setEditingId(order?.id ?? null)
    setForm(order ? { customerId: order.customerId, client: order.client, phone: order.phone, description: order.description, due: order.due, total: String(order.total), deposit: String(order.deposit) } : { ...emptyForm })
    setModal('new')
  }
  function updateForm<K extends keyof OrderForm>(key: K, value: OrderForm[K]) { setForm(current => ({ ...current, [key]: value })) }
  function saveOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const client = form.client.trim()
    const phone = form.phone.trim()
    const description = form.description.trim()
    const total = Number(form.total)
    const deposit = Number(form.deposit || 0)
    const phoneDigits = phone.replace(/\D/g, '')
    if (client.length < 2 || phoneDigits.length < 7 || phoneDigits.length > 15 || description.length < 3 || !form.due || !Number.isFinite(total) || total <= 0 || !Number.isFinite(deposit) || deposit < 0 || deposit > total) return

    let customer = customers.find(item => item.id === form.customerId)
    if (!customer) customer = customers.find(item => item.phone.replace(/\D/g, '') === phoneDigits || item.name.trim().toLowerCase() === client.toLowerCase())
    if (customer) {
      const updated = { ...customer, name: client, phone }
      setCustomers(current => current.map(item => item.id === customer!.id ? updated : item))
      customer = updated
    } else {
      customer = { id: `cust-${Date.now()}`, name: client, phone }
      setCustomers(current => [...current, customer!])
    }
    if (editingId) {
      setOrders(current => current.map(order => order.id === editingId ? { ...order, customerId: customer!.id, client, phone, description, due: form.due, total, deposit, payments: syncPayments(order.payments, deposit) } : order))
    } else {
      const id = Math.max(...orders.map(order => order.id), 1040) + 1
      const order: Order = { id, customerId: customer.id, client, phone, description, due: form.due, total, deposit, status: 'Pending', payments: deposit > 0 ? [{ amount: deposit, paidAt: new Date().toISOString() }] : [] }
      setOrders(current => [order, ...current])
    }
    setModal(null)
  }
  function addPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    const amount = Number(paymentValue)
    const balance = selected.total - selected.deposit
    if (!Number.isFinite(amount) || amount <= 0 || amount > balance) return
    const payment: Payment = { amount, paidAt: new Date().toISOString() }
    setOrders(current => current.map(order => order.id === selected.id ? { ...order, deposit: order.deposit + amount, payments: [...order.payments, payment] } : order))
    setModal(null)
    setSelected(null)
  }
  function markFullyPaid(order: Order) {
    const balance = order.total - order.deposit
    if (balance <= 0) return
    const payment = { amount: balance, paidAt: new Date().toISOString() }
    setOrders(current => current.map(item => item.id === order.id ? { ...item, deposit: item.total, payments: [...item.payments, payment] } : item))
  }
  function receiptText(order: Order) {
    return `SOLO BIZ STUDIO\nORDER RECEIPT #${order.id}\n\nClient: ${order.client}\nPhone: ${order.phone}\nItem: ${order.description}\nDue date: ${new Date(`${order.due}T12:00:00`).toLocaleDateString('en-PK', { month: 'long', day: 'numeric', year: 'numeric' })}\n\nTotal amount: ${money(order.total)}\nDeposit paid: ${money(order.deposit)}\nBalance due: ${money(order.total - order.deposit)}\n\nThank you for supporting my small business!`
  }
  async function copyReceipt() {
    if (!selected) return
    try { await navigator.clipboard.writeText(receiptText(selected)); setCopied(true); window.setTimeout(() => setCopied(false), 1800) } catch { setCopied(false) }
  }
  function selectCustomer(id: string) {
    const customer = customers.find(item => item.id === id)
    setForm(current => ({ ...current, customerId: id, client: customer?.name ?? '', phone: customer?.phone ?? '' }))
  }

  return <main className="min-h-screen bg-[#f6f7f9] text-slate-900">
    <div className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8 lg:px-12 lg:py-10">
      <header className="mb-9 flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-3.5"><div className="flex size-12 items-center justify-center rounded-2xl bg-[#183b35] text-white shadow-sm"><ShoppingBag size={22}/></div><div><h1 className="text-[21px] font-semibold tracking-[-0.04em]">SoloBiz Manager</h1><p className="mt-0.5 text-[13px] text-slate-500">Simple Order &amp; Payment Tracker for Solopreneurs</p></div></div>
        <div className="flex w-full gap-2 sm:w-auto"><button onClick={() => setModal('customers')} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:flex-none sm:px-4"><Users size={16}/> Customers <span className="text-slate-400">{customers.length}</span></button><button onClick={() => openNew()} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#183b35] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#24574e] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-900/20 sm:flex-none"><Plus size={17}/> New order</button></div>
      </header>

      <section className="mb-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Business overview">
        <Metric title="Active orders" value={String(active.length).padStart(2, '0')} note="Orders in your workflow" icon={<PackageCheck size={19}/>} tint="blue" change="Currently active" />
        <Metric title="Unpaid balance" value={money(unpaid)} note="Still to be collected" icon={<Wallet size={19}/>} tint="amber" change={`${orders.filter(order => order.total > order.deposit).length} orders`} />
        <Metric title="Monthly revenue" value={money(revenue)} note="Payments received this month" icon={<DollarSign size={19}/>} tint="green" change="Payments collected" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(20,35,50,0.025)]">
        <div className="flex flex-col gap-5 border-b border-slate-100 px-5 py-5 sm:px-7 sm:py-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.14em] text-[#688078]"><Sparkles size={13}/> Your workspace</div><h2 className="mt-2 text-xl font-semibold tracking-[-.035em]">Orders</h2><p className="mt-1 text-sm text-slate-500">Keep every detail, deadline, and payment in one place.</p></div><label className="relative w-full sm:w-64"><span className="sr-only">Search orders</span><Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search orders..." className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#87a69d] focus:ring-3 focus:ring-emerald-900/5"/></label></div>
          <nav className="flex gap-1 overflow-x-auto" aria-label="Filter orders">{['All orders', 'In progress', 'Ready for pickup', 'Unpaid balances'].map(tab => <button key={tab} onClick={() => setFilter(tab)} aria-pressed={filter === tab} className={`shrink-0 rounded-lg px-3 py-2 text-[13px] font-medium transition ${filter === tab ? 'bg-[#eaf1ee] text-[#234c40]' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>{tab}</button>)}</nav>
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[1160px] text-left"><thead><tr className="border-b border-slate-100 bg-[#fbfcfc] text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">{['Client', 'Order details', 'Due date', 'Total price', 'Deposit paid', 'Balance due', 'Payment', 'Order status', 'Actions'].map((label, index) => <th key={`${label}-${index}`} className="px-4 py-3.5 first:pl-7 last:pr-7">{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">{visible.map(order => <tr key={order.id} className="transition hover:bg-slate-50/70"><td className="px-4 py-4 pl-7"><div className="flex items-center gap-3"><div className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatar(order.client)}`}>{order.client.split(' ').map(part => part[0]).join('')}</div><div><p className="whitespace-nowrap text-[13px] font-semibold text-slate-800">{order.client}</p><p className="mt-0.5 text-[11px] text-slate-400">#{order.id}</p></div></div></td>
            <td className="max-w-[220px] px-4 py-4"><p className="truncate text-[13px] text-slate-700">{order.description}</p><p className="mt-1 truncate text-[11px] text-slate-400">Custom order</p></td><td className="px-4 py-4 text-[12px] text-slate-600">{formatDate(order.due, 'short')}</td><td className="px-4 py-4 text-[13px] font-medium text-slate-700">{money(order.total)}</td><td className="px-4 py-4 text-[13px] text-slate-600">{money(order.deposit)}</td><td className="px-4 py-4 text-[13px] font-semibold text-slate-800">{money(Math.max(0, order.total - order.deposit))}</td><td className="px-4 py-4"><PaymentBadge order={order}/></td>
            <td className="px-4 py-4"><div className="relative"><select aria-label={`Order status for ${order.client}`} value={order.status} onChange={event => setOrders(current => current.map(item => item.id === order.id ? { ...item, status: event.target.value as OrderStatus } : item))} className={`appearance-none rounded-full border-0 py-1.5 pl-2.5 pr-7 text-[11px] font-semibold outline-none focus:ring-2 focus:ring-emerald-900/15 ${statusColor(order.status)}`}><option>Pending</option><option>In Progress</option><option>Ready</option><option>Completed</option></select><ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-60" size={12}/></div></td>
            <td className="px-4 py-4 pr-7"><div className="flex items-center gap-0.5"><IconButton label={`View receipt for ${order.client}`} onClick={() => { setSelected(order); setCopied(false); setModal('receipt') }}><Eye size={15}/></IconButton><IconButton label={`Edit order for ${order.client}`} onClick={() => openNew(order)}><MoreHorizontal size={17}/></IconButton>{order.deposit < order.total && <><IconButton label={`Record payment for ${order.client}`} onClick={() => { setSelected(order); setPaymentValue(''); setModal('payment') }}><CircleDollarSign size={15}/></IconButton><IconButton label={`Mark ${order.client} as fully paid`} onClick={() => markFullyPaid(order)}><CheckCircle2 size={15}/></IconButton></>}</div></td>
          </tr>)}</tbody></table>{visible.length === 0 && <div className="px-6 py-16 text-center"><div className="mx-auto flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-500"><FileText size={19}/></div><p className="mt-3 text-sm font-medium text-slate-700">No orders found</p><p className="mt-1 text-xs text-slate-500">Try another filter or add a new order.</p></div>}</div>
        <footer className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-xs text-slate-400 sm:px-7"><span>Showing <span className="font-medium text-slate-600">{visible.length}</span> of {orders.length} orders</span><span className="hidden items-center gap-1.5 sm:flex"><span className="size-1.5 rounded-full bg-emerald-500"/> {loaded ? 'Saved on this device' : 'Loading saved orders...'}</span></footer>
      </section><p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400"><Clock3 size={12}/> A little more organized, one order at a time.</p>
    </div>

    {modal === 'new' && <Modal title={editingId ? 'Edit order' : 'Create a new order'} eyebrow="Order details" description="Capture the details and keep your books up to date." onClose={() => setModal(null)}><form onSubmit={saveOrder} className="flex flex-col gap-4">
      <Field label="Select an existing customer"><select value={form.customerId} onChange={event => selectCustomer(event.target.value)} className="form-input"><option value="">New customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone}</option>)}</select></Field>
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Client name"><input required minLength={2} maxLength={80} autoFocus value={form.client} onChange={event => { updateForm('client', event.target.value); updateForm('customerId', '') }} placeholder="e.g. Jamie Taylor" className="form-input"/></Field><Field label="WhatsApp / phone"><input required type="tel" maxLength={24} value={form.phone} onChange={event => { updateForm('phone', event.target.value); updateForm('customerId', '') }} placeholder="+92 300 0000000" className="form-input"/><span className="text-[10px] font-normal text-slate-400">Enter 7–15 digits, with optional country code.</span></Field></div>
      <Field label="Order description"><textarea required minLength={3} maxLength={300} rows={3} value={form.description} onChange={event => updateForm('description', event.target.value)} placeholder="What are you making or providing?" className="form-input resize-none"/></Field>
      <div className="grid gap-4 sm:grid-cols-3"><Field label="Due date"><div className="relative"><input type="date" required value={form.due} onChange={event => updateForm('due', event.target.value)} className="form-input pr-2"/><CalendarDays className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={15}/></div></Field><Field label="Total amount (PKR)"><input required min="0.01" max="1000000000" step="0.01" type="number" value={form.total} onChange={event => updateForm('total', event.target.value)} placeholder="0.00" className="form-input"/></Field><Field label="Deposit paid (PKR)"><input min="0" max={form.total || 1000000000} step="0.01" type="number" value={form.deposit} onChange={event => updateForm('deposit', event.target.value)} placeholder="0.00" className="form-input"/></Field></div>
      {Number(form.deposit || 0) > Number(form.total || 0) && <p role="alert" className="-mt-2 text-xs text-rose-600">Deposit cannot be greater than the total amount.</p>}
      <div className="mt-1 flex items-center justify-between rounded-xl border border-[#dbe8e2] bg-[#f2f7f4] px-4 py-3.5"><div><p className="text-[12px] font-medium text-[#45665a]">Remaining balance</p><p className="mt-0.5 text-[11px] text-[#81968d]">Total amount minus deposit</p></div><p className="text-lg font-semibold tracking-tight text-[#24483d]">{money(Math.max(0, Number(form.total || 0) - Number(form.deposit || 0)))}</p></div>
      <div className="mt-2 flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"><button type="button" onClick={() => setModal(null)} className="h-10 rounded-lg px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-100">Cancel</button><button disabled={!isFormValid(form)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#183b35] px-5 text-sm font-semibold text-white transition hover:bg-[#24574e] disabled:cursor-not-allowed disabled:opacity-50">{editingId ? 'Save changes' : 'Save order'}<Check size={15}/></button></div>
    </form></Modal>}

    {modal === 'payment' && selected && <Modal title="Record a payment" eyebrow={`Order #${selected.id}`} description={`${selected.client} has ${money(selected.total - selected.deposit)} remaining.`} onClose={() => setModal(null)}><form onSubmit={addPayment} className="flex flex-col gap-4"><Field label="Payment amount (PKR)"><input autoFocus required type="number" min="0.01" max={selected.total - selected.deposit} step="0.01" value={paymentValue} onChange={event => setPaymentValue(event.target.value)} placeholder="Enter amount received" className="form-input"/></Field>{Number(paymentValue) > selected.total - selected.deposit && <p role="alert" className="text-xs text-rose-600">Payment cannot exceed the remaining balance.</p>}<div className="flex items-center justify-between rounded-xl bg-[#f2f7f4] px-4 py-3 text-sm"><span className="text-slate-600">Balance after payment</span><strong className="text-[#24483d]">{money(Math.max(0, selected.total - selected.deposit - Number(paymentValue || 0)))}</strong></div><div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end"><button type="button" onClick={() => setModal(null)} className="h-10 rounded-lg px-4 text-sm font-medium text-slate-600 hover:bg-slate-100">Cancel</button><button disabled={!Number.isFinite(Number(paymentValue)) || Number(paymentValue) <= 0 || Number(paymentValue) > selected.total - selected.deposit} className="h-10 rounded-lg bg-[#183b35] px-5 text-sm font-semibold text-white hover:bg-[#24574e] disabled:cursor-not-allowed disabled:opacity-50">Save payment</button></div></form></Modal>}

    {modal === 'receipt' && selected && <Modal title={`Order #${selected.id}`} eyebrow="Shareable receipt" onClose={() => setModal(null)}><article id="print-receipt" className="rounded-xl border border-dashed border-slate-200 bg-[#fcfcfb] p-5 sm:p-6"><div className="flex items-center gap-3 border-b border-slate-200 pb-5"><div className="flex size-10 items-center justify-center rounded-xl bg-[#183b35] text-white"><ShoppingBag size={18}/></div><div><p className="font-semibold tracking-tight">Solo Biz Studio</p><p className="text-xs text-slate-500">Handmade with care, made for you.</p></div></div><div className="flex items-start justify-between py-5"><div><p className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Prepared for</p><p className="mt-1 text-sm font-semibold">{selected.client}</p><p className="mt-0.5 text-xs text-slate-500">{selected.phone}</p></div><div className="text-right"><p className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Due date</p><p className="mt-1 text-sm font-medium">{formatDate(selected.due, 'long')}</p><p className="mt-0.5 text-xs text-slate-500">Receipt #{selected.id}</p></div></div><div className="border-y border-slate-200 py-4"><p className="text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">Item / service</p><p className="mt-2 text-sm leading-relaxed text-slate-700">{selected.description}</p></div><div className="flex flex-col gap-3 pt-4 text-sm"><div className="flex justify-between text-slate-500"><span>Total amount</span><span className="font-medium text-slate-800">{money(selected.total)}</span></div><div className="flex justify-between text-slate-500"><span>Paid so far</span><span className="font-medium text-emerald-700">− {money(selected.deposit)}</span></div><div className="mt-1 flex justify-between border-t border-slate-200 pt-4 text-base font-semibold"><span>Balance due</span><span>{money(Math.max(0, selected.total - selected.deposit))}</span></div></div><p className="mt-6 text-center text-[11px] text-slate-400">Thank you for supporting my small business!</p></article><div className="mt-5 grid gap-2 sm:grid-cols-[1fr_auto]"><button onClick={copyReceipt} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#183b35] px-4 text-sm font-semibold text-white transition hover:bg-[#24574e]">{copied ? <Check size={16}/> : <Clipboard size={16}/>} {copied ? 'Copied to clipboard' : 'Copy receipt text for WhatsApp'}</button><button onClick={() => window.print()} className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50"><FileText size={16}/> Print</button></div></Modal>}

    {modal === 'customers' && <Modal title="Customer directory" eyebrow="Your customers" description={`${customers.length} customers · information is saved on this device.`} onClose={() => setModal(null)}><div className="flex flex-col gap-3">{customers.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Customers will appear here after you add an order.</p>}{customers.map(customer => { const history = orders.filter(order => order.customerId === customer.id); const lifetime = history.reduce((sum, order) => sum + order.deposit, 0); return <article key={customer.id} className="rounded-xl border border-slate-200 p-4"><div className="flex items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><div className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${avatar(customer.name)}`}>{customer.name.split(' ').map(part => part[0]).join('')}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{customer.name}</p><a className="text-xs text-slate-500 hover:text-[#234c40]" href={`tel:${customer.phone}`}>{customer.phone}</a></div></div><div className="shrink-0 text-right"><p className="text-xs font-semibold text-slate-700">{history.length} {history.length === 1 ? 'order' : 'orders'}</p><p className="mt-0.5 text-[10px] text-slate-400">{money(lifetime)} paid</p></div></div>{history.length > 0 && <div className="mt-3 border-t border-slate-100 pt-2">{history.map(order => <div key={order.id} className="flex items-center justify-between gap-2 py-1.5 text-xs"><span className="min-w-0 truncate text-slate-600">#{order.id} · {order.description}</span><span className="shrink-0 font-medium text-slate-700">{money(order.total)}</span></div>)}</div>}</article>})}</div></Modal>}

    <style jsx global>{`@media print { body * { visibility: hidden !important; } #print-receipt, #print-receipt * { visibility: visible !important; } #print-receipt { position: absolute; inset: 0 auto auto 0; width: 100%; border: 0; } }`}</style>
  </main>
}

function syncPayments(payments: Payment[], newPaidTotal: number): Payment[] {
  const oldTotal = payments.reduce((sum, payment) => sum + payment.amount, 0)
  if (newPaidTotal > oldTotal) return [...payments, { amount: newPaidTotal - oldTotal, paidAt: new Date().toISOString() }]
  if (newPaidTotal < oldTotal) {
    let remaining = newPaidTotal
    return payments.flatMap(payment => { const amount = Math.min(payment.amount, remaining); remaining -= amount; return amount > 0 ? [{ ...payment, amount }] : [] })
  }
  return payments
}
function isFormValid(form: OrderForm) {
  const digits = form.phone.replace(/\D/g, '').length
  const total = Number(form.total)
  const deposit = Number(form.deposit || 0)
  return form.client.trim().length >= 2 && digits >= 7 && digits <= 15 && form.description.trim().length >= 3 && Boolean(form.due) && Number.isFinite(total) && total > 0 && total <= 1_000_000_000 && Number.isFinite(deposit) && deposit >= 0 && deposit <= total
}
function formatDate(value: string, style: 'short' | 'long') { return new Date(`${value}T12:00:00`).toLocaleDateString('en-PK', style === 'short' ? { month: 'short', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' }) }
function Metric({ title, value, note, icon, tint, change }: { title: string; value: string; note: string; icon: React.ReactNode; tint: string; change: string }) {
  const colors: Record<string, string> = { blue: 'bg-blue-50 text-blue-700', amber: 'bg-amber-50 text-amber-700', green: 'bg-emerald-50 text-emerald-700' }
  return <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_rgba(20,35,50,0.025)] sm:p-6"><div className="flex items-center justify-between"><p className="text-[13px] font-medium text-slate-500">{title}</p><span className={`flex size-9 items-center justify-center rounded-xl ${colors[tint]}`}>{icon}</span></div><div className="mt-4 flex items-end justify-between gap-3"><div><p className="text-[30px] font-semibold leading-none tracking-[-.055em] text-slate-900">{value}</p><p className="mt-2 text-[11px] text-slate-400">{note}</p></div><span className="mb-0.5 flex items-center gap-1 whitespace-nowrap text-[10px] font-medium text-slate-500">{tint === 'amber' ? <ArrowDownRight size={13} className="text-amber-600"/> : <ArrowUpRight size={13} className={tint === 'green' ? 'text-emerald-600' : 'text-blue-600'}/>} {change}</span></div></article>
}
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="flex flex-col gap-1.5 text-[12px] font-medium text-slate-700">{label}{children}</label> }
function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) { return <button type="button" aria-label={label} title={label} onClick={onClick} className="rounded-md p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-900/20">{children}</button> }
function Modal({ title, eyebrow, description, onClose, children }: { title: string; eyebrow: string; description?: string; onClose: () => void; children: React.ReactNode }) { return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><section role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="max-h-[94vh] w-full max-w-[560px] overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl sm:p-8"><div className="mb-6 flex items-start justify-between"><div><p className="text-[11px] font-semibold uppercase tracking-[.13em] text-[#688078]">{eyebrow}</p><h2 id="dialog-title" className="mt-1.5 text-xl font-semibold tracking-tight">{title}</h2>{description && <p className="mt-1 text-sm text-slate-500">{description}</p>}</div><button type="button" aria-label="Close dialog" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div>{children}</section></div> }
function PaymentBadge({ order }: { order: Order }) { const status = order.deposit >= order.total ? 'Paid' : order.deposit > 0 ? 'Partial' : 'Unpaid'; const style = status === 'Paid' ? 'bg-emerald-50 text-emerald-700' : status === 'Partial' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'; return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${style}`}>{status}</span> }
function statusColor(status: OrderStatus) { return status === 'In Progress' ? 'bg-blue-50 text-blue-700' : status === 'Ready' ? 'bg-violet-50 text-violet-700' : status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700' }
function avatar(name: string) { const colors = ['bg-[#eaf1ee] text-[#416357]', 'bg-blue-50 text-blue-700', 'bg-violet-50 text-violet-700', 'bg-amber-50 text-amber-700']; return colors[name.charCodeAt(0) % colors.length] }
