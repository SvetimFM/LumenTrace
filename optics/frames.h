// A second threaded hierarchy lives in garden metres, with its own small
// ray offset. Keep the path itself local; only district queries are lifted.
// The offset between the two frames is the centre of the first rosette.
static float fineNodes[5242880],fineVertices[1048576];
float *detailBlocks(void){return fineNodes;}
float *detailVerts(void){return fineVertices;}
static inline V toDistrict(V d){
  return v(d.x*in[1088]+d.z*in[1089],d.y,d.z*in[1088]-d.x*in[1089]);
}
static inline V toGarden(V d){
  return v(d.x*in[1088]-d.z*in[1089],d.y,d.z*in[1088]+d.x*in[1089]);
}
static inline V districtPoint(V p){
  return add(IN(1085),toDistrict(add(p,v(.026f,-.008f,0))));
}
static inline V gardenPoint(V p){
  return add(v(-.026f,.008f,0),toGarden(sub(p,IN(1085))));
}
static inline V districtVisibility(V p,V d,float limit){
  SurfaceHit b={limit,-1,0};sunFilter=uni(1);
  if(traverse(city,p,d,&b,1)||traverse(moving,p,d,&b,1))return uni(0);
  return sunFilter;
}
