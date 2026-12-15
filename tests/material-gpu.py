"""Run the production WGSL scattering laws against independent optics and film checks."""
from pathlib import Path

import numpy as np
import wgpu

source = Path('dist/rays.wgsl').read_text() + """
// Use a synthetic light that reveals the selected shutter channel, the
// first random draw and the shared path budget in a single measurement.
var<private> channel:i32;
fn splitChannels()->bool{return true;}
fn preparePath(index:i32){channel=index;}
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
  return finishPath(vec3f(random()+f32(channel+1)*2.+f32(limit)));
}

@compute @workgroup_size(64)
fn probe(@builtin(global_invocation_id) id:vec3u){
  let k=id.x*5u;
  let mu=f32(id.x)/255.;
  let n=vec3f(0.,1.,0.);
  let d=vec3f(sqrt(max(0.,1.-mu*mu)),-mu,0.);
  let entry=dielectric(1.,1.52,mu);
  let exitWave=dielectric(1.52,1.,mu);
  let t=transmitRay(entry,d,n);
  pixels[k]=vec4f(entry.rs,entry.rp,unpolarized(exitWave),paneReflect(mu));
  pixels[k+1u]=vec4f(t,waterReflectance(mu));
  let filtered=filmTransmission(vec3f(mu),wingAbsorption());
  pixels[k+2u]=vec4f(filtered,unpolarized(dielectric(1.,1.,mu)));
  state=hash32(id.x+1u);
  quick=false;
  pixels[k+3u]=vec4f(radiance(vec3f(0.),d),f32(channel));
  quick=true;
  let facet=materialFacet(n,d,true,.8,.7);
  pixels[k+4u]=vec4f(radiance(vec3f(0.),d),length(facet-vec4f(n,1.)));
}
"""
d = wgpu.gpu.request_adapter_sync().request_device_sync()
module = d.create_shader_module(code=source)
pipe = d.create_compute_pipeline(layout='auto', compute=dict(module=module, entry_point='probe'))
params = np.zeros(1280, 'f')
params[1], params[1032] = 10, 9
uniforms = d.create_buffer_with_data(data=params, usage=wgpu.BufferUsage.STORAGE)
film = d.create_buffer(size=256*5*16, usage=wgpu.BufferUsage.STORAGE | wgpu.BufferUsage.COPY_SRC)
group = d.create_bind_group(layout=pipe.get_bind_group_layout(0), entries=[
    dict(binding=i, resource=dict(buffer=b, size=b.size)) for i, b in [(2, uniforms), (3, film)]])
cmd = d.create_command_encoder()
p = cmd.begin_compute_pass()
p.set_pipeline(pipe)
p.set_bind_group(0, group)
p.dispatch_workgroups(4)
p.end()
d.queue.submit([cmd.finish()])
values = np.frombuffer(d.queue.read_buffer(film), 'f').reshape(256, 5, 4)
assert np.isfinite(values).all()
mu = np.linspace(0., 1., 256)
sine = np.sqrt(1.-mu**2)


def fresnel(n):
    # Re-express the interface in terms of the transmitted normal wave vector.
    z = np.sqrt(n*n - sine*sine + 0j)
    return abs((mu-z)/(mu+z))**2, abs((n*n*mu-z)/(n*n*mu+z))**2


rs, rp = fresnel(1.52)
expected = np.stack([rs, rp, np.mean(fresnel(1/1.52), axis=0),
                     rs/(1+rs)+rp/(1+rp)], axis=1)
np.testing.assert_allclose(values[:, 0], expected, atol=2e-5)
np.testing.assert_allclose(values[:, 1, 0]*1.52, sine, atol=2e-6)
np.testing.assert_allclose(np.linalg.norm(values[:, 1, :3], axis=1), 1., atol=2e-6)
assert np.all(values[:, 1, 1] < 0.)
np.testing.assert_allclose(values[:, 1, 3], np.mean(fresnel(1.333), axis=0), atol=2e-6)
np.testing.assert_allclose(values[:, 2, :3], (1-mu[:, None])*[.64, .68, .72], atol=1e-7)
assert not np.any(values[:, 2, 3])
# Three lanes see identical RNG state and distinct poses at full depth 9.
assert np.all((11 <= values[:, 3, 0]) & (values[:, 3, 0] < 12))
np.testing.assert_allclose(np.diff(values[:, 3, :3], axis=1), 2., atol=2e-6)
assert np.all(values[:, 3, 3] == 2)
# A moving cloth needs just one lane at depth 1 and its mean facet normal.
assert np.all((1 <= values[:, 4, 0]) & (values[:, 4, 0] < 2))
assert not np.any(np.diff(values[:, 4, :3], axis=1)) and not np.any(values[:, 4, 3])
print('256 angles passed for glass, water, film, TIR, Snell and correlated channel dispatch.')
