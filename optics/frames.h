// A second threaded hierarchy lives in garden metres, with its own small
// ray offset. Keep the path itself local; only district queries are lifted.
// The offset between the two frames is the centre of the first rosette.
// Secondary trees and slide relief are mutually exclusive. Cache rows in
// the same bounded storage. A new tree invalidates all relief row tags.
typedef struct {float z; unsigned char dye,glow,kind,detail;} MicroSite;
static union {uint32_t panel[5242880]; float nodes[5242880]; MicroSite sites[2621440];} fineStore;
static inline const uint32_t *panelWords(void){return fineStore.panel;}
#define fineNodes (fineStore.nodes)
static float fineVertices[1048576];
// A dense leaf references shared UVs, shared indices and a posed six-
// component vertex. Every material sees the same xyz,u,normal,v tuple.
static inline float *plantVertex(float *vertices,int pose,int index,float *dst){
 if(!pose)return vertices+index*8;
 const float *src=vertices+pose+index*6;
 dst[0]=src[0];dst[1]=src[1];dst[2]=src[2];dst[3]=vertices[index*2];
 dst[4]=src[3];dst[5]=src[4];dst[6]=src[5];dst[7]=vertices[index*2+1];
 return dst;
}
static inline float *surfaceVertex(SurfaceHit h,int i,float *dst){
 if(h.corners)return plantVertex(fineVertices,(int)h.q[8],(int)h.corners[i],dst);
 return (in[1084]>0?fineVertices:moving)+8*(int)h.q[8+i];
}
static int scopeInvalid=1;
float *detailBlocks(void){scopeInvalid=1;return fineNodes;}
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
