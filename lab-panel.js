// The optics editor is an isolated control surface on the main camera.
export const panel=`<link rel="stylesheet" href="style.css?v=a24778a34563"><div id="diagram">
<header>
  <div class="brand"><img src="prism.svg" alt=""><h1>Lumen</h1>
    <button id="camera" aria-label="Camera" title="Photograph this instrument in Light Studio"><i data-i="camera"></i><span>Camera ↗</span></button>
    <button id="waves" title="Open this plan in the wave simulator" disabled>Waves ↗</button>
  </div>
  <div class="location">
    <button id="city" aria-expanded="false" aria-controls="cityList"><i data-i="pin"></i><span id="cityName">Paris, France</span><i data-i="down"></i></button>
    <div class="panel pop" id="cityList" hidden></div>
  </div>
  <nav><button id="challenges" aria-label="Challenges"><i data-i="trophy"></i><span>Challenges</span></button><div class="divide"></div>
    <button class="icon" id="audio" title="Enable sound" aria-label="Enable sound"><i data-i="muted"></i></button>
    <button class="icon" id="photo" title="Photograph the light table (S)" aria-label="Photograph the light table"><i data-i="camera"></i></button>
    <button class="icon" id="help" title="Field guide (?)" aria-label="Field guide"><i data-i="help"></i></button>
  </nav>
</header>
<main>
  <div id="viewport">
    <canvas id="atlas"></canvas><canvas id="trails"></canvas><canvas id="ink" tabindex="0" aria-label="Interactive map. Drag a light to move it. Use number keys 1 through 6 for tools."></canvas>
  </div>
  <div id="loader"><div></div>Loading city geometry…</div>
  <aside id="control" class="panel float">
    <div class="heading"><button id="collapse" aria-expanded="true"><i data-i="sun"></i><span id="controlTitle">Light source</span><i data-i="down"></i></button><button class="icon" id="reset" title="Reset this map" aria-label="Reset this map"><i data-i="reset"></i></button></div>
    <div id="settings">
      <div class="seg" id="modes">
        <button data-mode="point"><i data-i="point"></i>Point</button>
        <button data-mode="beam"><i data-i="beam"></i>Beam</button>
        <button data-mode="laser"><i data-i="laser"></i>Laser</button>
      </div>
      <div class="row"><span>Color</span><output id="shade">Spectrum</output></div>
      <div id="colors"></div>
      <div class="rule"></div>
      <div id="sliders"></div>
    </div>
  </aside>
  <aside id="readout" class="panel float" hidden></aside>
  <aside id="mission" class="panel float" hidden></aside>
  <div id="mapTools" class="float">
    <div class="panel stack"><button id="zoomIn" title="Zoom in (+)" aria-label="Zoom in"><i data-i="plus"></i></button><button id="zoomOut" title="Zoom out (−)" aria-label="Zoom out"><i data-i="minus"></i></button><button id="recenter" title="Center on light (F)" aria-label="Center on light"><i data-i="focus"></i></button></div>
    <button class="panel" id="layers" title="Map layers" aria-label="Map layers" aria-expanded="false"><i data-i="layers"></i></button>
    <button class="panel" id="zen" title="Hide controls (H)" aria-label="Hide controls"><i data-i="expand"></i></button>
    <div class="panel pop" id="layerList" hidden>
      <strong>Map layers</strong>
      <label>Buildings<input type="checkbox" data-layer="buildings" checked></label>
      <label>Street names<input type="checkbox" data-layer="labels" checked></label>
      <label>Light bloom<input type="checkbox" data-layer="bloom" checked></label>
      <label>Path animation<input type="checkbox" data-layer="particles" checked></label>
    </div>
  </div>
  <div id="clock" class="panel float">
    <button class="icon" id="play" title="Pause (Space)" aria-label="Pause"><i data-i="pause"></i></button>
    <button id="speed" title="Change playback speed">1×</button>
    <div class="divide"></div>
    <button id="pulse" title="Watch a pulse of light (P)"><i data-i="pulse"></i>Pulse</button>
    <button id="sweep" title="Scan the streets (R)"><i data-i="radar"></i>Sweep</button>
  </div>
  <div id="time" class="panel float" hidden><i data-i="time"></i><output id="elapsed"></output><input type="range" min="0" max="4670" value="0" id="scrub" aria-label="Pulse travel time"><button class="icon" id="closePulse" aria-label="End pulse"><i data-i="close"></i></button></div>
  <div id="dock" class="panel float" role="toolbar" aria-label="Optics tools">
    <button data-tool="move" title="Move or pan (1)"><i data-i="move"></i>Move</button>
    <button data-tool="source" title="Add a light (2)"><i data-i="source"></i>Light</button>
    <button data-tool="mirror" title="Draw a mirror (3)"><i data-i="mirror"></i>Mirror</button>
    <button data-tool="prism" title="Place a prism (4)"><i data-i="prism"></i>Prism</button>
    <button data-tool="inspect" title="Inspect a ray (5)"><i data-i="inspect"></i>Inspect</button>
    <button data-tool="erase" title="Remove an object or building (6)"><i data-i="erase"></i>Erase</button>
    <div class="divide"></div>
    <div id="history"><button aria-label="Undo" title="Undo (Ctrl Z)" id="undo"><i data-i="undo"></i></button><button aria-label="Redo" title="Redo (Ctrl Shift Z)" id="redo"><i data-i="redo"></i></button></div>
  </div>
  <div id="caption" class="float" hidden></div>
  <div id="scale" class="float"><span></span><div></div></div>
  <a class="credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
  <div id="toast" role="status" hidden></div>
</main>
<dialog id="modal" class="panel"></dialog>
</div>`
