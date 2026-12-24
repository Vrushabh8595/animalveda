import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, X, AlertTriangle, Lock, Truck, Download, FileText, FileSpreadsheet, Loader2, ImagePlus, Link2, Search, Check } from 'lucide-react'
import { compressImage } from '@/lib/blog'
import { exportInventoryCSV, exportInventoryPDF, inStockRows } from '@/lib/inventoryExport'
import { api } from '@/lib/api'
import { useFieldErrors } from '@/components/FormField'
import { ItemImg } from './ui'
import { inr } from '@/lib/format'
import { courierFor, parseWeight, fmtKg } from '@/lib/courier'

const LOW_STOCK = 3

// Quick filters for the product list: Food, Medicine, Accessories
const FOOD_CATS = ['dry-food', 'wet-food', 'treats', 'feed-supplements']
const MEDICINE_CATS = ['health', 'livestock-medicines']
const groupOf = (slug) => (FOOD_CATS.includes(slug) ? 'food' : MEDICINE_CATS.includes(slug) ? 'medicine' : 'accessories')
const GROUPS = [
  { id: 'all', label: 'All' },
  { id: 'food', label: 'Food & feeds' },
  { id: 'medicine', label: 'Medicines' },
  { id: 'accessories', label: 'Accessories' },
]
const SORTS = [
  { id: 'newest', label: 'Recently added' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'name', label: 'Name A to Z' },
  { id: 'priceLow', label: 'Price: low to high' },
  { id: 'priceHigh', label: 'Price: high to low' },
  { id: 'stockLow', label: 'Lowest stock first' },
]
const NEW_DAYS = 7
const isNew = (p) => p.createdAt && Date.now() - new Date(p.createdAt).getTime() < NEW_DAYS * 864e5

const cx = (...a) => a.filter(Boolean).join(' ')
const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const totalStock = (p) => (p.variants || []).reduce((n, v) => n + (Number(v.stock) || 0), 0)
const minPrice = (p) => Math.min(...(p.variants || [{ price: 0 }]).map((v) => Number(v.price) || 0))

const LIFE = ['puppy', 'adult', 'senior', 'all']
const SIZES = ['small', 'medium', 'large']
const TYPES = ['dry', 'wet', 'treats', 'accessory']

const blankVariant = () => ({ sku: '', size: '', flavour: '', price: '', mrp: '', stock: 0, costPrice: '', weight: '' })
// Shipping weight of one unit: entered, else read from the size, else 500 g
const weightOf = (v) => Number(v.weight) || parseWeight(v.size) || 500
// The courier charges once per order (by weight). For a per-unit margin, assume
// this unit is sent on its own: price − cost − that one parcel's courier charge.
const soloCourier = (v, rates) => (rates ? courierFor(weightOf(v), rates) : 0)
const unitProfit = (v, courier) => (Number(v.price) || 0) - (Number(v.costPrice) || 0) - (Number(courier) || 0)
const marginPct = (v, courier) => (Number(v.price) > 0 ? Math.round((unitProfit(v, courier) / Number(v.price)) * 100) : 0)
const hasCost = (v) => v.costPrice !== '' && v.costPrice != null
const blankProduct = () => ({
  name: '', slug: '', brand: '', category: '', images: [''], short: '', description: '',
  lifeStage: 'adult', breedSize: 'medium', foodType: 'dry', diet: '', tags: '',
  rating: 0, reviews: 0, variants: [blankVariant()],
})

