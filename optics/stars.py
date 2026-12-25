#!/usr/bin/env python3
"""Bakes the naked-eye sky: dist/stars.bin and dist/star-names.js.

 stars.py ybsc5.gz IAU-CSN.txt

Sources: Yale Bright Star Catalogue, 5th revised edition (Hoffleit and Warren 1991, CDS V/50,
public domain; the same file stands at tdc-www.harvard.edu/catalogs/ybsc5.gz), and the star names
of the IAU Working Group on Star Names (CC BY).

stars.bin, little endian, the brightest star first, so that a magnitude costs a histogram and not a byte a star:
 u16 stars N, u16 steps H of the histogram, i16 first magnitude in 1/100, u16 far movers, u16 parallaxes, u16 0
 u16[H]    how many stars have magnitude first + i/100
 5 bytes*N place at J2000, epoch 2000: 20 bits of right ascension (of a turn), then 20 bits of declination from -90 (of half a turn)
 i8[2]*N   proper motion in 1/100 arc second a year, right ascension times cos(declination) first
 u8*N      B-V = byte/50 - .5
 u8*N      spectral type: 10 * place in OBAFGKMNRSCW + subclass, 255 unknown
 far movers  u16 star, i16[2] motion in 1/1000 arc second a year
 parallaxes  u16 star, u16 in 1/1000 arc second; only those of 30 and more, the smaller ones are mostly error
"""
import gzip,re,struct,sys
from pathlib import Path
out=Path(__file__).resolve().parent.parent/'dist'
classes='OBAFGKMNRSCW'
# B-V of a class where the catalogue has none (Allen, main sequence and giants between them).
usual={'O':-.3,'B':-.15,'A':.1,'F':.42,'G':.75,'K':1.2,'M':1.6,'N':3,'R':1.5,'S':1.8,'C':2.5,'W':-.2}
letters=dict(zip('Alp Bet Gam Del Eps Zet Eta The Iot Kap Lam Mu Nu Xi Omi Pi Rho Sig Tau Ups Phi Chi Psi Ome'.split(),'αβγδεζηθικλμνξοπρστυφχψω'))

def number(s):
 s=s.strip()
 return float(s) if s else None

def read(path):
 stars=[]
 for line in gzip.open(path,'rt',encoding='latin1'):
  line=line.rstrip('\n').ljust(197)
  mag=number(line[102:107])
  # Fourteen numbers of the catalogue are novae, clusters and nebulae: no place, no magnitude.
  if mag is None or not line[75:77].strip():continue
  ra=(int(line[75:77])+int(line[77:79])/60+float(line[79:83])/3600)*15
  dec=(int(line[84:86])+int(line[86:88])/60+int(line[88:90])/3600)*(-1 if line[83]=='-' else 1)
  kind=re.search(r'([OBAFGKMNRSCW])(\d?)',line[127:147])
  bv=number(line[109:114])
  if bv is None:bv=usual[kind.group(1)] if kind else .5
  far=number(line[161:166]) if line[160]!='D' else None
  stars.append(dict(hr=int(line[:4]),ra=ra,dec=dec,mag=round(mag*100),bv=bv,
   type=classes.index(kind.group(1))*10+int(kind.group(2) or 5) if kind else 255,
   motion=(number(line[148:154]) or 0,number(line[154:160]) or 0),far=far or 0,
   flamsteed=line[4:7].strip(),bayer=line[7:10].strip(),part=line[10].strip(),con=line[11:14].strip()))
 return sorted(stars,key=lambda s:(s['mag'],s['hr']))

