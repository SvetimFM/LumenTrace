"""Create the azimuth / roof elevation table used for Seattle's night panorama.
Pass an OpenStreetMap 0.6 JSON map extract for -122.3497,47.604,-122.332,47.616.
"""
import json,math,sys
data=json.load(open(sys.argv[1]))['elements']
# Virtual viewpoint southwest of the downtown grid. X runs along the waterfront.
def project(n):
    a,b=(n['lon']+122.34085)*75049,(n['lat']-47.61)*111195
    return .68*a-.733*b,.733*a+.68*b+1080
nodes={n['id']:project(n) for n in data if n['type']=='node'}
result=[]
for p in data:
    t=p.get('tags',{})
    if p['type']!='way' or 'building' not in t:continue
    q=[nodes[i] for i in p['nodes'] if i in nodes]
    if len(q)<4:continue
    x,z=map(lambda c:sum(c)/len(c),zip(*q))
    if z<180:continue
    left,right=map(lambda f:1024+f(math.atan2(a,b) for a,b in q)*2048/(2*math.pi),(min,max))
    if right-left<1 or left>1250 or right<798:continue
    try:h=float(t.get('height','').split(' ')[0])
    except ValueError:
        try:h=float(t['building:levels'])*3.35
        except (KeyError,ValueError):h=5+(p['id']%13)
    # Stylized low slope from shore. No elevation raster is used.
    height=math.sin(math.atan2(h+max(0,z-750)*.03,math.hypot(x,z)))
    result.append([z,round(left,2),round(right,2),round(height,5)])
with open('optics/skyline.h','w') as out:
    print('// © OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright',file=out)
    print('// Projected azimuth bounds in texels and sine of roof elevation, near to far.',file=out)
    print('static const float roofs[][3]={',file=out)
    for d,l,r,h in sorted(result):print('{%g,%g,%g},'%(l,r,h),file=out)
    print('};',file=out)
print(len(result),'building silhouettes')
