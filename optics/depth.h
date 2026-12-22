// Beyond the objective, the image represents a material model. Sample
// all four representations on one orthographic sensor, with the same lamp,
// site, pixel jitter and scene-linear accumulation as the microscope.
#include "nanostructure.h"
#include "molecule.h"
#include "atom.h"
#include "nuclear.h"

// All projections use the same material sections in surfaceStep.
static struct {int Z;} depthView;
