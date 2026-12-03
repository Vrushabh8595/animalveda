import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, BadgeCheck, ExternalLink, FileLock2, MapPin, UserRound, X, ZoomIn } from 'lucide-react'

// Licences & registrations of Gulhane Medical Stores, the licensed medical store behind AnimalVeda.
// Document previews (served from the API image store) are redacted (photo, signatures, QR codes, phone
// numbers, e-sign codes) and watermarked so they can be shown but not reused.
const BUSINESS = {
  brand: 'AnimalVeda by Gulhane Medical',
  legal: 'Gulhane Medical Stores',
  proprietor: 'Aditya Atul Gulhane',
  pharmacist: 'Aditya Atul Gulhane, D.Pharm (Registered Pharmacist No. RP-285006)',
  address: 'Shop No. 1 (Ground Floor), Property No. 35, Ward No. 9, Plot No. 826, Sheet No. 6, Main Road, Nerparsopant, Tal. Ner, Dist. Yavatmal, Maharashtra 445102',
}

const DRUG_LICENCES = [
  ['Form 20', 'MH-YEO-460179', 'Retail sale of drugs other than Schedules C, C(1) and X', 'https://pawstore-awtw.onrender.com/api/blog/images/6b11a8a194b7d577d5c83d94'],
  ['Form 21', 'MH-YEO-460180', 'Retail sale of Schedule C and C(1) drugs (excluding Schedule X)', 'https://pawstore-awtw.onrender.com/api/blog/images/6b11a8a094b7d577d5c83d91'],
  ['Form 20B', 'MH-YEO-460181', 'Wholesale of drugs other than Schedules C, C(1) and X', 'https://pawstore-awtw.onrender.com/api/blog/images/6b11a8a294b7d577d5c83d97'],
  ['Form 21B', 'MH-YEO-460182', 'Wholesale of Schedule C and C(1) drugs (excluding Schedule X)', 'https://pawstore-awtw.onrender.com/api/blog/images/6b11a89e94b7d577d5c83d8e'],
]

// Hover (mouse) or tap opens the preview in a popup on this page. We never link
// to the image file itself, so it doesn't open as a bare URL in a new tab.
function Doc({ title, sub, src, onOpen }) {
  const timer = useRef(null)
  const canHover = () => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
  const open = () => onOpen({ title, sub, src })
  return (
    <button type="button" onClick={open}
      onMouseEnter={() => { if (canHover()) timer.current = setTimeout(open, 450) }}
      onMouseLeave={() => clearTimeout(timer.current)}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`View ${title} preview`}
      className="group text-left block w-full rounded-2xl bg-white ring-1 ring-ink-100 overflow-hidden hover:ring-brand-300 hover:shadow-md transition">
      <div className="relative aspect-[3/4] bg-ink-50 overflow-hidden">
        <img src={src} alt={`${title} (redacted preview)`} loading="lazy" draggable="false"
          className="w-full h-full object-cover object-top select-none pointer-events-none group-hover:scale-[1.02] transition" />
        <span className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-white/90 shadow grid place-items-center text-ink-700"><ZoomIn size={16} /></span>
      </div>
      <div className="p-3">
        <p className="font-bold text-ink-900 text-sm">{title}</p>
        <p className="text-xs text-ink-500 mt-0.5">{sub}</p>
      </div>
    </button>
  )
}

function Lightbox({ doc, onClose }) {
  useEffect(() => {
    if (!doc) return
    const key = (e) => e.key === 'Escape' && onClose()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = prev }
  }, [doc, onClose])
  if (!doc) return null
  return (
    <div role="dialog" aria-modal="true" aria-label={`${doc.title} preview`} onClick={onClose} onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-[100] bg-ink-900/80 backdrop-blur-sm grid place-items-center p-3 sm:p-6">
      <div onClick={(e) => e.stopPropagation()} className="relative bg-white rounded-2xl shadow-2xl max-w-[min(92vw,720px)] w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-ink-100">
          <div className="min-w-0 flex-1"><p className="font-bold text-ink-900 truncate">{doc.title}</p><p className="text-xs text-ink-500">{doc.sub} · redacted preview, for display only</p></div>
          <button type="button" onClick={onClose} autoFocus aria-label="Close preview" className="w-9 h-9 rounded-full bg-ink-50 hover:bg-ink-100 grid place-items-center shrink-0"><X size={18} /></button>
        </div>
        <div className="overflow-auto bg-ink-50">
          <img src={doc.src} alt={`${doc.title} (redacted preview)`} draggable="false" className="w-full h-auto select-none pointer-events-none" />
        </div>
      </div>
    </div>
  )
}

