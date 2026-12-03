// AI summary + FAQs for blog posts. Shared by the React page (BlogPost.jsx) and the
// server-rendered HTML for crawlers (api/blog-page.js), so keep it plain JS:
// no JSX and no "@/" imports.
//
// Authors can write their own key takeaways and FAQs in the editor. If they don't,
// we build them from the article itself:
//   - takeaways: each "## Heading" plus the first sentence under it
//   - FAQs: every heading written as a question ("## How often should I deworm?")
//     with the paragraph under it as the answer

const strip = (s = '') => String(s)
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')        // images
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')      // links → text
  .replace(/[*_`>#]+/g, '')                    // emphasis, code, quotes, heading marks
  .replace(/\s+/g, ' ').trim()
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s)
const firstSentence = (s) => (s.match(/^.+?[.!?](\s|$)/) || [s])[0].trim()

// [{ heading, level, body }] for every ## / ### section
function sections(md = '') {
  const out = []
  let cur = null
  for (const line of String(md).split('\n')) {
    const h = /^(#{2,3})\s+(.+)$/.exec(line.trim())
    if (h) { cur = { heading: strip(h[2]).replace(/^\d+[.)]\s+/, ''), level: h[1].length, body: [] }; out.push(cur); continue }
    if (cur) cur.body.push(line)
  }
  // body = first paragraph of plain text (skip lists/images until a paragraph appears)
  return out.map((s) => {
    const paras = s.body.join('\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    const para = paras.find((p) => !/^(!\[|[-*+] |\d+\. )/.test(p)) || ''
    const list = paras.find((p) => /^([-*+] |\d+\. )/.test(p))
    const items = list ? list.split('\n').map((l) => strip(l.replace(/^([-*+]|\d+\.)\s+/, ''))).filter(Boolean) : []
    return { heading: s.heading, level: s.level, text: strip(para), items }
  })
}

/** { answer, points[], auto } — answer is the 1–2 sentence quick answer */
export function aiSummary(post = {}) {
  const answer = strip(post.excerpt || post.metaDescription || '')
  const own = (post.keyPoints || []).map(strip).filter(Boolean)
  if (own.length) return { answer, points: own.slice(0, 6), auto: false }
  const points = sections(post.content)
    .filter((s) => s.level === 2 && s.heading && !/^(faq|frequently asked|conclusion|final thoughts|summary)/i.test(s.heading))
    .map((s) => {
      const detail = s.text ? firstSentence(s.text) : s.items.slice(0, 3).join(', ')
      return clip(detail ? `${s.heading.replace(/[:?]$/, '')}: ${detail}` : s.heading, 200)
    })
    .slice(0, 5)
  return { answer, points, auto: true }
}

/** [{ q, a }] — author's FAQs, else question-style headings from the article */
export function faqsOf(post = {}) {
  const own = (post.faqs || []).map((f) => ({ q: strip(f.q), a: strip(f.a) })).filter((f) => f.q && f.a)
  if (own.length) return own.slice(0, 8)
  return sections(post.content)
    .filter((s) => s.heading.endsWith('?') && (s.text || s.items.length))
    .map((s) => ({ q: s.heading, a: clip(s.text || s.items.join('; '), 600) }))
    .slice(0, 8)
}

export const faqLd = (faqs, url) => faqs.length ? {
  '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${url}#faq`,
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
} : null

export const PUBLISHER = 'AnimalVeda by Gulhane Medical'
