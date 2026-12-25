"""Generate the pass that finds the first surface at every output pixel.

An outline is geometry, not light. A moving frame can trace about one path for
fifty pixels, and finding edges with those paths leaves them ragged. The camera
tree already lists every solid in view from front to back, so the rasterizer can
draw them. It solves plain boxes and triangles by itself. All other solids run
the kernel's own intersection code inside their bounding box, so both methods
see the same surface. This file only cuts that code out of the kernel.

Texture is not light either, and by day the light on a matte surface is a
formula but for one question: does it see the sun? A second pass visits every
pixel once and runs the lines of the kernel's shade() up to the lamps. It
writes that look with the distance, name and ground velocity of the surface, as
in the kernel's motion guide. The rays then only measure what the formula leaves
out: lamps, reflections, rooms and light through leaves. Solids that name a
substance have a pipeline of their own in this pass, so that a pixel only pays
for the materials it can meet.

What the planet shows around a place, and from the air all of it, is a formula as
well (planetGround in the kernel), so it has a painter too. An eye above the clouds
looks through them. They are found for every fourth pixel, like those of the sky.

A shadow's outline is geometry as well. The same solids are drawn once more as
the sun sees them. That map only says which solids to try. Whether one of them
covers the sun from a given point is decided by the kernel's intersection code,
so that a shadow is as sharp as the solid that casts it.

The same holds for what the ground mirrors. Streets and open water are level, so
one more view from below them shows it, and a ripple only decides where in that
view a pixel looks. The look of a mirror is the look of what it shows.

A window does both. It is left out of the surfaces, so that the world behind it
is as sharp as anywhere else, and laid over them: how much it lets through is a
formula, and what it mirrors is one more view, for the eye behind its plane.

Grass blades and linked flower beds are finer than a pixel. They are only
marked, and stay with the memory of traced points.
"""
import re
from pathlib import Path
from excerpt import declarations,reachable,cut
root=Path('dist')

rays=declarations((root/'rays.wgsl').read_text())
city=declarations((root/'viewfinder.wgsl').read_text())
# One leaf of one tree (which 0 or 1), or the analytic world (which 2).
one=city['districtQuery']
one=cut(one,'fn districtQuery(p:vec3f,d:vec3f,shadow:bool,primary:bool,cutoff:f32,lamp:u32,receiver:u32,list:u32,below:bool)->Hit{',
 'fn leafQuery(p:vec3f,d:vec3f,cutoff:f32,which:i32,node:u32,slack:f32,made:bool)->Hit{\n let shadow=casting;let primary=!casting&&glass.x>0.&&!whole;let lamp=0u;let receiver=casterOf;let list=0u;let below=false;')
one=cut(one,'if(u[63]>0.){','if(made||which<2){}else if(u[63]>0.){')
one=cut(one,'let through=primary&&quick&&(u32(u[1019])&128u)!=0u;','let through=false;')
one=cut(one,'for(var layer=0;layer<2;layer++){','for(var layer=which;layer==which&&which<2;layer=9){')
one=cut(one,'var j=0u;var best=0u;','var j=node;var best=0u;')
# The sun's view names a solid by the place where it is kept.
one=cut(one,'let l=load4(base+1u+index*2u,dyn);let b=load4(base+2u+index*2u,dyn);',
 'var l=vec4f(0.);var b=vec4f(0.,0.,0.,f32(4u*index));if(!casting){l=load4(base+1u+index*2u,dyn);b=load4(base+2u+index*2u,dyn);}')
