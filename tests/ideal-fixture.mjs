// Tests of the registration compare a tracked surface with the same view
// of a free camera. Only the tracked one has an objective with a point
// image, and a beam that takes over below 60 µm. Take both out of its
// packet, as the Model view does. The probe tests cover them.
export function idealLens(params){params.fill(0,1372,1386);return params}
