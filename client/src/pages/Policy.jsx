import { Link } from 'react-router-dom'

// Store policies. Plain data so they are easy to update; rendered below.
// Lines starting with "- " become bullet points.
const UPDATED = '30 December 2026'
const EMAIL = 'care@animalveda.com'
const PHONES = '+91 7620377278'

const content = {
  'privacy-policy': {
    title: 'Privacy Policy',
    intro: `This policy explains what personal data AnimalVeda (“we”, “us”), the online store of Gulhane Medical Stores, Ner, Yavatmal, Maharashtra 445102, collects when you use animalveda.com and our services, why we collect it, who we share it with and the choices you have. We are the Data Fiduciary for this data under India’s Digital Personal Data Protection Act, 2023 (DPDP Act), and we also follow the Information Technology Act, 2000 and its rules. Please read it before you share your details with us.`,
    sections: [
      ['1. What we collect', [
        'We only collect what we need to run the store and deliver your orders:',
        '- Account details: your name, email address and mobile number. If you sign in with Google, we receive your name, email and profile photo from Google through our sign-in provider (Clerk).',
        '- Profile details you choose to add: a profile photo and your pet’s name (used to personalise our pet-care emails). You can change or remove them at any time from My profile.',
        '- Delivery addresses: the addresses you save or enter at checkout (receiver’s name, phone, house or flat, street, landmark, city, state and PIN code).',
        '- Orders and payments: what you order, prices, delivery charges, order status and, for UPI payments, the 12-digit UPI reference (UTR) and any payment screenshot you share. Payments are made in your own UPI app. We never see or store your card details, UPI PIN or bank passwords.',
        '- Product requests: photos of medicine labels or prescriptions and the details you send when you ask us to source a product, with your name, phone and address.',
        '- Reviews: ratings and reviews you write, shown with your first name.',
        '- Messages and calls: what you tell us when you call, WhatsApp or email us.',
        '- Location: see section 2 below.',
        '- Device and usage data: your IP address, browser and device type, pages you visit, the website that sent you, your language choice and a random visitor ID kept in your browser.',
        '- Blog authors: if you write for our blog, we keep your name, email and login details to manage your author account. Articles are published under the AnimalVeda name, and your details are not shown on the website.',
      ]],
      ['2. Your location', [
        'We use location only to deliver your orders and work out delivery charges. We never track your location in the background.',
        '- Your PIN code, city and state: used to check delivery, calculate the delivery charge for your region and send your order.',
        '- Your current location (GPS), only if you tap “Use my current location”: your browser first asks your permission. The location is read once and sent to OpenStreetMap (Nominatim) or BigDataCloud to look up your address, which we fill in for you to check.',
        '- At checkout and in your address book we keep only the address you confirm, not the GPS point.',
        '- In a product request, if you use your current location, we also keep the map pin (latitude and longitude) with the request so our team can find the delivery address. Only our admin team can see it. You can remove the pin before sending.',
        '- Approximate location from your IP address may be seen in our security records (for example, to spot fraud). We do not use it to track you.',
        'You can say no to the location permission, or turn it off in your browser or phone settings at any time, and type your address instead. Everything on the website still works.',
      ]],
      ['3. Why we use it', [
        '- To create and secure your account, and keep you signed in.',
        '- To process, pack, deliver, track and support your orders, including calls or messages from us or the courier about delivery.',
        '- To calculate delivery charges and delivery times for your PIN code.',
        '- To verify payments and prevent fraud and misuse (for example, blocking accounts or IP addresses that abuse cash on delivery). After you place an order, our team checks your UPI reference (UTR) against the payment received, usually within 24 hours. If a payment cannot be verified, we tell you why by notification and email. We use your UTR and payment details only to verify the payment and, if needed, to refund it to the same UPI account.',
        '- To source products you request and call you back with a price.',
        '- To check prescriptions for medicines that need one, as the drug laws require.',
        '- To send order updates by email and in-app notifications, and, unless you opt out, a pet-care email up to twice a month. You can stop marketing emails at any time with the unsubscribe link or from My profile.',
        '- To show the website in the language you choose.',
        '- To improve the website, fix problems and understand which pages are useful.',
        '- To meet legal, tax, accounting and drug-licence record duties.',
      ]],
      ['4. Your consent', [
        '- When you create an account, place an order, send a product request or contact us, you agree to us using your data as described here for that purpose.',
        '- Location and camera or photo access are asked for separately by your browser or phone, and only when you choose to use them.',
        '- You can withdraw your consent at any time by emailing us (see section 10). This does not affect what was done before, and we may not be able to deliver an order without your name, phone and address.',
      ]],
      ['5. Who we share it with', [
        'We never sell your personal data. We share only what each partner needs:',
        '- Courier and logistics partners (for example Shiprocket, NimbusPost, DTDC, Delhivery and India Post): your name, phone number and delivery address, to deliver and track your order.',
        '- Suppliers and distributors: when we source or order a product for you, we may share the product details and your delivery city, state and PIN code. We do not share your name, phone number or street address with suppliers.',
        '- Service providers that run the website for us: Vercel (website hosting), Render (application servers), MongoDB Atlas (database, hosted in Mumbai, India), Clerk (sign-in), Google (Analytics, Tag Manager and Translate) and our email delivery providers (Google Gmail and Brevo). They may process data only to provide their service to us.',
        '- Address lookup services: India Post’s PIN code directory, OpenStreetMap and BigDataCloud, which receive a PIN code or location to return a city and address.',
        '- WhatsApp (Meta): only if you choose to message us on WhatsApp.',
        '- Government, courts or law-enforcement authorities when required by law, for example drug, tax or consumer-protection authorities.',
      ]],
      ['6. Cookies, local storage and analytics', [
        '- Essential: a secure login cookie and your browser’s local storage keep you signed in and remember your cart, wishlist and settings.',
        '- Language: if you choose a language, a cookie named “googtrans” remembers it, and the page text is sent to Google Translate to show it in that language.',
        '- Analytics: we use our own first-party visit counts and Google Analytics (loaded through Google Tag Manager), which sets cookies such as “_ga” to count visits and see how the website is used. You can block it with your browser settings or the Google Analytics opt-out add-on (tools.google.com/dlpage/gaoptout).',
        '- We do not use advertising cookies today. If we add advertising tags (for example Google Ads or Meta), we will update this policy first, and you can control ad personalisation at adssettings.google.com and in your social media settings.',
        '- You can clear cookies and local storage in your browser at any time. Some features, like staying signed in, will then stop working.',
      ]],
      ['7. Where your data is kept and for how long', [
        '- Our database is in Mumbai, India. Some service providers (for example Vercel, Render, Clerk and Google) may process data on servers outside India, as the DPDP Act allows, with security safeguards.',
        '- Account and profile data: until you ask us to delete your account.',
        '- Orders, invoices, payment references and prescription records: for up to 8 years, as Indian tax, accounting and drug laws require.',
        '- Product request photos and map pins: until the request is closed, and then for up to 12 months.',
        '- IP addresses and page-view analytics: up to 120 days, except IP addresses kept with orders and requests for fraud prevention. In-app notifications: 90 days.',
      ]],
      ['8. How we protect it', [
        '- All traffic to the website and our servers is encrypted with HTTPS (TLS).',
        '- Our database encrypts stored data (AES-256 encryption at rest) and accepts only encrypted connections.',
        '- Passwords are stored only as secure one-way hashes (bcrypt), never in plain text.',
        '- Admin and author areas need a separate login with two-step verification, and only our team can see customer details.',
        '- We limit repeated or automated requests to block abuse.',
        'No system is 100% secure. If a breach affects your data, we will inform you and the Data Protection Board of India as the law requires.',
      ]],
      ['9. Your rights and choices', [
        'Under the DPDP Act you can:',
        '- See and update your name, phone, email, photo, pet’s name and addresses at any time in My profile.',
        '- Ask for a summary of the personal data we hold about you and who we shared it with.',
        '- Ask us to correct, complete or update your data.',
        '- Ask us to delete your data or your account. We may keep order records that the law requires us to keep.',
        '- Withdraw your consent, for example to marketing emails or location use, at any time.',
        '- Nominate a person to use these rights for you in case of death or incapacity.',
        '- Complain to our Grievance Officer, and then to the Data Protection Board of India.',
        `To use any of these rights, email ${EMAIL} or call ${PHONES}. We reply within 30 days.`,
      ]],
      ['10. Grievance Officer', [
        'If you have a question or complaint about how we handle your data, contact our Grievance Officer:',
        `- Name: Vrushabh Gulhane, Grievance Officer, AnimalVeda`,
        `- Email: ${EMAIL}`,
        `- Phone: ${PHONES} (all 7 days)`,
        '- Address: Gulhane Medical Stores, Main Road, Nerparsopant, Tal. Ner, Dist. Yavatmal, Maharashtra 445102',
        'We acknowledge complaints within 24 hours and resolve them within 15 days. If you are not satisfied, you may contact the Data Protection Board of India.',
      ]],
      ['11. Children', [
        'Our store is meant for adults. If you are under 18, please use it with a parent or guardian, who must agree to this policy for you. We do not knowingly collect data from children without such consent, and we do not track or target ads at children.',
      ]],
      ['12. Changes to this policy', [
        'We may update this policy when our services or the law change. The date at the top shows the latest version. Important changes will be shown on the website before they apply.',
      ]],
    ],
  },
  'terms-and-conditions': {
    title: 'Terms & Conditions',
    intro: 'These terms apply when you browse animalveda.com, create an account or buy from AnimalVeda. Please read them with our Privacy, Shipping and Refund policies.',
    sections: [
      ['1. Who we are', ['AnimalVeda sells veterinary medicines, food, treats and care products for pets and farm animals across India, and helps customers source products that are not listed on the website.']],
      ['2. Your account', [
        '- Give correct details and keep your password private. You are responsible for activity on your account.',
        '- We may suspend or block accounts that give false details, misuse cash on delivery, abuse offers or harm other users.',
      ]],
      ['3. Medicines and prescriptions', [
        '- Prescription veterinary medicines are supplied only against a valid prescription from a registered veterinarian. We may ask you to share it before we dispatch, and we may cancel the order if it is not provided.',
        '- Product information on the website is general guidance, not veterinary advice. Always follow your veterinarian’s advice and the product label for doses.',
        '- Medicines are for animal use only.',
      ]],
      ['4. Prices, orders and payment', [
        '- Prices are in Indian rupees and include applicable taxes. Delivery and cash-on-delivery fees are shown at checkout before you pay.',
        '- After you place an order you get a notification and email right away. Confirmation takes up to 24 hours: our team checks your order and your UPI payment reference (UTR). Once everything is confirmed we start your order and deliver it to your doorstep as soon as possible. If a payment is rejected, we show the reason on your order page.',
        '- An order is confirmed when we accept it and, for UPI payments, verify your payment. We may cancel an order if a product is out of stock, a price is shown wrongly or a payment cannot be verified, and we refund any amount paid in full.',
        '- You can pay by UPI or cash on delivery (where available).',
      ]],
      ['5. Delivery, returns and refunds', ['Delivery is covered by our Shipping Policy, and returns and refunds by our Refund Policy.']],
      ['6. Reviews, requests and blog content', [
        '- Reviews and photos you send must be honest, your own and lawful. We may moderate or remove content.',
        '- Blog articles are for general information only and are not a substitute for professional veterinary advice.',
      ]],
      ['7. Intellectual property', [
        '- The AnimalVeda name, logo, website design, text and our own photos belong to AnimalVeda and may not be copied without permission.',
        '- Product names, brand logos and product images belong to their respective manufacturers and are used only to identify the products we sell.',
        `- If you believe any content on the website infringes your copyright or trademark, email ${EMAIL} with details and we will review and remove it promptly.`,
      ]],
      ['8. Limitation of liability', ['To the extent allowed by law, our total liability for any order is limited to the amount you paid for that order. We are not liable for indirect losses, or for delays caused by events outside our control.']],
      ['9. Governing law', ['These terms are governed by the laws of India. Courts at the place of AnimalVeda’s registered office in India have jurisdiction over any dispute.']],
      ['10. Contact', [`Email ${EMAIL} or call ${PHONES}. We are open all 7 days.`]],
    ],
  },
  'refund-policy': {
    title: 'Refund & Return Policy',
    intro: 'We want you and your animal to be happy with every order. Here is how returns, replacements and refunds work.',
    sections: [
      ['1. Damaged, wrong or expired items', [
        '- Tell us within 48 hours of delivery, with photos of the product and the outer box.',
        '- We will send a replacement or give you a full refund, including any delivery fee. You don’t pay for the return.',
      ]],
      ['2. Returns for other reasons', [
        '- You can return most products within 7 days of delivery if they are unused, unopened and in their original packaging.',
        '- For safety reasons we cannot accept returns of opened medicines, opened food or treats, or temperature-sensitive products (such as vaccines) unless they arrived damaged or wrong.',
        '- Products sourced specially for you through “Request a medicine” can be returned only if they are damaged or wrong.',
      ]],
      ['3. How to request a return', [`Open the order in My Orders and tap “Return items”, adding a few photos of the product you received. You can also call ${PHONES} or email ${EMAIL} with your order number. We will arrange a pickup where available or share the return address.`]],
      ['4. Refunds', [
        '- Once we receive and check the returned product, we approve the refund within 2 business days.',
        '- UPI payments are refunded to the same UPI account within 5 to 7 business days of approval.',
        '- Cash-on-delivery orders are refunded by UPI or bank transfer to an account you choose.',
        '- Delivery and cash-on-delivery fees are refunded only if the product was damaged, wrong or expired.',
      ]],
      ['5. Payments for orders we cannot confirm', ['Your payment is safe with us. If we cannot confirm your order (for example, a product is out of stock or the order cannot be delivered to your PIN code), or you cancel before it ships, we refund the full amount you paid, including delivery charges, to the same UPI account within 5 to 7 working days.']],
      ['6. Cancellations', ['You can cancel an order any time before it is delivered, from My Orders in your account, or by calling or emailing us with your order number. If it has already shipped and the courier still arrives, please refuse the parcel.']],
    ],
  },
  'shipping-policy': {
    title: 'Shipping Policy',
    intro: 'We deliver across India through trusted courier partners.',
    sections: [
      ['1. Delivery time', [
        '- Orders are confirmed within 24 hours of being placed, after we check the payment (UTR) and order details.',
        '- Most orders are dispatched within 1 business day of confirmation and delivered in 2 to 5 business days.',
        '- Remote areas may take a few extra days. Specially sourced products take longer; we will tell you the expected date when we confirm the order.',
      ]],
      ['2. Delivery charges', [
        '- Orders weighing up to 5 kg: free delivery on orders of ₹999 or more, and a flat ₹59 delivery fee below ₹999.',
        '- Orders weighing more than 5 kg: the delivery charge depends on the total weight and the distance from our warehouse in Ner, Yavatmal (PIN 445102). It is shown at checkout once you enter your PIN code, before you pay.',
        '- Bulk packs of 20 kg or more (for example 50 kg feed bags) are sold in a minimum of 6 per order and are sent by surface cargo, which can take 5 to 8 business days. For smaller quantities, call us.',
        '- We deliver across India, from Kashmir to Kanyakumari. Couriers reach Ladakh, the Andaman & Nicobar Islands and Lakshadweep only by air, so for these please call us for a delivery quote.',
        '- Cash on delivery has an extra ₹49 fee. For orders over 5 kg paid by cash on delivery, the delivery charge is paid first by UPI and the rest in cash when the order arrives.',
        '- The exact amounts are always shown at checkout.',
      ]],
      ['3. Tracking', ['You will see the latest status of your order in My orders, and we send updates by email and in-app notifications when it is packed, shipped, out for delivery and delivered.']],
      ['4. Delivery issues', [
        '- Please make sure the address and phone number are correct. The courier may call you before delivery.',
        `- If a delivery fails or is delayed, contact us on ${PHONES} and we will help.`,
      ]],
    ],
  },
  'about-us': {
    title: 'About AnimalVeda',
    intro: 'AnimalVeda by Gulhane Medical supplies veterinary medicines, food, treats and everyday care products for pets and farm animals across India. AnimalVeda is the online store of Gulhane Medical Stores, a licensed medical store in Ner, Yavatmal (Maharashtra).',
    sections: [
      ['What we do', [
        '- Vet-approved food, treats, medicines and accessories for dogs, cats, cattle, goats, poultry, horses and birds.',
        '- Can’t find a medicine or product? Use “Request a medicine”: send a photo of the label or prescription, and our team will source it and call you back with a price.',
        '- Coming soon: pet care and vaccination at your doorstep.',
      ]],
      ['Licensed and registered', ['- Drug licences from FDA Maharashtra: MH-YEO-460179, MH-YEO-460180, MH-YEO-460181 and MH-YEO-460182.', '- FSSAI registration no. 21522253000108.', '- Medicines are supplied under the supervision of our registered pharmacist.', '- See all details and verification links on our Licences & Registrations page.']],
      ['Why customers trust us', ['- Genuine products from authorised suppliers.', '- Cash on delivery and UPI, with free delivery over ₹999 on orders up to 5 kg.', '- A real team that answers the phone, 7 days a week.']],
    ],
  },
  'contact-us': {
    title: 'Contact Us',
    intro: 'Questions about an order, a medicine or a product request? We’re happy to help.',
    sections: [
      ['Get in touch', [`- Phone / WhatsApp: ${PHONES}`, `- Email: ${EMAIL}`, '- Open all 7 days, including Saturday and Sunday, our busiest days.']],
      ['Response time', ['We answer calls as quickly as we can. If we miss your call or message, we usually get back to you within 2 to 3 days.']],
      ['Privacy and grievances', ['For questions about your personal data, see our Privacy Policy or contact our Grievance Officer at the email above.']],
    ],
  },
}