one=cut(one,'while(j<end){','while(j==node){')
# The rasterizer has already decided that a pixel shows this leaf. Its own
# rounding at the rim must not lose the hit again.
one=cut(one,'if(max(.001,most(min(r,q)))>min(','if(slack==0.&&!casting&&max(.001,most(min(r,q)))>min(')
one=cut(one,'if(bary.x< -.000004||bary.y< -.000004||bary.x+bary.y>1.000004||','if((slack==0.&&(bary.x< -.000004||bary.y< -.000004||bary.x+bary.y>1.000004))||')
one=cut(one,'if(x>=0.&&y>=0.&&x+y<=1.){','if(slack>0.||(x>=0.&&y>=0.&&x+y<=1.)){')
one=cut(one,'dist=most(e);if(dist>least(max(lo,hi))){','dist=most(e);if(slack==0.&&dist>least(max(lo,hi))){')
# The sun is a disc. For boxes and roofs, how much of it they cover is a formula.
one=cut(one,'let e=min(lo,hi);dist=most(e);','if(casting&&t!=10&&t!=11&&t!=19&&!(t==7&&(a.z==93.||a.z==95.||a.z==96.))){eclipsed+=boxEclipse(lo,hi,y,h.t,localTo(spanX,z.w,a.x,tilt),localTo(spanY,z.w,a.x,tilt));continue;}\n       let e=min(lo,hi);dist=most(e);')
one=cut(one,'if(slack>0.||(x>=0.&&y>=0.&&x+y<=1.)){','if(casting&&t==2){eclipsed+=flatEclipse(vec3f(m.x,0.,m.y),vec3f(n.x,0.,n.y),vec2f(x,y),d,dist);continue;}\n      if(slack>0.||(x>=0.&&y>=0.&&x+y<=1.)){')
one=cut(one,'let bary=flatHit(o,d,ab,ac);',
 'let bary=flatHit(o,d,ab,ac);\n      if(casting&&t!=20){skins=skins||t==26;if(bary.z>.00002&&bary.z<h.t){let part=flatEclipse(ab,ac,bary.xy,d,bary.z);eclipsed+=part;if(part>0.&&t==21){beside=max(beside,sunRadius*bary.z);}}continue;}')
one=cut(one,'var c:Turned;','''if(casting&&!outlining&&(t!=22||a.w<256.)&&!(t==25&&a.z==96.)){
          let sx=localTo(spanX,z.w,a.x,tilt);let sy=localTo(spanY,z.w,a.x,tilt);
          if(t==22){eclipsed+=turnedEclipse(x,y,z.xyz,a.w,h.t,sx,sy);}
          else if(t==24){eclipsed+=limbEclipse(x,y,z.xyz,a.w,h.t,sx,sy);}
          else{eclipsed+=hullEclipse(x,y,z.xyz,a.w,h.t,sx,sy);}
          continue;
        }
        var c:Turned;''')
one=cut(one,'if(c.t<=.001||c.t>h.t','brim=c.brim;\n        if(c.t<=.001||c.t>h.t')
# Where the leaf is known to name a substance (made), the compiler can drop all
# that such a solid never is.
for part in ('if(t==4&&u[1914]>0.){','if(t==9&&a.z==129.){','if(t==9&&leafSheet(','if((t==10||t==11)&&','if(t==7&&(a.z==93.||'):
    one=cut(one,part,part.replace('if(','if(!made&&',1))
one=cut(one,'let isTree:bool=t==9&&','let isTree:bool=!made&&t==9&&')
# One leaf at a time is the other case: here the branch saves a fiftieth.
one=cut(one,"""      let across=cross(ab,ac);
      h.n=normalize(select(select(across,-across,dot(across,d)>0.),bent,t==20));
""","""      h.n=normalize(facing);
""")
one=re.sub(r'let bent=([^;]*);',r"""var facing=cross(ab,ac);
      if(!made&&t==20){facing=\1;}
      else if(dot(facing,d)>0.){facing=-facing;}""",one)
# The half of shade() that is a formula.
look=city['shade'].split('if(quick&&(land||!below)&&(!bounce||reflecting)){addLook(')
if len(look)!=2:raise ValueError('Expected one end of the material')
look=look[0]+'return '+look[1][:look[1].index(',bounce);')]+';\n}'
look=cut(look,'fn shade(p:vec3f,d:vec3f,h:Hit,bounce:bool,indirect:bool,budget:i32,wetMirror:bool,topography:Relief,below:bool)->vec3f{',
 'fn ownLook(p:vec3f,d:vec3f,h:Hit,wetMirror:bool)->vec3f{\n let bounce=false;let indirect=false;let budget=1;let topography=Relief(vec3f(0.),0.);')
def swap(text,begin,end,inside):
    if text.count(begin)!=1 or end not in text.split(begin)[1]:raise ValueError('Expected one '+begin)
    before,after=text.split(begin)
    return before+inside+end+after.split(end,1)[1]
look=swap(look,' let asks=Asks(',' let open=ambient;',
 # The map of shadows is seen from the sun and cannot say what stands above a place.
 ' var direct=vec3f(0.);var lit=0.;\n if(lies>0.){a=mix(a,snow,lies*outside);}\n if(sunlit&&(land||sunOrMoon())&&cosine>0.&&wiSun.y>0.){\n   let reach=54000.;let own=select(0u,h.triangle,land);\n'
 '   let through=sunThrough(start,wiSun,reach,own);\n   sunShare=most(through);lit=cosine*sunShare;\n'
 '   let beam=sunlight*leafGlow*through*(cosine/directBeam.w)*cloudShadow(pos);\n   direct=beam;catchLight(beam,wiSun,.0000054,n,d);\n   if(t==4){glints+=direct*sunInWater(n,d,wiSun,cosine);}\n }\n')
