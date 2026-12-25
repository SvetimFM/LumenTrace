"""Validate static previews before publishing. No client-side scripts required."""
from pathlib import Path
import sys, json, re, subprocess, shutil
from xml.etree.ElementTree import parse
from html.parser import HTMLParser
root=Path(sys.argv[1] if len(sys.argv)>1 else 'dist')
base='https://svetimfm.github.io/LumenTrace/'
urls={el.text for el in parse(root/'sitemap.xml').iter() if el.tag.endswith('}loc')}
class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.values={}
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta':
            k=a.get('property',a.get('name'))
            if k and 'content' in a:
                assert k not in self.values,k
                self.values[k]=a['content']
        if tag=='link' and a.get('rel')=='canonical':
            self.values['canonical']=a['href']
cards=set()
for page in sorted(root.glob('*.html')):
    doc=page.read_text()
    parser=Head();parser.feed(doc)
    tags=parser.values
    canonical=base+('' if page.name=='index.html' else page.name)
    assert canonical in urls and canonical==tags['canonical']==tags['og:url'],page
    assert tags['description'] and tags['og:title'] and tags['og:image:alt']
    assert tags['twitter:card']=='summary_large_image'
    src=tags['og:image']
    assert src.startswith(base+'cards/') and src==tags['twitter:image']==tags['og:image:secure_url']
    assert (tags['og:image:width'],tags['og:image:height'])==('1200','630')
    schema=json.loads(re.search(r'application/ld\+json">(.*?)</script>',doc)[1])
    assert schema['url']==canonical and schema['image']==src
    card=root/src[len(base):]
    assert card.stat().st_size<1_000_000
    if card not in cards:
        if shutil.which('identify'):
            assert subprocess.check_output(['identify','-format','%m %wx%h',str(card)])==b'JPEG 1200x630'
        else:
            stream,=json.loads(subprocess.check_output([
                'ffprobe','-v','error','-show_entries','stream=codec_name,width,height','-of','json',str(card)
            ]))['streams']
            assert stream==dict(codec_name='mjpeg',width=1200,height=630),(card,stream)
        cards.add(card)
assert len(cards)==16
# The guide is published with the source. A renamed test or header must not
# leave a command that cannot run.
guide=Path('README.md').read_text()
for name in sorted(set(re.findall(r'\b(?:tests|optics|tools)/[\w-]+\.(?:mjs|cjs|py|sh|h)\b',guide))):
    assert Path(name).is_file(),('README.md',name)
if root!=Path('dist'):
    versions=set()
    for page in [*root.glob('*.js'),*root.glob('*.html')]:
        for name,rev in re.findall(r"""['"]((?:\./)?[\w-]*\.(?:js|css|frag|wgsl|bin|wasm|webp))(\?v=[0-9a-f]{12})?['"]""",page.read_text()):
            if name=='.wgsl' or (root/name).is_file():
                assert rev,(page,name)
                versions.add(rev)
    assert len(versions)==1
    revision,=versions
    # An old map changes the identity of a picked site even with the
    # correct camera and WASM. Check both literal and composed requests.
    inputs=0
    for page in [*root.glob('*.js'),*root.glob('*.css'),*root.glob('*.html')]:
        text=page.read_text()
        for asset,version in re.findall(
            r'''((?<=['"])(?:\./)?portrait\.(?:glb|jpg)|\./(?:locations|cities)/[\w-]+\.json|\./(?:locations/|cities/|land/(?:ground|cover)-)['"]\s*\+[\w. ]+\+\s*['"]\.(?:json|webp)|inter\.woff2)(\?v=[\da-f]{12})?['")]''',text
        ):
            assert version==revision,(page,asset,version,revision)
            inputs+=1
        # A file whose name is put together may not slip through.
        for name,rest in re.findall(r"""['"](\./[\w/-]*)['"]\s*\+([^;]{0,60})""",text):
            assert name=='./cards/' or revision in rest,(page.name,name,'has no revision')
    # Two addresses of one module are two modules, each with a state of its own.
    imports=0
    for page in root.rglob('*.js'):
        text=page.read_text()
        for name,rev in re.findall(r'''(?:\bfrom\s*|\bimport\s*\(?\s*)['"`](\.{1,2}/[^'"`?]+\.js)(\?v=[\da-f]{12})?['"`]''',text):
            assert rev==revision,(str(page.relative_to(root)),name,'has no revision')
            imports+=1
    assert imports>500,imports
    assert inputs>=12,inputs
    assert (root/'.nojekyll').read_bytes()==b''
    assert not (root/'frame-test.html').exists()
    print(inputs,'additional scene and font references on revision',revision[3:])
print(len(urls),'canonical pages,',len(cards),'large JPEG cards, Open Graph, Twitter and structured data passed.')
