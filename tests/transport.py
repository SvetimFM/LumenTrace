"""Run the four-event test in tests/transport.c through the live WGSL loop."""
from pathlib import Path
import numpy as np
import wgpu

common = Path("dist/rays.wgsl").read_text()
source = common.split("@compute")[0] + common.split("// BEGIN generated surface query")[1]
source += """
var<private> tint:vec3f;
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event {
  if (depth>limit || medium!=depth-1 || pathLength!=2.*f32(depth) ||
      length(p-vec3f(0.,0.,pathLength))>0. || diffuseCone!=0.) {
    return finishPath(vec3f(1000.));
  }
  if (depth==4) { return finishPath(vec3f(4.,8.,16.)); }
  return scatterPath(vec3f(1.),select(vec3f(1.),tint,depth==3),p+2.*d,d,depth);
}
@compute @workgroup_size(64)
fn probe(@builtin(global_invocation_id) id:vec3u){
  let n=vec3f(0.,1.,0.);
  state=hash32(id.x+1u);
  let r=cosineRay(n);
  let direction=vec3f(0.,0.,1.);
  tint=vec3f(.5,.125,.25);
  quick=true;
  pixels[id.x*5u]=vec4f(r,diffuseCone);
  let preview=integrate(vec3f(0.),direction,32);
  pixels[id.x*5u+1u]=vec4f(preview,pathLength);
  quick=false;
  let truncated=integrate(vec3f(0.),direction,2);
  pixels[id.x*5u+2u]=vec4f(truncated,pathLength);
  let standard=integrate(vec3f(0.),direction,32);
  pixels[id.x*5u+3u]=vec4f(standard,pathLength);
  tint=vec3f(.06,.03,.015);
  let dim=integrate(vec3f(0.),direction,32);
  pixels[id.x*5u+4u]=vec4f(dim,pathLength);
}
"""
count = 65536
device = wgpu.gpu.request_adapter_sync().request_device_sync()
module = device.create_shader_module(code=source)
pipeline = device.create_compute_pipeline(layout="auto", compute=dict(module=module, entry_point="probe"))
output = device.create_buffer(size=count * 5 * 16, usage=wgpu.BufferUsage.STORAGE | wgpu.BufferUsage.COPY_SRC)
params = device.create_buffer(size=1408*4, usage=wgpu.BufferUsage.STORAGE)
group = device.create_bind_group(layout=pipeline.get_bind_group_layout(0),
    entries=[dict(binding=2, resource=dict(buffer=params, size=params.size)), dict(binding=3, resource=dict(buffer=output, size=output.size))])
encoder = device.create_command_encoder()
p = encoder.begin_compute_pass()
p.set_pipeline(pipeline)
p.set_bind_group(0, group)
p.dispatch_workgroups(count // 64)
p.end()
device.queue.submit([encoder.finish()])
frames = np.frombuffer(device.queue.read_buffer(output), "f").reshape(count, 5, 4)
assert np.isfinite(frames).all()
rays = frames[:, 0, :3]
assert (frames[:, 0, 3] > 0).all() and (rays[:, 1] >= 0).all()
# Device sin/cos approximations need not sum in quadrature to exactly one.
# SwiftShader's maximum length error here is about 1.9e-4.
assert np.max(np.abs(np.linalg.norm(rays, axis=1) - 1)) < 5e-4
assert np.allclose(rays.mean(axis=0), [0, 2/3, 0], atol=.008)
assert (frames[:, 1] == [6, 5, 8, 8]).all()
assert (frames[:, 2] == [3, 3, 3, 4]).all()
for index, expected, rgb in [(3, .5, [8, 6, 12]), (4, .12, [6, 6, 6])]:
    frame = frames[:, index]
    reached = frame[:, 3] == 8
    assert abs(reached.mean() - expected) < .008
    assert np.allclose(frame[reached, :3], rgb, atol=1e-5)
    assert (frame[~reached] == [4, 4, 4, 6]).all()
    print(f"WGSL path survival {reached.mean():.3%} vs {expected:.0%}, compensated RGB passed.")
