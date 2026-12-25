// The bundled maps are of this year. Nobody has to turn the dial to see them.
export const NOW=2026
// Famous buildings: when they were opened or stood complete, as encyclopedias have
// it. A gap is the years of an absence.
export const stood={
 'Arc de Triomphe':{from:1836},'Tour Eiffel':{from:1889},'Elizabeth Tower':{from:1859},'Palace of Westminster':{from:1852},'Victoria Tower':{from:1860},
 'Westminster Abbey':{from:1245},'County Hall':{from:1922},'London Eye':{from:2000},'One Times Square':{from:1904},'Shibuya 109':{from:1979},'渋谷スクランブルスクエア':{from:2019},
 'Main Arcade':{from:1907},'Seattle Great Wheel':{from:2012},'Space Needle':{from:1962},
 // It fell down on 14 July 1902 and was opened again on 25 April 1912.
 'Campanile di San Marco':{from:1514,gap:[1903,1911]},'st-marks-campanile':{from:1514,gap:[1903,1911]},
 // Those with a file of their own (dist/landmark-index.js) go by their number there. The
 // others of that list are older than 1850.
 'christ-the-redeemer':{from:1931},'chrysler-building':{from:1930},'eiffel-tower':{from:1889},'elizabeth-tower':{from:1859},'empire-state-building':{from:1931},'golden-gate-bridge':{from:1937},
 'space-needle':{from:1962},'statue-of-liberty':{from:1886},'sydney-opera-house':{from:1973},'tokyo-skytree':{from:2012},'tokyo-tower':{from:1958},
 'Basilica di San Marco':{from:1094},'Palazzo Ducale':{from:1424},'Colonne di San Marco e San Todaro':{from:1268},'Procuratie Vecchie':{from:1538},'Procuratie Nuove':{from:1640},'Biblioteca Marciana':{from:1588}
}
export const standing=(name,year)=>{const q=stood[name];return !q||year>=q.from&&!(q.gap&&year>=q.gap[0]&&year<=q.gap[1])&&!(year>q.to)}
