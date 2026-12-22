#include <stdio.h>
#include <assert.h>
#include <stdint.h>
typedef struct {
 uint64_t queries,nodes,links,tries,transmitted,visible;
 uint64_t fixedNodes,actorNodes,shadowNodes,leaves,mesh,meshNodes,meshShadow,meshFaces,meshRecords;
} Counts;
static Counts cost;
#define RAY_COUNT(which) (++cost.which)
#define main render_main
#include "../optics/render.c"
#undef main
static void take(void *ptr,size_t space){
 uint32_t size;
 assert(fread(&size,4,1,stdin)==1&&size<=space);
 assert(fread(ptr,1,size,stdin)==size);
}
#define READ(field) take(field,sizeof(field))