def bake(stars):
 n=len(stars);first=stars[0]['mag'];steps=stars[-1]['mag']-first+1
 count=[0]*steps
 for s in stars:count[s['mag']-first]+=1
 place=bytearray();motion=bytearray();movers=bytearray();far=bytearray()
 for i,s in enumerate(stars):
  a=round(s['ra']/360*2**20)%2**20;d=min(2**20-1,round((s['dec']+90)/180*2**20))
  place+=(a|d<<20).to_bytes(5,'little')
  m=[round(v*100) for v in s['motion']]
  if max(map(abs,m))>127:
   movers+=struct.pack('<Hhh',i,*[round(v*1000) for v in s['motion']]);m=[0,0]
  motion+=struct.pack('<bb',*m)
  if s['far']>=.03:far+=struct.pack('<HH',i,round(s['far']*1000))
 return (struct.pack('<HHhHHH',n,steps,first,len(movers)//6,len(far)//4,0)+struct.pack(f'<{steps}H',*count)+place+motion+
  bytes(max(0,min(255,round((s['bv']+.5)*50))) for s in stars)+bytes(s['type'] for s in stars)+movers+far)

def named(stars,path):
 own={}
 for line in open(path,encoding='utf8'):
  if line[0] in '#$':continue
  m=re.search(r'\bHR (\d+)\b',line[36:52])
  if m:own.setdefault(int(m.group(1)),line[18:36].strip())
 rows=[]
 for s in stars:
  sign=letters[s['bayer']]+s['part'] if s['bayer'] in letters else s['flamsteed']
  rows.append(own.get(s['hr'],'')+(':' if s['hr'] in own else '')+(sign+s['con'] if sign and s['con'] else ''))
 while not rows[-1]:rows.pop()
 return rows,sum(s['hr'] in own for s in stars)

constellations='''And Andromeda Andromedae|Ant Antlia Antliae|Aps Apus Apodis|Aqr Aquarius Aquarii|Aql Aquila Aquilae|Ara Ara Arae|Ari Aries Arietis
Aur Auriga Aurigae|Boo Boötes Boötis|Cae Caelum Caeli|Cam Camelopardalis Camelopardalis|Cnc Cancer Cancri|CVn Canes_Venatici Canum_Venaticorum
CMa Canis_Major Canis_Majoris|CMi Canis_Minor Canis_Minoris|Cap Capricornus Capricorni|Car Carina Carinae|Cas Cassiopeia Cassiopeiae
Cen Centaurus Centauri|Cep Cepheus Cephei|Cet Cetus Ceti|Cha Chamaeleon Chamaeleontis|Cir Circinus Circini|Col Columba Columbae
Com Coma_Berenices Comae_Berenices|CrA Corona_Australis Coronae_Australis|CrB Corona_Borealis Coronae_Borealis|Crv Corvus Corvi|Crt Crater Crateris
Cru Crux Crucis|Cyg Cygnus Cygni|Del Delphinus Delphini|Dor Dorado Doradus|Dra Draco Draconis|Equ Equuleus Equulei|Eri Eridanus Eridani
For Fornax Fornacis|Gem Gemini Geminorum|Gru Grus Gruis|Her Hercules Herculis|Hor Horologium Horologii|Hya Hydra Hydrae|Hyi Hydrus Hydri
Ind Indus Indi|Lac Lacerta Lacertae|Leo Leo Leonis|LMi Leo_Minor Leonis_Minoris|Lep Lepus Leporis|Lib Libra Librae|Lup Lupus Lupi|Lyn Lynx Lyncis
Lyr Lyra Lyrae|Men Mensa Mensae|Mic Microscopium Microscopii|Mon Monoceros Monocerotis|Mus Musca Muscae|Nor Norma Normae|Oct Octans Octantis
Oph Ophiuchus Ophiuchi|Ori Orion Orionis|Pav Pavo Pavonis|Peg Pegasus Pegasi|Per Perseus Persei|Phe Phoenix Phoenicis|Pic Pictor Pictoris
Psc Pisces Piscium|PsA Piscis_Austrinus Piscis_Austrini|Pup Puppis Puppis|Pyx Pyxis Pyxidis|Ret Reticulum Reticuli|Sge Sagitta Sagittae
Sgr Sagittarius Sagittarii|Sco Scorpius Scorpii|Scl Sculptor Sculptoris|Sct Scutum Scuti|Ser Serpens Serpentis|Sex Sextans Sextantis|Tau Taurus Tauri
Tel Telescopium Telescopii|Tri Triangulum Trianguli|TrA Triangulum_Australe Trianguli_Australis|Tuc Tucana Tucanae|UMa Ursa_Major Ursae_Majoris
UMi Ursa_Minor Ursae_Minoris|Vel Vela Velorum|Vir Virgo Virginis|Vol Volans Volantis|Vul Vulpecula Vulpeculae'''.replace('\n','|')

if __name__=='__main__':
 if len(sys.argv)!=3:sys.exit(__doc__)
 stars=read(sys.argv[1]);blob=bake(stars)
 rows,own=named(stars,sys.argv[2])
 known={c.split()[0] for c in constellations.split('|')}
 assert len(known)==88 and all(not s['con'] or s['con'] in known for s in stars)
 (out/'stars.bin').write_bytes(blob)
 (out/'star-names.js').write_text('''// Made by optics/stars.py: names of the stars in dist/stars.bin, in its order (the brightest first), parted by commas.
// "Vega:αLyr" has a name of the IAU (Working Group on Star Names, CC BY) and a letter of Bayer; "61Cyg" a number of Flamsteed.
export const names=`'''+','.join(rows)+'''`
// Short form, name, genitive.
export const constellations=`'''+constellations+'`\n',encoding='utf8')
 print(len(stars),'stars',len(blob),'bytes;',own,'with a name of the IAU,',sum(map(bool,rows)),'with any;',(out/'star-names.js').stat().st_size,'bytes of names')