function Para({ text }) {
  // Turn known page names into links
  const parts = text.split(/(Privacy Policy|Shipping Policy|Refund Policy|My profile|My orders|Request a medicine|Licences & Registrations)/)
  const to = { 'Privacy Policy': '/privacy-policy', 'Shipping Policy': '/shipping-policy', 'Refund Policy': '/refund-policy', 'My profile': '/account/profile', 'My orders': '/account', 'Request a medicine': '/request-medicine', 'Licences & Registrations': '/licences-and-registrations' }
  return parts.map((p, i) => (to[p] ? <Link key={i} to={to[p]} className="text-brand-700 font-semibold underline underline-offset-2">{p}</Link> : p))
}

export default function Policy({ slug }) {
  const page = content[slug]
  if (!page) return <div className="container-x py-20 text-center text-ink-500">Page not found. <Link to="/" className="text-brand-600 font-semibold">Home</Link></div>
  const legal = !['about-us', 'contact-us'].includes(slug)
  return (
    <div className="container-x py-10 sm:py-14 max-w-3xl">
      <nav aria-label="Breadcrumb" className="text-xs text-ink-500 mb-3"><Link to="/" className="hover:text-brand-600">Home</Link> <span aria-hidden="true">›</span> <span className="text-ink-700 font-semibold">{page.title}</span></nav>
      <h1 className="text-3xl sm:text-4xl">{page.title}</h1>
      {legal && <p className="text-sm text-ink-500 mt-2">Last updated: {UPDATED}</p>}
      <p className="text-ink-700 leading-relaxed mt-4 text-[1.05rem]">{page.intro}</p>
      {page.sections.map(([h, lines]) => {
        const out = []
        let list = []
        const flush = () => { if (list.length) { out.push(<ul key={out.length} className="list-disc pl-5 space-y-1.5 marker:text-brand-500">{list.map((l, i) => <li key={i}><Para text={l} /></li>)}</ul>); list = [] } }
        for (const l of lines) { if (l.startsWith('- ')) list.push(l.slice(2)); else { flush(); out.push(<p key={out.length}><Para text={l} /></p>) } }
        flush()
        return (
          <section key={h} className="mt-8">
            <h2 className="text-xl sm:text-2xl text-ink-900">{h}</h2>
            <div className="mt-3 space-y-3 text-ink-700 leading-relaxed">{out}</div>
          </section>
        )
      })}
      <Link to="/" className="inline-block mt-10 text-brand-600 font-semibold">← Back to home</Link>
    </div>
  )
}
