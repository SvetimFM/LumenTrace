"""Rebuild static page titles and link previews after editing dist/index.html."""
from pathlib import Path
from html import escape
import json,re
out=Path('dist')
origin='https://svetimfm.github.io/LumenTrace/'
scenes=[
 ('streets','Earth','LumenTrace · Field Light','Choose a landing on Earth. Follow the light from the Seattle waterfront to a bee’s wing, or build and photograph a world of your own.','Clouds over the Pacific Northwest viewed from orbit'),
 ('rain-glass','Rain Glass','Rain Glass · The world inside a drop','Photograph a landscape or a city through wet glass. Focus on a bead to see the inverted view, then watch drops merge and leave trails.','Sunlit sandstone and blue sky inverted inside drops on glass'),
 ('drop','Living Drop','Living Drop · A microscopic world','Swim through a suspended colony of diatoms, ciliates and luminous filaments. Freeze the current and frame a photograph, or open one of nine microscope slides.','Light filters through suspended microscopic life'),
 ('pavilion','The Pavilion','The Pavilion · Walk inside your photographs','Walk beneath the rings of a planet through a gallery of twelve worlds. Step into a print, make your own photographs and find them hanging in the hall.','A ringed planet rising over a circular gallery of luminous prints and reflections'),
 ('estuary','Tidal City','Tidal City · A generated waterfront','Explore quays, streets and canal bridges. Photograph a moored boat against the skyline or rise above the rooftops.','A boat beside a quay under the arc of a bridge at dusk'),
 ('orbit','Far Meridian','Far Meridian · Photograph a ringed planet','Photograph a fictional moon base beneath a gas giant. Change the lens, walk through the gates or generate a new sky.','A ringed planet over an illuminated observation station'),
 ('quay','Glass Quay','Glass Quay · A rainy city at blue hour','Walk from shopfronts to the waterfront. Frame passing headlights in wet pavement or photograph the avenue through a drop on glass.','Lit shop windows and street lamps reflecting in a rain-soaked avenue'),
 ('alpine','Mirror Lake','Mirror Lake · Alpine landscape photography','Frame the snow line between trees, follow the rocky shore and photograph the mountain reflection in rippling water.','Snowy ridges across a lake framed by leaves and shoreline rocks'),
 ('canyon','Red Narrows','Red Narrows · Light on sandstone','Follow the light across layered cliffs, broken ledges and desert scrub. Change the seed to carve another valley.','Late sunlight on broken sandstone cliffs above desert plants'),
 ('nocturne','Nocturne','Nocturne · Interactive cloth and motion photography','Pull a shimmering sheet of silk over a lake. Turn on sound, rewind a gesture, then expose three moments in red, green and blue.','Aurora silk reflected on a lake beneath a solar eclipse'),
 ('flowers','Flowers','Flower photography with a virtual Helios-44M','Bend flowers in a breeze, send a gust through the garden and freeze the motion. Photograph the petals with a simulated Helios-44M lens.','A flower captured with the virtual Helios lens'),
 ('portrait','Portrait','Portrait lighting simulator · Three studio lights','Practise portrait lighting on a 3D head scan. Move the key, fill and rim lights, change gels and soften shadows with a larger light source.','A portrait model lit with a soft key light'),
 ('macro','Macro','Macro photography simulator · Focus and depth of field','Study a miniature world up close. Move focus by fractions of a millimetre, stop down the virtual lens and compare sensor formats.','A close view of the macro scene with shallow depth of field'),
 ('glass','Glass tide','Glass and water · Ray tracing photography studio','Arrange glass prisms and spheres over water. Trace reflection, refraction and dispersion through the lens of a virtual camera.','Ray-traced glass shapes and reflections at sunset')]
rain=('after-rain','After Rain','After Rain · Glass above Shibuya','Look through a crystal sphere at Tokyo after dark. Walk around it, move the lights and photograph the refracted skyline.','A crystal sphere turns a rain-soaked city upside down between cyan and rose lights')
other=[('explore','Explore','Explore LumenTrace · Sixteen photography experiences','Start in orbit or choose a place, a subject or a lighting study.','Silk above dark water'),('research','Field notes','How LumenTrace renders long rays and moving subjects','Explore camera-aware acceleration, sampling, path lengths and the limits of browser-based ray tracing.','Shibuya crossing in the LumenTrace renderer'),('lab','Optics lab','Lumen optics lab · Interactive ray tracing sandbox','Experiment with rays, glass, mirrors and water in an interactive optics sandbox.','Glass and water in LumenTrace')]
def url(k):return origin+('' if k=='streets' else k+'.html')
def head(row):
 k,name,title,desc,alt=row
 if not title.startswith('LumenTrace'):title+=' · LumenTrace'
 hero={'streets':'earth','explore':'nocturne','research':'streets','lab':'glass'}.get(k,k)
 img=origin+'cards/'+hero+'.jpg'
 t=escape(title);d=escape(desc);a=escape(alt)
 schema={'@context':'https://schema.org','@type':'CollectionPage' if k=='explore' else 'TechArticle' if k=='research' else 'WebApplication','name':title,'url':url(k),'description':desc,'image':img,'inLanguage':'en'}
 if schema['@type']=='WebApplication':schema.update(applicationCategory='MultimediaApplication',operatingSystem='Any',browserRequirements='JavaScript and WebAssembly',isAccessibleForFree=True)
 return f'''<!-- social -->
<title>{t}</title>
<meta name="description" content="{d}">
<link rel="canonical" href="{url(k)}">
<link rel="sitemap" type="application/xml" href="{origin}sitemap.xml">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="LumenTrace">
<meta property="og:url" content="{url(k)}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{d}">
<meta property="og:image" content="{img}">
<meta property="og:image:secure_url" content="{img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{a}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{t}">
<meta name="twitter:description" content="{d}">
<meta name="twitter:image" content="{img}">
<meta name="twitter:image:alt" content="{a}">
<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False)}</script>
<!-- /social -->'''
def patch(s,row):
 return re.sub(r'<!-- social -->.*?<!-- /social -->|<title>.*?</title>',lambda m:head(row),s,count=1,flags=re.S)
