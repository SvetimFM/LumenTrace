// How much a scene may hold. The kernel in C has rooms of the same size (optics/street.h),
// and tests/budget.mjs compares the two.
// Solids that stand still, together with whatever people have put there.
export const solidLimit=60000
// What a street may spend on itself. The rest is for landmarks, rooms and made things.
export const cityLimit=36000
// A solid takes 16 words, and so do the two nodes of the tree above it. In front of
// both stands a head of four words.
export const treeWords=solids=>4+32*solids
// Behind them lies the order in which the camera meets the nodes.
export const sceneWords=solids=>12+48*solids
// Parts that move, and how many of them may dress people and vehicles. The rest is for
// what is made and thrown.
export const actorLimit=32768
export const crowdLimit=16384
export const dynamicWords=4+36*actorLimit
