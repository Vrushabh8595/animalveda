// Landing pages for farms and businesses (B2B): dairy, poultry, goat & sheep,
// horses, and wholesale for vet clinics / agri-vet shops. Used by
// pages/FarmPage.jsx (screen), lib/seo.js (meta + JSON-LD) and
// prerender-seo.mjs (static HTML for crawlers). Keep this file free of JSX.

import { SEO_PAGES } from './seoPages.js'

const IMG = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&h=740&q=72`

export const FARM_WHATSAPP = '917620377278'
export const FARM_PHONES = ['7620377278']

export const FARM_PAGES = [
  {
    path: '/farm-supplies',
    nav: 'All farm supplies',
    title: 'Livestock & Farm Supplies Online India: Dairy, Poultry, Goat',
    desc: 'Vet medicines, mineral mixture and supplies for dairy, poultry, goat and horse farms. Licensed store, 20% off wholesale, delivery across India.',
    eyebrow: 'For farms across India',
    h1: 'Livestock and farm supplies, delivered across India',
    intro: 'AnimalVeda supplies veterinary medicines, mineral mixture, calcium, dewormers, supplements and farm accessories to dairy farms, poultry farms, goat and sheep farms, gaushalas and horse owners in every state of India. We are a licensed medical store with retail and wholesale drug licences, so farms can order genuine products in bulk and get 20% off on wholesale orders.',
    image: IMG('photo-1596733430284-f7437764b1a9'),
    imageAlt: 'Dairy cows grazing on a green pasture',
    whatsappText: 'Hi AnimalVeda, I run a farm and need a quote for: ',
    highlights: [
      ['Licensed store', 'Retail and wholesale drug licences (FDA Maharashtra) and FSSAI registration.'],
      ['20% off wholesale', 'Bulk and repeat orders for farms get 20% off.'],
      ['Any brand sourced', 'Not listed? Send a photo or the name and we source it.'],
      ['Delivery across India', 'From village farms to city clinics, we ship to every state.'],
    ],
    sections: [
      { h: 'Who we supply', items: ['Dairy farms with cows and buffaloes', 'Poultry farms: layers, broilers and backyard (desi) poultry', 'Goat and sheep farms', 'Gaushalas and animal shelters', 'Horse owners, stables and riding schools', 'Milk collection centres and dairy cooperatives'] },
      { h: 'What farms order from us', items: ['Mineral mixture, calcium and vitamin supplements', 'Dewormers, tick and lice control', 'Liver tonics, digestive and rumen supplements', 'Mastitis care, teat dips and udder care', 'Electrolytes and heat-stress care for summer', 'Wound care, antiseptics and disinfectants', 'Feeders, drinkers and farm accessories', 'Prescription medicines against a vet’s prescription'] },
      { h: 'How ordering works', steps: [['Send your list', 'WhatsApp, call or email the products and quantities, or a photo of the labels.'], ['Get a quote', 'We confirm prices with the 20% wholesale discount, stock and delivery.'], ['Confirm and pay', 'Pay by UPI or cash on delivery.'], ['Delivered to your farm', 'Packed at our licensed store and shipped across India.']] },
    ],
    links: [
      ['Dairy farm supplies (cows & buffaloes)', '/dairy-farm-supplies'],
      ['Poultry farm supplies', '/poultry-farm-supplies'],
      ['Goat & sheep farm supplies', '/goat-farm-supplies'],
      ['Horse care supplies', '/horse-care-supplies'],
      ['Wholesale for vet clinics & agri-vet shops', '/wholesale-veterinary-medicines'],
      ['Livestock care articles', '/blog/category/livestock'],
    ],
    faqs: [
      ['Do you supply farms outside Maharashtra?', 'Yes. We supply farms, clinics and shops across India and ship to every state.'],
      ['What discount do farms get?', 'Farms get 20% off on wholesale and bulk orders. Send your list on WhatsApp or call us for a quote.'],
      ['Can you get a medicine or supplement that is not on your website?', 'Yes. Send a photo of the label or the product name and quantity, and we will source it and share the price.'],
      ['Do farm medicines need a prescription?', 'Prescription medicines (Schedule H and H1), including most antibiotics and injections, are supplied only against a valid prescription from a registered veterinarian. Supplements, mineral mixture and accessories do not need one.'],
      ['How do I pay?', 'You can pay by UPI or cash on delivery.'],
    ],
  },
  {
    path: '/dairy-farm-supplies',
    nav: 'Dairy farms',
    title: 'Dairy Farm Supplies: Cow & Buffalo Medicines, Mineral Mixture',
    desc: 'Dairy farm supplies online: mineral mixture, calcium, dewormers, mastitis care and medicines for cows and buffaloes. 20% off wholesale across India.',
    eyebrow: 'Cows, buffaloes & dairy farms',
    h1: 'Dairy farm supplies for cows and buffaloes',
    intro: 'Healthy cows and buffaloes give more milk. AnimalVeda supplies dairy farms, gaushalas and milk producers across India with mineral mixture, calcium, dewormers, mastitis and udder care, cattle medicines and farm accessories, with 20% off on wholesale orders.',
    image: IMG('photo-1788783305171-1e71dd9a4d8a'),
    imageAlt: 'Brown Indian cow grazing in green grass with an egret',
    whatsappText: 'Hi AnimalVeda, I need a quote for my dairy farm: ',
    highlights: [
      ['More milk', 'Mineral mixture and calcium support milk yield and fertility.'],
      ['Fewer losses', 'Dewormers, mastitis care and vaccines on a regular schedule.'],
      ['20% off wholesale', 'For dairy farms, gaushalas and cooperatives.'],
      ['Across India', 'Delivered to your farm in any state.'],
    ],
    sections: [
      { h: 'Dairy products we supply', items: ['Chelated and regular mineral mixture for cows and buffaloes', 'Oral and injectable calcium (injections against a vet’s prescription)', 'Liver tonics, digestive powders and rumen supplements', 'Dewormers for calves, heifers and adult cattle', 'Teat dips, udder care and mastitis treatment', 'Tick, lice and fly control', 'Electrolytes and heat-stress care for summer', 'Milking and farm accessories'] },
      { h: 'Common problems we help with', items: ['Low milk yield and low fat', 'Repeat breeding and delayed heat', 'Milk fever after calving', 'Mastitis and swollen udder', 'Worms and poor growth in calves', 'Heat stress in buffaloes'] },
      { h: 'How ordering works', steps: [['Send your list', 'WhatsApp the products, herd size and quantities.'], ['Get a quote', 'Prices with 20% wholesale discount, stock and delivery.'], ['Confirm and pay', 'UPI or cash on delivery.'], ['Delivered', 'Shipped to your dairy anywhere in India.']] },
    ],
    links: [
      ['Mineral mixture for cows: benefits and dose', '/blog/mineral-mixture-for-cows-benefits'],
      ['Mineral mixture for dairy buffaloes', '/blog/mineral-mixture-dairy-buffalo'],
      ['Vaccination and deworming schedule for cattle', '/blog/cattle-vaccination-deworming-schedule-india'],
      ['Balanced ration for dairy cows', '/blog/dairy-cow-balanced-ration-guide'],
      ['Buffalo feeding for more milk', '/blog/buffalo-feeding-guide-more-milk'],
      ['Dairy farm equipment checklist', '/blog/dairy-farm-equipment-checklist'],
    ],
    faqs: [
      ['Which mineral mixture is best for dairy cows and buffaloes?', 'A good mineral mixture for milking animals has calcium, phosphorus and trace minerals like zinc, copper and cobalt in the right balance. Tell us your herd size and yield and we will suggest and quote suitable options.'],
      ['Do you supply medicines for mastitis and milk fever?', 'Yes. Teat dips and udder care are available directly. Prescription medicines and injections are supplied against a valid prescription from a registered veterinarian.'],
      ['Do dairy farms get a wholesale discount?', 'Yes. Dairy farms, gaushalas and milk cooperatives get 20% off on wholesale orders.'],
      ['Can you supply my dairy every month?', 'Yes. Share your monthly requirement and we can supply it on a regular schedule.'],
      ['Do you deliver to villages?', 'Yes. We deliver across India, including rural areas served by courier services.'],
    ],
  },
  {
    path: '/poultry-farm-supplies',
    nav: 'Poultry farms',
    title: 'Poultry Farm Supplies: Medicines, Vitamins, Feeders, Drinkers',
    desc: 'Poultry farm supplies: vitamins, electrolytes, liver tonics, disinfectants, feeders and drinkers for layers, broilers and desi poultry. 20% off wholesale.',
    eyebrow: 'Layers, broilers & desi poultry',
    h1: 'Poultry farm supplies and medicines',
    intro: 'From a backyard flock to a commercial layer or broiler farm, AnimalVeda supplies poultry vitamins, electrolytes, liver tonics, dewormers, disinfectants, feeders and drinkers across India. Poultry farms get 20% off on wholesale orders, and we source any product you need.',
    image: IMG('photo-1731328966800-b677e4fcda8d'),
    imageAlt: 'Flock of brown hens on a poultry farm',
    whatsappText: 'Hi AnimalVeda, I need a quote for my poultry farm: ',
    highlights: [
      ['Better growth', 'Vitamins, liver tonics and growth supplements.'],
      ['Healthy flock', 'Disinfectants, dewormers and biosecurity care.'],
      ['20% off wholesale', 'For poultry farms and hatcheries.'],
      ['Across India', 'Delivered to farms in every state.'],
    ],
    sections: [
      { h: 'Poultry products we supply', items: ['Multivitamins, vitamin AD3E and B-complex for poultry', 'Electrolytes and heat-stress care', 'Liver tonics and toxin binders', 'Calcium and egg-shell supplements for layers', 'Dewormers for poultry', 'Farm and water disinfectants', 'Feeders, drinkers and farm equipment', 'Prescription medicines against a vet’s prescription'] },
      { h: 'Who we supply', items: ['Layer farms', 'Broiler farms', 'Desi and Kadaknath poultry farms', 'Backyard poultry keepers', 'Hatcheries and feed dealers'] },
      { h: 'How ordering works', steps: [['Send your list', 'WhatsApp the products, flock size and quantities.'], ['Get a quote', 'Prices with 20% wholesale discount and delivery.'], ['Confirm and pay', 'UPI or cash on delivery.'], ['Delivered', 'Shipped to your farm anywhere in India.']] },
    ],
    links: [
      ['Backyard poultry feed guide (India)', '/blog/backyard-poultry-feed-guide-india'],
      ['Bird care articles', '/blog/category/bird-care'],
      ['All farm supplies', '/farm-supplies'],
    ],
    faqs: [
      ['Do you supply medicines for broiler and layer farms?', 'Yes. We supply vitamins, electrolytes, liver tonics, disinfectants and dewormers directly. Prescription medicines are supplied against a valid prescription from a registered veterinarian.'],
      ['Do you sell poultry feeders and drinkers?', 'Yes. Send the type and quantity you need and we will quote.'],
      ['Do poultry farms get a discount?', 'Yes. Poultry farms and hatcheries get 20% off on wholesale orders.'],
      ['Can you supply poultry vaccines?', 'Vaccines need a cold chain and vet guidance. Ask us with your farm location and requirement and we will tell you what we can arrange.'],
    ],
  },
  {
    path: '/goat-farm-supplies',
    nav: 'Goat & sheep farms',
    title: 'Goat & Sheep Farm Supplies: Medicines, Dewormers, Minerals',
    desc: 'Goat and sheep farm supplies in India: dewormers, mineral mixture, tick control, liver tonics and goat medicines. 20% off wholesale for farms.',
    eyebrow: 'Goat & sheep farming',
    h1: 'Goat and sheep farm supplies',
    intro: 'Goat and sheep farming grows when kids grow fast and the herd stays free of worms and ticks. AnimalVeda supplies goat and sheep farms across India with dewormers, mineral mixture, tick and lice control, liver tonics and veterinary medicines, with 20% off on wholesale orders.',
    image: IMG('photo-1622837699015-9a4cb8b7a94b'),
    imageAlt: 'Herd of goats on a green field',
    whatsappText: 'Hi AnimalVeda, I need a quote for my goat farm: ',
    highlights: [
      ['Faster growth', 'Minerals, vitamins and liver tonics for kids and adults.'],
      ['Worm-free herd', 'Dewormers and tick control on schedule.'],
      ['20% off wholesale', 'For goat and sheep farms.'],
      ['Across India', 'Delivered to your farm in any state.'],
    ],
    sections: [
      { h: 'Goat and sheep products we supply', items: ['Dewormers for goats and sheep', 'Mineral mixture and vitamin supplements', 'Tick, lice and mange control', 'Liver tonics and digestive supplements', 'Wound sprays and antiseptics', 'Prescription medicines against a vet’s prescription'] },
      { h: 'Who we supply', items: ['Commercial goat farms (Osmanabadi, Sirohi, Boer, Jamunapari and more)', 'Sheep farms', 'Small farmers and backyard herds'] },
      { h: 'How ordering works', steps: [['Send your list', 'WhatsApp the products, herd size and quantities.'], ['Get a quote', 'Prices with 20% wholesale discount and delivery.'], ['Confirm and pay', 'UPI or cash on delivery.'], ['Delivered', 'Shipped to your farm anywhere in India.']] },
    ],
    links: [
      ['Livestock care articles', '/blog/category/livestock'],
      ['Vaccination and deworming schedule', '/blog/cattle-vaccination-deworming-schedule-india'],
      ['All farm supplies', '/farm-supplies'],
    ],
    faqs: [
      ['How often should goats be dewormed?', 'Most farms deworm goats and sheep every 3 to 4 months and before the monsoon, rotating the medicine. Your vet can set the right schedule for your herd.'],
      ['Do you have mineral mixture for goats?', 'Yes. Tell us your herd size and we will quote a suitable mineral mixture.'],
      ['Do goat farms get a wholesale discount?', 'Yes. Goat and sheep farms get 20% off on wholesale orders.'],
    ],
  },
  {
    path: '/horse-care-supplies',
    nav: 'Horses',
    title: 'Horse Care Supplies: Supplements, Hoof Care & Medicines',
    desc: 'Horse supplements, electrolytes, hoof care, grooming and horse medicines online in India for stables and owners. Any product sourced on request.',
    eyebrow: 'Horses, stables & riding schools',
    h1: 'Horse care supplies and medicines',
    intro: 'AnimalVeda supplies horse owners, stables and riding schools across India with horse supplements, electrolytes, hoof and coat care, grooming kits, dewormers and veterinary medicines. Stables get 20% off on wholesale orders, and we source any equine product you need.',
    image: IMG('photo-1710014336765-e496227eea4c'),
    imageAlt: 'Brown horse standing in a misty green field',
    whatsappText: 'Hi AnimalVeda, I need horse care products: ',
    highlights: [
      ['Strong hooves', 'Hoof supplements and hoof care.'],
      ['Summer ready', 'Electrolytes and salt for hot weather.'],
      ['20% off wholesale', 'For stables and riding schools.'],
      ['Across India', 'Delivered to your stable in any state.'],
    ],
    sections: [
      { h: 'Horse products we supply', items: ['Horse vitamins, minerals and salt', 'Electrolytes for hot weather and work', 'Hoof supplements, hoof oil and hoof care', 'Grooming kits and coat care', 'Dewormers for horses', 'Prescription medicines against a vet’s prescription'] },
      { h: 'How ordering works', steps: [['Send your list', 'WhatsApp the products and quantities.'], ['Get a quote', 'Prices, stock and delivery.'], ['Confirm and pay', 'UPI or cash on delivery.'], ['Delivered', 'Shipped to your stable anywhere in India.']] },
    ],
    links: [
      ['Horse feeding guide', '/blog/horse-feeding-guide-how-much-to-feed'],
      ['Horse minerals, salt and supplements', '/blog/horse-minerals-salt-supplements'],
      ['Horse hoof care and grooming kit', '/blog/horse-hoof-care-grooming-kit'],
      ['Summer care and electrolytes for horses', '/blog/horse-summer-care-water-electrolytes-india'],
    ],
    faqs: [
      ['Do you sell horse supplements in India?', 'Yes. We supply vitamins, minerals, electrolytes and hoof supplements for horses, and source any brand on request.'],
      ['Do stables get a discount?', 'Yes. Stables and riding schools get 20% off on wholesale orders.'],
      ['Do horse medicines need a prescription?', 'Prescription medicines are supplied only against a valid prescription from a registered veterinarian. Supplements and grooming products do not need one.'],
    ],
  },
  {
    path: '/wholesale-veterinary-medicines',
    nav: 'Vet clinics & agri-vet shops',
    b2b: true,
    title: 'Wholesale Veterinary Medicines for Vet Clinics & Agri-Vet Shops',
    desc: 'Licensed wholesale supplier of veterinary medicines and supplements for vet clinics, agri-vet shops and pet shops across India. 20% off wholesale.',
    eyebrow: 'For vet clinics, agri-vet & pet shops',
    h1: 'Wholesale veterinary medicines for clinics and shops',
    intro: 'AnimalVeda by Gulhane Medical holds wholesale drug licences (Form 20B and 21B, FDA Maharashtra), so veterinary clinics, agri-vet and krishi seva kendra shops, pet shops and dairy cooperatives can stock genuine veterinary medicines, supplements and pet food from one licensed supplier. Business buyers get 20% off on wholesale orders, with delivery across India.',
    image: IMG('photo-1644675272883-0c4d582528d8'),
    imageAlt: 'Veterinarian with a dog in a clinic',
    whatsappText: 'Hi AnimalVeda, I run a clinic / shop and want wholesale prices for: ',
    highlights: [
      ['Licensed wholesaler', 'Wholesale drug licences MH-YEO-460181 and MH-YEO-460182.'],
      ['20% off wholesale', 'Business pricing on bulk and repeat orders.'],
      ['One supplier', 'Medicines, supplements, pet food and accessories.'],
      ['Across India', 'Dispatch to clinics and shops in every state.'],
    ],
    sections: [
      { h: 'Who we supply', items: ['Veterinary clinics and animal hospitals', 'Agri-vet shops and krishi seva kendras', 'Pet shops and groomers', 'Dairy cooperatives and milk collection centres', 'Poultry and goat farm dealers', 'NGOs, gaushalas and animal shelters'] },
      { h: 'What you can stock', items: ['Veterinary medicines for pets and livestock (Schedule H and H1 against valid documents)', 'Mineral mixture, calcium and supplements', 'Dewormers, tick and flea control', 'Pet food, treats and accessories', 'Farm accessories and disinfectants', 'Any brand sourced on request'] },
      { h: 'Why businesses buy from us', items: ['Licensed retail and wholesale drug licences and FSSAI registration', 'Genuine products bought from licensed manufacturers and distributors', 'A bill with every order', 'Regular monthly supply for your shop or clinic', 'Support all 7 days on phone and WhatsApp'] },
      { h: 'How it works', steps: [['Send your list', 'WhatsApp or email the products and quantities, with your clinic or shop name.'], ['Get wholesale prices', 'We confirm prices with 20% off, stock and delivery.'], ['Confirm and pay', 'Pay by UPI or cash on delivery.'], ['Dispatched', 'Packed at our licensed store and shipped across India.']] },
    ],
    links: [
      ['Licences and registrations', '/licences-and-registrations'],
      ['Dairy farm supplies', '/dairy-farm-supplies'],
      ['Poultry farm supplies', '/poultry-farm-supplies'],
      ['Request any product', '/request-medicine'],
      ['Wholesale pet food and supplies', '/blog/wholesale-dog-food-pet-supplies-india'],
    ],
    faqs: [
      ['Are you a licensed wholesale supplier of veterinary medicines?', 'Yes. Gulhane Medical Stores holds wholesale drug licences MH-YEO-460181 (Form 20B) and MH-YEO-460182 (Form 21B) and retail licences from FDA Maharashtra, plus FSSAI registration 21522253000108.'],
      ['Who can buy wholesale from AnimalVeda?', 'Veterinary clinics, agri-vet and krishi seva kendra shops, pet shops, dairy cooperatives, farms, NGOs and shelters.'],
      ['What discount do clinics and shops get?', 'Business buyers get 20% off on wholesale orders.'],
      ['How do clinics order prescription medicines?', 'Schedule H and H1 medicines are supplied only against valid documents, such as a veterinarian’s prescription or the buyer’s drug licence, checked by our registered pharmacist.'],
      ['Do you deliver outside Maharashtra?', 'Yes. We dispatch to clinics and shops across India.'],
    ],
  },
]

export const FARM_PATHS = FARM_PAGES.map((p) => p.path)
// Farm pages plus the keyword landing pages (data/seoPages.js), which share the same layout
export const LANDING_PAGES = [...FARM_PAGES, ...SEO_PAGES]
export const farmPageFor = (path) => LANDING_PAGES.find((p) => p.path === path)
// Keyword pages under a farm page, shown there as "Popular searches"
export const seoPagesUnder = (path) => SEO_PAGES.filter((p) => p.parent === path)