export default function Licences() {
  const [doc, setDoc] = useState(null)
  return (
    <div className="container-x py-10 sm:py-14 max-w-4xl">
      <nav aria-label="Breadcrumb" className="text-xs text-ink-500 mb-3"><Link to="/" className="hover:text-brand-600">Home</Link> <span aria-hidden="true">›</span> <span className="text-ink-700 font-semibold">Licences &amp; Registrations</span></nav>
      <h1 className="text-3xl sm:text-4xl">Licences &amp; Registrations</h1>
      <p className="text-ink-700 leading-relaxed mt-4 text-[1.05rem]">
        <strong>{BUSINESS.brand}</strong> is the online store of <strong>{BUSINESS.legal}</strong>, a medical store in Ner, Yavatmal (Maharashtra)
        licensed by the Food &amp; Drugs Administration, Maharashtra. Orders placed on animalveda.com are supplied by {BUSINESS.legal} under the licences below.
      </p>

      <section className="mt-8 grid sm:grid-cols-2 gap-3">
        {[[ShieldCheck, 'Legal business name', `${BUSINESS.legal} (Proprietor: ${BUSINESS.proprietor})`], [UserRound, 'Registered pharmacist in charge', BUSINESS.pharmacist], [MapPin, 'Licensed premises', BUSINESS.address], [BadgeCheck, 'Issued by', 'Licensing Authority & Assistant Commissioner, Food & Drugs Administration, Yavatmal, Maharashtra']].map(([Icon, h, t]) => (
          <div key={h} className="flex gap-3 rounded-2xl bg-ink-50 p-4">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand-500/10 text-brand-600 shrink-0"><Icon size={18} /></span>
            <div><p className="text-xs font-bold uppercase tracking-wide text-ink-500">{h}</p><p className="text-sm text-ink-800 mt-1 leading-relaxed">{t}</p></div>
          </div>
        ))}
      </section>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl text-ink-900">Drug licences (Drugs and Cosmetics Act, 1940)</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-ink-100">
          <table className="w-full text-sm">
            <thead className="bg-ink-50 text-ink-600 text-left">
              <tr><th className="p-3 font-bold">Licence</th><th className="p-3 font-bold">Licence no.</th><th className="p-3 font-bold">Covers</th></tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {DRUG_LICENCES.map(([f, no, covers]) => (
                <tr key={no}><td className="p-3 font-semibold text-ink-900 whitespace-nowrap">{f}</td><td className="p-3 font-mono text-ink-900 whitespace-nowrap">{no}</td><td className="p-3 text-ink-700">{covers}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-ink-600 mt-3">Issued 28 Jan 2022 · in force until 27 Jan 2027 (renewable) · FDA Maharashtra file no. 211572.</p>
      </section>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl text-ink-900">Food (FSSAI) registration</h2>
        <div className="mt-4 rounded-2xl ring-1 ring-ink-100 p-4 text-sm text-ink-700 leading-relaxed">
          <p><span className="font-bold text-ink-900">Registration no.:</span> <span className="font-mono text-ink-900">21522253000108</span></p>
          <p className="mt-1">Registered under the Food Safety and Standards Act, 2006 as a retailer · valid 27 Jan 2022 to 26 Jan 2027.</p>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl text-ink-900">How we handle medicines</h2>
        <ul className="list-disc pl-5 space-y-1.5 marker:text-brand-500 mt-3 text-ink-700 leading-relaxed">
          <li>Prescription medicines (Schedule H and H1) are supplied only against a valid prescription from a registered veterinarian, checked by our registered pharmacist before dispatch.</li>
          <li>We do not sell Schedule X, narcotic or psychotropic drugs.</li>
          <li>Every medicine is bought from licensed manufacturers and distributors, with a bill for each purchase.</li>
          <li>Orders are packed and dispatched from our licensed premises in Ner, Yavatmal.</li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl text-ink-900">Verify our licences</h2>
        <p className="mt-3 text-ink-700 leading-relaxed">You can check these numbers yourself on the official government portals:</p>
        <ul className="mt-3 space-y-2 text-sm">
          <li><a href="https://fdamfg.maharashtra.gov.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline">FDA Maharashtra licence verification <ExternalLink size={14} /></a> <span className="text-ink-500">(search by licence number)</span></li>
          <li><a href="https://foscos.fssai.gov.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline">FSSAI FoSCoS licence / registration search <ExternalLink size={14} /></a> <span className="text-ink-500">(search by registration number)</span></li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-xl sm:text-2xl text-ink-900">Document previews</h2>
        <p className="mt-3 text-sm text-ink-600 leading-relaxed flex gap-2">
          <FileLock2 size={18} className="text-brand-600 shrink-0 mt-0.5" />
          <span>For safety, personal photos, signatures, QR codes, phone numbers and e-sign codes are hidden, and every page is watermarked “For display only”. These previews are not valid copies of the licences and may not be used for any other purpose. Government authorities and business partners can request certified copies at <a href="mailto:care@animalveda.com" className="text-brand-600 font-semibold">care@animalveda.com</a>.</span>
        </p>
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {DRUG_LICENCES.map(([f, no, , src]) => <Doc key={no} title={`Drug licence ${f}`} sub={no} src={src} onOpen={setDoc} />)}
          <Doc onOpen={setDoc} title="FSSAI registration" sub="21522253000108" src="https://pawstore-awtw.onrender.com/api/blog/images/6b11a89d94b7d577d5c83d8b" />
        </div>
      </section>

      <Link to="/" className="inline-block mt-10 text-brand-600 font-semibold">← Back to home</Link>
      <Lightbox doc={doc} onClose={() => setDoc(null)} />
    </div>
  )
}