# What names a substance is painted by a pipeline of its own (named, see
# optics/sight.wgsl). Neither of the two knows the materials of the other.
look=cut(look,'var made=madeOf(h.kind,h.prop,h.tilt);','var made=select(-1,madeOf(h.kind,h.prop,h.tilt),named);')
look=cut(look,'if(t==4||below){warm=','if(t==4){warm=')
look=cut(look,'let walled=t==1&&','let walled=named&&t==1&&')
look=cut(look,'let land=t==20;','let land=!named&&t==20;')
look=cut(look,'let sheet:bool=t==9&&','let sheet:bool=!named&&t==9&&')
look=cut(look,'let lamina:bool=sheet||(t==9&&','let lamina:bool=sheet||(!named&&t==9&&')
look,plain=re.subn(r'\}else\{(?=\s*let sx=)','}else if(!named){',look)
begin,end=look.index('if(made>=0&&t!=3&&!walled){'),look.index(' if(!land){n=siteNormal(n,topography);')
def apart(m):
    if m[2]=='t==1':return m[0]
    return m[1]+('t==3||(!named&&(t==0||t==16))' if m[2]=='t==0||t==3||t==16' else '!named&&'+('('+m[2]+')' if '||' in m[2] else m[2]))+m[3]
chain,heads=re.subn(r'(?m)^( \}?else if\()(.*?)(\)\{)',apart,look[begin:end])
if plain!=1 or heads<18:raise ValueError('Expected the chain of materials')
look=look[:begin]+chain+look[end:]
# The part of planetStep() that looks past the horizon.
begin,end=' let b=dot(p,d)+earthR*d.z;',' let t=max(0.,c)/(-b+sqrt(disc));\n if(medium== -1'
if city['planetStep'].count(begin)!=1 or city['planetStep'].count(end)!=1:raise ValueError('Expected one open sky')
open_sky=begin+city['planetStep'].split(begin)[1].split(end)[0]
open_sky,ends=re.subn(r'return finishPath\((.*)\);',r'return vec4f(\1,1.);',open_sky)
if ends<2:raise ValueError('Expected the ends of a path')
open_sky='fn openSky(p:vec3f,d:vec3f)->vec4f{\n let polar=polarStar();let ours=placeShare();let bright=select(1.,airGain,ours>0.);let medium=-1;\n'+open_sky+' return vec4f(0.);\n}\n'
# Both skies lay the clouds of the vault map over what is behind them.
def under(text,clouds):
    if text.count(clouds)!=1:raise ValueError('Expected one layer of clouds')
    return text.replace(clouds,'overcast('+clouds.split('(',1)[1].split(',')[0]+')')
def split(text,line,becomes):
    if text.count(line)!=1:raise ValueError('Expected one '+line)
    return text.replace(line,becomes)
# What is smooth in the open sky, with the share of the light from behind it.
layers=split(open_sky,' var background=daylight+(solar+tr*beyond)*(1.-cloud)+tr*layer;',' var seen=vec4f(daylight+tr*layer,1.-cloud);')
layers=split(layers,'background=overIce(background,sitePoint(p),streetVector(d));','let ice=highIce(sitePoint(p),streetVector(d));seen=vec4f(ice.xyz+ice.w*seen.rgb,ice.w*seen.a);')
layers=split(layers,'background=cloudLight(background,sitePoint(p),streetVector(d),cloudReach,quick);','let near=overlay(sitePoint(p),streetVector(d),cloudReach);seen=vec4f(near.xyz+near.w*seen.rgb,near.w*seen.a);')
# The bow stands in front of the clouds, so it goes into the layer that has them.
layers=split(layers,'background+=bowLight(streetVector(d));','seen=vec4f(seen.rgb+bowLight(streetVector(d)),seen.a);')
layers=split(layers,'return vec4f(background*select(1.,u[51],medium== -2),1.);','return seen;')
# A flash is sharp and stands behind the clouds.
layers=split(layers,'     background+=boltLight(streetVector(d));\n','')
layers=split(layers,'fn openSky(','fn smoothSky(')
# Of warmth the smooth part is all there is.
layers=split(layers,'return vec4f(warmVault(p,d),1.);','let near=overlay(sitePoint(p),streetVector(d),cloudReach);return vec4f(near.xyz+near.w*warmSky(streetVector(d).y),0.);')
# And what is sharp: the sun and the stars. Seen from above the high clouds, all of the
# sky is: the air at the edge of the Earth and the clouds in it are a few pixels thin.
sharp=split(open_sky,' var background=daylight+(solar+tr*beyond)*(1.-cloud)+tr*layer;',
 ' var background=daylight+(solar+tr*beyond)*(1.-cloud)+tr*layer;\n if(!whole){background=overcast(solar+tr*beyond);}')
