// Running means in half floats.
//
// The pictures that a moving view keeps are half floats, and what does not fit into
// one some cards round and others, Apple's among them, simply cut off. Once, that is
// half a step in two thousand. But a mean over many frames is written again in each of
// them, and it sinks until a new frame adds as much as the last one lost: with six
// frames up to a hundredth of the light, and with a light that a ray only visits now
// and then several hundredths. So what does not fit is rounded here, up or down by
// chance, and up the more often the closer it lies to the next step. Then nothing is
// left to cut, and the mean stays where it is.
fn asHalf(c:vec3f,chance:f32)->vec3f{
 let words=bitcast<vec3u>(clamp(c,vec3f(0.),vec3f(64000.)))+vec3u(u32(clamp(chance,0.,.9999)*8192.));
 return bitcast<vec3f>(words&vec3u(0xffffe000u));
}
