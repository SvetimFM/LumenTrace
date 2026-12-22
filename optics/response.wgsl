// A tapered street light or the solar disk can reach a solid, a
// reflecting film or a thin sheet. Keep the native shading frame so
// the local visibility offset never has to round-trip via district space.
// A zero epsilon requests irradiance for a district material.
struct WetReceiver{site:vec3f,axis:vec3f,front:vec3f,back:vec3f,eye:vec3f,glint:vec3f,gloss:f32,epsilon:f32,point:bool}
