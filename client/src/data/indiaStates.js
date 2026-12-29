// Every Indian state and union territory, the delivery region it falls in
// (matches server/src/utils/shipping.js zoneOf) and its main languages.
// Used by the "Delivery across India" page and its prerendered HTML.

// [region key, region name, usual delivery time after dispatch]
export const REGIONS = [
  ['local', 'Vidarbha (near our warehouse)', '1–2 days'],
  ['state', 'Rest of Maharashtra & Goa', '2–3 days'],
  ['national', 'North, West & Central India', '3–5 days'],
  ['south', 'Telangana, Andhra Pradesh & Karnataka', '3–5 days'],
  ['southFar', 'Tamil Nadu, Kerala & Puducherry', '4–6 days'],
  ['east', 'East India', '4–6 days'],
  ['hills', 'Hill states', '5–7 days'],
  ['special', 'North-East', '5–8 days'],
  ['northEastFar', 'Far North-East', '6–9 days'],
  ['quote', 'Islands & Ladakh (delivery quote by phone)', 'Call us'],
]

// [name, 'State' | 'UT', region key, languages, capital]
export const STATES = [
  ['Andhra Pradesh', 'State', 'south', 'Telugu', 'Amaravati'],
  ['Arunachal Pradesh', 'State', 'northEastFar', 'English, Hindi', 'Itanagar'],
  ['Assam', 'State', 'special', 'Assamese, Bengali', 'Dispur'],
  ['Bihar', 'State', 'east', 'Hindi, Maithili, Bhojpuri', 'Patna'],
  ['Chhattisgarh', 'State', 'national', 'Hindi', 'Raipur'],
  ['Goa', 'State', 'state', 'Konkani, Marathi', 'Panaji'],
  ['Gujarat', 'State', 'national', 'Gujarati', 'Gandhinagar'],
  ['Haryana', 'State', 'national', 'Hindi', 'Chandigarh'],
  ['Himachal Pradesh', 'State', 'hills', 'Hindi', 'Shimla'],
  ['Jharkhand', 'State', 'east', 'Hindi', 'Ranchi'],
  ['Karnataka', 'State', 'south', 'Kannada', 'Bengaluru'],
  ['Kerala', 'State', 'southFar', 'Malayalam', 'Thiruvananthapuram'],
  ['Madhya Pradesh', 'State', 'national', 'Hindi', 'Bhopal'],
  ['Maharashtra (Vidarbha)', 'State', 'local', 'Marathi', 'Nagpur'],
  ['Maharashtra (rest of state)', 'State', 'state', 'Marathi', 'Mumbai'],
  ['Manipur', 'State', 'northEastFar', 'Manipuri', 'Imphal'],
  ['Meghalaya', 'State', 'special', 'English, Khasi, Garo', 'Shillong'],
  ['Mizoram', 'State', 'northEastFar', 'Mizo', 'Aizawl'],
  ['Nagaland', 'State', 'northEastFar', 'English', 'Kohima'],
  ['Odisha', 'State', 'east', 'Odia', 'Bhubaneswar'],
  ['Punjab', 'State', 'national', 'Punjabi', 'Chandigarh'],
  ['Rajasthan', 'State', 'national', 'Hindi', 'Jaipur'],
  ['Sikkim', 'State', 'special', 'Nepali', 'Gangtok'],
  ['Tamil Nadu', 'State', 'southFar', 'Tamil', 'Chennai'],
  ['Telangana', 'State', 'south', 'Telugu, Urdu', 'Hyderabad'],
  ['Tripura', 'State', 'northEastFar', 'Bengali, Kokborok', 'Agartala'],
  ['Uttar Pradesh', 'State', 'national', 'Hindi, Urdu', 'Lucknow'],
  ['Uttarakhand', 'State', 'hills', 'Hindi', 'Dehradun'],
  ['West Bengal', 'State', 'east', 'Bengali', 'Kolkata'],
  ['Andaman & Nicobar Islands', 'UT', 'quote', 'Hindi, Bengali', 'Port Blair'],
  ['Chandigarh', 'UT', 'national', 'Hindi, Punjabi', 'Chandigarh'],
  ['Dadra & Nagar Haveli and Daman & Diu', 'UT', 'national', 'Gujarati', 'Daman'],
  ['Delhi', 'UT', 'national', 'Hindi', 'New Delhi'],
  ['Jammu & Kashmir', 'UT', 'hills', 'Kashmiri, Dogri, Urdu', 'Srinagar / Jammu'],
  ['Ladakh', 'UT', 'quote', 'Ladakhi, Hindi', 'Leh'],
  ['Lakshadweep', 'UT', 'quote', 'Malayalam', 'Kavaratti'],
  ['Puducherry', 'UT', 'southFar', 'Tamil', 'Puducherry'],
]
