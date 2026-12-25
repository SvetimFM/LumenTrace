// What the alpha of a kept picture holds.
//
// Reading a picture between its pixels costs it sharpness. A pan does that in
// every frame, and nobody would notice once, but sixteen times are plain to
// see. The cost is known: it only depends on where between the pixels a read
// falls. So beside the evidence behind a colour (60 steps of a sixth of an
// octave) alpha keeps what is left of a pattern four pixels long, for either
// axis in 32 steps, and the display gives the rest back. Together they fill
// the finite half floats.
struct Ledger{n:f32,left:vec2f}
fn ledgerOf(alpha:f32)->Ledger{
 let bits=pack2x16float(vec2f(alpha,0.))&0xffffu;
 let code=select(max(bits,1024u)-1024u,bits-3072u,bits>=33792u);
 return Ledger(exp2((f32(code>>10u)-33.)/6.5),1.-vec2f(vec2u(code>>5u,code)&vec2u(31u))/48.);
}
// Rounded by chance, so that what is less than a step still counts.
fn alphaOf(s:Ledger,chance:vec3f)->f32{
 let level=u32(clamp(log2(max(.001,s.n))*6.5+33.+chance.z,0.,59.));
 let lost=vec2u(clamp((1.-s.left)*48.+chance.xy,vec2f(0.),vec2f(31.)));
 let code=level*1024u+lost.x*32u+lost.y;
 return unpack2x16float(select(code+1024u,code+3072u,code>=30720u)).x;
}