sharp=split(sharp,'background=overIce(background,sitePoint(p),streetVector(d));','')
sharp=split(sharp,'background=cloudLight(background,sitePoint(p),streetVector(d),cloudReach,quick);','')
sharp=split(sharp,'background+=bowLight(streetVector(d));','')
sharp=split(sharp,'return vec4f(warmVault(p,d),1.);','return vec4f(select(vault.rgb,vec3f(warmSky(streetVector(d).y)),p.z>topKm),1.);')
def line_of(text,start):
    at=[l for l in text.split('\n') if l.strip().startswith(start)]
    if len(at)!=1:raise ValueError('Expected one '+start)
    return at[0]
above=[line_of(sharp,line) for line in ('let clouds=','let cloud=','let layer=')]
for line in above[:2]:sharp=split(sharp,line+'\n','')
sharp=split(sharp,above[2],' var cloud=0.;var layer=vec3f(0.);\n if(whole){\n'+
 '\n'.join([above[0]]+[line.replace('let ','',1) for line in above[1:]])+'\n }')
# The air of the whole ray also matters in front of the stars.
air=line_of(sharp,'let daylight=')
sharp=split(sharp,air,' let whole=p.z>topKm;var daylight=vec3f(0.);airLeft=vec3f(1.);\n if(whole||(high>0.&&day*rho<.4)){'+air.strip().replace('let ','',1)+'}')
open_sky=layers+sharp
plain_sky=under(city['sky'],'cloudLight(col,p,d,cloudReach,quick||pathDepth>0)').replace('fn sky(','fn plainSky(')
# From above its low clouds are found with those of all else (layers).
look=cut(look,'let clouds=lowerClouds(p,d,h.t,quick||bounce);','let clouds=cloudsUpTo(p,d,h.t,true);')
look=cut(look,'if(t<0){return skyMet;}','if(!named&&t<0){return plainSky(p,d,indirect);}')
# Several starting points for the steps through a cloud, instead of the path's own.
march=cut(city['cloudSegment'],'let shift=select(unit(state^0x3ba1bc29u),.5,quick);','let shift=cloudShift;')
march=cut(march,'if(body< -.06){','cloudNear=max(cloudNear,body);\n     if(body< -.06){')
beams=cut(city['beamed'],'let shift=select(unit(state^0x51c64e6du),.5,quick);','let shift=.5;')
linked=declarations(Path('optics/linked.wgsl').read_text())
own=declarations(one+look+march+'\n'+beams+'\n'+open_sky+plain_sky+'\n'+linked['refinedAt']+Path('optics/sight.wgsl').read_text())
text=reachable(['outline','triangle','face','facet','solid','screen','world','veil','mark','clouds','layers','fore','sorted','paint','globe',
 'eclipse','eclipseFlat','blocker','blockerSolid','sheet','glaze'],rays,city,own)
# Every pass belongs to a moving view.
text=cut(text,'var<private> quick:bool;\n','')
text=re.sub(r'\bquick\b','true',text)
# A GPU keeps uniform memory closer at hand than storage. With the parameters
# there, painting takes a fifth less time. Lists of lamps can be longer than a
# uniform may be. They are read where a place is computed, and stay in storage.
def fixed(i):return f'fixed[{i>>2}].'+'xyzw'[i&3] if i<2360 else f'u[{i}]'
text=re.sub(r'(?<![\w.])rgb\((\d+)u\)',lambda m:'vec3f('+','.join(fixed(int(m[1])+k) for k in range(3))+')',text)
text=re.sub(r'(?<![\w.])u\[(\d+)u?\]',lambda m:fixed(int(m[1])),text)
text=split(text,'@group(0) @binding(14) var<uniform> glass:Glass;','@group(0) @binding(8) var<uniform> fixed:array<vec4f,590>;\n@group(0) @binding(14) var<uniform> glass:Glass;')
(root/'sight.wgsl').write_text('// Generated by optics/sight.py from the street kernel and optics/sight.wgsl.\n'+text+'\n')
