// Hindi and Marathi search words (in Devanagari and in English letters, as
// people type them on phones) → the English words our product names, tags and
// categories use. Used by lib/search.js. Several English words for one key
// mean "any of these"; a value with a space ("mineral mixture") needs both
// words. Slightly different spellings of a key are matched automatically, so
// list each word once in its most common spelling.
export const LOCAL_WORDS = {
  // ---- Animals ----
  'कुत्ता': ['dog'], 'कुत्ते': ['dog'], 'कुत्रा': ['dog'], 'कुत्री': ['dog'], 'श्वान': ['dog'],
  kutta: ['dog'], kutte: ['dog'], kutra: ['dog'], kutri: ['dog'], kuta: ['dog'], kutto: ['dog'],
  'पिल्ला': ['puppy'], 'पिल्लू': ['puppy'], 'पिल्लै': ['puppy'], pilla: ['puppy'], pillu: ['puppy'], pille: ['puppy'],
  'बिल्ली': ['cat'], 'मांजर': ['cat'], 'मांजरी': ['cat'], billi: ['cat'], manjar: ['cat'], manjri: ['cat'],
  'बच्चा': ['puppy', 'kitten', 'calf', 'chick'], 'बच्चे': ['puppy', 'kitten', 'calf', 'chick'], bachcha: ['puppy', 'kitten', 'calf', 'chick'], bacha: ['puppy', 'kitten', 'calf', 'chick'],
  'मांजरीचे': ['cat'], 'मांजराचे': ['cat'], 'कुत्र्याचे': ['dog'], 'कुत्र्यासाठी': ['dog'], 'गाईसाठी': ['cow', 'cattle', 'livestock'], 'म्हशीसाठी': ['buffalo', 'livestock'],
  'गाय': ['cow', 'cattle', 'dairy', 'livestock'], 'गाई': ['cow', 'cattle', 'dairy', 'livestock'], 'गौ': ['cow', 'cattle', 'livestock'], 'गोमाता': ['cow', 'cattle', 'livestock'],
  gai: ['cow', 'cattle', 'dairy', 'livestock'], gaay: ['cow', 'cattle', 'dairy', 'livestock'], gau: ['cow', 'cattle', 'livestock'],
  'बैल': ['cattle', 'bull'], bail: ['cattle'], 'पशु': ['livestock', 'cattle', 'animal'], pashu: ['livestock', 'cattle', 'animal'],
  'जनावर': ['livestock', 'cattle', 'animal'], janavar: ['livestock', 'cattle', 'animal'], janwar: ['livestock', 'cattle', 'animal'],
  'भैंस': ['buffalo', 'livestock'], 'भैंसा': ['buffalo', 'livestock'], 'म्हैस': ['buffalo', 'livestock'], 'म्हशी': ['buffalo', 'livestock'], 'रेडा': ['buffalo', 'livestock'],
  bhains: ['buffalo', 'livestock'], bhais: ['buffalo', 'livestock'], bhens: ['buffalo', 'livestock'], mhais: ['buffalo', 'livestock'], mhashi: ['buffalo', 'livestock'],
  'बकरी': ['goat', 'livestock'], 'बकरा': ['goat', 'livestock'], 'बकरे': ['goat', 'livestock'], 'शेळी': ['goat', 'livestock'], 'शेळ्या': ['goat', 'livestock'], 'बोकड': ['goat', 'livestock'],
  bakri: ['goat', 'livestock'], bakra: ['goat', 'livestock'], bakre: ['goat', 'livestock'], sheli: ['goat', 'livestock'], shelya: ['goat', 'livestock'], bokad: ['goat', 'livestock'],
  'भेड़': ['sheep', 'livestock'], 'मेंढी': ['sheep', 'livestock'], 'मेंढ्या': ['sheep', 'livestock'], bhed: ['sheep', 'livestock'], mendhi: ['sheep', 'livestock'], mendhya: ['sheep', 'livestock'],
  'बछड़ा': ['calf', 'livestock'], 'बछिया': ['calf', 'livestock'], 'वासरू': ['calf', 'livestock'], 'वासरे': ['calf', 'livestock'], 'पारडू': ['calf', 'livestock'],
  bachda: ['calf', 'livestock'], bachhda: ['calf', 'livestock'], bachiya: ['calf', 'livestock'], vasru: ['calf', 'livestock'], vasare: ['calf', 'livestock'], pardu: ['calf', 'livestock'],
  'मुर्गी': ['poultry', 'broiler', 'layer'], 'मुर्गा': ['poultry', 'broiler'], 'मुर्गियां': ['poultry'], 'कोंबडी': ['poultry', 'broiler', 'layer'], 'कोंबड्या': ['poultry'],
  'पोल्ट्री': ['poultry'], 'चूजे': ['chick', 'poultry'], 'पिल्ले': ['chick', 'puppy'],
  murgi: ['poultry', 'broiler', 'layer'], murga: ['poultry', 'broiler'], murgiyan: ['poultry'], kombdi: ['poultry', 'broiler', 'layer'], kombadi: ['poultry', 'broiler', 'layer'],
  poltry: ['poultry'], chuje: ['chick', 'poultry'], chooze: ['chick', 'poultry'],
  'देसी': ['deshi'], 'गावरान': ['deshi', 'poultry'], gavran: ['deshi', 'poultry'], desi: ['deshi'],
  'घोड़ा': ['horse'], 'घोडा': ['horse'], 'घोड़े': ['horse'], ghoda: ['horse'], ghode: ['horse'],
  'पक्षी': ['bird'], 'चिड़िया': ['bird'], 'तोता': ['parrot', 'bird'], 'पोपट': ['parrot', 'bird'],
  pakshi: ['bird'], chidiya: ['bird'], tota: ['parrot', 'bird'], popat: ['parrot', 'bird'],
  'पालतू': ['pet'], paltu: ['pet'],

  // ---- Food & feed ----
  'खाना': ['food', 'feed'], 'खाद्य': ['food', 'feed'], 'अन्न': ['food', 'feed'], 'आहार': ['food', 'feed'],
  khana: ['food', 'feed'], khadya: ['food', 'feed'], aahar: ['food', 'feed'], ahar: ['food', 'feed'], anna: ['food', 'feed'],
  'चारा': ['feed', 'fodder'], 'दाना': ['feed'], 'पशुखाद्य': ['feed'], 'पेंड': ['feed'], chara: ['feed'], dana: ['feed'], pend: ['feed'],
  'बिस्किट': ['biscuit', 'treat'], biskit: ['biscuit', 'treat'], 'ट्रीट': ['treat'],
  'दूध': ['milk', 'dairy'], dudh: ['milk', 'dairy'], doodh: ['milk', 'dairy'],
  'अंडा': ['egg', 'layer'], 'अंडे': ['egg', 'layer'], 'अंडी': ['egg', 'layer'], anda: ['egg', 'layer'], ande: ['egg', 'layer'], andi: ['egg', 'layer'],

  // ---- Medicines & care ----
  'दवा': ['medicine', 'medicines', 'veterinary'], 'दवाई': ['medicine', 'medicines', 'veterinary'], 'औषध': ['medicine', 'medicines', 'veterinary'], 'औषधी': ['medicine', 'medicines', 'veterinary'],
  dawa: ['medicine', 'medicines', 'veterinary'], dava: ['medicine', 'medicines', 'veterinary'], dawai: ['medicine', 'medicines', 'veterinary'], davai: ['medicine', 'medicines', 'veterinary'],
  aushadh: ['medicine', 'medicines', 'veterinary'], aushadhi: ['medicine', 'medicines', 'veterinary'], ausadh: ['medicine', 'medicines', 'veterinary'],
  'कीड़े': ['dewormer', 'worm'], 'कीड़ा': ['dewormer', 'worm'], 'कृमि': ['dewormer', 'worm'], 'कृमिनाशक': ['dewormer'], 'जंत': ['dewormer', 'worm'], 'जंतनाशक': ['dewormer'],
  keede: ['dewormer', 'worm'], kide: ['dewormer', 'worm'], keeda: ['dewormer', 'worm'], krimi: ['dewormer', 'worm'], jant: ['dewormer', 'worm'], jantnashak: ['dewormer'], krimnashak: ['dewormer'],
  'किलनी': ['tick'], 'चिचड़ी': ['tick'], 'गोचीड': ['tick'], 'जूं': ['lice'], 'उवा': ['lice'],
  kilni: ['tick'], chichdi: ['tick'], chichadi: ['tick'], gochid: ['tick'], ju: ['lice'], uva: ['lice'],
  'कैल्शियम': ['calcium'], 'कॅल्शियम': ['calcium'], kalsiyam: ['calcium'], calshiyam: ['calcium'],
  'मिनरल': ['mineral'], 'मिक्सचर': ['mixture'], 'क्षार': ['mineral'], 'मिश्रण': ['mixture'], 'खनिज': ['mineral'], khanij: ['mineral'],
  'विटामिन': ['vitamin'], 'जीवनसत्व': ['vitamin'], vitamine: ['vitamin'], jeevansatva: ['vitamin'],
  'लीवर': ['liver'], 'लिवर': ['liver'], 'जिगर': ['liver'], 'यकृत': ['liver'], jigar: ['liver'], 'टॉनिक': ['tonic'],
  'घाव': ['wound'], 'जखम': ['wound'], 'चोट': ['wound'], ghav: ['wound'], ghaav: ['wound'], jakham: ['wound'], jakhm: ['wound'], chot: ['wound'],
  'अफारा': ['bloat'], 'पोटफुगी': ['bloat'], afara: ['bloat'], aphara: ['bloat'],
  'दस्त': ['diarrhoea', 'electrolyte'], 'जुलाब': ['diarrhoea', 'electrolyte'], dast: ['diarrhoea', 'electrolyte'], julab: ['diarrhoea', 'electrolyte'],
  'ताकत': ['tonic', 'energy', 'vitamin'], takat: ['tonic', 'energy', 'vitamin'], taakat: ['tonic', 'energy', 'vitamin'],
  'इंजेक्शन': ['injection'], injekshan: ['injection'], 'गोली': ['tablet', 'bolus'], goli: ['tablet', 'bolus'],
  'शैम्पू': ['shampoo'], shampu: ['shampoo'], 'स्प्रे': ['spray'],
  'थन': ['udder'], 'कास': ['udder'], than: ['udder'], kaas: ['udder'],

  // ---- Accessories ----
  'पट्टा': ['collar', 'leash'], patta: ['collar', 'leash'], 'चेन': ['leash'],
  'बिस्तर': ['bed'], 'गादी': ['bed'], bistar: ['bed'], gadi: ['bed'], 'खिलौना': ['toy'], khilona: ['toy'],
  'पिंजरा': ['cage'], pinjra: ['cage'], 'कपड़े': ['apparel'], kapde: ['apparel'],

  // ---- Brands typed in Devanagari ----
  'पेडिग्री': ['pedigree'], 'ड्रूल्स': ['drools'], 'व्हिस्कस': ['whiskas'], 'वेंकीज': ['venky'], 'व्यंकीज': ['venky'], 'लियो': ['leo'],
}

// Small words to ignore ("for", "of", "and" in Hindi/Marathi/English)
export const STOP_WORDS = new Set([
  'के', 'की', 'का', 'को', 'में', 'लिए', 'और', 'वाला', 'वाली', 'साठी', 'चे', 'ची', 'चा', 'च्या', 'आणि', 'पेट', 'गले', 'गळ्यातील', 'चांगले', 'अच्छा',
  'ke', 'ki', 'ka', 'ko', 'me', 'liye', 'lie', 'aur', 'sathi', 'che', 'chi', 'cha', 'ani', 'wala', 'wali', 'best', 'for', 'of', 'and', 'the', 'buy', 'online', 'price',
])
