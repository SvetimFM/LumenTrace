// What a monument is where the map gives no more than its name: an obelisk, a column, a cross,
// a fountain, the figure of a saint. The words are those of the places where such things stand.
const forms=[
 ['obelisk',/ob[eé]lis[ckq]|обелиск|dikilita[sş]|方尖碑|オベリスク|مسلة/i],
 ['fountain',/\b(?:fountain|fontana|fontaine|fuente|fonte|fontein)\b|brunnen\b|фонтан|噴水|喷泉/i],
 ['equestrian_statue',/equestrian|équestre|equestre|ecuestre|reiter(?:stand|denk)/i],
 ['column',/\b(?:column|colonna|colonne|columna|coluna)\b|säule\b|колонна/i],
 ['cross',/\b(?:cross|croix|croce)\b|kreuz\b|krzyż|kříž|крест/i],
 // San Francisco and San Diego are towns, whatever is written on a wall there.
 ['statue',/^(?:st\.?|saint|sainte|san(?! francisco$| francisco [^d]| diego| jos[eé])|santa(?! (?:monica|barbara|cruz|fe|clara|ana)\b)|santo|sankt|são|papa|pope|madonna) |^sant'|\b(?:statue|statua|estatua)\b|estátua|standbild|статуя/i]
]
export const formNamed=name=>name?forms.find(([,words])=>words.test(name))?.[0]:undefined