base=(out/'index.html').read_text()
for scene in scenes+[rain]:
 k,label,title,desc,alt=scene
 s=patch(base,scene)
 s=re.sub(r"--plate:url\('cards/[a-z-]+.jpg'\)", f"--plate:url('cards/{k}.jpg')",s)
 if k=='streets':s=s.replace("--plate:url('cards/streets.jpg')","--plate:url('cards/earth.jpg')")
 s=re.sub('<body[^>]*>',f'<body data-scene="{k}">',s,count=1)
 s=re.sub(r'<noscript>.*?</noscript>\n?', '',s,flags=re.S)
 s=s.replace('<header>',f'<noscript><h1>{escape(title)}</h1><p>{escape(desc)} Enable JavaScript to use the camera.</p><a href="explore.html">Explore LumenTrace</a></noscript>\n<header>',1)
 (out/('index.html' if k=='streets' else k+'.html')).write_text(s)
for row in other[1:]:
 f=out/(row[0]+'.html')
 if row[0]=='lab':
  body=base.replace('data-scene="streets"','data-scene="lab"').replace("url('cards/earth.jpg')","url('cards/glass.jpg')")
  body=re.sub(r'<noscript>.*?</noscript>', '<noscript>Enable JavaScript to use the light table.</noscript>',body,flags=re.S)
  f.write_text(patch(body,row))
 else:
  f.write_text(patch(f.read_text(),row))
cards='\n'.join(f'<a href="{k+".html" if k!="streets" else "./"}"><img alt="{alt}" width="1200" height="630" src="cards/{k}.jpg"><h2>{name} ↗</h2><p>{desc}</p></a>' for k,name,t,desc,alt in [scenes[0],rain]+scenes[1:])
cards=cards.replace('src="cards/streets.jpg"','src="cards/earth.jpg"')
cards+='\n<a href="./?city=tokyo"><img alt="Shibuya at night" width="1200" height="630" src="cards/streets.jpg"><h2>Street photography ↗</h2><p>Walk urban streets with a virtual camera, follow the traffic and photograph the city after dark.</p></a>'
(out/'explore.html').write_text('''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="iris.svg">'''+head(other[0])+'''
<style>
@font-face{font-family:Inter;src:url(inter.woff2);font-display:swap}*{box-sizing:border-box}
body{max-width:1190px;margin:auto;padding:30px 5vw 70px;background:#0f1012;color:#f3f3f6;font:15px/1.55 Inter,system-ui,sans-serif}
a{color:inherit;text-decoration:none}header,nav,header a{display:flex;align-items:center;gap:12px}header{justify-content:space-between;padding-bottom:25px;border-bottom:1px solid #ffffff20;font-size:18px;font-weight:550}
nav{font-size:14px;color:#ff986a;gap:18px;flex-wrap:wrap}h1{letter-spacing:-.055em;font-size:clamp(36px,6vw,64px);font-weight:500;line-height:1.06;margin:56px 0 38px}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:36px 22px}
main img{width:100%;height:auto;border-radius:14px;display:block}h2{font-size:21px;font-weight:550;margin:14px 0 5px;letter-spacing:-.03em}p{margin:0;color:#bcbcc4}a:hover h2,header a:hover{color:#ffa073}
footer{margin-top:42px;border-top:1px solid #ffffff20;padding-top:20px}footer p{font-size:13px;margin-top:16px}
</style></head><body>
<header><a href="./"><img src="iris.svg" width="28" height="28" alt="">LumenTrace</a><nav><a href="https://lumen-raylab-7pa.sorason.chatgpt.site/?daily=1">Daily frame</a><a href="research.html">Field notes</a></nav></header>
<h1>Through the lens</h1>
<main>'''+cards+'''</main>
<footer><nav><a href="lab.html">Optics lab ↗</a><a href="credits.txt">Data and credits</a><a href="https://github.com/SvetimFM/LumenTrace">GitHub ↗</a></nav>
<p>Photographs stay in your browser unless you publish a daily exposure. Path tracing runs on your device using WebAssembly, with WebGPU acceleration for compatible views.</p></footer></body></html>''')
(out/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('  <url><loc>'+url(k)+'</loc></url>\n' for k,*_ in scenes+[rain]+other)+'</urlset>\n')