export default function AdminProducts() {
  const qc = useQueryClient()
  const [editing, setEditing] = useState(null) // product object or 'new' or null

  const productsQ = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => api.get('/admin/products'), // includes cost price + courier charge (admin only)
  })
  const categoriesQ = useQuery({ queryKey: ['categories'], queryFn: () => api.get('/products/categories') })
  const courierQ = useQuery({ queryKey: ['courier'], queryFn: () => api.get('/admin/courier'), staleTime: 60_000 })
  const rates = courierQ.data?.rates

  const products = productsQ.data?.items || []
  const categories = categoriesQ.data || []
  const lowStock = useMemo(() => products.filter((p) => totalStock(p) < LOW_STOCK), [products])
  const noCost = useMemo(() => products.filter((p) => p.costDummy || (p.variants || []).some((v) => !hasCost(v))), [products])

  const [q, setQ] = useState('')
  const [group, setGroup] = useState('all')
  const [cat, setCat] = useState('')
  const [sort, setSort] = useState('newest')
  const [savedId, setSavedId] = useState(null)
  const [onlyNoCost, setOnlyNoCost] = useState(false)
  const noCostIds = useMemo(() => new Set(noCost.map((p) => p._id)), [noCost])
  const groupCount = useMemo(() => {
    const c = { all: products.length, food: 0, medicine: 0, accessories: 0 }
    products.forEach((p) => { c[groupOf(p.category)] += 1 })
    return c
  }, [products])
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    const list = products.filter((p) => {
      if (onlyNoCost && !noCostIds.has(p._id)) return false
      if (cat && p.category !== cat) return false
      if (group !== 'all' && groupOf(p.category) !== group) return false
      if (!words.length) return true
      const hay = [p.name, p.brand, p.slug, ...(p.variants || []).map((v) => v.sku)].join(' ').toLowerCase()
      return words.every((w) => hay.includes(w))
    })
    const time = (p) => new Date(p.createdAt || 0).getTime()
    const by = {
      newest: (a, b) => time(b) - time(a),
      oldest: (a, b) => time(a) - time(b),
      name: (a, b) => a.name.localeCompare(b.name),
      priceLow: (a, b) => minPrice(a) - minPrice(b),
      priceHigh: (a, b) => minPrice(b) - minPrice(a),
      stockLow: (a, b) => totalStock(a) - totalStock(b),
    }[sort]
    return [...list].sort(by)
  }, [products, q, group, cat, sort, onlyNoCost, noCostIds])
  const groupCats = categories.filter((c) => group === 'all' || groupOf(c.slug) === group)

  // Price-only update: cost and weight fields are left out on purpose, so this never
  // overwrites buying prices (or marks sample costs as real) on the Profit & loss page.
  const quick = useMutation({
    mutationFn: ({ _id, variants }) => api.patch('/admin/products/' + _id, { variants }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['admin-products'] })
      qc.invalidateQueries({ queryKey: ['catalog'] })
      qc.invalidateQueries({ queryKey: ['admin-profit'] })
      setSavedId(vars._id)
    },
  })

  const save = useMutation({
    mutationFn: (payload) =>
      payload._id
        ? api.patch('/admin/products/' + payload._id, payload)
        : api.post('/admin/products', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-products'] })
      qc.invalidateQueries({ queryKey: ['catalog'] })
      qc.invalidateQueries({ queryKey: ['admin-profit'] })
      setEditing(null)
    },
  })
  const remove = useMutation({
    mutationFn: (id) => api.del('/admin/products/' + id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-products'] })
      qc.invalidateQueries({ queryKey: ['catalog'] })
    },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-2xl font-extrabold">Products</h1>
        <div className="flex items-center gap-2">
          <ExportMenu products={products} />
          <button onClick={() => setEditing('new')} className="btn-primary !py-2 text-sm"><Plus size={16} /> Add product</button>
        </div>
      </div>
      <p className="text-ink-500 text-sm mb-5">{products.length} products · {categories.length} categories</p>

      {lowStock.length > 0 && (
        <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 flex gap-3">
          <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={20} />
          <div className="text-sm">
            <p className="font-bold text-amber-800">{lowStock.length} product{lowStock.length > 1 ? 's' : ''} low on stock (under {LOW_STOCK} units)</p>
            <p className="text-amber-700 mt-0.5">{lowStock.map((p) => p.name + ' (' + totalStock(p) + ')').join(' · ')}</p>
          </div>
        </div>
      )}

      {noCost.length > 0 && (
        <div className="mb-5 rounded-xl border border-sky-200 bg-sky-50 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex gap-3 flex-1">
            <Lock className="text-sky-600 shrink-0 mt-0.5" size={18} />
            <p className="text-sm text-sky-800"><b>{noCost.length} product{noCost.length > 1 ? 's use' : ' uses'} sample or missing costs.</b> Open each one with the pencil (Edit) button and enter your real buying price, so the Profit &amp; loss page is accurate.</p>
          </div>
          <button type="button" onClick={() => { setOnlyNoCost((v) => !v); setQ(''); setGroup('all'); setCat('') }}
            className="shrink-0 self-start sm:self-center px-3.5 py-2 rounded-lg text-sm font-bold bg-sky-600 text-white hover:bg-sky-700">
            {onlyNoCost ? 'Show all products' : 'Show these ' + noCost.length + ' products'}
          </button>
        </div>
      )}

      {/* Search, filters and sort */}
      <div className="card p-3 sm:p-4 mb-4 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Search products</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by product name, brand or SKU"
              className="w-full rounded-xl border border-ink-200 bg-white pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300" />
          </label>
          <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category"
            className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm">
            <option value="">All categories</option>
            {groupCats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products"
            className="rounded-xl border border-ink-200 bg-white px-3 py-2.5 text-sm">
            {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {GROUPS.map((g) => (
            <button key={g.id} type="button" onClick={() => { setGroup(g.id); setCat('') }}
              className={cx('px-3 py-1.5 rounded-full text-sm font-semibold ring-1 transition', group === g.id ? 'bg-brand-500 text-white ring-brand-500' : 'bg-white text-ink-700 ring-ink-200 hover:ring-brand-300')}>
              {g.label} <span className="opacity-75">({groupCount[g.id]})</span>
            </button>
          ))}
          {onlyNoCost && (
            <button type="button" onClick={() => setOnlyNoCost(false)} className="px-3 py-1.5 rounded-full text-sm font-semibold bg-sky-100 text-sky-800 ring-1 ring-sky-300">
              Missing costs only <X size={13} className="inline -mt-0.5" />
            </button>
          )}
          <span className="ml-auto text-sm text-ink-500">Showing {shown.length} of {products.length}</span>
        </div>
        <p className="text-xs text-ink-500">Change a price or MRP in the list and press <b>Save</b> (or Enter). Products added in the last {NEW_DAYS} days are marked <b>New</b>.</p>
      </div>

      {productsQ.isLoading ? (
        <div className="card p-10 text-center text-ink-500">Loading products…</div>
      ) : productsQ.isError ? (
        <div className="card p-10 text-center text-red-600">Couldn’t load products. Is the API awake? ({String(productsQ.error.message)})</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm min-w-[860px]">
            <thead className="bg-ink-50 text-left text-ink-500">
              <tr><Th>Product</Th><Th>Category</Th><Th>Price / MRP (quick edit)</Th><Th>Margin</Th><Th>Total stock</Th><Th>Actions</Th></tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-500">No products match. Clear the search or pick another category.</td></tr>
              )}
              {shown.map((p) => {
                const stock = totalStock(p)
                return (
                  <tr key={p._id} className="border-t border-[#f0f0ec]">
                    <Td className="!whitespace-normal min-w-[240px] max-w-[340px] align-top">
                      <div className="flex items-start gap-3">
                        <ItemImg src={p.images?.[0]} alt={p.name} className="w-10 h-10 shrink-0" />
                        <div className="min-w-0">
                          <span className="font-semibold leading-snug">{p.name}</span>
                          {noCostIds.has(p._id) && <span className="ml-1.5 align-middle inline-block text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-sky-100 text-sky-700">{p.costDummy ? 'Sample cost' : 'Cost missing'}</span>}
                          {isNew(p) && <span className="ml-1.5 align-middle inline-block text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-green-100 text-green-700">New</span>}
                          {p.brand && <span className="block text-xs text-ink-500">{p.brand}</span>}
                        </div>
                      </div>
                    </Td>
                    <Td className="capitalize align-top">{(p.category || '').replace(/-/g, ' ')}</Td>
                    <Td className="align-top"><QuickPrice key={p._id + (p.updatedAt || '')} p={p} saving={quick.isPending && quick.variables?._id === p._id} saved={savedId === p._id}
                      onSave={(variants) => { setSavedId(null); return quick.mutateAsync({ _id: p._id, variants }) }} /></Td>
                    <Td><MarginCell p={p} rates={rates} /></Td>
                    <Td>
                      <span className={cx('font-bold', stock >= 30 ? 'text-green-600' : stock >= LOW_STOCK ? 'text-amber-600' : 'text-red-600')}>{stock}</span>
                    </Td>
                    <Td>
                      <div className="flex gap-1.5">
                        <button onClick={() => setEditing({ ...p, images: p.images?.length ? p.images : [''], diet: (p.diet || []).join(', '), tags: (p.tags || []).join(', ') })}
                          className="p-1.5 rounded-lg hover:bg-ink-100" title="Edit"><Pencil size={16} /></button>
                        <button onClick={() => { if (confirm('Deactivate ' + p.name + '?')) remove.mutate(p._id) }}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Delete"><Trash2 size={16} /></button>
                      </div>
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <ProductForm
          initial={editing === 'new' ? blankProduct() : editing}
          categories={categories}
          rates={rates}
          saving={save.isPending}
          error={save.isError ? String(save.error.message) : ''}
          onCancel={() => setEditing(null)}
          onSave={(payload) => save.mutate(payload)}
          onCategoryAdded={() => qc.invalidateQueries({ queryKey: ['categories'] })}
        />
      )}
    </div>
  )
}

function ProductForm({ initial, categories, rates, saving, error, onCancel, onSave, onCategoryAdded }) {
  const [f, setF] = useState(initial)
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const setVariant = (i, k, v) => { setF((s) => ({ ...s, variants: s.variants.map((x, j) => (j === i ? { ...x, [k]: v } : x)) })); fe.clear(`v${i}`) }
  const addVariant = () => setF((s) => ({ ...s, variants: [...s.variants, blankVariant()] }))
  const delVariant = (i) => setF((s) => ({ ...s, variants: s.variants.filter((_, j) => j !== i) }))

  const fe = useFieldErrors()
  const addCategory = useMutation({
    mutationFn: (cat) => api.post('/admin/categories', cat),
    onSuccess: (cat) => { onCategoryAdded(); set('category', cat.slug) },
  })
  const newCategory = () => {
    const name = prompt('New category name (e.g. Grooming)')
    if (!name) return
    addCategory.mutate({ name: name.trim(), slug: slugify(name) })
  }

  const submit = (e) => {
    e.preventDefault()
    const rules = {
      name: !f.name?.trim() ? 'Enter the product name.' : null,
      category: !f.category ? 'Choose a category.' : null,
      variants: !(f.variants || []).length ? 'Add at least one size / variant.' : null,
    }
    ;(f.variants || []).forEach((v, i) => {
      rules[`v${i}`] = !String(v.sku || '').trim() ? `Variant ${i + 1}: enter a SKU.` : !String(v.size || '').trim() ? `Variant ${i + 1}: enter the size / weight.` : !(Number(v.price) > 0) ? `Variant ${i + 1}: enter a price above 0.` : v.mrp && Number(v.mrp) < Number(v.price) ? `Variant ${i + 1}: MRP can’t be lower than the price.` : !(Number(v.costPrice) > 0) ? `Variant ${i + 1}: enter your buying (cost) price.` : v.weight !== '' && v.weight != null && !(Number(v.weight) >= 1 && Number.isInteger(Number(v.weight))) ? `Variant ${i + 1}: shipping weight must be whole grams (e.g. 1250).` : null
    })
    if (!fe.validate(rules)) return
    const { costDummy: _sample, ...rest } = f // not sent to the server
    const payload = {
      ...rest,
      slug: f.slug || slugify(f.name),
      images: cleanImages(f.images),
      diet: String(f.diet || '').split(',').map((s) => s.trim()).filter(Boolean),
      tags: String(f.tags || '').split(',').map((s) => s.trim()).filter(Boolean),
      rating: Number(f.rating) || 0,
      reviews: Number(f.reviews) || 0,
      variants: (f.variants || []).map((v) => ({
        sku: v.sku, size: v.size, flavour: v.flavour,
        price: Number(v.price) || 0, mrp: Number(v.mrp) || 0, stock: Number(v.stock) || 0,
        images: cleanImages(v.images),
        costPrice: Number(v.costPrice) || 0,
        weight: Number(v.weight) > 0 ? Number(v.weight) : '',
      })),
    }
    onSave(payload)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
      <div className="w-full max-w-2xl bg-white h-full overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-[#f0f0ec] px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{f._id ? 'Edit product' : 'Add product'}</h2>
          <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-ink-100"><X size={20} /></button>
        </div>

        <form onSubmit={submit} noValidate className="p-6 space-y-4">
          <p className="text-xs text-ink-500 -mb-1"><span className="text-red-500">*</span> required</p>
          <Row>
            <Input name="name" error={fe.errors.name} label="Name" value={f.name} onChange={(v) => { set('name', v); fe.clear('name'); if (!f._id) set('slug', slugify(v)) }} required />
            <Input label="Slug (URL)" value={f.slug} onChange={(v) => set('slug', v)} />
          </Row>
          <Row>
            <Input label="Brand" value={f.brand} onChange={(v) => set('brand', v)} />
            <div>
              <Label>Category<span className="text-red-500 ml-0.5">*</span></Label>
              <div className="flex gap-2">
                <select data-field="category" value={f.category} onChange={(e) => { set('category', e.target.value); fe.clear('category') }} className={`${inputCls} flex-1 min-w-0 ${fe.errors.category ? '!border-red-400 ring-2 ring-red-100' : ''}`} required aria-invalid={fe.errors.category ? true : undefined}>
                  <option value="">Select…</option>
                  {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                </select>
                <button type="button" onClick={newCategory} className="mt-1 shrink-0 whitespace-nowrap text-sm font-semibold text-ink-700 bg-white border border-ink-200 rounded-xl px-3.5 hover:border-brand-300 hover:text-brand-700">+ New</button>
              </div>
            </div>
          </Row>
          <ImageList label="Product photos" hint="Shown for every size that has no photos of its own. First photo = main photo."
            value={f.images} onChange={(v) => set('images', v)} />
          <Input label="Short description" value={f.short} onChange={(v) => set('short', v)} />
          <div>
            <Label>Full description</Label>
            <textarea value={f.description} onChange={(e) => set('description', e.target.value)} rows={3} className={inputCls} />
          </div>
          <Row>
            <Select label="Life stage" value={f.lifeStage} onChange={(v) => set('lifeStage', v)} options={LIFE} />
            <Select label="Breed size" value={f.breedSize} onChange={(v) => set('breedSize', v)} options={SIZES} />
            <Select label="Food type" value={f.foodType} onChange={(v) => set('foodType', v)} options={TYPES} />
          </Row>
          <Row>
            <Input label="Diet (comma-separated)" value={f.diet} onChange={(v) => set('diet', v)} />
            <Input label="Tags (comma-separated)" value={f.tags} onChange={(v) => set('tags', v)} />
          </Row>

          <div>
            <div className="flex items-center justify-between">
              <Label>Variations</Label>
              <button type="button" onClick={addVariant} className="text-sm font-semibold text-brand-600">+ Add variation</button>
            </div>
            <div className="space-y-2 mt-1">
              {f.variants.map((v, i) => (
                <div key={i} className="grid grid-cols-12 gap-x-3 gap-y-2.5 items-end bg-sand-50 ring-1 ring-ink-100 rounded-xl p-3">
                  <Mini className="col-span-6 sm:col-span-4" label="SKU *" value={v.sku} onChange={(x) => setVariant(i, 'sku', x)} />
                  <Mini className="col-span-6 sm:col-span-4" label="Size / Weight *" value={v.size} onChange={(x) => setVariant(i, 'size', x)} />
                  <Mini className="col-span-4 sm:col-span-3" label="Stock" type="number" value={v.stock} onChange={(x) => setVariant(i, 'stock', x)} />
                  <button type="button" onClick={() => delVariant(i)} title="Remove variation" className="col-span-2 sm:col-span-1 p-2 text-red-500 hover:bg-red-50 rounded-lg justify-self-center"><Trash2 size={15} /></button>
                  <Mini className="col-span-4" label="Selling price *" type="number" value={v.price} onChange={(x) => setVariant(i, 'price', x)} />
                  <Mini className="col-span-4" label="MRP" type="number" value={v.mrp} onChange={(x) => setVariant(i, 'mrp', x)} />
                  <Mini className="col-span-4" label="Your cost price * 🔒" type="number" value={v.costPrice} onChange={(x) => setVariant(i, 'costPrice', x)} admin />
                  <Mini className="col-span-6 sm:col-span-4" label="Shipping weight (g) 🔒" type="number" value={v.weight} onChange={(x) => setVariant(i, 'weight', x)} admin
                    placeholder={parseWeight(v.size) ? `${parseWeight(v.size)} (from size)` : '500 (assumed)'} />
                  <div className="col-span-12">
                    <ImageList small label={`Photos of ${v.size || 'this size'}`} hint="Optional. Customers see these when they pick this size."
                      value={v.images} onChange={(x) => setVariant(i, 'images', x)} />
                  </div>
                  {Number(v.price) > 0 && hasCost(v) && rates && (
                    <p className={`col-span-12 sm:col-span-8 self-center text-[11px] font-semibold leading-snug ${unitProfit(v, soloCourier(v, rates)) < 0 ? 'text-red-600' : 'text-green-700'}`}>
                      {unitProfit(v, soloCourier(v, rates)) < 0 ? 'Loss' : 'Profit'} if sent alone: {inr(unitProfit(v, soloCourier(v, rates)))} ({marginPct(v, soloCourier(v, rates))}%)
                      <span className="block font-normal text-ink-500">{fmtKg(weightOf(v))} parcel → courier {inr(soloCourier(v, rates))} (charged once per order)</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3">
            <p className="text-sm font-bold text-sky-900 flex items-center gap-1.5"><Lock size={14} /> Admin only: never shown to customers</p>
            {f.costDummy && <p className="mt-1 text-xs font-semibold text-amber-700">These cost numbers are samples. Replace them with your real figures and save.</p>}
            <p className="mt-2 text-xs text-sky-900/80 leading-relaxed flex gap-1.5"><Truck size={14} className="shrink-0 mt-0.5" />
              <span>Cost price and shipping weight are never shown to customers. The courier charges <b>once per order</b>, by the parcel’s total weight, using the rate card in Profit &amp; loss → Courier charges. Leave the weight empty to use the weight in the size name.</span></p>
          </div>

          {Object.entries(fe.errors).filter(([k, m]) => m && (k === 'category' || k === 'variants' || /^v\d/.test(k))).map(([k, m]) => (
            <p key={k} data-field={k} role="alert" className="text-sm font-semibold text-red-600 bg-red-50 rounded-lg px-3 py-2">{m}</p>
          ))}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2 pt-2">
            <button disabled={saving} className="btn-primary disabled:opacity-60">{saving ? 'Saving…' : 'Save product'}</button>
            <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}

const inputCls = 'w-full mt-1 border border-ink-200 rounded-xl px-3 py-2.5 outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100 bg-white'
// Inline price editor for the product list. Sends only price and MRP per pack size.
function QuickPrice({ p, onSave, saving, saved }) {
  const variants = p.variants || []
  const start = () => variants.map((v) => ({ price: String(v.price ?? ''), mrp: String(v.mrp ?? '') }))
  const [vals, setVals] = useState(start)
  const [err, setErr] = useState('')
  const set = (i, k, val) => { setErr(''); setVals((a) => a.map((x, j) => (j === i ? { ...x, [k]: val } : x))) }
  const dirty = vals.some((x, i) => Number(x.price) !== Number(variants[i].price) || Number(x.mrp) !== Number(variants[i].mrp))
  const bad = vals.some((x) => !(Number(x.price) > 0) || !(Number(x.mrp) > 0) || Number(x.price) > Number(x.mrp))
  const submit = async () => {
    if (!dirty || bad || saving) return
    try {
      await onSave(variants.map(({ costPrice, weight, detectedWeight, ...v }, i) => ({ ...v, price: Math.round(Number(vals[i].price)), mrp: Math.round(Number(vals[i].mrp)) })))
    } catch (e) {
      setErr(String(e?.message || 'Could not save. Try again.'))
    }
  }
  const onKey = (e) => { if (e.key === 'Enter') { e.preventDefault(); submit() } if (e.key === 'Escape') setVals(start()) }
  const box = 'w-[76px] rounded-lg border px-2 py-1.5 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-300'
  if (!variants.length) return <span className="text-ink-500">No pack sizes</span>
  return (
    <div className="space-y-1.5">
      {variants.map((v, i) => {
        const price = Number(vals[i].price)
        const loss = hasCost(v) && price > 0 && price * 0.8 < Number(v.costPrice)
        const over = Number(vals[i].price) > Number(vals[i].mrp)
        return (
          <div key={v.sku || i} className="flex items-center gap-1.5">
            <span className="w-[72px] shrink-0 text-xs text-ink-500 truncate" title={v.size}>{v.size || 'Pack'}</span>
            <span className="text-xs text-ink-400">₹</span>
            <input type="number" min="1" step="1" inputMode="numeric" value={vals[i].price} onChange={(e) => set(i, 'price', e.target.value)} onKeyDown={onKey}
              aria-label={'Price for ' + (v.size || 'pack')} title="Selling price" className={cx(box, over ? 'border-red-400' : 'border-ink-200', 'font-semibold')} />
            <span className="text-xs text-ink-400">MRP</span>
            <input type="number" min="1" step="1" inputMode="numeric" value={vals[i].mrp} onChange={(e) => set(i, 'mrp', e.target.value)} onKeyDown={onKey}
              aria-label={'MRP for ' + (v.size || 'pack')} title="MRP" className={cx(box, 'border-ink-200 text-ink-500')} />
            {loss && <span className="text-[10px] font-bold text-red-600" title={'Below your cost of ' + inr(v.costPrice) + ' after a 20% discount'}>loss at 20% off</span>}
          </div>
        )
      })}
      <div className="flex items-center gap-2 min-h-[24px]">
        {dirty && (
          <>
            <button type="button" onClick={submit} disabled={bad || saving}
              className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-50">
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} Save
            </button>
            <button type="button" onClick={() => setVals(start())} className="text-xs text-ink-500 underline">Undo</button>
          </>
        )}
        {!dirty && saved && <span className="text-xs font-semibold text-green-600 inline-flex items-center gap-1"><Check size={12} /> Saved</span>}
        {bad && <span className="text-xs text-red-600">Price must be above 0 and not more than MRP</span>}
        {err && <span className="text-xs text-red-600">{err}</span>}
      </div>
    </div>
  )
}

const Th = ({ children }) => <th className="px-4 py-3 font-semibold whitespace-nowrap">{children}</th>
const Td = ({ children, className = '' }) => <td className={'px-4 py-3 whitespace-nowrap ' + className}>{children}</td>
const Row = ({ children }) => <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">{children}</div>
const Label = ({ children }) => <span className="font-bold text-sm">{children}</span>

function Input({ label, value, onChange, required, type = 'text', name, error }) {
  return (
    <label className="block" data-field={name}>
      <Label>{label}{required && <span className="text-red-500 ml-0.5">*</span>}</Label>
      <input type={type} value={value ?? ''} required={required} aria-invalid={error ? true : undefined} onChange={(e) => onChange(e.target.value)} className={`${inputCls} ${error ? '!border-red-400 ring-2 ring-red-100' : ''}`} />
      {error && <span role="alert" className="block mt-1 text-xs font-semibold text-red-600">{error}</span>}
    </label>
  )
}
function Select({ label, value, onChange, options }) {
  return (
    <label className="block">
      <Label>{label}</Label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        {options.map((o) => <option key={o} value={o} className="capitalize">{o}</option>)}
      </select>
    </label>
  )
}
const cleanImages = (list) => [...new Set((Array.isArray(list) ? list : []).map((s) => String(s || '').trim()).filter(Boolean))]

// Photos for a product or one size: upload from the device (saved on our server)
// or paste a link. Shows thumbnails; × removes; the first one is the main photo.
function ImageList({ label, hint, value, onChange, small }) {
  const list = cleanImages(value)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const add = (urls) => onChange(cleanImages([...list, ...urls]))
  const onFiles = async (e) => {
    const files = [...(e.target.files || [])]; e.target.value = ''
    if (!files.length) return
    setBusy(true); setErr('')
    try {
      const urls = []
      for (const file of files) {
        const image = await compressImage(file)
        urls.push((await api.post('/admin/blog/images', { image })).url)
      }
      add(urls)
    } catch (x) { setErr(x.message || 'Upload failed. Please try again.') } finally { setBusy(false) }
  }
  const onLink = () => {
    const url = (prompt('Paste the photo link (https://…)') || '').trim()
    if (!url) return
    if (!/^https?:\/\//i.test(url)) { setErr('The link should start with https://'); return }
    setErr(''); add([url])
  }
  const size = small ? 'w-14 h-14' : 'w-20 h-20'
  return (
    <div>
      <span className={small ? 'text-[11px] font-semibold text-ink-500' : 'font-bold text-sm'}>{label}</span>
      {hint && <span className="block text-[11px] text-ink-500">{hint}</span>}
      <div className="mt-1.5 flex flex-wrap gap-2 items-center">
        {list.map((src, i) => (
          <span key={src} className={`relative ${size} rounded-lg overflow-hidden ring-1 ring-ink-200 bg-white`}>
            <img src={src} alt="" className="w-full h-full object-cover" />
            {i === 0 && list.length > 1 && <span className="absolute left-0 bottom-0 bg-ink-900/70 text-white text-[9px] font-bold px-1">Main</span>}
            <button type="button" onClick={() => onChange(list.filter((x) => x !== src))} aria-label="Remove photo"
              className="absolute top-0.5 right-0.5 w-5 h-5 grid place-items-center rounded-full bg-white/90 text-red-600 shadow"><X size={12} /></button>
          </span>
        ))}
        <label className={`${size} grid place-items-center rounded-lg border-2 border-dashed border-ink-200 text-ink-500 hover:border-brand-400 hover:text-brand-600 cursor-pointer`} title="Upload photos">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={onFiles} disabled={busy} />
        </label>
        <button type="button" onClick={onLink} className={`${size} grid place-items-center rounded-lg border-2 border-dashed border-ink-200 text-ink-500 hover:border-brand-400 hover:text-brand-600`} title="Add a photo link">
          <Link2 size={18} />
        </button>
      </div>
      {err && <p role="alert" className="mt-1 text-xs font-semibold text-red-600">{err}</p>}
    </div>
  )
}

function Mini({ label, value, onChange, type = 'text', className = '', admin, placeholder }) {
  return (
    <label className={'block ' + className}>
      <span className={`text-[11px] font-semibold ${admin ? 'text-sky-800' : 'text-ink-500'}`}>{label}</span>
      <input type={type} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={`w-full mt-0.5 border rounded-lg px-2.5 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100 ${admin ? 'border-sky-200 bg-sky-50' : 'border-ink-200 bg-white'}`} />
    </label>
  )
}

// Lowest margin across a product's sizes, if one unit is sent on its own
function MarginCell({ p, rates }) {
  const vs = (p.variants || []).filter((v) => Number(v.price) > 0 && hasCost(v))
  if (!vs.length) return <span className="text-xs font-semibold text-ink-500">No cost yet</span>
  const m = Math.min(...vs.map((v) => marginPct(v, soloCourier(v, rates))))
  return (
    <span className="inline-flex items-center gap-1.5">
      <b className={m < 0 ? 'text-red-600' : m < 10 ? 'text-amber-600' : 'text-green-700'}>{m}%</b>
      {p.costDummy && <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700 bg-amber-100 rounded px-1.5 py-0.5">sample</span>}
    </span>
  )
}

// "Export inventory" dropdown: in-stock products as CSV or PDF
function ExportMenu({ products }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(null)
  const count = useMemo(() => inStockRows(products).length, [products])
  const run = async (kind) => {
    setOpen(false)
    setBusy(kind)
    try {
      if (kind === 'pdf') await exportInventoryPDF(products)
      else exportInventoryCSV(products)
    } catch (e) {
      console.error(e)
      alert('Could not export the inventory. Please try again.')
    } finally {
      setBusy(null)
    }
  }
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        disabled={!count || !!busy}
        title={count ? `${count} products in stock` : 'No products in stock'}
        className="inline-flex items-center gap-2 rounded-full border border-ink-100 bg-white px-4 py-2 text-sm font-semibold hover:bg-ink-50 disabled:opacity-50"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
        {busy ? `Exporting ${busy.toUpperCase()}…` : 'Export inventory'}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-ink-100 bg-white p-1 shadow-lg">
            <p className="px-3 py-2 text-xs text-ink-500">{count} in-stock products · image, name, quantity</p>
            <button onClick={() => run('pdf')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-ink-50">
              <FileText size={16} className="text-red-500" /> Download PDF
            </button>
            <button onClick={() => run('csv')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-ink-50">
              <FileSpreadsheet size={16} className="text-green-600" /> Download CSV
            </button>
          </div>
        </>
      )}
    </div>
  )
}
