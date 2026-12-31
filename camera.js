import {experiment,lightTable,loadPlan,loadPlans} from './light-table.js?v=a24778a34563'
import {trackSurvey} from './survey.js?v=a24778a34563'
import {printURL} from './photograph.js?v=a24778a34563'
import {edited,visitStore,tabRecord,saveTab,readTab,replayEdits,districtEdits,installEdits,shiftEdits} from './world-edits.js?v=a24778a34563'
import {appendEntity,removeEntity,propCapacity} from './entity.js?v=a24778a34563'
import {specimenInfo} from './specimen.js?v=a24778a34563'
import {trackedInfo} from './surface-frame.js?v=a24778a34563'
import {filmAspect} from './gate.js?v=a24778a34563'
import {sceneReadout,windowFilm,drawingOffered,irisLabel} from './readout.js?v=a24778a34563'
import {probePanel,passWheel} from './probe-panel.js?v=a24778a34563'
import {probeFacts} from './probe.js?v=a24778a34563'
import {fieldOf,unitLabel,totalZoom} from './matter-depth.js?v=a24778a34563'
import {refreshAnchor,travelBy,dragDetail,visibleWing,pickFrame,setField,endField,selection,anchorLens,snapshot,startDetail,leaveDetail,detailZoom,detailLimits,detailSpan} from './inspection.js?v=a24778a34563'
import {autofocus} from './autofocus.js?v=a24778a34563'
import {approach as zooming} from './approach.js?v=a24778a34563'
import {rides} from './ride.js?v=a24778a34563'
import {focusMark} from './focus-mark.js?v=a24778a34563'
import {facing} from './facing.js?v=a24778a34563'
import {cityPairs,pairsUI} from './city-pairs.js?v=a24778a34563'
import {composeInstallation,witness} from './field-letters.js?v=a24778a34563'
import {lettersUI} from './letters-ui.js?v=a24778a34563'
import {skies as weatherModes,conditions,turned,said} from './weather.js?v=a24778a34563'
import {realAir,seen} from './air.js?v=a24778a34563'
import {gizmo,translate} from './gizmo.js?v=a24778a34563'
import {districtApproach} from './orbit-site.js?v=a24778a34563'
import {bloomCentre,nadir,macroPose} from './spatial.js?v=a24778a34563'
import {surfaceOf,escapeAction,recordStep} from './navigation.js?v=a24778a34563'
import {attachSite,siteLights,leaveBed,enterBed,returnToSite} from './light-field.js?v=a24778a34563'
import {structureParams,previewStructure,commitStructure} from './structures.js?v=a24778a34563'
import {thingParams,previewThing,startWithThings} from './thing-sheet.js?v=a24778a34563'
import {isThing,become,stand,rowOfThing,sizeText,THING_FORM} from './catalogue.js?v=a24778a34563'
import {universe,here,descend,sampleWorld,decodeWorld,bindWorld,seattle,garden,pier,revisit,sameLocation} from './continuum.js?v=a24778a34563'
import {waterfront,findHabitat,nearbyHabitat,hasWorker,habitatView,seedBlooms} from './seasons.js?v=a24778a34563'
import {orbitTitle,orbitData} from './earth-record.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {clearance,terrestrial,wheelRange,liftRange} from './earth-flight.js?v=a24778a34563'
import {chartAt,chartRadius,flyoverView} from './earth-navigation.js?v=a24778a34563'
import {locationFrame,habitatFrame,macroSite,carrySky,groundPoint,compass,visiblePatch} from './roam.js?v=a24778a34563'
import {pollinatorPose} from './garden.js?v=a24778a34563'
import {calendarLabel,dayLabel,seasonPanel,playYear} from './calendar.js?v=a24778a34563';
import {gateways,isGate,gateAt,crossedGate,portalPose,validSeed,grove,groveSpot,seasonStop,worldDate,worldID} from './journey.js?v=a24778a34563';
import {identify,families} from './drop.js?v=a24778a34563';
import {viewpoints,frameAt} from './viewpoints.js?v=a24778a34563';
import {chooseWorld} from './itinerary.js?v=a24778a34563';
import {overlooks} from './overlooks.js?v=a24778a34563';
import {pinhole,minimumFocus,atFocal,focalAt,focalMarks,focalSteps,limitZoom,WIDE,farthest} from './zoom.js?v=a24778a34563';
import {TEXT_FORM,TEXT_LIMIT,textLabel,sculpture} from './lettering.js?v=a24778a34563';
import {instants,finishes,shapes,sunAt,aimSun,sunXY,stageDefaults,halfSizes,propFloor,setFinish,depthOf,moveDepth,moveOnScreen,place} from './stage.js?v=a24778a34563';
import {subjectBase} from './subjects.js?v=a24778a34563';
import {runClock,advanceTo} from './clock.js?v=a24778a34563'
import {grabBloom,plants} from './garden.js?v=a24778a34563';
import {afterRain} from './after-rain.js?v=a24778a34563';
import {route,linkTo,restoreLink} from './share.js?v=a24778a34563';
import {silks,skies,styles,cloth,saveFrame,HZ} from './drape.js?v=a24778a34563';
import {basinFloor} from './water.js?v=a24778a34563'
import {splashAt,liquidHit,waterReading} from './impacts.js?v=a24778a34563'
import {frameSilk,touchSilk,instrument,makePrint,loadPrint} from './nocturne.js?v=a24778a34563';
import {rig,rigs,gels,papers} from './lighting.js?v=a24778a34563';
import {cafeView,cafeRange} from './cafe.js?v=a24778a34563'
import {microscope,samples,zoomLabel,readSlide} from './matter.js?v=a24778a34563';
import {dailyCamera} from './daily.js?v=a24778a34563';
import {kitHTML,wireKit} from './kit.js?v=a24778a34563';
import {helios,profileSpec,parseProfile} from './profiles.js?v=a24778a34563';
import {walker} from './walk.js?v=a24778a34563';
import {quality} from './quality.js?v=a24778a34563';
import {pavilionMap,pavilion,exposePrints,nearGate,PHOTO,catalog} from './pavilion.js?v=a24778a34563';
import {fields} from './field.js?v=a24778a34563';
import {windowFields,hereWindow,mountWindow,prepareWindow} from './window-frame.js?v=a24778a34563'
import {placeCard} from './place-card.js?v=a24778a34563';
import {landmarkNamed,landmarkView} from './landmark-visit.js?v=a24778a34563'
import {whatIs,placeOf,geometryID,warm,pinCamera,terrainCamera,fieldDestination,overlookDestination,advance,scheduled,visitRegion,peopled} from './stream.js?v=a24778a34563';
import {atlas,destination,standAt} from './atlas.js?v=a24778a34563';
import {street,places,attach,wander} from './streets.js?v=a24778a34563';
import {mapOf} from './years.js?v=a24778a34563';
import {spots,timeLabel,sunlight,inside} from './mapdata.js?v=a24778a34563';
import {formats,glass,filmScale,worlds,forms,materials,changeMaterial,generate,startSeed,clamp,object,exposure} from './world.js?v=a24778a34563';
import {Darkroom} from './darkroom.js?v=a24778a34563';
import {shelve,shelfMenu,gestures} from './features.js?v=a24778a34563'
import {viewfinder,readings,say} from './viewfinder.js?v=a24778a34563'
const $=q=>document.getElementById(q),$$=q=>Array.from(document.querySelectorAll(q)),pic=$('screen'),ctx=pic.getContext('2d');
const axes=gizmo(pic)
const room=new Darkroom(pic,feedback);
let controlView=null
// Alternate projections can supply navigation and objective controls.
// They borrow the same detector, deck, shutter and sampling controls.
function detector({film,wb,iso,sensor,ev,auto,shutter,polar,blades,upright}){
 return {film,wb,iso,sensor,ev,auto,shutter,polar,blades,upright}
}
function bindView(panel){
 const prior=active,quality=$('quality'),parent=quality.parentElement
 controlView={panel,mode:'Camera'}
 $('tabs').append(quality)
 room.gate.fit()
 active='ev';sync()
 return ()=>{
   if(controlView?.panel!==panel)return
   controlView=null;active=prior
   room.gate.fit()
   parent.append(quality);sync()
 }
}
const qualityPanel=quality(room,(title,body)=>dialog(title,body,false,true),notify,freezeView);
const clone=o=>structuredClone(o),rad=x=>Math.PI*x/180,deg=x=>x*180/Math.PI;
const seq=(min,max,step=1)=>Array.from({length:Math.round((max-min)/step)+1},(_,i)=>+(min+i*step).toFixed(5));
const defaults=[startSeed,2919,4200,7878,1558,7107,null,7707,8808,9909,14032,null,null,13130];
const studies=['Flowers','Portrait','Macro'],subject=()=>scene.type>=7;
const wetPane=()=>scene.type===13;
const fluids=['Water','Glycerol','Amber oil','Red wine'];
const lightFields=['Blue hour','Sunrise','Studio',...windowFields.map(id=>fields.find(f=>f.id===id).name),'On location'];
const paneName=(s,i=s.lightField)=>i===hereWindow?s.paneSite.name:lightFields[i]
const mapKey=s=>s.type===13?s.paneSite?.key:s.surround?.ground?.key??s.key
const savedMap=()=>places.get(mapKey(scene))??null
const macroLens=()=>scene.type===9||wetPane();
const sceneTitle=s=>s.experiment?'Light table':s.type===13?'Rain Glass':s.type===10?'Nocturne':s.type>=7?studies[s.type-7]:worlds[s.type];
const lensOf=s=>s.optic>=6?profileSpec(s.profile):glass[s.optic||0];
const nearestFocus=s=>s.optic?lensOf(s)[3]:minimumFocus(s)
const nearLimit=()=>nearestFocus(scene)
const still=matchMedia('(prefers-reduced-motion: reduce)')
const focusLabel=x=>x>1000?one(x/1000,1)+' km':x>=999?'∞':(macroLens()||scene.inspect)&&x<1?one(1000*x,1)+' mm':x.toFixed(subject()?3:2)+(underWater()?' u':' m');
const gelColors=['#fdf8ed','#ffac65','#ffd789','#96c3ff','#54e4ff','#ff5575','#bc7bff'];
const lampNames=['Key','Fill','Rim'];
const rainPreset=document.body.dataset.scene==='after-rain';
const daily=dailyCamera(dialog,notify,()=>roll);
const query=new URLSearchParams(location.search)
const cafeAngles=[['entrance','Front door',11],['window','Window seat',18],['bee','Through the glass',1050]]
const cafeStart=cafeAngles.find(([name])=>name===query.get('cafe'))?.[0]
const letterStart=query.get('story')==='june'
const landing=!daily&&document.body.dataset.scene==='streets'&&(letterStart||query.has('continuum')||(!location.search&&!location.hash))
const initial=route(location.search,document.body.dataset.scene)
const labStart=!daily&&initial.lab
const firstType=daily?6:initial.type
let instrumentEditor
const labButton=document.createElement('button')
labButton.id='editInstrument';labButton.hidden=true
labButton.innerHTML=icon('beam')+'<span>Edit rays</span>'
labButton.title='Edit the optics experiment';labButton.setAttribute('aria-label',labButton.title)
$('new').before(labButton)
labButton.onclick=editTable
async function editTable(){
 if(!scene.experiment||instrumentEditor||saveBusy||!loaded||crossing)return
 stopMotion(false)
 const original=scene
 const {editInstrument}=await import('./app.js?v=a24778a34563')
 if(original!==scene||instrumentEditor||saveBusy)return
 const draft=saveFrame(scene)
 instrumentEditor=editInstrument(draft,(experiment,png)=>{
   instrumentEditor=null
   if(scene!==original)return
   log()
   draft.experiment=experiment
   edited(scene,draft)
   scene=draft;sync();paint()
   pic.focus({preventScroll:true})
   if(png)take('png')
 })
 await instrumentEditor.ready
}
async function tableSetup(seed,settings=experiment()){
 await loadPlan(settings.city)
 return lightTable(seed||8322,settings)
}
let custom=[];
try{custom=JSON.parse(localStorage.lumenLenses||'[]').slice(0,8).map(x=>parseProfile(JSON.stringify(x)))}catch{}
function saveLenses(){try{localStorage.lumenLenses=JSON.stringify(custom)}catch{notify('Profiles will stay for this session')}}
let scene=generate(),obj=0,mode='Camera',active='lens',current,noticeTimer,history=[],future=[],saveBusy=false;
room.gate=viewfinder($('view'),pic,()=>controlView?.panel.scene??scene,()=>room.fill)
let roll=[],db,loaded=false,gesture=null,drag=null,zoomTimer,opening=false,playing=false,ticker=null;
const selected=()=>scene.objects[obj],one=(n,k=1)=>Number(n.toFixed(k)),plus=n=>(n>0?'+':'')+one(n,2);
const time=t=>t>=1?t+'″':t>.125?one(t,2)+'″':'1/'+Math.round(1/t);
const urban=()=>scene.type===6;
const underWater=()=>urban()&&scene.field==='drop'
// In a real place the haze is how far one sees, with what the weather adds.
const hazeLabel=x=>Math.round(x*100)+'%'+(realAir(scene)?' · '+seen(conditions({...scene,weather:x}).haze):'')
const hasRoads=()=>urban()&&!scene.field&&!scene.overlook||['quay','estuary'].includes(scene.field)
const offEarth=()=>urban()&&['orbit','pavilion','drop'].includes(scene.field)
const inHall=()=>urban()&&scene.field==='pavilion';
const lakeside=()=>urban()&&!offEarth()&&(scene.ground?.code===4||!!room.city?.water?.length)
const journeys=[]
const book=daily?null:lettersUI({dialog,travel:visitLetter,roll:()=>roll,openPhoto:showShot,exhibiting:()=>inHall()&&scene.juneShow})
if(book){
 $('dialog').addEventListener('close',guideLetter)
 book.button.onclick=book.tip.onclick=()=>{
   if(surfaceState()==='camera')book.open()
 }
}
function guideLetter(){
 if(book?.tracking)book.guide(scene,pic.clientWidth,pic.clientHeight)
}
// Keep recently edited locations independently from the navigation stack.
// Full coordinates and scene snapshots stay local to this browser session.
const locations=visitStore()
function remember(snapshot){
 const source=snapshot.scene
 if(!source.privatePin)locations.remember(snapshot,here(source))
 if(source.paneSite?.journal&&!source.paneSite.privatePin)
   locations.remember({...snapshot,scene:source.paneSite},here(source.paneSite))
}
function previousVisit(w){return locations.get(w)}
// Only a reload of this entry may resume its private working state.
// Install the entry marker while the document is active. Changes to
// history.state during pagehide arrive too late for a Chrome reload.
let tabKey
function storeTab(){
 if(!loaded||daily||crossing||!tabKey)return
 try{
   const current=controlView?null:scene.type===10?saveFrame(scene):scene
   saveTab(sessionStorage,tabKey,tabRecord(current,locations))
 }catch{} // A browser with storage disabled can still save photographs.
}
window.addEventListener('pagehide',event=>{
 storeTab()
 if(!event.persisted)room.dispose()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)storeTab()})
function resumeTab(){
 if(daily)return
 try{
   const h=window.history
   const previous=h.state?.lumenEntry
   tabKey=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
   h.replaceState({...h.state,lumenEntry:tabKey},'')
   const draft=readTab(sessionStorage,performance.getEntriesByType('navigation')[0]?.type==='reload'&&previous)
   if(!draft)return
   for(const s of draft.edits)locations.remember({scene:s,geo:null},here(s))
   return draft.active
 }catch{}
}
async function prepareVisit(s){
 const site=s.surround?.ground||s.paneSite||s
 if(site.type===6){
   if(!places.has(site.key)){
     if(site.field)await fieldDestination(site.field,site.seed,site.date,site.hour,site.ox,site.oz)
     else{
       const index=spots.findIndex(place=>place[1]===site.key)
       if(index<0)throw Error('Unavailable local map')
       await destination(index,site.date,site.hour)
     }
   }
   site.ground=places.get(site.key).ground
 }
 if(s.experiment)await loadPlans(s)
 if(s.type===8&&!room.hasPortrait&&!await room.portrait())throw Error('Unavailable portrait')
 return s
}
function returnScene(saved,source){
 const s=clone(saved)
 const time=here(source).time
 if(here(s).root===here(source).root||source.paneSite?.key===s.key)advanceTo(s,time)
 // History owns the camera. Resolve the latest authored state, even
 // when a newer setup on the same district is the one being left now.
 if(s.type===6){
   const address=here(s)
   const live=[source,source.paneSite,source.surround?.ground].find(other=>
     other?.type===6&&sameLocation(address,here(other)))
   const prior=live||!s.privatePin&&previousVisit(address)?.scene
   if(prior)installEdits(s,prior)
 }
 return revisit(s,source)
}
const shotName=item=>item.orbit?orbitTitle(item.orbit):item.matter?item.matter.deep?specimenInfo(item.matter,item.matter.gateAspect||1.5).title+' · '+unitLabel(fieldOf(item.matter)):samples[item.matter.mode]+' · '+zoomLabel(item.matter.z):nameOf(item.scene)
const shotData=item=>item.orbit?orbitData(item.scene):item.matter?[...(item.matter.deep?[item.matter.view==='model'?'Illustrative model':probeFacts(fieldOf(item.matter)*1e-9).probe,specimenInfo(item.matter,item.matter.gateAspect||1.5).atom,zoomLabel(totalZoom(item.matter))]:['Microscope']),'Light '+Math.round(item.matter.angle)+'°','Seed '+item.matter.seed]:exif(item.sequence?.mode==='long'?{...item.scene,shutter:item.sequence.duration}:item.scene)
const organism=['Centric diatom','Pennate diatom','Radiolarian','Ciliate','Green alga','Cell projection','Amber colony','Rose colony','Suspended particle','Filament','Sediment','Frond','Stalk']

let crossing=false,localFrames=[],hallPhotos=null,entryBlock=false;
const nameOf=s=>s.type===13?sceneTitle(s)+' · '+fluids[s.fluid]:s.field==='drop'?'Living Drop · '+s.seed:s.type===6?s.name+' · '+s.date+' · '+timeLabel(s.hour):sceneTitle(s)+' · '+s.seed.toString(36).toUpperCase();
const setOn=(el,value)=>{el.classList.toggle('active',value);el.setAttribute('aria-pressed',String(value))};
const flowers=()=>scene.type===7;
const keyStart={Liquid:'fluid',Garden:'wind',Silk:'echo',Street:'hour',Camera:'lens',Light:'az',Water:'wind',Objects:'material',Film:'film'};
const silk=()=>scene.type===10;
let noteTimeout;
const music=instrument(name=>{
 const el=$('chime');el.hidden=!name;el.textContent=name;clearTimeout(noteTimeout);
 noteTimeout=setTimeout(()=>el.hidden=true,980)
});
function silkLabels(){
 $('runSilk').innerHTML=icon(playing?'pause':'play')+(playing?'Freeze':'Play');
 $('runSilk').setAttribute('aria-label',playing?'Freeze silk':'Play silk');
 $('listen').innerHTML=icon(music.on?'sound':'muted')+'Sound';
 setOn($('listen'),music.on);setOn($('project'),!!scene.photo)
}
function restorePrint(){
 const s=scene;
 if(!silk()||!s.photo||cloth(s).print===s.photo)return;
 loadPrint(s).then(loaded=>{
   if(loaded&&scene===s)paint()
 }).catch(()=>{if(scene===s){delete s.photo;notify('Could not reopen this print');paint()}})
}
function startSilk(){
 if(playing||!silk()||saveBusy||!opening)return;
 if(scene.rewind>0){
   const {print,texture}=cloth(scene);
   scene=saveFrame(scene);Object.assign(cloth(scene),{print,texture});
   refreshValues()
 }
 playing=true;silkLabels();
 startPlayback()
}
$('runSilk').onclick=()=>{if(playing)stopMotion();else{log();startSilk()}};
$('gust').onclick=()=>{
 if(!silk())return;
 log();startSilk();const sim=cloth(scene);sim.burst(1.65);music.gust(sim)
};
$('listen').onclick=async()=>{
 try{
   await music.toggle();silkLabels();
   if(music.on)notify('Pluck a fold or tap the water',1650)
 }catch{notify('Sound is unavailable in this browser')}
};
async function grab(d,p){
 log(d.source);startSilk();
 const current=scene
 let hand=d.hand=touchSilk(scene,pic.clientWidth,pic.clientHeight,p.x,p.y)
 if(hand.probe){
   const hit=await room.pick(p.x,p.y,1200,false,{surface:true})
   if(!hit||current!==scene||hand.cancelled||mode!=='Silk'||saveBusy)return
   hand=hand.probe(hit)
   paint(true)
 }
 if(hand.kind==='air')music.gust(hand.sim);
 else music.play(hand,.48);
 if(hand.move)grip(p)
}
function grip(p){
 const a=$('pluck');a.hidden=false;
 a.style.left=p.x+'px';a.style.top=p.y+'px'
}
function releaseHand(d,cancel=false){
 $('pluck').hidden=true;
 if(!d?.hand)return;
 const h=d.hand;
 if(cancel){h.cancelled=true;h.sim.release()}
 else if(h.release){const e=h.release();if(d.moved)music.play(h,.33+.67*e)}
 d.hand=null
}
async function printSilk(url){
 const parent=scene,box=$('dialog');
 try{
   const encoded=await makePrint(url);
   if(parent!==scene||!box.open)return;
   box.close();
   if(!silk())next(10,defaults[10]);else log();
   const s=scene;s.photo=encoded;
   await loadPrint(s);
   if(scene!==s)return;
   switchMode('Silk');paint();notify('Printed on silk · drag a fold to play it',2200)
 }catch{notify('Choose a JPEG, PNG or WebP image');if(box.open&&$('printFeedback'))$('printFeedback').textContent='This photo could not be decoded. Try a JPEG, PNG or WebP.'}
}
$('project').onclick=()=>{
 const cards=[...roll.map(r=>[shotName(r),r.url]),['Flowers','scene7.jpg'],['Shibuya','city0.jpg'],['Macro','scene9.jpg']];
 const tile=([title,src],i)=>'<button data-print="'+i+'"><img alt="" loading="lazy" src="'+src+'"><strong>'+title+'</strong></button>';
 dialog('Print on silk','<div id="printChoices"><p>Wrap a photograph around the moving fabric. Bright areas give each note a brighter tone. Photos stay in this browser.</p><div class="galleryActions"><button id="addPrint" class="primary">'+icon('plus')+' Open photo</button><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" id="silkFile">'+(scene.photo?'<button id="plain" class="secondary">Remove print</button>':'')+'</div><p id="printFeedback" role="status"></p>'+(roll.length?'<h3>Gallery</h3><div class="tiles">'+cards.slice(0,roll.length).map(tile).join('')+'</div>':'')+'<h3>From Lumen</h3><div class="tiles">'+cards.slice(-3).map((c,i)=>tile(c,roll.length+i)).join('')+'</div></div>');
 $('addPrint').onclick=()=>$('silkFile').click();
 $('silkFile').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   if(!/^image\/(jpeg|png|webp|avif)$/.test(file.type)){$('printFeedback').textContent='Choose a JPEG, PNG, WebP or AVIF.';return}
   const src=URL.createObjectURL(file);try{await printSilk(src)}finally{URL.revokeObjectURL(src)}
 };
 if($('plain'))$('plain').onclick=()=>{log();delete scene.photo;loadPrint(scene);$('dialog').close();sync();paint()};
 for(const b of $$('[data-print]'))b.onclick=()=>printSilk(cards[+b.dataset.print][1])
};
let subjectLock=null,asked=0
const placed=placeCard({card:$('specimen'),name:$('organism'),more:$('placeMore'),facts:$('placeFacts')})
function releaseSubject(){
 subjectLock=null;asked++
 placed.hide()
 $('specimen').hidden=true
 setOn($('follow'),false)
}
function noFacts(error){console.warn('No facts about this place',error);return null}
function selectSubject(hit,at,x,y){
 releaseSubject()
 // In a mapped city the map says what was tapped.
 const view=scene,ticket=asked
 if(urban()&&mode==='Camera'&&!daily)whatIs(view,hit).then(place=>{
   if(!place||ticket!==asked||scene!==view)return
   subjectLock={scene};placed.show(place)
 }).catch(noFacts)
 if(!underWater()||mode!=='Camera'||daily||hit[5]!==9)return
 const anchor=identify(hit.observation?.scene()??{...scene,time:at},hit)
 if(!anchor)return
 subjectLock={scene,hit,gate:{x,y,w:pic.clientWidth,h:pic.clientHeight}}
 $('organism').textContent=families[anchor.kind]
 $('specimen').hidden=false
 return families[anchor.kind]
}
function followSpecimen(macro){
 if(!subjectLock||subjectLock.scene!==scene||saveBusy)return
 const {hit,gate}=subjectLock,chosen=selection(hit)
 if(!chosen)return
 log();reticleOff();releaseSubject()
 if(!startDetail(scene,chosen,takeHome(),gate))return
 sync()
 if(macro)return rideIn()
 paint()
 if(!playing)$('motion').click()
}
$('follow').onclick=()=>followSpecimen(false)
$('cellSlide').onclick=()=>followSpecimen(true)
$('hideSubject').onclick=releaseSubject

let autoPlay=false,shelves,shownScene,liveEntry;
let lastFootstep=null;
function afterStep(previous,walking){
 if(walking)fieldBar()
 if(!daily&&!crossing){
   const gate=crossedGate(scene,previous)
   if(gate){drag=null;takeGate(gate);return}
 }
 if(inHall()){
   const [x,y,z]=scene.target,index=nearGate(x,z,places.get(scene.key))
   if(index<0)entryBlock=false
   else if(y<3.4&&!entryBlock&&!crossing){drag=null;enterPrint(index);return}
 }
 if(advance(scene)){
   room.history.clear();focusFrame();room.update(scene,true);buttons();kitLabel()
 }else if(walking&&!room.busy&&!playing){focusFrame();room.update(scene,true)}
 if(urban()&&previous?.[1]!==scene.target[1]){
   const h=$('params').querySelector('[data-key="height"] b')
   if(h)h.textContent=one(clearance(scene))+(underWater()?' u':' m')
   if(current?.key==='height')drawRuler()
 }
 const job=scheduled(scene)
 if(job?.error&&!job.warned){job.warned=true;notify('Next area unavailable · retrying in 15 s')}
}
const walk=walker({
 canLook:()=>surfaceState()==='camera'&&!scene.riding&&!drag&&!gesture&&!slider('dive')&&mode!=='Water',
 room,current:()=>scene,enabled:()=>!crossing&&!scene.inspect&&urban()&&!['Light','Objects'].includes(mode)&&loaded&&!saveBusy&&!qualityPanel.busy&&!$('dialog').open,
 takeoff:s=>{
   if(daily)return
   approach(s,s,{height:s.target[1],yaw:s.yaw,scale:.88*Math.min(pic.clientWidth,pic.clientHeight)},true)
   buttons()
 },
 landed:()=>{buttons();refreshValues();clearTimeout(zoomTimer);zoomTimer=null},
 onEnter:()=>{if(!inHall()&&!daily&&!playing&&!scene.landing?.flight){$('motion').click();autoPlay=true}},
 onExit:()=>{if(autoPlay)stopMotion()},
 start:()=>{lastFootstep=scene.target.slice();log();reticleOff();if(room.busy)paint(true)},
 frame:()=>{afterStep(lastFootstep,true);lastFootstep=scene.target.slice()},
 finish:()=>{if(!saveBusy&&!qualityPanel.busy&&!crossing)paint()},tell:notify
});
function stopMotion(refine=true){
 if(tracking){tracking=false;fieldBar()}
 if(!playing)return;
 playing=false;autoPlay=false;ticker?.();ticker=null;$('motion').innerHTML=icon('play')+(flowers()?'Breeze':urban()||wetPane()?'Play':'Play water');
 if(silk()){releaseHand(drag,true);cloth(scene).release();silkLabels()}
 if(refine)paint()
}
function startPlayback(){
 const s=scene
 ticker?.()
 ticker=runClock({
   scene:s,active:()=>playing&&scene===s,
   paused:()=>saveBusy||room.exporting||qualityPanel.busy||!!drag&&!urban()&&!flowers()&&!silk(),
   rate:()=>s.type===10||s.type===7?s.speed??1:urban()||wetPane()?s.rate??1:1,
   step:seconds=>{
     const sim=silk()?cloth(s):null,contact=sim?.lastContact
     const before=s.time
     advanceTo(s,seconds,{city:room.city,hand:drag?.moved?drag.bloom:null})
     shelves?.emit('step',s,seconds,seconds-before)
     if(sim&&contact!==sim.lastContact&&sim.grab===undefined&&s.rings.length){
       const [x,,,power]=s.rings.at(-1)
       music.play({x:clamp(.5+x/4,0,1),kind:'water',y:.7,sim},power*.42)
     }
     if(tracking&&!s.inspect)aimAtBee()
   },
   paint:()=>{
     if(!room.acceptsMotion(s))return
     const readout=$('params').querySelector('[data-key="time"] b')
     if(readout)readout.textContent=one(s.time,2)+' s'
     if(current?.key==='time')drawRuler()
     if(urban()||flowers()){focusFrame();room.update(s,true)}
     else paint(true)
   }
 })
}
function startGarden(){
 if(playing||!flowers()||saveBusy)return
 plants(scene,subjectBase(scene))
 playing=true;$('motion').innerHTML=icon('pause')+'Freeze'
 startPlayback()
}
$('breeze').onclick=()=>{
 if(!flowers()||saveBusy)return;
 log();const b=plants(scene,subjectBase(scene));
 b.gust=(Math.cos(scene.time*2)>.05?1:-1)*1.15;startGarden()
};
$('plantReset').onclick=()=>{
 if(!flowers()||saveBusy)return;
 log();stopMotion(false);delete scene.blooms;delete scene.forces;scene.time=0;paint()
};
$('motion').onclick=()=>{
 if(playing){stopMotion();return}
 if(flowers()){log();startGarden();return}
 if(wetPane()&&(saveBusy||!loaded))return;
 if(room.busy)paint(true);log();playing=true;
 $('motion').innerHTML=icon('pause')+(urban()||wetPane()?'Freeze':'Freeze water');
 startPlayback()
};
$('clearDabs').onclick=()=>{
 if(!wetPane()||!scene.dabs.length||saveBusy)return;
 log();stopMotion(false);scene.dabs=[];buttons();paint()
};
const af=autofocus({
 room,current:()=>controlView?null:scene,near:nearestFocus,paint,changed:()=>{refreshValues();mark.draw()},
 view:()=>room.gate.frame,
 // An answer may be used at any time except during an exposure. A question
 // that nobody asked also waits for the scene and its geometry.
 ready:answer=>loaded&&!saveBusy&&!room.exporting&&!qualityPanel.busy&&(answer||!crossing&&!room.covers.size&&!room.loadingGeometry&&!room.chart?.task),
 // Something else holds the focus: a macro, a tracked bee, a flight.
 yields:s=>!!(s.inspect||s.riding||tracking||s.orbitProjection||s.specimen||s.landing?.flight?.auto||walk.landing||shelves?.emit('focusHeld',s)),
 reduced:()=>still.matches
})
const mark=focusMark($('reticle'),{state:where=>af.state(scene,where),open:()=>active==='focus'})
const ride=rides({current:()=>scene,af,reduced:()=>still.matches,left:sync,paint:()=>{refreshValues();paint(true)}})
const way=zooming({
 af,size:()=>({w:pic.clientWidth,h:pic.clientHeight}),near:nearestFocus,clear:standable,
 // The studios end a few steps behind the camera.
 back:s=>s.type===6?60:Math.max(0,6-s.distance),
 macro:()=>!daily&&!controlView&&!crossing&&!slider('dive')&&surfaceState()==='camera',
 freeze:freezeDetail,tell:()=>notify('Fixed prime · change lenses in Camera kit')
})
// Where somebody can stand who zooms a prime with their feet.
function standable(s,p,from){
 if(s.type===6)return walk.clear(p,from)
 if(s.type===13)return p[2]<-.05
 return s.type>=7?s.type!==10||p[1]>.05:p[1]>s.water+.033
}
const help={
 Liquid:'Tap to add drops · Drag to pan · Camera to focus',
 Garden:'Drag a bloom to bend it · Gust sends wind · Tap to focus',
 Silk:'Pull the silk · Tap water for ripples · Freeze to see the exposure',
 Street:'Drag to walk · Tap to focus · Height lifts the camera',
 Camera:'Tap to focus · Drag to orbit · Pinch or scroll to zoom',
 Light:'Drag across the scene to move the light',
 Water:'Tap the water to make ripples · Drag to change the waves',
 Objects:'Drag X, Y or Z · Drag elsewhere to move freely',
 Film:'Rotate the polarizer · Shape the iris · Choose a profile'
};
function notify(t,ms=2100){
  clearTimeout(noticeTimer);$('notice').textContent=t;$('notice').hidden=false;
  noticeTimer=setTimeout(()=>$('notice').hidden=true,ms)
}
let yearRun,arrivalDone
function feedback(status,n,max){
  if((status==='render'||status==='ready')&&$('refineStatus'))qualityPanel.refinement?.()
  if(status==='present'||status==='error'||status==='geometryError')arrivalDone?.()
  if(status==='geometryError'){notify(n,4200);return}
  if(status==='present'){
    yearRun?.present();presented++;fieldBar();guideLetter()
    if(shownScene!==scene){const before=shownScene;shownScene=scene;if(before?.key!==scene.key||before?.type!==scene.type||before?.field!==scene.field)shelves?.emit('scene',scene,before)}
    shelves?.emit('shown')
  }
  if(status==='meter'){if(slider('hist'))histogram();return}
  if(status==='device'){qualityPanel.label();return}
  if(status==='frames'){$('fps').textContent=Math.round(n)+' fps · '+max+'p';return}
  if(status==='ready'||status==='preview'||status==='move')$('fps').textContent='';
  if(status==='render'&&max&&!saveBusy&&!playing&&urban())$('fps').textContent=n+' / '+max+(room.adaptiveStill?' passes':' spp');
  if(status==='error'){startup('Renderer interrupted. Please retry.',0);return}
  if(!loaded&&status==='present'){
    loaded=true;$('passage').disabled=false;startup('',5);
    if(liveEntry)queueMicrotask(()=>shelves.set('scenes',true,liveEntry))
    if(labStart&&!query.has('camera')&&!location.hash)queueMicrotask(editTable)
    performance.mark('lumen-first-frame');
    requestAnimationFrame(()=>setTimeout(()=>{readRoll();daily?.ready();if(landing&&!cafeStart)flyEarth(undefined,null,flyoverView(query)).then(()=>{
      initialGlobe=false
      if(letterStart&&!$('dialog').open)$('orbitLetters')?.click()
    })},0))
  }
  const text=saveBusy?'Exposing':status==='ready'?'Ready':(silk()||wetPane())&&!playing&&status==='render'&&max?'Tracing '+n+'/'+max:'Live';
  say($('status').querySelector('span'),text);$('status').classList.toggle('busy',saveBusy);
  if(!slider('hist')||status==='render'&&room.renderer()?.canPresent)return;
  if(status==='ready'||status==='render'&&(!n||n%3===0||n===1))histogram()
}
const slider=id=>$(id).classList.contains('active');
function histogram(){
  const c=$('histogram').getContext('2d');
  c.clearRect(0,0,286,116);
  let bins=room.histogramBins;
  if(!bins){
    if(!room.output)return;
    const d=room.output.image.data;
    bins=new Float32Array(128);
    for(let k=0;k<d.length;k+=20)bins[Math.floor((d[k]*.21+d[k+1]*.72+d[k+2]*.07)/2)]++
  }
  const top=Math.max(...bins,1);
  c.fillStyle='#fafafaeb';c.beginPath();c.moveTo(8,107);
  bins.forEach((v,i)=>c.lineTo(8+i*2.12,107-Math.sqrt(v/top)*98));c.lineTo(278,107);c.fill()
}
function meter(){
  const box=$('evMeter');if(!box.childNodes.length){
    for(let i=-12;i<=12;i++){
      let node=document.createElement(i%4?'i':'span');
      if(i%4===0)node.textContent=i===0?'0':plus(i/4);
      box.append(node)
    }
    box.append(document.createElement('b'))
  }
  let ev=exposure(scene);box.lastChild.style.left=clamp((ev+3)*100/6,1.5,98.5)+'%';
  box.lastChild.style.borderTopColor=Math.abs(ev)>3?'#ff8049':'white';
  box.title='Exposure '+plus(ev)+' EV'
}
// Keep every movement sample for collision, pinch and undo, but only update
// controls and build a preview once per display frame. A release or other
// immediate paint consumes the pending work, even before the first frame.
let pendingInput,transaction
function previewInput(values=true,post=false){
 if(pendingInput?.scene===scene){
   pendingInput.values||=values
   pendingInput.post&&=post
   return
 }
 if(pendingInput)cancelAnimationFrame(pendingInput.id)
 pendingInput={scene,values,post,id:requestAnimationFrame(()=>{
   if(pendingInput.scene!==scene||saveBusy){pendingInput=null;return}
   paint(true,pendingInput.post)
 })}
}
function paint(quick=false,post=false){
 room.gate.fit()
 if(controlView)return controlView.panel.update(quick,post)
 // During city or garden playback the animation already owns the frame.
 const animated=quick&&pendingInput?.scene===scene&&playing&&(urban()||flowers())
 if(pendingInput){
   cancelAnimationFrame(pendingInput.id)
   if(pendingInput.scene===scene){
     if(pendingInput.values)refreshValues()
     if(urban())fieldBar()
     post&&=pendingInput.post
   }
   pendingInput=null
 }
 if(!opening)return;
 if(transaction?.owner===scene&&transaction.before.time===scene.time){
   edited(transaction.before,scene)
   if(!quick)transaction=null
 }
 clearHint();
 if(scene.inspect){refreshAnchor(scene);surfaceUI()}
 if(!scene.inspect&&!urban()&&!subject())scene.pitch=Math.max(scene.pitch,Math.asin(clamp((scene.water+.032-scene.target[1])/scene.distance,-1,1)));
 if(silk()&&!scene.inspect){scene.pitch=Math.max(scene.pitch,Math.asin(clamp((.05-scene.target[1])/scene.distance,-1,1)));restorePrint()}
 markSun();
 if(!post)axes.hide()
 kitLabel()
 if(!quick)guideLetter()
 const turning=focusFrame()
 if(!animated)room.update(scene,quick||playing||turning,post)
 meter();probeUI()
 if(post&&slider('hist'))histogram();
 if(mode==='Objects')locateObject()
}
function reticleOff(){axes.hide();mark.hide()}
// Every picture of the finder passes here before it is drawn, whoever asks
// for it. True while the lens is still turning.
function focusFrame(){
 const turning=af.frame(scene)
 focusReadout();mark.draw()
 return turning
}
// Autofocus moves the distance between two edits. Only its readout follows.
const focusTag=()=>af.state(scene).manual?'MF':'AF'
function focusReadout(){
 const p=paramCache.find(p=>p.key==='focus'),el=!controlView&&p&&$('params').querySelector('[data-key="focus"]')
 if(!el)return
 const value=el.querySelector('b'),label=settingLabel(p),tag=focusTag()
 for(const i of el.querySelectorAll('i'))say(i,tag)
 if(value.textContent===label)return
 say(value,label)
 if(current===p)drawRuler()
}
function locateObject(){
  axes.draw(scene,selected(),drag?.axis?.key)
}
function state(){
 const saved=saveFrame(scene)
 // What the lens was focused on belongs to the view as much as the pose.
 af.copy(scene,saved)
 if(saved.inspect?.home)af.copy(scene.inspect.home,saved.inspect.home)
 return {scene:saved,geo:savedMap(),obj,mode,active}
}
function log(before){
  if(controlView)return
  ride.stop()
  before??=state()
  transaction={owner:scene,before:before.scene}
  history.push(before);if(history.length>80)history.shift();future.length=0;buttons()
}
let lastKit='',lastTime='';
function kitLabel(){
 surfaceUI()
 const signature=[scene.sensor,scene.optic,scene.profile?.name,scene.lens].join('/');
 if(signature!==lastKit){
   lastKit=signature;
   const bag=$('bag')
   if(!$('kitFocal'))bag.innerHTML=icon('camera')+'<span id="kitBody"></span><span id="kitFocal"></span>'+icon('down');
   const body=scene.optic?lensOf(scene)[0]:formats[scene.sensor||0][0]
   if($('kitBody').textContent!==body)$('kitBody').textContent=body
   $('kitFocal').textContent=one(scene.lens,2)+' mm'
   bag.title=(scene.optic?body:'Ideal zoom')+' · Camera & lens (L)';
   bag.setAttribute('aria-label','Camera and lens · '+formats[scene.sensor||0][0]+' · '+one(scene.lens,2)+' mm');
 }
 const clock=[scene.hour,scene.date,scene.alt,scene.type,scene.sunMode,scene.field].join('/')
 if(clock===lastTime)return
 lastTime=clock
 $('timePlace').hidden=!urban()||underWater()||inHall();
 if(urban()){
   $('timePlace').innerHTML=icon('sun')+'<span></span>'
   readings($('timePlace').lastChild,(scene.sunMode===6?'Manual':timeLabel(scene.hour))+' · '+dayLabel(scene.date)+' · '+(scene.alt<-.105?'Night':scene.alt<0?'Twilight':Math.round(deg(scene.alt))+'° sun'))
 }
}
function buttons(){
  labButton.hidden=!!controlView||!scene.experiment
  setOn($('turn'),(controlView?.panel.scene??scene).upright!=null)
  if(controlView){
    const {scene:s,title}=controlView.panel
    $('mobileAuto').textContent=s.auto?'Auto':'Manual';setOn($('auto'),s.auto)
    if(!daily)document.title=title+' · Lumen'
    qualityPanel.label()
    return
  }
  fieldBar()
  stageDefaults(scene);
  if(urban())scene.wildlife??=['orbit','pavilion'].includes(scene.field)?0:1;
  document.body.classList.toggle('dropView',underWater())
  walk.label()
  document.body.classList.toggle('freeView',urban()&&!underWater()&&!inHall())
  const back=journeys.at(-1);
  const label=back?'Return to '+(back.scene.name||sceneTitle(back.scene)):'Return to landscape';
  $('passage').hidden=!back&&!inFlower();
  $('passage').title=label+' (J)';$('passage').setAttribute('aria-label',label);
  $('passage').querySelector('span').textContent='Return';
  $('passage').classList.toggle('return',!!back||inFlower());
  document.body.classList.toggle('inHall',inHall());
  $('timePlace').title=scene.field==='orbit'?'Station lighting':'Season & sunlight';
  $('bag').setAttribute('aria-label','Camera and lens · '+formats[scene.sensor||0][0]+' · '+one(scene.lens,2)+' mm');
  const edit=urban()&&(mode==='Light'||mode==='Objects');
  $('walk').hidden=!urban()||edit;
  $('aerial').hidden=!urban()||edit||underWater();
  $('vantage').hidden=!!daily||edit||!urban()||(!viewpoints[scene.field]&&!Number.isFinite(cafeRange(scene)));
  setOn($('aerial'),!!scene.landing);$('aerial').querySelector('span').textContent=scene.landing?'Land':'Rise';
  $('aerial').setAttribute('aria-label',scene.landing?'Return to ground':'Aerial view');
  if((edit||!urban())&&walk.active)walk.set(false,false);
  $('sunTools').hidden=!urban()||mode!=='Light';
  const textButton=$('textProp');
  if(textButton){
    textButton.hidden=!urban();
    const editing=selected()?.form===TEXT_FORM;
    textButton.title=editing?'Edit text (T)':'Add text (T)';
    textButton.setAttribute('aria-label',editing?'Edit text':'Add text');
    textButton.classList.toggle('active',editing)
  }
  $('focusProp').hidden=$('copyProp').hidden=!urban()||!selected();
  $('prevObject').disabled=$('nextObject').disabled=scene.objects.length<2;
  if(urban())obj=clamp(obj,0,Math.max(0,scene.objects.length-1));
  markSun();
  kitLabel();
  for(let b of $$('[data-mode]'))b.hidden=b.dataset.mode==='Liquid'?!wetPane():b.dataset.mode==='Garden'?!flowers():b.dataset.mode==='Silk'?!silk():subject()?['Water','Street','Objects'].includes(b.dataset.mode):urban()?b.dataset.mode==='Water'&&!lakeside():b.dataset.mode==='Street';
  if(mode==='Liquid'&&!wetPane()||mode==='Garden'&&!flowers()||mode==='Silk'&&!silk()||subject()&&['Objects','Water'].includes(mode)||urban()&&mode==='Water'&&!lakeside()||!urban()&&mode==='Street'){mode='Camera';active='lens'}
  document.body.classList.toggle('urban',urban());
  $('undoCam').disabled=$('mobileUndo').disabled=!history.length;
  $('redoCam').disabled=$('mobileRedo').disabled=!future.length;
  const lamps=$('lamps');
  toolsUI();
  document.body.classList.toggle('nocturne',silk());
  $('flowerTools').hidden=mode!=='Garden';
  if(wetPane()){scene.dropRadius??=1.9;scene.rate??=1}
  $('clearDabs').hidden=mode!=='Liquid'||!wetPane()||!scene.dabs.length;
  lamps.hidden=wetPane()||mode==='Garden'||!subject()||silk()&&mode!=='Light';
  $('silkTools').hidden=!silk()||mode==='Light';
  pic.setAttribute('aria-label',mode==='Liquid'?'Tap to add drops, drag to pan, pinch or scroll to zoom.':mode==='Garden'?'Drag a flower to bend its stem. Tap to focus.':silk()&&mode==='Silk'?'Drag the silk, tap the water, or tap the sky to send wind.':'Camera viewfinder. Tap to focus, drag to orbit, pinch or scroll to zoom.');
  if(silk())silkLabels();
  else{$('pluck').hidden=true;$('chime').hidden=true}
  if(subject()&&!wetPane()){
    lamps.innerHTML=mode!=='Light'?'<button id="lightShortcut">'+icon('sun')+(scene.surround?' Field light':' Studio lights')+'</button>':(scene.surround?['Sun','Fill','Rim']:lampNames).map((name,j)=>'<button aria-pressed="'+(scene.lamp===j)+'" style="--gel:'+gelColors[scene.lights[j].gel]+'"><i></i>'+name+'</button>').join('');
    [...lamps.children].forEach((b,i)=>b.onclick=()=>{
      if(mode!=='Light'){switchMode('Light');return}
      scene.lamp=i;if(active==='rig'||active==='backdrop')active='intensity';sync()
    })
  }
  if(!playing)$('motion').innerHTML=icon('play')+(flowers()?'Breeze':urban()||wetPane()?'Play':'Play water');
  $('which').hidden=mode!=='Objects';$('motion').hidden=inHall()||!wetPane()&&mode!=='Garden'&&(edit||!urban()&&mode!=='Water');$('pan').hidden=mode!=='Camera';
  $('number').textContent=scene.objects.length?(obj+1)+' / '+scene.objects.length:'Empty';
  $('delObject').disabled=scene.objects.length<(urban()?1:2);
  $('mobileAuto').textContent=scene.auto?'Auto':'Manual';setOn($('auto'),scene.auto);
  $('worldName').textContent=urban()?scene.name:sceneTitle(scene);
  const tabTitle=$('worldName').textContent+' · Lumen';
  if(!daily&&document.title!==tabTitle)document.title=tabTitle;
  const tab=document.querySelector('[data-mode="Street"]');
  tab.lastChild.textContent=underWater()?'Water':scene.field||scene.overlook?'World':'Street';
  $('world').querySelector('.thumb').style.backgroundImage='url(./'+(urban()?scene.spot||scene.overlook||scene.field||'city'+Math.max(0,spots.findIndex(p=>p[1]===scene.key)):wetPane()?'cards/rain-glass':'scene'+scene.type)+'.jpg)';
  $('world').title='Explore destinations (X) · '+nameOf(scene);
}
function undo(back=true){
  const src=back?history:future,dst=back?future:history;if(!src.length||saveBusy)return;
  stopMotion(false);ride.stop();dst.push(state());let saved=src.pop();scene=saved.scene;if(saved.geo)attach(mapKey(scene),saved.geo);obj=saved.obj;switchMode(saved.mode||'Camera');active=saved.active;sync();paint();syncDestination()
}
$('undoCam').onclick=$('mobileUndo').onclick=()=>undo();$('redoCam').onclick=$('mobileRedo').onclick=()=>undo(false);
$('pan').onclick=()=>{
 const pan=!slider('pan');setOn($('pan'),pan);$('pan').title=pan?'Return to orbit':'Drag to pan';
 switchMode('Camera');notify(pan?'Drag to pan the camera':'Drag to orbit the subject',1400)
};
for(let [id,k] of [['prevObject',-1],['nextObject',1]])$(id).onclick=()=>{
 obj=(obj+scene.objects.length+k)%scene.objects.length;sync();locateObject()
};
$('addObject').onclick=()=>editObject('add');$('delObject').onclick=()=>editObject('delete');
async function next(type=scene.type,seed=Math.floor(Math.random()*15000000)+1){
  if(saveBusy)return;
  if(type===6&&inHall())return enterPrint(Math.floor(Math.random()*catalog.length));
  if(type===6&&scene.field)return loadField(scene.field,seed);
  if(type===6){const source={...scene};leaveDetail(source);visit(wander(source,seed),false);syncDestination();return}
  if(type===8&&!room.hasPortrait){
    const before=scene;notify('Loading portrait…');
    if(!await room.portrait()){notify('Could not load the portrait. Try again.');return}
    if(before!==scene||saveBusy)return;
    $('notice').hidden=true
  }
  stopMotion(false);log();leaveDetail(scene);let next=generate(type,seed);
  const newStudy=type!==scene.type&&(type>=7||subject());
  for(let k of (newStudy?['iso','shutter','wb','ev','auto','film','sensor','upright']:['stop','iso','shutter','wb','ev','auto','blades','film','polar','sensor','upright','optic','profile']))next[k]=scene[k];
  if(next.optic){next.lens=lensOf(next)[1];next.focus=Math.max(next.focus,lensOf(next)[3])}
  if(type===13){
    if(newStudy){next.shutter=1/1000;next.auto=true}
    if(urban()&&!inHall()&&!underWater())mountWindow(next,scene,room.city)
    else if(wetPane()){next.lightField=scene.lightField;next.paneSite=scene.paneSite}
  }
  if(type===10){
    if(!next.optic)frameSilk(next,pic.clientWidth,pic.clientHeight);
    if(newStudy){next.shutter=1/125;next.auto=true}
  }
  if(type===scene.type&&scene.worldSeed){next.worldSeed=seed;next.worldDate=worldDate(scene)}
  scene=next;obj=0;
  if(macroLens()&&!scene.optic)scene.focus=Math.max(nearLimit(),scene.focus);
  setOn($('pan'),false);switchMode(wetPane()?'Liquid':type===10?'Silk':type===7?'Garden':type===8?'Light':'Camera');paint();syncDestination()
}
$('new').setAttribute('aria-label','Shuffle this scene')
$('new').title='Shuffle this scene (N)'
$('new').querySelector('span').textContent='Shuffle'
$('new').onclick=()=>inHall()?next():travel(()=>next());
function stopProbe(){setOn($('dive'),false);pic.classList.remove('probing')}
function switchMode(m){
  if(controlView){controlView.mode=m;active=m==='Film'?'film':'ev';return sync()}
  wheelRun=armed=lastTap=null
  if(scene.inspect&&m==='Street')backFromDetail()
  releaseSubject()
  if(m!=='Camera')stopProbe();
  if(daily&&m!=='Camera'&&m!=='Film')return;
  if(!urban()||m==='Objects'||m==='Light'||m==='Water')stopMotion();
  if(urban()&&(m==='Objects'||m==='Light'||m==='Water'))walk.set(false,false);
  mode=m;active=urban()&&m==='Water'?'waves':underWater()&&m==='Street'?'wildlife':urban()&&m==='Light'?'sunMode':wetPane()&&m==='Light'?'lightField':subject()&&m==='Light'?'rig':keyStart[mode];reticleOff();sync();
  const tip=(urban()&&m==='Water'?'Tap water for ripples · Drag to look · Play to watch the waves':underWater()&&m==='Camera'?'Tap an organism to focus and track · Swim to explore · Micro opens slides':underWater()&&m==='Street'?'Drag to drift · Play to follow the current · Swim to change height':inHall()&&m==='Camera'?'Tap a print to enter · Walk through it · Drag to look':urban()&&m==='Light'?'Tap or drag to aim the sun · Clock restores local light':urban()&&m==='Objects'?'Drag X, Y or Z · Tap to place or select · T for text':wetPane()&&m==='Light'?'Choose a view · Drag to orbit · Tap to focus':subject()&&m==='Light'?'Choose Key, Fill or Rim · Drag the frame to move that light':subject()&&m==='Camera'&&scene.optic?'Tap to focus · Drag to orbit · Change lenses in Camera kit':canInspect()?'Tap to focus · Double-tap for macro · Pinch or scroll to zoom':urban()&&mode==='Camera'?'Tap to focus · Drag to look · Pinch or scroll to zoom':help[m]).replace('Double-tap',matchMedia('(pointer:coarse)').matches?'Double-tap':'Double-click').replace('Drag to look',slider('pan')?'Drag to walk':'Drag to look').replace('Drag to orbit',m==='Camera'&&slider('pan')?'Drag to pan':'Drag to orbit').replace('Pinch or scroll',matchMedia('(pointer:coarse), (max-width:680px)').matches?'Pinch':'Scroll');
  $('tip').innerHTML=tip.split(' · ').map(hint=>'<b>'+hint+'</b>').join(' ');
  if(m==='Objects')locateObject();markSun()
}
for(let b of $$('[data-mode]'))b.onclick=()=>switchMode(b.dataset.mode);
function visit(s,keep=true,quick=false){
  if(saveBusy||daily)return;
  walk.set(false,false);stopMotion(false);log();
  if(keep){
    leaveDetail(scene)
    if(urban()&&scene.key===s.key&&sameLocation(here(scene),here(s))){
      s.objects=clone(scene.objects);s.fill=scene.fill;s.power=scene.power;s.neon=scene.neon;
      if(scene.date===s.date&&Math.abs(scene.hour-s.hour)<.0001&&scene.snap===s.snap){
        s.target=scene.target.slice();s.yaw=scene.yaw;s.pitch=scene.pitch
      }
    }
    for(let k of ['sensor','upright','optic','profile','film','blades','polar'])s[k]=scene[k];
    if(s.optic){s.lens=lensOf(s)[1];s.stop=Math.max(s.stop,lensOf(s)[2]);s.focus=Math.max(s.focus,lensOf(s)[3])}
  }
  // A new place keeps the camera as it is held. A link says how.
  if(!('upright' in s))s.upright=scene.upright
  scene=s;obj=0;setOn($('pan'),false);switchMode(wetPane()?'Liquid':'Camera');paint(quick);
  let g=places.get(s.key);
  if(inHall())notify('Touch a print or walk through it',3100);
  else if(underWater())notify('Swim through the drop · Tap an organism to focus',2600);
  else if(s.field)notify('Walk to explore · Shuffle for another variation',2300);
  else if(s.scouted)notify(s.scouted+' · '+timeLabel(s.hour),2500)
  else if(g?.noMap)notify('Elevation with inferred ground cover');
  else if(g?.noRelief)notify('Map with generated relief');
  else if(g?.synthetic)notify('Generated '+g.biome)
  else if(g?.relief)notify('Elevation near pin · '+Math.round(g.relief.pin??g.relief.base)+' m');
  else if(g&&!g.buildings.length&&!g.roads.length)notify('Sparse map coverage');
  else if(s.target[1]>25)notify('Starting above the rooftops · adjust Height in Street')
}
let fieldRequest=0;
async function loadField(id,seed){
 const previous=scene,ticket=++fieldRequest;
 notify('Building '+fields.find(f=>f.id===id).name+'…');
 try{
   const s=await fieldDestination(id,seed,worldDate(previous),previous.hour,0,0,previous.spot);
   if(previous.worldSeed)s.worldSeed=s.seed;
   if(ticket===fieldRequest&&scene===previous){visit(s,false);syncDestination()}
 }catch{notify('Could not build the landscape')}
}
async function loadSpot(i){
  try{visit(await destination(i))}catch{notify('Could not open this location')}
}

function mountLens(id,profile){
 leaveDetail(scene)
 if(!scene.optic)scene.zoomMemory=scene.lens;
 scene.optic=id;scene.profile=profile;
 const [,mm,stop,close]=lensOf(scene);
 scene.lens=mm||limitZoom(scene.zoomMemory||scene.lens);
 scene.stop=id>=5?stop:Math.max(stop,scene.stop);
 scene.blades=id>=5?(profile||helios).blades:0;
 scene.focus=Math.max(nearLimit(),scene.focus);af.keep(scene)
 if(macroLens()&&id&&close>.2)notify('Minimum focus '+close+' m · use Dolly or return to Ideal zoom',3200)
}
function openKit(){
 const old=$('kit')?$('dialog').scrollTop:0;
 dialog('Camera & lens','<div id="kit">'+kitHTML(scene,custom)+'<details id="kitImport"><summary>Custom lens profiles</summary><div class="profileRow"><button class="secondary" id="importLens">Upload profile</button><input id="lensFile" hidden type="file" accept=".json,.dat,.txt"><a id="exampleLens" href="./Helios-44M.json" download="Helios-44M.json">Helios example ↓</a></div><p id="profileError" role="alert" hidden></p><p>Helios-44M uses a 58 mm ƒ/2 family prescription with an eight-blade iris. A smaller image circle may leave dark corners.</p><p>Choose JSON or PBRT .dat with 3–16 rows from scene to film. Each row gives radius, gap, index after the surface, and clear diameter. Dimensions are in mm. Put one stop in air with zero radius and index. Lumen solves the film gap at focus.</p><textarea aria-label="Paste a lens profile" id="profileText" placeholder="Paste a JSON or DAT profile" maxlength="32768" spellcheck="false"></textarea><div class="profileRow"><button class="secondary" id="pasteLens">Mount profile</button><button id="sampleLens">Fill example</button></div><p>The eight most recent profiles stay on this device. Lens correction files such as LCP contain different data.</p>'+custom.map((p,k)=>'<button class="secondary forget" data-forget="'+k+'">Forget '+p.name+'</button>').join('')+'</details><button class="primary" id="doneKit">Back to camera</button></div>',true,true);
 $('dialog').scrollTop=old;wireKit(scene,room,log,quick=>{refreshValues();paint(quick)});
 function install(p){
   custom=[p,...custom.filter(c=>JSON.stringify(c)!==JSON.stringify(p))].slice(0,8);saveLenses();
   log();mountLens(6,p);sync();paint();openKit();$('kit').querySelector('.cutaway').scrollIntoView({block:'nearest'})
 }
 function problem(err){const box=$('profileError');if(box){box.textContent=err.message;box.hidden=false;box.scrollIntoView({block:'nearest'})}}
 $('sampleLens').onclick=()=>{$('profileText').value=JSON.stringify(helios,null,2);$('profileText').focus()};
 $('pasteLens').onclick=()=>{try{install(parseProfile($('profileText').value))}catch(err){problem(err)}};
 $('importLens').onclick=()=>$('lensFile').click();
 for(let b of $$('[data-forget]'))b.onclick=()=>{custom.splice(+b.dataset.forget,1);saveLenses();openKit()};
 $('lensFile').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   try{
     if(file.size>32768)throw Error('Profiles must be under 32 KB.');
     const p=parseProfile(await file.text(),file.name.replace(/\.[^.]+$/,''));
     if(!e.target.isConnected||!$('dialog').open)return;
     install(p)
   }catch(err){problem(err);e.target.value=''}
 };
 $('doneKit').onclick=()=>$('dialog').close();
 for(let b of $$('.kitChoice'))b.onclick=()=>{
   log();
   if(b.dataset.body!==undefined)scene.sensor=+b.dataset.body;
   else{
     const id=+b.dataset.prime;mountLens(Math.min(id,6),custom[id-6])
   }
   sync();paint();openKit();
   $('kit').querySelector('[aria-pressed=true][data-'+(b.dataset.prime!==undefined?'prime':'body')+']')?.focus({preventScroll:true})
 }
}
$('bag').onclick=openKit;
const stops=[1,1.2,1.4,1.8,2,2.4,2.8,3.5,4,4.5,5.6,6.3,8,9,11,13,16,18,22];
const times=[8000,4000,2000,1000,500,250,125,60,30,15,8,4,2,1,.5,.25].map(n=>1/n);
const lenses=focalSteps;
const focusVals=[...seq(.2,1,.02),...seq(1.025,4,.025),...seq(4.1,7,.1),...seq(7.25,15,.25),...seq(15.5,30,.5),...seq(31,60,1),...seq(65,150,5),...seq(160,300,10),...seq(325,500,25),600,750,900,1000];
const surfaceFocus=[...seq(.002,.0999,.0001)]
const preciseFocus=[...seq(.1,.26,.0001),...seq(.261,1,.001),...focusVals.filter(v=>v>1)];
surfaceFocus.push(...preciseFocus)
const closeFocus=[...seq(.2,1.6,.002),...focusVals.filter(v=>v>1.6)];
const filmNames=['Natural','Warm stock','Monochrome','Cross-process'];
function param(key,label,values,format,hint,options={}){
 return {key,label,values,format,hint,...options}
}
const float=(v,u='')=>one(v,2)+u;
function parameters(){
  if(controlView){
    const sensor=param('sensor','Sensor',formats.map((_,i)=>i),x=>formats[x][0],'Set sensor dimensions and pixel pitch.',{chips:true})
    const [profile,,,wb,iso,ev]=filmParameters()
    const shutter=param('shutter','Shutter',times,time,'Set the exposure time in seconds.')
    const stopsHere=controlView.panel.scene.specimen?[]:[param('stop','Aperture',stops,x=>'ƒ/'+x,'Set the entrance pupil of the lens.')]
    const framing=controlView.panel.attitude?[
      param('lens','Lens',lenses,x=>one(x,2)+' mm','Focal length changes the angle of view.',{labels:focalMarks}),
      param('elevation','Tilt',seq(-90,90,.5),x=>one(x,1)+'°','Look up or down. Use Return to orbit to restore automatic levelling.'),
      param('heading','Heading',seq(-180,180,.5),x=>one(x,1)+'°','Turn clockwise from north.'),
      param('focus','Focus',focusVals,x=>x>=999?'∞':one(x,2)+' m','Set the distance to the plane of focus.')
    ]:[]
    return controlView.mode==='Film'?[profile,sensor,wb,iso,ev]:[...framing,...stopsHere,shutter,iso,wb,ev,sensor]
  }
  const o=selected();
  if(mode==='Liquid')return [
    param('fluid','Liquid',[0,1,2,3],x=>fluids[x],'Compare how each liquid flows and bends light.',{chips:true}),
    param('time','Time',seq(scene.epoch||0,(scene.epoch||0)+20,.025),x=>float(x,' s'),'Scrub the rain. Press P to play or freeze.',{labels:[0,2,4,6,8,10,12,14,16,18,20].map(v=>v+(scene.epoch||0))}),
    param('sheet','Wet film',seq(0,1,.01),x=>Math.round(x*100)+'%','Vary the thin layer of liquid between beads.'),
    param('density','Rain',seq(0,2,.05),x=>x?float(x,'×'):'Off','Set rain to zero to study the drops you place.'),
    param('dropRadius','Drop size',seq(.2,3,.1),x=>float(x,' mm'),'Radius of the next drop, expressed as a water footprint before wetting and gravity.'),
    param('wetting','Wetting',seq(0,1,.01),x=>Math.round(x*100)+'%','Increase wetting to spread each bead farther across the pane.'),
    param('tilt','Tilt',seq(0,90),x=>x+'°','Set the angle from horizontal. At 90° the pane is upright.'),
    param('rate','Speed',[.125,.25,.5,1,1.5,2],x=>x+'×','Slow playback to catch the moment two drops meet.'),
    param('glassMM','Glass',seq(.5,8,.1),x=>float(x,' mm'),'Change the thickness of the glass.')
  ];
  if(mode==='Light'&&wetPane())return [
    param('lightField','View',[...(scene.paneSite?[hereWindow]:[]),3,4,5,6,0,1,2],x=>paneName(scene,x),
      scene.lightField>=3?'Live geometry · Every ray samples the lens and district. Raise Samples for smoother bokeh.':'Studio light · Choose a location to trace real geometry through the glass.',{chips:true}),
    param('stop','Aperture',[lensOf(scene)[2],...stops.filter(f=>f>lensOf(scene)[2]&&(scene.optic!==5||f<=16))],x=>'ƒ/'+x,'Open the aperture to soften distant lights.'),
    param('blades','Iris',[0,3,5,6,7,8,9],x=>x?x+' blades':'Round','Change the shape of out-of-focus lights.',{chips:true}),
    ...(scene.lightField>=3?[]:[param('samplePupil','Pupil',[0,1],x=>x?'Sampled':'Auto','Auto integrates direct light across the iris near focus. Sampled traces every path individually. Use a high sample count.',{chips:true})]),
    param('wb','White balance',seq(2500,9000,100),x=>x+' K','Warm or cool the light.',{post:true}),
    param('ev','Exposure',seq(-3,3,.25),x=>plus(x)+' EV','Adjust overall brightness.',{post:true})
  ];
  if(mode==='Garden')return [
    param('wind','Wind',seq(0,2.5,.05),v=>one(v,2)+'×','Strength of the breeze'),
    param('stiffness','Stiffness',seq(.3,2.5,.05),v=>one(v,2)+'×','How strongly a bent stem returns to its resting shape'),
    param('damping','Damping',seq(1,10,.2),v=>one(v,1)+' /s','Higher damping settles the bloom faster'),
    param('speed','Speed',seq(.1,2,.05),v=>one(v,2)+'×','Slow down the simulation to catch a moment'),
    param('stop','Aperture',[lensOf(scene)[2],...stops.filter(v=>v>lensOf(scene)[2]&&(scene.optic!==5||v<=16))],v=>'ƒ/'+v,'Control the width of the plane of focus'),
    param('focus','Focus',closeFocus.filter(f=>f>=nearLimit()),focusLabel,'Tap a flower for autofocus. Turning the dial focuses by hand.')
  ];
  if(mode==='Silk')return [
    param('echo','Exposure',styles.map((_,i)=>i),x=>styles[x],'Freeze to see the shutter integrate the motion you just made.',{chips:true}),
    param('shutter','Shutter',times,time,'Sample the motion leading up to this frame.'),
    param('rewind','Rewind',seq(0,4,.025),x=>x?'−'+one(x,2)+' s':'Now','Scrub up to four seconds of recent motion. Play to continue from here.'),
    param('finish','Fabric',silks.map((_,i)=>i),x=>x===5?'Photo':silks[x],'Select a fabric or use Print for a photograph.',{chips:true}),
    param('skyMode','Sky',skies.map((_,i)=>i),x=>skies[x],'The sky also appears in reflections.',{chips:true}),
    param('pin','Anchors',[0,1,2],x=>['Sail','Veil','Twist'][x],'Move the two suspension points.',{chips:true}),
    param('wind','Wind',seq(0,2.5,.05),x=>one(x,2)+'×','Air flow over the sheet.'),
    param('speed','Speed',[.1,.25,.5,.7,1,1.5,2],x=>x+'×','Slow the simulation to catch a fold.'),
    param('waves','Water',seq(0,2,.02),x=>one(x,2)+'×','Reduce the wind ripples for a clear reflection.'),
    param('glow','Glow',seq(0,3,.05),x=>one(x,2)+'×','Light emitted along the weave and gold hems.'),
    param('gravity','Gravity',seq(0,2,.025),x=>one(x,2)+'×','Scale the downward force on the silk.')
  ];
  if(urban()&&mode==='Light')return [
    param('sunMode',underWater()?'Light':'Sun',instants.map((_,i)=>i),x=>instants[x],'Use local daylight or aim a manual sun in the frame.',{chips:true}),
    param('hour','Local time',seq(0,1439).map(v=>v/60),timeLabel,'Return to the mapped sun at this local time.',{labels:[0,4,8,12,16,20,1439/60]}),
    param('az','Bearing',seq(-180,180).map(rad),x=>Math.round((deg(x)+360)%360)%360+'°','Clockwise from true north. Drag the sky to aim.'),
    param('alt','Altitude',seq(-18,90).map(rad),x=>Math.round(deg(x))+'°','Move the sun above or below the horizon.'),
    param('power','Sun power',seq(0,5,.05),x=>one(x,2)+'×','Change the direct sunlight.'),
    param('fill','Sky fill',seq(0,4,.05),x=>one(x,2)+'×','Brighten the shadows independently.'),
    ...(!offEarth()?[param('neon','City lights',seq(0,4,.05),x=>one(x,2)+'×','Dim or boost the windows, signs and headlights.'),
    param('wind','Wind',seq(0,2.5,.05),v=>one(v,2)+'×','Wind speed for leaves and clouds.'),
    param('rain','Wetness',seq(0,1,.01),x=>Math.round(x*100)+'%','Reveal surface reflections.')]:[]),
    param('weather',underWater()?'Turbidity':'Haze',seq(0,1,.01),hazeLabel,underWater()?'Reduce underwater visibility.':'Atmospheric extinction.')
  ];
  if(urban()&&mode==='Objects'){
    if(!o)return [param('create','Place in frame',finishes,x=>x||'Choose an object','Choose a material or tap the frame to place a light.',{chips:true})];
    const lamp=o.material==='Light';
    const floor=basinFloor(scene,o.x,o.z)
    const low=floor==null?null:propFloor(scene,o)-heightAt(scene.ground,o.x,o.z)
    const steps=low==null?[]:[...seq(Math.ceil(low),-7),...seq(Math.max(-6.75,Math.ceil(low*4)/4),-2.25,.25),...seq(Math.max(-2,Math.ceil(low*20)/20),.05,.05)]
    const depth=param('depth','Distance',[...seq(.6,10,.05),...seq(10.25,40,.25),...seq(41,160)],x=>x<=0?'Behind':float(x,underWater()?' u':' m'),'Move along the line from the camera to the object.',{object:true})
    const rise=param('y','Height',[...steps,...seq(.1,6,.05),...seq(6.25,20,.25),...seq(21,70),...seq(75,500,5)],x=>float(x,underWater()?' u':' m'),low==null?'Height above the local surface.':'Height relative to the waterline. Lower the object into the water to see refraction.',{object:true})
    const turn=param('angle','Rotate',seq(-180,180).map(rad),x=>Math.round(deg(x))+'°','Rotate around the vertical axis.',{object:true})
    if(isThing(o))return [...thingParams(o),depth,rise,turn]
    return [
      ...(o.form===7?[param('gate','Destination',[-1,...gateways.map((_,i)=>i)],x=>gateways[x]?.[1]||'Unlinked','Choose the world beyond this portal.',{chips:true,object:true})]:[]),
      param('material','Material',finishes,x=>x,'Choose a light, conductor, glass or porcelain.',{chips:true,object:true}),
      param('form','Shape',shapes.slice(0,THING_FORM).map((_,i)=>i),x=>shapes[x],'Swap shape around its centre.',{chips:true,object:true}),
      ...structureParams(o),
      ...(lamp?[
        param('gel','Gel',gels.map((_,i)=>i),x=>gels[x],'Tint the lamp and its light spill.',{object:true,chips:true}),
        param('energy','Power',seq(0,12,.1),x=>one(x)+'×','Light strength with inverse-square falloff.',{object:true})
      ]:[param('glowPower','Glow',seq(0,10,.1),x=>one(x)+'×','Emit light in the material’s own color. Zero keeps the finish unlit.',{object:true})]),
      param('r','Size',seq(.06,4,.02),x=>float(x,underWater()?' u':' m'),'Reference radius or half-width.',{object:true}),
      depth,rise,turn,
      ...(!lamp&&materials[o.material][0]===0?[param('ior','Glass index',seq(1.01,2.5,.01),x=>x.toFixed(2),'Index of refraction at the two glass surfaces.',{object:true})]:[]),
      ...(!lamp&&materials[o.material][0]!==2?[param('rough','Roughness',seq(0,.45,.005),x=>Math.round(x*100)+'%','Spread reflections in stills. Rotate metal to turn its brushed grain.',{object:true})]:[])
    ]
  }
  if(mode==='Street'&&underWater())return [
    param('wildlife','Plankton',seq(0,1,.05),x=>Math.round(x*100)+'%','Density of drifting life.'),
    param('height','Elevation',seq(.3,24,.1),x=>one(x)+' u','Height above the floor in relative scene units.'),
    param('weather','Turbidity',seq(0,1,.01),x=>Math.round(x*100)+'%','Control visibility through the water.'),
    param('rate','Speed',[.125,.25,.5,1,2,4],x=>x+'×','Speed of the current during playback.'),
    param('time','Moment',seq(0,80,.05),x=>one(x)+' s','Explore the current one instant at a time.'),
    param('power','Sun power',seq(0,5,.05),x=>one(x,2)+'×','Adjust direct illumination.')
  ];
  if(mode==='Street')return [
    ...(!inHall()&&scene.field!=='orbit'?[param('date','Season',[],calendarLabel,'Set the day of year. Tree geometry and the sun follow this date.')]:[]),
    param('hour','Local time',seq(0,1439).map(v=>v/60),timeLabel,'Sun position for this date and place.',{labels:[0,4,8,12,16,20,1439/60]}),
    param('height','Height',[...seq(.3,3,.1),...seq(3.5,10,.5),...seq(11,50,1),...seq(55,350,5),...(terrestrial(scene)?[...seq(400,1000,50),...Array.from({length:54},(_,i)=>Math.round(1000*13500**((i+1)/54)))]:[])],x=>x>=1000?one(x/1000,2)+' km':one(x)+' m','Adjust camera height above the local ground.',{labels:[.3,1.6,3,5,10,25,50,100,200,350]}),
    ...(hasRoads()?[
    param('forecast','Weather',seq(0,6),v=>weatherModes[v??0],said(scene),{chips:true,applyValue:changeWeather('forecast')}),
    param('weatherStrength','Intensity',seq(0,1,.05),v=>Math.round((v??.8)*100)+'%','Strength of the selected weather.',{applyValue:changeWeather('weatherStrength')}),
    param('wind','Wind',seq(0,2.5,.05),v=>one(v,2)+'×','Drift of clouds and falling rain or snow.')]:[]),
    ...(!offEarth()?[param('rain','Wetness',seq(0,1,.01),x=>Math.round(x*100)+'%',hasRoads()?'Water on the ground, by hand. It stays as you set it.':'Reflectivity of wet surfaces.',{applyValue:changeWeather('rain')})]:[]),
    param('weather','Haze',seq(0,1,.01),hazeLabel,'Atmospheric extinction.'),
    ...(!inHall()&&scene.field!=='orbit'?[
    param('wildlife','Wildlife',seq(0,1,.05),x=>Math.round(x*100)+'%','Birds, pollinators and fireflies. Play to follow them.')]:[]),
    ...(hasRoads()?[
    param('people','Crowd',seq(0,1.5,.05),x=>Math.round(x*100)+'%','Pedestrians use nearby streets and crossings.'),
    param('traffic','Traffic',seq(0,1.5,.05),x=>Math.round(x*100)+'%','Cars follow mapped streets.'),]:[]),
    param('rate','Speed',[.125,.25,.5,1,2,4],x=>x+'×','Simulation speed.'),
    param('time','Moment',seq(0,80,.05),x=>one(x)+' s',hasRoads()?'Scrub two signal cycles.':'Scrub time to preview motion.'),
  ];
  if(mode==='Camera')return [
    param('lens','Lens',lenses,x=>one(x,2)+' mm','Focal length changes the angle of view.',{labels:focalMarks}),
    param('stop','Aperture',[lensOf(scene)[2],...stops.filter(f=>f>lensOf(scene)[2]&&(scene.optic!==5||f<=16))],x=>'ƒ/'+x,'A smaller f-number opens the iris and narrows depth of field.',{labels:[1,1.4,2,2.8,4,5.6,8,11,16,22]}),
    param('shutter','Shutter',times,time,wetPane()?'Drops travel for up to 0.2 s per frame. Use Sequences for longer motion.':'Slow the shutter to blur traffic or smooth moving water.'),
    param('iso','ISO',[50,100,200,400,800,1600,3200,6400,12800],x=>x,'Higher sensitivity raises simulated sensor noise.'),
    param('focus','Focus',(scene.inspect?surfaceFocus:macroLens()?preciseFocus:subject()?closeFocus:focusVals).filter(f=>f>=nearLimit()),focusLabel,'Tap the picture for autofocus. Turning the dial focuses by hand.',subject()?{}:{labels:[.2,.5,1,1.5,2,2.5,3,4,5,7,10,15,30,60,150,300,500,1000]}),
    // The camera of a macro stands on the ray to its subject.
    ...(scene.inspect?[]:underWater()?[param('height','Elevation',seq(.3,24,.1),x=>one(x)+' u','Swim up or down in relative scene units.')]:urban()?[param('height','Height',[...seq(.3,3,.1),...seq(3.5,10,.5),...seq(11,50,1),...seq(55,350,5),...(terrestrial(scene)?[...seq(400,1000,50),...Array.from({length:54},(_,i)=>Math.round(1000*13500**((i+1)/54)))]:[])],x=>x>=1000?one(x/1000,2)+' km':one(x)+' m','Adjust tripod height.')]:[param('distance','Dolly',macroLens()?[...seq(.11,.25,.0002),...seq(.255,1,.005),...seq(1.05,6,.05)]:silk()?seq(.5,20,.025):subject()?seq(.2,4,.005):seq(.85,6,.01),focusLabel,'Move the camera without changing the focal length. Tap to refocus.')]),
    param('wb','White balance',seq(2500,9000,100),x=>x+' K','Match the white point to the color of the light.',{post:true}),
    param('ev','Exposure',seq(-3,3,.25),x=>plus(x)+' EV','Adjust the full image by stops.',{post:true})
  ];
  if(mode==='Light'&&subject())return [
    param('rig','Lighting',rigs.map((_,i)=>i),x=>rigs[x]||'Custom','Load a three-light arrangement.',{chips:true}),
    param('intensity','Power',seq(0,4,.01),x=>x?one(x,2)+'×':'Off','Relative lamp power. Set zero to switch off.',{lamp:true}),
    param('size','Diameter',seq(1,120),x=>x+' cm','Larger emitters soften shadow edges.',{lamp:true}),
    param('gel','Gel',gels.map((_,i)=>i),x=>gels[x],'Tint the active lamp.',{lamp:true,chips:true}),
    param('direction','Direction',seq(-180,180),x=>x+'°','Drag on the photograph to move this light.',{lamp:true}),
    param('elevation','Elevation',seq(-80,85),x=>x+'°','Raise the lamp above the subject.',{lamp:true}),
    param('range','Distance',seq(.35,3,.01),x=>one(x,2)+' m','Light falls off with the square of distance.',{lamp:true}),
    ...(scene.type===8?[param('backdrop','Backdrop',papers.map((_,i)=>i),x=>papers[x],'Seamless studio background.',{chips:true})]:[])
  ];
  if(mode==='Light')return [
    param('az','Direction',seq(-180,180).map(rad),x=>Math.round(deg(x))+'°','Rotate the light horizontally.'),
    param('alt','Elevation',seq(0,82,.5).map(rad),x=>one(deg(x))+'°','Raise the key light above the horizon.'),
    param('power','Intensity',seq(.05,3,.05),x=>one(x,2)+'×','Adjust the key light independently of the camera.'),
    param('sunR','Source size',seq(.003,.06,.001),x=>one(deg(x)*2,1)+'°','The apparent width of the light source.'),
    param('style','Palette',scene.type<4?[scene.type,scene.type+4]:[scene.type*2,scene.type*2+1],x=>x>=(scene.type<4?4:scene.type*2+1)?'Alternate':'Original','Change the environment colors.',{chips:true}),
    param('disp','Dispersion',seq(0,3,.1),x=>x===0?'Off':one(x)+'×','In RGB mode, split glass and water into three bands. The 12-band photo mode uses natural dispersion at Off and your multiplier otherwise.')
  ];
  if(urban()&&mode==='Water')return [
    param('waves','Waves',seq(0,2,.02),x=>one(x,2)+'×','Change swell and surface chop. Zero leaves only your ripples.'),
    param('wind','Wind',seq(0,2.5,.05),x=>one(x,2)+'×','Wind drives the waves and carries the weather.'),
    param('time','Time',seq(Math.max(0,Math.floor(scene.time)-40),Math.max(80,Math.floor(scene.time)+40),.05),x=>float(x,' s'),'Scrub the water, wildlife and traffic together.'),
    param('shutter','Shutter',times,time,'Try a long exposure to soften reflections.'),
    param('polar','Polarizer',seq(-1,180),x=>x<0?'Off':Math.round(x)+'°','Rotate the analyser to change surface glare.')
  ]
  if(mode==='Water')return [
    param('wind','Waves',seq(0,1.6,.01),x=>Math.round(x*100)+'%','Smooth the surface to see a clean reflection.'),
    ...(scene.type===4?[param('poolDepth','Pool depth',seq(.04,.62,.005),x=>one(x*100)+' cm','Move the tiled floor until the sunlight converges.')]:[]),
    param('water','Waterline',seq(-.12,.28,.005),x=>plus(x*100)+' cm','Raise or lower the water around your subject.'),
    param('time','Time',seq(0,10,.05),x=>float(x,' s'),'Scrub the moving surface.'),
    param('liquid','Refractive index',seq(1.01,1.7,.001),x=>x.toFixed(3),'Water is about 1.333. Change the index to bend rays differently.',{labels:[1.01,1.1,1.2,1.333,1.4,1.5,1.6,1.7]}),
    param('shutter','Shutter',times,time,'Try 1 second for a long exposure.')
  ];
  if(mode==='Objects'&&!o)return [param('create','Place in frame',Object.keys(materials),x=>x||'Choose an object','Add a subject on the light table.',{chips:true})]
  if(mode==='Objects')return [
    param('material','Material',Object.keys(materials),x=>x,'Change the selected object’s optical properties.',{chips:true,object:true}),
    param('form','Shape',[0,1,2,3],x=>forms[x],'Swap the shape in place.',{chips:true,object:true}),
    param('r','Radius',seq(.01,.48,.005),x=>float(x*100,' cm'),'Resize the selected object.',{object:true}),
    param('z','Depth',seq(-1.4,1.4,.02),x=>float(x,underWater()?' u':' m'),'Move the object through the scene.',{object:true}),
    param('angle','Rotate',seq(-180,180).map(rad),x=>Math.round(deg(x))+'°','Rotate the shape around its vertical axis.',{object:true}),
    ...(materials[o.material][0]===0?[param('ior','Glass index',seq(1.01,2.5,.01),x=>x.toFixed(2),'Change refraction and the critical angle.',{object:true})]:[]),
    param('rough','Roughness',seq(0,.45,.005),x=>Math.round(x*100)+'%','Higher roughness spreads reflections. Rotate metal to turn its brushed grain.',{object:true}),

  ];
  return filmParameters()
}
function filmParameters(){
  return [
    param('film','Color profile',[0,1,2,3],x=>filmNames[x],'Choose a color response.',{chips:true,post:true}),
    param('polar','Polarizer',seq(-1,180),x=>x<0?'Off':x+'°','Rotate the polarizer to control reflections. Manual exposure loses one stop.',{labels:[-1,30,45,60,90,120,135,150,180]}),
    param('blades','Iris',[0,3,5,6,7,8,9],x=>x?x+' blades':'Round','Aperture geometry changes the shape of out-of-focus lights.',{chips:true}),
    param('wb','White balance',seq(2500,9000,100),x=>x+' K','Warm or cool the frame.',{post:true}),
    param('iso','ISO',[50,100,200,400,800,1600,3200,6400,12800],x=>x,'Raise the ISO to add grain.'),
    param('ev','Exposure',seq(-3,3,.25),x=>plus(x)+' EV','Adjust overall brightness.',{post:true})
  ]
}
// What lies on the street from the last weather stays, dries and thaws (dist/weather.js).
function changeWeather(key){return (s,v)=>{Object.assign(s,turned(s,{[key]:v}))}}
function target(p){return controlView?controlView.panel.scene:p.lamp?scene.lights[scene.lamp]:p.object?selected():scene}
function value(p){
 if(controlView?.panel.attitude)return controlView.panel.attitude.read(p.key)??target(p)[p.key]
 if(p.key==='y'&&p.object&&scene.ground){const o=target(p);return o.y-heightAt(scene.ground,o.x,o.z)}
 if(p.key==='colour'||p.key==='substance')return target(p)[p.key]??-1
 if(p.key==='forecast')return scene.forecast??0
 if(p.key==='weatherStrength')return scene.weatherStrength??.8
 return p.key==='depth'?depthOf(scene,selected()):p.key==='finish'&&scene.photo?5:p.key==='height'?clearance(scene):target(p)[p.key]}
function settingLabel(p){return p.key==='stop'&&!controlView&&pinhole(scene.inspect)?irisLabel(scene):p.format(value(p))}
function index(p){
 const v=value(p)
 if(p.key==='lens')return limitZoom(v)-lenses[0]
 return p.values.reduce((best,x,i)=>x===v||Math.abs(x-v)<Math.abs(p.values[best]-v)?i:best,0)
}
let paramCache=[];
function sync(){
  buttons();if(!controlView)meter();
  for(let b of $$('[data-mode]'))setOn(b,b.dataset.mode===(controlView?.mode??mode));
  const ps=paramCache=parameters();current=ps.find(p=>p.key===active)||ps[0];active=current.key;
  const el=$('params');el.innerHTML='';
  for(let p of ps){
    let b=document.createElement('button');b.className='param';b.dataset.key=p.key;
    const short={poolDepth:'Depth',wb:'WB',ev:'EV',liquid:'Index',wind:silk()||flowers()||urban()?'Wind':'Waves',water:'Level',disp:'Spectrum',ior:'Index',rough:'Rough.',sunR:'Size',film:'Profile',polar:'Polarizer'};
    const tag=p.key==='focus'&&!controlView?'<i>'+focusTag()+'</i>':''
    b.innerHTML='<span>'+p.label+tag+'</span><span class="smallLabel">'+(short[p.key]||p.label)+tag+'</span><b>'+settingLabel(p)+'</b>';
    if(p.hint)b.title=p.hint;
    setOn(b,active===p.key);
    b.onclick=()=>{
      if(p.key==='date'){openSeason();return}
      if(p.key==='lens'&&!controlView&&scene.optic){openKit();return}
      active=p.key;current=p;
      for(let k of $$('.param'))setOn(k,k===b);
      dial();
      let x=b.offsetLeft-el.offsetLeft;
      if(el.scrollWidth>el.clientWidth)el.scrollTo({left:x-(el.clientWidth-b.offsetWidth)/2,behavior:'smooth'});
    };
    el.append(b)
  }
  const b=el.querySelector('.active');
  if(b&&el.scrollWidth>el.clientWidth)el.scrollLeft=b.offsetLeft-el.offsetLeft-(el.clientWidth-b.offsetWidth)/2;
  dial();stripArrows()
}
function stripArrows(){
 const p=$('params'),b=$('more'),overflow=p.scrollWidth-p.clientWidth>1;
 b.hidden=!overflow;
 const left=p.scrollLeft+p.clientWidth>=p.scrollWidth-5;
 b.classList.toggle('back',left);b.setAttribute('aria-label',left?'First settings':'More settings')
}
$('params').onscroll=stripArrows;
$('more').onclick=()=>{
 let p=$('params');p.scrollTo({left:$('more').classList.contains('back')?0:p.scrollWidth,behavior:'smooth'})
};
function markSun(){
 const e=$('sunAim');e.hidden=true;
 if(!urban()||mode!=='Light')return;
 const w=pic.clientWidth,h=pic.clientHeight,[x,y,z]=sunXY(scene,w,h);
 if(z<=0||x<0||y<0||x>w||y>h)return;
 e.hidden=false;e.style.left=x+'px';e.style.top=y+'px'
}
for(const b of $$('[data-sun]'))b.onclick=()=>{
 log();scene.az=Math.atan2(Math.sin(scene.yaw+rad(+b.dataset.sun)),Math.cos(scene.yaw+rad(+b.dataset.sun)));
 scene.alt=rad(+b.dataset.sun===0?9:22);scene.sunMode=6;
 if(scene.power===0)scene.power=1;
 refreshValues();paint()
};
// The object picker projects the same extrusions as the renderer. Keep a
// local draft until Place so cancelling never alters a frame or its history.
const propColors=['#68eeff','#bfccdf','#a2def9','#ffbd53','#ff7d38','#54d9c9','#eae6df','#696377'];
function drawProp(canvas,o,ink,glow){
 const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 g.clearRect(0,0,W,H);
 const color=(amount)=>{
   const ch=[1,3,5].map(i=>parseInt(ink.slice(i,i+2),16));
   return 'rgb('+ch.map(x=>Math.round(amount<1?x*amount:x+(255-x)*(amount-1))).join(',')+')'
 };
 if(!o.form){
   const r=Math.min(W,H)*.4,s=g.createRadialGradient(W/2-r*.36,H/2-r*.55,0,W/2,H/2,r);
   for(const [t,a] of [[0,1.96],[.24,1.42],[.48,.88],[.56,.34],[.88,.65],[1,1.18]])s.addColorStop(t,color(a));
   g.fillStyle=s;g.beginPath();g.arc(W/2,H/2,r,0,Math.PI*2);g.fill();return
 }
 const text=o.form===TEXT_FORM,angle=text?.18:.56,elevation=text?.13:.33;
 const {sin,cos}=Math,c=cos(angle),d=sin(angle),e=cos(elevation),f=sin(elevation);
 const parts=o.form>=TEXT_FORM?sculpture(o).parts:[[0,0,0,...halfSizes({...o,r:1}),0]];
 const faces=[];let w=0,h=0;
 for(const [x,y,z,a,b,l,t] of parts){
   const vertices=[];
   for(let i=0;i<8;i++){
     const X=i&1?a:-a,Y=i&2?b:-b,Z=i&4?l:-l;
     const u=x+(t?Z*cos(t)+Y*sin(t):X),v=y+Y*cos(t)-Z*sin(t),q=z+(t?-X:Z);
     const r=u*c+q*d,k=q*c-u*d,p=-v*e-k*f;
     vertices.push([r,p,k*e-v*f]);w=Math.max(w,Math.abs(r));h=Math.max(h,Math.abs(p))
   }
   for(const ii of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]){
     const points=ii.map(i=>vertices[i]),[A,B,C]=points;
     if((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>=0)continue;
     const intensity=ii[0]===2?1.62:ii[0]===1?.58:ii[1]===1?1.16:ii[1]===6?.56:.73;
     faces.push({points,depth:(A[2]+C[2])/2,intensity:t&&ii[0]===1?1.16:intensity})
   }
 }
 const scale=.395*Math.min(W/w,H/h);
 for(const face of faces.sort((a,b)=>b.depth-a.depth)){
   g.beginPath();
   for(const [x,y] of face.points)g.lineTo(W/2+x*scale,H/2+y*scale);
   g.closePath();g.fillStyle=color(face.intensity+Math.min(glow,4)*.05);g.fill()
 }
}
function propSheet(textOnly=false){
 if(!urban()||daily||saveBusy||!loaded)return;
 const original=textOnly&&mode==='Objects'&&selected()?.form===TEXT_FORM?selected():null;
 if(!original&&scene.objects.length>=propCapacity(scene)){notify('Remove an object to add another.');return}
 const draft=original?{...original}:{form:textOnly?TEXT_FORM:0,material:'Light',gel:4,energy:2.5,glowPower:0};
 dialog(original?'Edit lettering':textOnly?'Add lettering':'Add object',`
   <div id="propSheet">
    <div class="propStage"><canvas id="propPreview" width="1000" height="256" aria-hidden="true"></canvas></div>
    <label class="propLabel" hidden>Text<input id="propLabel" autocomplete="off" spellcheck="false" maxlength="${TEXT_LIMIT}" placeholder="LUMEN"><output id="propCount"></output></label>
    <div class="propForms" role="group" aria-label="Shape" ${textOnly?'hidden':''}>${shapes.slice(0,THING_FORM).map((name,i)=>'<button data-form-id="'+i+'"><canvas aria-hidden="true" width="92" height="72"></canvas>'+name+'</button>').join('')}</div>
    <label class="propLabel" hidden id="portalLabel">Destination<select id="portalTarget"><option value="-1">Unlinked sculpture</option>${gateways.map(([,label],i)=>'<option value="'+i+'">'+label+'</option>').join('')}</select></label>
    <div class="propFinishes" role="group" aria-label="Material">${finishes.map((name,i)=>'<button data-finish-id="'+i+'"><i style="--tint:'+propColors[i]+'"></i>'+name+'</button>').join('')}</div>
    <div class="propGels" role="group" aria-label="Lamp color">${gels.map((name,i)=>'<button data-prop-gel="'+i+'" title="'+name+'" aria-label="'+name+'" style="--tint:'+gelColors[i]+'"></button>').join('')}</div>
    <label class="propLevel"><span id="propPowerLabel"></span><input id="propPower" type="range" min="0" step=".1"><output id="propOutput"></output></label>
    <footer><span id="propDetail"></span><button class="primary" id="placeProp"></button></footer>
   </div>`,false,true);
 const field=$('propLabel'),range=$('propPower'),commit=$('placeProp');
 field.value=textLabel(draft.text);
 $('portalTarget').value=String(scene.field==='orbit'?5:scene.field==='alpine'?gateways.findIndex(([id])=>id==='drop'):0);
 function refresh(){
   if(!textOnly&&previewThing(draft,refresh))return
   const isText=draft.form===TEXT_FORM,lamp=draft.material==='Light',glow=lamp?draft.energy:draft.glowPower;
   $('portalLabel').hidden=draft.form!==7;
   field.parentElement.hidden=!isText;draft.text=textLabel(field.value);
   $('propCount').textContent=field.value.length+' / '+TEXT_LIMIT;
   $('propSheet').querySelector('.propGels').hidden=!lamp;
   for(const b of $$('[data-form-id]'))setOn(b,draft.form===+b.dataset.formId);
   for(const b of $$('[data-finish-id]'))setOn(b,draft.material===finishes[+b.dataset.finishId]);
   for(const b of $$('[data-prop-gel]'))setOn(b,draft.gel===+b.dataset.propGel);
   $('propPowerLabel').textContent=lamp?'Power':'Glow';
   range.max=lamp?12:10;range.value=glow;$('propOutput').textContent=glow.toFixed(1)+'×';
   $('propDetail').textContent=isText?'Uppercase Latin and Cyrillic':draft.form===7?'Walk through or tap in Camera':'Drag in the frame to move';
   previewStructure(scene,draft,refresh)
   commit.textContent=original?'Apply changes':'Place '+shapes[draft.form].toLowerCase();
   const tint=lamp?gelColors[draft.gel]:propColors[finishes.indexOf(draft.material)];
   $('propPreview').style.filter=glow?'drop-shadow(0 0 '+Math.min(18,glow*3)+'px '+tint+'88)':'';
   drawProp($('propPreview'),draft,tint,glow)
 }
 function selectText(){field.focus();field.select()}
 for(const b of $$('[data-form-id]')){
   const form=+b.dataset.formId;
   drawProp(b.firstChild,{form,text:'T'},'#cbd2de',0);
   b.onclick=()=>{draft.form=form;refresh();if(form===TEXT_FORM)selectText()}
 }
 for(const b of $$('[data-finish-id]'))b.onclick=()=>{draft.material=finishes[+b.dataset.finishId];refresh()};
 for(const b of $$('[data-prop-gel]'))b.onclick=()=>{draft.gel=+b.dataset.propGel;refresh()};
 range.oninput=()=>{draft[draft.material==='Light'?'energy':'glowPower']=+range.value;refresh()};
 field.oninput=refresh;
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();commit.click()}};
 commit.onclick=()=>{
   if(isThing(draft))return placeThing(draft)
   log();
   const w=pic.clientWidth,h=pic.clientHeight,o=original||place(scene,w,h,undefined,undefined,null,draft.material);
   if(o.material!==draft.material)setFinish(o,draft.material);
   o.form=draft.form;o.gel=draft.gel;o.energy=draft.energy;o.glowPower=draft.glowPower;
   if(o.form===TEXT_FORM)o.text=draft.text;
   if(!original){
     obj=scene.objects.length-1;
     const [x,y]=halfSizes({...o,r:1}),scale=filmScale(scene,w,h)/depthOf(scene,o);
     o.r=clamp(Math.min(.29*w/x,.21*h/y)/scale,.06,4)
   }
   if(o.form===7){
     o.gate=+$('portalTarget').value;
     if(isGate(o))portalPose(scene,o)
   }
   commitStructure(scene,o,draft,w,h)
   o.y=Math.max(o.y,propFloor(scene,o));
   $('dialog').close();
   if(mode!=='Objects')switchMode('Objects');
   active=o.material==='Light'?'energy':'glowPower';
   if(!original)focusOn(o)
   sync();locateObject();paint();notify(isGate(o)?'Select Camera and tap inside, or walk through':'Drag an axis to constrain movement',2600)
 };
 refresh();if(textOnly)selectText();else if(startWithThings())$('thingPanel').open(true)
}
// A thing of the catalogue stands on what the middle of the picture shows, or
// hangs on the wall there. A ray says what that is.
async function placeThing(draft){
 const s=scene,w=pic.clientWidth,h=pic.clientHeight
 $('dialog').close()
 const hit=await room.pick(w/2,h*.6,1500).catch(()=>null)
 if(scene!==s||saveBusy||s.objects.length>=propCapacity(s))return
 log()
 const o=place(s,w,h,undefined,undefined,null,'Porcelain')
 stand(s,become(o,draft.thing,draft),w,h,hit)
 o.y=Math.max(o.y,propFloor(s,o));obj=s.objects.length-1
 if(mode!=='Objects')switchMode('Objects')
 active='r';focusOn(o);sync();locateObject();paint()
 notify(rowOfThing(o).title+' · '+sizeText(o.thing)+' · '+(rowOfThing(o).source?'as published':'usual size'),2600)
}
if($('textProp'))$('textProp').onclick=()=>propSheet(true);
function placeInStreet(material='Light',x,y,hit,record=true){
 if(!urban())return;
 if(scene.objects.length>=propCapacity(scene)){notify('24 user objects in this scene. Remove one to add another.');return}
 if(record)log();
 const o=place(scene,pic.clientWidth,pic.clientHeight,x,y,hit,material);
 obj=scene.objects.length-1;
 if(mode!=='Objects')switchMode('Objects');else{active='material';sync()}
 paint();notify('Drag an axis or move freely',1650)
}
// A tap beside a thing puts another one there: a row of chairs, one by one.
function placeAgain(x,y,hit){
 const from=selected(),s=scene
 if(s.objects.length>=propCapacity(s)){notify('24 user objects in this scene. Remove one to add another.');return}
 log()
 const w=pic.clientWidth,h=pic.clientHeight,o=place(s,w,h,x,y,hit,'Porcelain'),{r,energy,angle}=from
 become(o,from.thing,from);Object.assign(o,{r,energy})
 stand(s,o,w,h,hit);if(!(rowOfThing(o).wall&&Math.abs(hit?.[7]??1)<.3))o.angle=angle
 o.y=Math.max(o.y,propFloor(s,o));obj=s.objects.length-1
 sync();locateObject();paint()
}
$('streetLamp').onclick=()=>placeInStreet();
$('focusProp').onclick=()=>{
 const o=selected();if(!o)return;
 log()
 if(depthOf(scene,o)<=0){
   const dx=o.x-scene.target[0],dy=o.y-scene.target[1],dz=o.z-scene.target[2];
   scene.yaw=Math.atan2(dx,dz);scene.pitch=-Math.atan2(dy,Math.hypot(dx,dz))
 }
 focusOn(o);refreshValues();paint();notify('Focus · '+focusLabel(scene.focus))
};
// Its shape says at once how far away it is. A ray finds the exact surface.
function focusOn(o){
 const s=scene,at=af.point(s,facing(s,o)),w=pic.clientWidth,h=pic.clientHeight,px={x:at.x*w,y:at.y*h}
 if(at.x<0||at.x>1||at.y<0||at.y>1)return
 af.aim(px.x,px.y,{glass:true}).then(hit=>{if(hit&&hit[0]===s.objects.indexOf(o)&&scene===s&&!s.inspect)af.choose(s,hit,px)})
}
$('copyProp').onclick=()=>{
 const o=selected();if(!o)return;
 if(scene.objects.length>=propCapacity(scene)){notify('Object limit reached');return}
 log();const d=2*halfSizes(o)[0]+.5*o.r;
 const copy={...o,x:o.x+Math.cos(scene.yaw)*d,z:o.z-Math.sin(scene.yaw)*d}
 delete copy.rainPart;delete copy.letterPart
 if(scene.ground)copy.y+=heightAt(scene.ground,copy.x,copy.z)-heightAt(scene.ground,o.x,o.z)
 appendEntity(scene,copy);obj=scene.objects.length-1;
 sync();paint()
};
function editObject(k){
  if(urban()){
    if(k==='add')return propSheet();
    if(!selected())return;
    log();removeEntity(scene,obj);obj=clamp(obj-1,0,Math.max(0,scene.objects.length-1));active='material';sync();paint();return
  }
  if(k==='delete'&&!selected())return
  if(k==='delete'&&!scene.experiment&&scene.objects.length===1){notify('Leave one subject in the frame.');return}
  if(k==='add'&&scene.objects.length>=30){notify('Scene full. Remove an object to add another.');return}
  log();
  if(k==='add'){
    const [x,y,z]=scene.target;
    appendEntity(scene,object(x,y+.105,scene.experiment?z:z-.47,.069,0,'Crystal'));obj=scene.objects.length-1;
    notify('Drag your new sphere into position')
  }else{removeEntity(scene,obj);obj=Math.max(0,Math.min(obj,scene.objects.length-1))}
  active='material';sync();paint()
}
function refreshValues(){
  for(const p of paramCache){
    const el=$('params').querySelector('[data-key="'+p.key+'"] b')
    if(!el||p.symbol)continue
    const label=String(settingLabel(p))
    if(el.textContent!==label)el.textContent=label
  }
  focusReadout()
  if(active==='sunMode'||active==='rig')for(const [i,b] of $$('#dial .chips button').entries())setOn(b,i===scene[active])
  drawRuler()
}
function change(i,quick=false){
  const p=current,v=p.values[clamp(i,0,p.values.length-1)],o=target(p);
  if(controlView){
    if(!controlView.panel.attitude?.write(p.key,v))o[p.key]=v
    if(p.chips)sync();else refreshValues()
    return paint(quick,p.post)
  }
  wheelRun=null;ride.stop()
  if(scene.inspect&&(p.key==='stop'||p.key==='focus'))scene.inspect.deep=false
  if(p.key==='lens'&&!controlView&&scene.optic)return;
  if(wetPane()&&p.key==='time')stopMotion(false);
  if(p.key==='focus'||p.key==='wildlife'){releaseSubject();if(tracking)stopMotion(false)}
  const ring=p.key==='focus'&&!scene.inspect
  if(p.key==='create'){
    if(urban())return placeInStreet(v,undefined,undefined,null,false)
    appendEntity(scene,object(0,.095,0,.085,0,v));obj=scene.objects.length-1
    active='material';sync();paint();return
  }
  if(p.key==='time')advanceTo(scene,v,{city:room.city});
  else if(p.key==='depth')moveDepth(scene,o,v);
  else if(p.key==='material'&&urban()){
    setFinish(o,v)
  }else if(p.key==='material')changeMaterial(o,v);else if(p.key==='height')walk.altitude(v+heightAt(scene.ground,scene.target[0],scene.target[2],scene.target[1]));else if(p.key==='y'&&p.object&&scene.ground)o.y=v+heightAt(scene.ground,o.x,o.z);else if(p.applyValue)p.applyValue(o,v);else o[p.key]=v;
  if(wetPane()&&(p.key==='dropRadius'||p.key==='rate')){refreshValues();return}
  if(urban()&&p.object)o.y=Math.max(o.y,propFloor(scene,o));
  if(p.key==='sunMode'&&sunAt(scene,v))notify('Closest available sun angle for this latitude and date');
  if(urban()&&(p.key==='az'||p.key==='alt'))scene.sunMode=6;
  if(silk()){
    if(p.key==='rewind'){
       stopMotion(false);
       const sim=cloth(scene);
       const available=sim.past?(sim.steps-sim.origin+sim.past.spacing*(sim.past.poses.length-1))/HZ:sim.steps/HZ;
       scene.rewind=Math.min(Math.round(v*HZ)/HZ,available)
    }
    if(p.key==='echo'){
       stopMotion(false);
       if(v&&scene.shutter<.125)scene.shutter=.5;
       if(v)notify(v===1?'Five flashes across '+time(scene.shutter):'Red opens first, green halfway, blue last',2400)
    }
    if(p.key==='shutter')stopMotion(false);
    if(p.key==='finish'&&scene.photo){delete scene.photo;loadPrint(scene)}
    if(['wind','gravity','pin','speed'].includes(p.key))startSilk()
  }
  if(mode==='Garden'&&['wind','stiffness','damping','speed'].includes(p.key))startGarden();
  if(p.key==='rig'){
    Object.assign(scene,rig(v));
    if(silk())scene.lights.forEach(l=>{l.range=2.15;l.intensity*=1.35})
  }
  if(p.lamp||p.key==='backdrop')scene.rig=-1;
  if(p.key==='hour')sunAt(scene,0);
  // Whoever turns the ring focuses by hand, until the next tap.
  if(ring)af.manual(scene)
  if(quick)return previewInput(true,p.post)
  if(p.chips)sync();else refreshValues();paint(false,p.post)
}
function step(i){
 if(!current||current.chips)return;
 let j=clamp(index(current)+i,0,current.values.length-1);if(current.values[j]===value(current))return;
 log();change(j)
}
let rulerState
function dial(){
 rulerState=null
 const p=current,root=$('dial');root.innerHTML='';
 if(p.key==='lens'&&!controlView&&scene.optic){
   root.innerHTML='<button class="secondary" id="swapLens">'+icon('camera')+lensOf(scene)[0]+'</button><button class="secondary" id="mountZoom">Use zoom</button>';
   $('swapLens').onclick=openKit;
   $('mountZoom').onclick=()=>{log();mountLens(0);sync();paint()};
   return
 }
 if(p.chips){
   const c=document.createElement('div');c.className='chips';root.append(c);
   p.values.forEach((x,i)=>{
     let b=document.createElement('button');b.textContent=p.key==='lightField'&&x===hereWindow?'Here · '+p.format(x):p.format(x);if(p.key==='gel'||p.swatch){const dot=document.createElement('i');dot.style.background=p.swatch?.(x)??gelColors[x];b.prepend(dot)}setOn(b,x===value(p));
     if(p.key==='fluid'||p.key==='lightField'){
       c.dataset.swatches=p.key;
       const dot=document.createElement('i');dot.className='swatch';
       dot.style.setProperty('--dye',(p.key==='fluid'?['#6fbcdd','#d7cedb','#de8628','#9f234c']:['#0e627f','#ffd080','#c080ef','#998bca','#77b7ba','#dd7241','#7797c2','#b1d984'])[x]);b.prepend(dot)
     }
     if(p.key==='finish'||p.key==='skyMode'){
       const dot=document.createElement('i');dot.className='swatch';
       dot.style.setProperty('--dye',(p.key==='finish'?['linear-gradient(120deg,#3bf5ce,#5367ed,#ff5baa)','#e14422','#bed3cd','#ac63ee','#242337']:['#f8b764','#ff7750','#7ee3ef','#202350'])[x]);b.prepend(dot)
     }
     b.onclick=()=>{if(x!==value(p)){log();change(i)}};c.append(b)
   });
   let b=c.querySelector('.active');if(b)c.scrollLeft=b.offsetLeft-c.offsetLeft-c.clientWidth*.5+b.offsetWidth*.5;
   return
 }
 root.innerHTML='<button class="adjust" aria-label="Decrease '+p.label+'">'+icon('minus')+'</button><div class="ruler"><canvas></canvas><input type="range" min="0" max="'+(p.values.length-1)+'" aria-label="'+p.label+'"></div><button aria-label="Increase '+p.label+'" class="adjust">'+icon('plus')+'</button>';
 let d=root.querySelector('.ruler'),input=d.lastChild;
 root.firstChild.onclick=()=>step(-1);root.lastChild.onclick=()=>step(1);
 input.oninput=()=>{log();change(+input.value)};
 let held=null,wheelEnd;
 function slide(e){
   const rect=d.getBoundingClientRect();let f=clamp((e.clientX-rect.left-17)/(rect.width-34),0,1);
   const i=p.key==='lens'?focalAt(f)-lenses[0]:Math.round(f*(p.values.length-1));if(i!==index(p))change(i,true)
 }
 d.onpointerdown=e=>{if(saveBusy||held!==null)return;e.preventDefault();held=e.pointerId;d.setPointerCapture(held);log();slide(e)};
 d.onpointermove=e=>{if(held===e.pointerId)slide(e)};
 d.onpointerup=d.onpointercancel=d.onlostpointercapture=e=>{
   if(held===e.pointerId){held=null;paint(false,p.post)}
 };
 d.onwheel=e=>{
   e.preventDefault()
   if(saveBusy||!e.deltaY)return
   const j=clamp(index(p)-Math.sign(e.deltaY),0,p.values.length-1)
   if(p.values[j]===value(p))return
   if(!wheelEnd)log()
   change(j,true)
   clearTimeout(wheelEnd)
   const original=scene
   wheelEnd=setTimeout(()=>{wheelEnd=null;if(original===scene&&!saveBusy)paint(false,p.post)},160)
 }
 drawRuler()
}
function drawRuler(){
  let el=$('dial').querySelector('canvas');if(!el||!current)return;
  let W=el.clientWidth,H=el.clientHeight,dpr=Math.min(devicePixelRatio,2);
  if(!W||!H)return;
  const p=current,l=p.values.length-1,j=index(p),step=Math.max(1,Math.ceil(l/(W/60)));
  const label=settingLabel(p),r=rulerState
  if(r?.el===el&&r.p===p&&r.W===W&&r.H===H&&r.dpr===dpr&&r.j===j&&r.label===label)return
  rulerState={el,p,W,H,dpr,j,label}
  const w=Math.floor(W*dpr),h=Math.floor(H*dpr)
  if(el.width!==w)el.width=w
  if(el.height!==h)el.height=h
  const c=el.getContext('2d')
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H)
  el.nextElementSibling.value=j;el.nextElementSibling.setAttribute('aria-valuetext',label);
  const x=i=>17+(W-34)*(p.key==='lens'?atFocal(lenses[0]+i):i/Math.max(1,l));
  const ticks=l<35?l*(l<=10?8:4):l;
  let minor=Math.ceil(ticks/(W/6));
  for(let i=0;i<=ticks;i+=minor){
    let a=17+(W-34)*i/ticks;
    c.fillStyle=a<=x(j)?'#a5968f':'#777881';c.fillRect(Math.round(a),9,1,Math.floor(i/minor)%5?7:10)
  }
  const maxMarks=Math.max(2,Math.floor((W-32)/58));
  let labels=p.labels?p.labels.map(x=>p.values.indexOf(x)).filter(j=>j>=0):p.values.map((_,i)=>i).filter(i=>i%step===0||i===l);
  c.textAlign='center';c.font='500 12px Inter,system-ui,sans-serif';
  let end=-999;
  for(let i of labels){
    let a=x(i);
    if(a-end<Math.min(49,W/maxMarks-7)&&i!==l)continue;
    if(x(l)-a<41&&i!==l)continue;
    end=a;
    c.fillStyle='#a6a7ae';c.fillRect(Math.round(a),6,1,15);
    let v=p.values[i],label=String(p.format(v)).replace(' mm','').replace(' K','').replace(' m','').replace('ƒ/','').replace(' EV','').replace(' cm','').replace(' s','');
    c.fillStyle=i===j?'#ff8956':'#aaaab0';
    c.fillText(label,a,Math.min(39,H-5))
  }
  const cur=Math.round(x(j));c.fillStyle='#ffab73';c.fillRect(cur-1,4,2,20);
  c.beginPath();c.moveTo(cur-4,1);c.lineTo(cur+4,1);c.lineTo(cur,6);c.fill()
}
$('auto').onclick=$('mobileAuto').onclick=()=>{
 if(controlView){const s=controlView.panel.scene;s.auto=!s.auto;buttons();return paint(false,true)}
 log();scene.auto=!scene.auto;buttons();paint(false,true);
 notify(scene.auto?'Exposure compensated · depth of field and motion still change':'Manual exposure · aperture, shutter and ISO set brightness',2900)
};
// The surface tool and the ordinary zoom gesture share a single camera.
// Picking uses the actual viewfinder projection, including a mounted prime.
let armed=null,lastTap=null,wheelRun=null
const canInspect=()=>!daily&&mode==='Camera'&&!controlView
$('aerial').insertAdjacentHTML('afterend',`
 <button id="surfaceTool" aria-pressed="false" title="Choose a surface for macro photography">
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4"/><circle cx="12" cy="12" r="4"/></svg>Macro</button>
 <div id="surfaceTools" role="group" aria-label="Surface photography" hidden>
  <button id="surfaceBack" title="Return to original camera (Esc)" aria-label="Return to original camera">← <span>Back</span></button>
  <output id="surfaceWidth" title="Field of view at the picked surface, along the long edge"></output>
  <button id="surfaceLess" aria-label="Zoom out">−</button><button id="surfaceMore" aria-label="Zoom in">+</button>
  <button id="surfaceCore" title="Track the nearest highlighted atom without moving the view" hidden>Track atom</button>
  <button id="surfaceDepth" title="Switch between deep focus and the depth of field of your lens"></button>
  <button id="surfaceFilm" aria-label="Scale film" title="Film this surface across scales (F)"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M3 5h12v14H3zM15 10l6-4v12l-6-4Z"/></svg>Film</button>
  <button id="surfaceMicro" title="Set a microscopic field on the selected site">Micro <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 12 12 2M4 2h8v8"/></svg></button>
 </div>`)
// Every scene can be entered as a macro, and a macro needs its way back.
const toolsUI=()=>{$('sceneTools').hidden=!scene.inspect&&!urban()&&!subject()&&mode!=='Objects'&&mode!=='Water'}
// What formed this picture, on every scene. The drawing of a tracked place
// is an option of its inspection, so links, undo and Gallery all keep it.
const probe=probePanel(()=>{
 const d=scene.inspect
 if(!d)return
 log()
 if(d.view)delete d.view
 else d.view='model'
 paint()
})
$('tip').before(probe.box)
passWheel(probe.box,()=>pic)
function probeUI(){
 const w=pic.clientWidth||1500,h=pic.clientHeight||1000
 probe.show(sceneReadout(scene,windowFilm(room,w,h)),drawingOffered(scene,filmAspect(scene,w,h)))
}
function surfaceUI(){
 const d=scene.inspect
 toolsUI()
 if(armed!==scene||!canInspect()||d)armed=null
 $('surfaceTool').hidden=!canInspect()||!!d
 setOn($('surfaceTool'),!!armed)
 pic.classList.toggle('aimSurface',!!armed)
 $('sceneTools').classList.toggle('inspecting',!!d)
 $('surfaceTools').hidden=!d
 if(!d)return
 const mm=detailSpan(scene,pic.clientWidth||1,pic.clientHeight||1)
 const label=mm<=0?'Off axis':mm>=1000?one(mm/1000,2)+' m':one(mm,1)+' mm'
 const info=trackedInfo(scene)
 $('surfaceCore').hidden=!info?.coreDistance
 readings($('surfaceWidth'),info?.science?(info.model?'Model · ':'')+info.title+' · '+info.unit:d.name+' · '+(mm<1&&info?info.unit:label))
 $('surfaceWidth').title=info?[info.material,info.atom,info.note,info.id].filter(Boolean).join(' · '):label
 $('surfaceMicro').textContent=d.field<=.0001?'Finer':'Micro'
 $('surfaceDepth').textContent=d.deep?'Deep focus':'Lens DOF'
 $('surfaceDepth').setAttribute('aria-pressed',String(d.deep))
}
function freezeDetail(){
 stopProbe();walk.set(false,false);stopMotion(false);releaseSubject()
}
$('surfaceTool').onclick=()=>{
 if(!canInspect()||surfaceState()!=='camera')return
 freezeDetail()
 armed=armed?null:scene;surfaceUI()
 if(armed)notify('Tap a surface to frame it at life size',1800)
}
// The view that a macro returns to, with what it was focused on.
function takeHome(){
 const home=snapshot(scene)
 af.copy(scene,home)
 return home
}
function backFromDetail(){
 if(!scene.inspect)return
 wheelRun=lastTap=null
 ride.home(scene,()=>{switchMode(mode);paint()})
}
$('surfaceBack').onclick=()=>{log();backFromDetail()}
$('surfaceCore').onclick=async()=>{
 const d=scene.inspect
 if(!d?.base||saveBusy)return
 const {clientWidth:w,clientHeight:h}=pic,long=Math.max(w,h)
 const x=.5*w+long*(d.base.u+(d.panX||0)),y=.5*h-long*(d.base.v+(d.panY||0))
 try{
   const hit=await room.pick(x,y,5000,false,{x,y,w,h,core:true})
   if(d===scene.inspect&&hit?.section&&!saveBusy)frameDetail(hit,takeHome(),x,y)
 }catch(error){notify(error.message)}
}
$('surfaceDepth').onclick=()=>{
 if(!scene.inspect)return
 log();scene.inspect.deep=!scene.inspect.deep;refreshValues();paint()
}
$('surfaceFilm').onclick=filmSubject
let preparingFilm=false
async function filmSubject(){
 if(preparingFilm||daily||!loaded||saveBusy||crossing||inFlight||room.exporting||qualityPanel.busy||$('scaleFilm'))return
 preparingFilm=true
 const scope=$('matter')?.camera,original=scope?.scene??scene
 freezeView()
 const isCurrent=()=>original===($('matter')?.camera?.scene??scene)&&!crossing&&!saveBusy&&!inFlight
 try{
   const [{scaleSite,scaleStopsFor},{openScaleFilm},{exposePlan}]=await Promise.all([
     import('./scale-path.js?v=a24778a34563'),import('./scale-controls.js?v=a24778a34563'),import('./agent-captures.js?v=a24778a34563')])
   if(!isCurrent())return
   const {width,height}=room.gate.whole,viewport={width,height}
   const locked=!!original.inspect?.site,initial=saveFrame(original)
   const base=await scaleSite(room,initial,{},viewport)
   if(!isCurrent())return
   const levels=scaleStopsFor(locked||base.specimen?base:initial)
   const slide=base.specimen??{...base.inspect.site,view:base.inspect.view,deep:{nm:base.inspect.field*1e9}}
   await openScaleFilm({room,scene:base,slide,levels,locked,microscope:!!base.specimen,
     scout({width,height,signal,receive}){
       return exposePlan({room,base,viewport,width,height,samples:1,plan:{},signal,receive})
     },
     render({from,to,roundTrip,loop,seconds,fps,width,height,samples,format,signal,progress,onFrame}){
       const scale={from,to,roundTrip,loop}
       return exposePlan({room,base,viewport,width,height,samples,format,signal,progress,fps,frames:seconds*fps,
         plan:{duration:seconds,fps,scale},receive:({canvas},i)=>onFrame(canvas,i)})
     }})
 }catch(error){if(isCurrent())notify(error.message||'Could not start a scale film')}
 finally{preparingFilm=false}
}
$('surfaceMicro').onclick=()=>{
 const d=scene.inspect
 if(!d?.site)return notify('Select a surface to register its material')
 log()
 setField(scene,Math.max(endField,Math.min(.0001,d.field/8)))
 refreshValues();paint()
}
function nudgeDetail(step){
 if(!scene.inspect)return
 log()
 travelBy(scene,step);refreshValues();paint()
}
$('surfaceLess').onclick=()=>nudgeDetail(-1)
$('surfaceMore').onclick=()=>nudgeDetail(1)
// The public pick tool and a pointer acquire the same material chart.
// A single tap can follow a moving wing at its existing magnification.
// Only an explicit macro gesture advances along the chief ray.
function lockSurface(s,hit,gate,macro,home=snapshot(s)){
 const chosen=selection(hit)
 if(!chosen||!startDetail(s,chosen,home,gate))return false
 if(!hit.section)detailZoom(s,macro?Math.max(1.25,detailLimits(s).life):0)
 return true
}
function frameDetail(hit,home,x,y,macro=true){
 if(!selection(hit))return notify('Choose a visible surface')
 log()
 if(macro)freezeDetail()
 else{stopProbe();walk.set(false,false);releaseSubject()}
 const px={x,y,w:pic.clientWidth,h:pic.clientHeight}
 // A macro begins in focus.
 if(!hit.section)af.choose(scene,hit,px)
 if(!lockSurface(scene,hit,px,false,home))return paint()
 active='focus';sync()
 if(macro&&!hit.section)rideIn()
 else paint()
}
// Travel up to life size, or a little closer when the view is there already.
function rideIn(){
 ride.into(scene,Math.max(1.25,detailLimits(scene).life),()=>{refreshValues();paint()})
}
// A wheel or a pinch asks once what is under the pointer. The picture does
// not wait for the answer, and a late one still brings the focus.
function beginZoom(p){
 const run=way.begin(scene,p,{still:!walk.moving,meter:scene.auto})
 const arrived=()=>{
   const macro=!!scene.inspect
   if(scene===run.s&&way.settle(run))zoomed(macro)
 }
 // A prime asks once more, from where its walk ends and a macro begins.
 run.answer?.then(arrived).then(()=>run.landing).then(arrived)
 return run
}
function applyZoom(run,stops){
 if(run.s!==scene||!Number.isFinite(stops))return
 const macro=!!scene.inspect,lens=way.apply(run,stops)
 // Past the widest lens the way leads up into the air.
 if(lens<WIDE&&!daily&&terrestrial(scene)&&travelHeight(Math.log(WIDE/lens))){
   if(gesture){gesture.fly=true;gesture.gap=Math.max(1,stretch())}
   return previewInput()
 }
 zoomed(macro)
}
// Whoever zooms a prime walks, and the next streets have to come along.
function zoomEnds(){
 if(scene.optic&&urban()&&advance(scene))room.history.clear()
 paint()
}
function zoomed(macro){
 if(macro!==!!scene.inspect)sync()
 if(gesture||zoomTimer)previewInput()
 else{refreshValues();paint()}
}

// The gate can still be gliding to a new place when a finger lands on it.
const pts=new Map(),pos=e=>{
 const r=pic.getBoundingClientRect(),k=pic.clientWidth/Math.max(1,r.width)
 return {x:(e.clientX-r.left)*k,y:(e.clientY-r.top)*k}
}
const stretch=()=>{let [p,q]=pts.values();return Math.hypot(q.x-p.x,q.y-p.y)};
function beginPinch(){
 const [a,b]=pts.values()
 const fly=!!(scene.landing?.flight&&!scene.inspect)
 gesture={gap:Math.max(1,stretch()),fly,run:fly?null:beginZoom({x:(a.x+b.x)/2,y:(a.y+b.y)/2})}
}
// Each passage keeps the actual camera, set and map, including a cloth snapshot.
// The six local prints are never added to share links or the daily contact sheet.
const stockTypes={glass:0,flowers:7,portrait:8,macro:9,nocturne:10,'rain-glass':13};
async function prepareHall(saved=null){
 const selection=saved?.juneShow&&book?.prints()||roll.slice(0,6),identity=selection.map(x=>x.id).join('/');
 if(identity!==hallPhotos){
   const {bytes,recent}=await exposePrints(selection);
   room.setPrints(bytes);localFrames=recent;hallPhotos=identity
 }
 const g=pavilionMap(localFrames.length);
 attach('pavilion',g);
 const s=saved||pavilion(street('pavilion','The Pavilion','2026-06-14',20.84,null,false));
 return warm(s,g)
}
async function refreshHall(){
 const start=scene;
 try{await prepareHall(inHall()?start:null);if(start===scene&&inHall()&&!saveBusy)paint()}
 catch{notify('Some photographs could not be hung')}
}
// Keep the address at the current destination when crossing scales. A
// full frame, object data or a slide position is only copied via Share.
function syncDestination(view){
 if(daily)return
 try{
   const href=inHall()?'pavilion.html':linkTo(scene,location.href)
   if(!href)return
   const u=new URL(href,location.href);u.hash=''
   if(view===undefined&&viewpoints[scene.field])view=scene.viewpoint
   if(Number.isInteger(view))u.searchParams.set('viewpoint',view)
   window.history.replaceState(window.history.state,'',u.href)
 }catch{}
}
// A setup link to this same destination may differ only after the #.
// Browsers keep the document alive for that navigation, so openCamera
// will not run again. Apply the setup as one undoable camera edit.
window.addEventListener('hashchange',()=>{
 if(!location.hash.startsWith('#v=')||!loaded||daily||inFlight||crossing||saveBusy||qualityPanel.busy)return
 if(inHall()||$('matter')||($('dialog').open&&!$('setupURL')))return
 const next=restoreLink(scene,location.hash)
 if(next===scene)return
 stopProbe();$('dialog').close()
 visit(next,false)
})
async function travel(action,back=false,continuous=false){
 if(!loaded||saveBusy||crossing||daily||qualityPanel.busy)return;
 releaseSubject()
 clearHint();crossing=true;entryBlock=true;walk.set(false,false);stopMotion(false);
 $('dialog').close();setOn($('dive'),false);pic.classList.remove('probing');
 const previous=scene,source=state();
 // Cancel outgoing strips and coalesce intermediate paints while the
 // destination loads. Keep the worker pool alive across adjacent scenes.
 const resume=room.cover(true),splash=$('load')
 document.body.classList.add('crossing')
 if(!continuous){splash.hidden=false;splash.setAttribute('aria-label','Switching scene')}
 startup('Preparing the scene…',1)
 const help=splash.querySelector('.bootHelp')
 help.firstChild.href=location.href
 const timer=continuous?null:setTimeout(()=>{
   help.firstChild.href=location.href
   help.hidden=false
 },8500)
 try{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   await action()
   if(previous!==scene){
     startup('Setting the light…',3)
     // Return trips and linked seed overrides can miss the prebuilt mesh.
     if(wetPane())await prepareWindow(scene)
     if(urban()&&(room.mapData!==mapOf(scene)||room.district!==geometryID(scene)))await warm(scene)
     if(urban())await peopled(scene)
     remember(source)
     syncDestination()
     recordStep(journeys,source,back)
     buttons()
   }
 }catch(error){
   console.warn('Passage',error);notify('Could not open this scene. Please try again.')
 }finally{
   resume(false)
 }
 try{
   if(previous!==scene&&!room.covers.size){
     help.firstChild.href=location.href
     startup('Tracing '+(urban()?scene.name:sceneTitle(scene))+'…',4)
     room.arriving=true
     const visible=new Promise(resolve=>{arrivalDone=resolve})
     room.update(scene)
     await visible
   }else if(!room.covers.size)room.update(scene)
 }catch(error){
   console.warn('First frame',error)
   help.firstChild.href=location.href
   startup('Unable to render this scene. Please retry.',0)
 }finally{
   clearTimeout(timer);arrivalDone=null;room.arriving=false
   if(!splash.classList.contains('failed')){startup('',5);help.hidden=true}
   crossing=false;document.body.classList.remove('crossing')
 }
}
function enterHall(){
 if(inHall()){browsePrints();return}
 return journeyTo('pavilion',scene.worldSeed)
}
function returnTrip(){
 const snapshot=journeys.at(-1);
 if(!snapshot)return inFlower()?leaveFlower():undefined;
 return travel(async()=>{
   const s=returnToSite(carrySky(scene,returnScene(snapshot.scene,scene)),scene)
   if(s.type===6&&s.sunMode!==6&&s.continuum)sunlight(s)
   if(s.field==='pavilion')await prepareHall(s);
   else if(snapshot.geo)attach(mapKey(s),snapshot.geo);
   log();scene=s;obj=snapshot.obj;setOn($('pan'),false);
   switchMode(snapshot.mode);active=snapshot.active;sync();paint();
   notify('Back in '+(s.type===6?s.name:sceneTitle(s)))
 },true)
}
async function reopenShot(item){
 if(item.orbit){$('dialog').close();return flyEarth(item.scene.seed,item.orbit)}
 const s=item.scene;
 if(item.matter){
   const m=clone(item.matter)
   if(m.mode===8&&m.continuum?.kind==='wing'&&(s.type===6||s.type===7)){
     // Rehydrate the actual rig and patch before mounting the objective.
     // Legacy rolls have a source scene and lineage, but no mount record.
     if(item.geo)attach(mapKey(s),item.geo)
     if(mapKey(s)&&!places.has(mapKey(s))){
       const parent=await groundFor(macroSite(m.continuum))
       if(!parent||!places.has(mapKey(s)))throw Error('The saved local map is unavailable.')
     }
     $('dialog').close();walk.set(false,false);stopMotion(false);log()
     scene=advanceTo(clone(s),m.time??s.time);obj=0
     switchMode('Camera');paint()
     exploreSurface(m,scene,item.mount&&clone(item.mount))
   }else{
     $('dialog').close();exploreSurface(m,s)
   }
   return
 }
 if(s.experiment)await loadPlans(s)
 if(s.type===8&&!await room.portrait()){notify('Could not load the portrait. Try again.');return}
 if(s.field==='pavilion')await prepareHall(s);
 else if(item.geo)attach(mapKey(s),item.geo);
 $('dialog').close();walk.set(false,false);stopMotion(false);log();
 scene={polar:-1,...clone(s)};obj=0;setOn($('pan'),false);
 switchMode(wetPane()?'Liquid':silk()?'Silk':'Camera');paint();notify('Scene and camera restored')
}
let hoverTimer,hoverKey=0;
function clearHint(){
 clearTimeout(hoverTimer);hoverKey++;
 $('printHint').hidden=true;pic.classList.remove('onPrint')
}
// Resolve a settled pointer once in the picking worker. No hover rays while
// walking or adjusting the camera, and no screen-space proxy rectangles.
pic.addEventListener('pointerleave',clearHint);
pic.addEventListener('pointerdown',clearHint);
pic.addEventListener('pointermove',e=>{
 if(!inHall()||e.pointerType!=='mouse'||e.buttons||walk.active||crossing||saveBusy||mode!=='Camera'||slider('dive'))return;
 clearHint();const id=hoverKey,{x,y}=pos(e);
 hoverTimer=setTimeout(async()=>{
   if(id!==hoverKey||walk.active||crossing||saveBusy||$('dialog').open||drag)return;
   const hit=await room.pick(x,y);
   if(id!==hoverKey||hit?.[5]!==7||hit[9]<PHOTO||!inHall())return;
   const index=hit[9]-PHOTO,item=localFrames[index-catalog.length];
   const title=item?shotName(item):catalog[index]?.[1];
   if(!title)return;
   const el=$('printHint');
   el.textContent=(item?'Reopen  ':'Enter  ')+title+'  ↗';el.hidden=false;
   el.style.left=clamp(x+16,6,pic.clientWidth-el.offsetWidth-6)+'px';
   el.style.top=(y+58<pic.clientHeight?y+14:y-44)+'px';pic.classList.add('onPrint')
 },110)
});
function enterPrint(i){
 if(!Number.isInteger(i)||i<0||i>=catalog.length+localFrames.length)return;
 const item=localFrames[i-catalog.length];
 if(item)return item.orbit?reopenShot(item):travel(()=>reopenShot(item));
 const [slug,title]=catalog[i];
 if(validSeed(scene.worldSeed))return journeyTo(slug in stockTypes?stockTypes[slug]:slug==='streets'?'tokyo':slug,scene.worldSeed);
 return travel(async()=>{
   notify('Entering '+title+'…',1400);
   const start=scene;
   if(slug in stockTypes){
     const type=stockTypes[slug];
     await next(type,defaults[type]);
   }else{
     const dest=slug==='streets'||slug==='after-rain'?await destination(0):await fieldDestination(slug);
     visit(slug==='after-rain'?afterRain(dest):dest,false)
   }
   if(start!==scene)notify(title+' · J to return',2200)
 })
}
function browsePrints(){
 const show=scene.juneShow&&book?.prints()
 dialog('The Pavilion','<p>Choose a print or walk through its frame. Press J to retrace your steps.</p><div id="picker"><div class="tiles" id="printGrid"></div></div><p>'+(show?'June’s six prints hang across the pool.':'The last six photographs from this browser hang on the far side of the pool.')+'</p>',true);
 const entries=catalog.map(([slug,name])=>[name,'cards/'+slug+'.jpg']).concat(localFrames.map(item=>[shotName(item),item.url]));
 for(const [i,[name,url]] of entries.entries()){
   const button=document.createElement('button'),img=new Image(),label=document.createElement('strong');
   img.src=url;img.alt='';label.textContent=name;button.append(img,label);
   button.onclick=()=>enterPrint(i);$('printGrid').append(button)
 }
}
$('passage').disabled=true
$('passage').onclick=returnTrip;
function galleryDoor(){
 if(daily)return;
 const b=document.createElement('button');b.className='secondary galleryDoor';
 b.textContent=inHall()?'Browse the exhibition':'Walk through your photographs  ↗';
 b.onclick=()=>{if(inHall())browsePrints();else enterHall()};
 $('dialog').querySelector('.dialogTitle').after(b)
}
function specimenTrip(id,source,m){
 const address=sampleWorld(source,m,id==='drop'?'drop':'world')
 return journeyTo(id,address.seed,false,address)
}
function connect(m,source){
 if(m.mode===8)return null
 // A change of scale rhymes with the photographed material. Keep a return
 // ticket to the source. These are interpretations, not literal microscopy.
 const id=[source.type===7?9:7,10,'canyon','orbit','alpine',7,9,7][m.mode]??7;
 const title=id===10?'Weave in Nocturne':id==='canyon'?'Walk the strata':id==='alpine'?'Visit Mirror Lake':id==='orbit'?'Enter orbit':id===9?'Follow the insect':'Enter the garden';
 return {title,enter:()=>specimenTrip(id,source,m)}
}
function exploreSurface(m,s,mount){
 stopProbe()
 const source=saveFrame(s);
 releaseSubject();walk.set(false,false);stopMotion(false)
 microscope(m,room,async(url,matter,raw,stats,specimen)=>{
   const item={id:Date.now(),url,matter,raw,stats,scene:{...source,...detector(specimen)}}
   if(specimen.mount&&matter.continuum?.kind==='wing'){
     item.geo=places.get(mapKey(source))
     item.mount=clone(specimen.mount)
   }
   roll.unshift(item);rollUI();return idbPut(item)
 },daily?null:()=>connect(m,source),daily?null:sample=>{
    if(!underWater())specimenTrip('drop',source,sample)
 },{onExplore:daily?null:leave=>explore(2,leave),mount,connected:s===scene,onReady:()=>{if(!loaded)feedback('present')},linked:!!s.inspect,underwater:underWater(),detector:detector(s),onTurn:daily?null:turnCamera,bind:bindView,onShoot:exposeFromView,film:daily?null:filmSubject})
}
$('dive').onclick=()=>{
 if(!loaded||saveBusy||daily)return;
 if(scene.inspect)return $('surfaceMicro').click()
 walk.set(false,false);stopMotion();switchMode('Camera');
 setOn($('dive'),!slider('dive'));pic.classList.toggle('probing',slider('dive'));
 if(slider('dive'))notify(underWater()?'Tap an organism to inspect it':'Tap a surface to follow it, or the sky to '+(urban()&&!offEarth()?'open Earth':scene.field==='orbit'?'return to Earth':'enter orbit'),3800)
};
pic.onpointerdown=e=>{
 if(saveBusy||!loaded||crossing)return;
 wheelRun=null;ride.stop()
 if(slider('dive')){
   const {x,y}=pos(e),original=scene;
   // Through a window to what is seen there. Alt takes the glass itself.
   af.aim(x,y,{glass:e.altKey,drop:wetPane(),meter:scene.auto}).then(hit=>{
     if(scene!==original||!slider('dive')||saveBusy)return;
     if(underWater()&&hit?.[0]===-2){setOn($('dive'),false);pic.classList.remove('probing');openSlide(4,scene.seed);return}
     if(hit?.[0]===-2&&!daily){stopProbe();if(urban()&&!offEarth())flyEarth();else journeyTo(scene.field==='orbit'?'grove':'orbit',scene.worldSeed||scene.seed);return}
     if(!hit)return
     if(hit[0]===-2){notify('Choose a solid surface or water');return}
     stopProbe()
     frameDetail(hit,takeHome(),x,y)
   });return
 }
 if(silk()&&playing&&mode!=='Silk')stopMotion();
 pic.setPointerCapture(e.pointerId);let p=pos(e);pts.set(e.pointerId,p);
 if(pts.size===2){releaseHand(drag,true);beginPinch();drag=null;log();return}
 if(pts.size!==1)return;
 let d=drag={p,source:state(),moved:false,id:e.pointerId,pan:(mode==="Camera"&&slider("pan"))||e.shiftKey||e.button===2};
 if(mode==='Garden'&&!d.pan)d.bloom=grabBloom(scene,subjectBase(scene),p.x,p.y,pic.clientWidth,pic.clientHeight);
 if(mode==='Silk'&&!d.pan){grab(d,p);return}
 if(mode==='Objects'){
   d.axis=!document.body.classList.contains('clean')&&axes.hit(p)
   if(d.axis){locateObject();return}
   d.picking=room.pick(p.x,p.y);d.picking.then(hit=>{
     if(d!==drag||!hit||hit[0]<0)return;
     obj=hit[0];d.source.obj=obj;sync();locateObject()
   })
 }
};
pic.oncontextmenu=e=>e.preventDefault();
// Bounds for a drag. One that starts outside of them is not pulled back.
const within=(x,a,b,start)=>clamp(x,Math.min(a,start),Math.max(b,start))
pic.onpointermove=e=>{
 if(!pts.has(e.pointerId))return;
 const p=pos(e);pts.set(e.pointerId,p);
 if(gesture&&pts.size===2){
   const gap=Math.max(1,stretch()),ratio=gap/gesture.gap
   if((gesture.fly||!daily&&terrestrial(scene)&&!scene.inspect&&!scene.optic&&scene.lens<=WIDE&&ratio<1)
      &&travelHeight(-Math.log(ratio))){
     gesture.fly=!!scene.landing?.flight
     gesture.gap=gap
     gesture.run=gesture.fly?null:beginZoom(p)
     previewInput()
   }
   else if(gesture.run)applyZoom(gesture.run,Math.log2(ratio))
   return
 }
 if(!drag||drag.id!==e.pointerId)return;
 const dx=p.x-drag.p.x,dy=p.y-drag.p.y,old=drag.source.scene;
 if(drag.hand){
   if(Math.hypot(dx,dy)>3)drag.moved=true;
   if(drag.hand.move){grip(p);drag.hand.move(dx,dy)}
   return
 }
 if(!drag.moved&&Math.hypot(dx,dy)<4)return;
 if(!drag.moved){if(tracking)stopMotion(false);releaseSubject();drag.moved=true;log(drag.source)}
 if(drag.axis){
   translate(scene,selected(),old.objects[obj],drag.axis,dx,dy)
   previewInput();return
 }
 if(drag.bloom){
   drag.bloom.move(dx,dy);startGarden();return
 }
 const scale=filmScale(old,pic.clientWidth,pic.clientHeight),delta=(old.distance||old.inspect?.distance||old.focus)/scale;
 if(scene.inspect?.base?.field&&old.inspect&&!['Light','Objects','Water'].includes(mode)){
   const long=Math.max(pic.clientWidth,pic.clientHeight)
   dragDetail(scene,old.inspect,dx/long,-dy/long,drag.pan)
 }else if(urban()){
   if(mode==='Light'){
     aimSun(scene,pic.clientWidth,pic.clientHeight,p.x,p.y)
   }else if(mode==='Objects'){
     const o=selected(),base=old.objects[obj];
     if(!o||!base)return;
     moveOnScreen(scene,o,base,dx,dy,pic.clientWidth,pic.clientHeight)
   }else if(!scene.inspect&&!walk.active&&(mode==='Street'||drag.pan)){
     const f=Math.max(.025,clearance(old)*.004),c=Math.cos(old.yaw),b=Math.sin(old.yaw);
     const mx=dx-(drag.mx||0),my=dy-(drag.my||0),before=scene.target.slice()
     drag.mx=dx;drag.my=dy
     walk.glide(-f*(mx*c-my*b),f*(mx*b+my*c))
     afterStep(before,false)
     if(!drag||crossing)return
   }else{
     scene.yaw=old.yaw-dx/scale;scene.pitch=clamp(old.pitch-dy/scale,-nadir,nadir)
     if(scene.inspect){
       scene.inspect.panX=(old.inspect.panX||0)+scene.yaw-old.yaw
       scene.inspect.panY=(old.inspect.panY||0)+scene.pitch-old.pitch
     }
   }
 }else if(wetPane()){
   if(mode==='Liquid'||drag.pan){
     // Project camera-plane displacement onto z = 0 along the optical axis.
     const x=old.target[0]-dx*delta/Math.cos(old.yaw);
     const y=old.target[1]+delta*(dy/Math.cos(old.pitch)+dx*Math.tan(old.yaw)*Math.tan(old.pitch));
     scene.target=[within(x,-.025,.025,old.target[0]),within(y,-.020,.020,old.target[1]),0]
   }else{
     const sensitivity=Math.min(1,62/old.lens);
     scene.yaw=within(old.yaw-dx*.003*sensitivity,-.65,.65,old.yaw);
     scene.pitch=within(old.pitch+dy*.0021*sensitivity,-.65,.65,old.pitch)
   }
 }else if(mode==='Light'&&subject()){
   const l=scene.lights[scene.lamp],base=old.lights[scene.lamp];scene.rig=-1;
   l.direction=Math.round(((base.direction+dx*300/pic.clientWidth+540)%360)-180);
   l.elevation=clamp(Math.round(base.elevation-dy*155/pic.clientHeight),-80,85);
 }else if(mode==='Light'){
   scene.az=clamp(old.az+dx*.0016,-Math.PI,Math.PI);
   scene.alt=clamp(old.alt-dy*.0016,0,1.43)
 }else if(mode==='Objects'&&!drag.pan){
   let o=selected(),base=old.objects[obj];
   if(!o||!base)return
   const a=Math.cos(old.yaw),b=Math.sin(old.yaw),c=Math.cos(old.pitch),d=Math.sin(old.pitch);
   const depth=old.distance+((base.x-old.target[0])*b+(base.z-old.target[2])*a)*c-(base.y-old.target[1])*d;
   const perPixel=depth/scale;
   o.x=clamp(base.x+(dx*a-dy*d*b)*perPixel,-1.6,1.6);
   o.z=clamp(base.z-(dx*b+dy*d*a)*perPixel,-1.4,1.4);
   o.y=clamp(base.y-dy*c*perPixel,-.17,1.55)
 }else if(mode==='Water'){
   advanceTo(scene,clamp(old.time+dx*.006,0,10));
   scene.wind=clamp(old.wind-dy*.004,0,1.6)
 }else if(drag.pan){
   scene.target[0]=old.target[0]-dx*delta*Math.cos(old.yaw);scene.target[2]=old.target[2]+dx*delta*Math.sin(old.yaw);
   scene.target[1]=within(old.target[1]+dy*delta,subject()?-1:scene.water+.05,1.25,old.target[1])
 }else{
   const sensitivity=Math.min(1,62/old.lens);
   scene.yaw=old.yaw-dx*.003*sensitivity;
   scene.pitch=within(old.pitch+dy*.0021*sensitivity,subject()?-1.39:Math.asin(clamp((scene.water+.04-scene.target[1])/scene.distance,-.65,.9)),1.39,old.pitch)
 }
 previewInput(mode==='Light'||mode==='Objects'||mode==='Water')
};
async function end(e){
 if(!pts.delete(e.pointerId))return;
 if(gesture){if(pts.size<2){gesture=null;zoomEnds()}return}
 if(!drag||drag.id!==e.pointerId)return;
 let d=drag;drag=null;
 if(d.hand){releaseHand(d,e.type!=='pointerup');return}
 if(d.axis&&!d.moved){locateObject();return}
 if(d.moved){lastTap=null;paint();return}
 if(e.type!=='pointerup')return;
 const {x,y}=d.p;
 if(urban()&&mode==='Light'){log(d.source);aimSun(scene,pic.clientWidth,pic.clientHeight,x,y);refreshValues();paint();return}
 const at=performance.now()
 const pair=canInspect()&&lastTap?.s===scene&&at-lastTap.at<420&&Math.hypot(x-lastTap.x,y-lastTap.y)<20
 const detail=canInspect()&&(armed||pair)
 const home=pair?lastTap.home:takeHome()
 lastTap=canInspect()&&!detail?{x,y,s:scene,at,home}:null
 // A drop is placed on the pane. Every other tap means what is seen there,
 // and Alt the glass in front of it.
 const liquid=wetPane()&&d.source.mode==='Liquid'
 const original=scene,pickTime=scene.time
 const hit=await(d.picking||af.aim(x,y,{glass:liquid||e.altKey,drop:wetPane(),meter:canInspect()&&scene.auto}))
 if(!hit||scene!==original||saveBusy)return;
 if(!drag&&!gesture&&shelves?.emit('tap',{x,y,hit,scene}))return
 // The next gesture may have begun before the depth is known. The lens can
 // still follow the tap. Nothing else can.
 if(drag||gesture){
   if(!detail&&!liquid&&!['Objects','Water'].includes(mode)&&!af.held(scene))af.choose(scene,hit,{x,y})
   return
 }
 if(detail&&canInspect())return frameDetail(hit,home,x,y)
 if(liquid){
   if(mode!=='Liquid'||saveBusy)return;
   if(scene.dabs.length>=32)return notify('32 drops placed · Clear drops to start again');
   const px=hit[2]*1000,py=hit[3]*1000;
   if((hit[5]!==61&&hit[5]!==62)||hit[0]===-2||!Number.isFinite(px+py)||Math.abs(px)>42||Math.abs(py)>34)return notify('Move closer to the centre of the pane');
   log();scene.dabs.push([px,py,scene.dropRadius,Math.max(0,scene.time-(scene.epoch||0))]);
   $('clearDabs').hidden=false;paint();return
 }
 if(urban()&&mode==='Camera'&&!daily&&!scene.inspect){
   const gate=gateAt(scene,pic.clientWidth,pic.clientHeight,x,y,hit)
   if(gate)return takeGate(gate)
   if(hit.patch&&canInspect())return frameDetail(hit,home,x,y,false)
 }
 if(flowers()&&canInspect()&&!scene.inspect&&hit[5]===38)return frameDetail(hit,home,x,y,false)
 if(inHall()&&mode==='Camera'&&hit[5]===7&&hit[9]>=PHOTO)return enterPrint(hit[9]-PHOTO);
 if(mode==='Objects'){
   if(hit[0]>=0){obj=hit[0];sync();locateObject()}else if(urban()&&isThing(selected()))placeAgain(x,y,hit);else if(urban())placeInStreet(selected()?.material||'Light',x,y,hit);else notify('Tap a subject to edit its material or shape');
 }else if(mode==='Water'){
   if(!liquidHit(scene,hit))return notify('Tap the surface of the water',1500)
   log();splashAt(scene,hit);paint();
   notify('Ripple placed · scrub Time to move the wave',1800)
 }else{
   log();af.choose(scene,hit,{x,y})
   if(mode==='Camera'){active='focus';sync()}else refreshValues()
   paint()
   const species=selectSubject(hit,pickTime,x,y)||(underWater()&&hit[5]===9?organism[hit[9]-140]:null)
   mark.lock({x:x/pic.clientWidth,y:y/pic.clientHeight},(species?species+' · ':'')+focusLabel(scene.focus))
 }
}
pic.onpointerup=pic.onpointercancel=pic.onlostpointercapture=end;
function travelHeight(change,force=false){
 if(!Number.isFinite(change)||!change)return false
 const flying=!!scene.landing?.flight
 if(!liftRange(scene,change,pic.clientWidth,pic.clientHeight,walk.altitude)){
   if(!force)return false
   walk.altitude(scene.target[1]+clearance(scene)*Math.expm1(clamp(change,-32,32)))
 }
 wheelRun=null
 if(!flying&&scene.landing?.flight)buttons()
 return true
}
pic.addEventListener('wheel',e=>{
  e.preventDefault();if(saveBusy||!loaded)return;
  if(!daily&&terrestrial(scene)&&!scene.inspect&&!crossing&&!inFlight&&(scene.landing?.flight||e.shiftKey||
       !scene.optic&&scene.lens<=WIDE&&wheelRange(e)>0)){
    if(!zoomTimer)log()
    travelHeight(wheelRange(e),e.shiftKey)
    previewInput()
    clearTimeout(zoomTimer);zoomTimer=setTimeout(()=>{zoomTimer=null;paint()},160)
    return
  }
  if(gesture||drag||crossing||inFlight)return
  lastTap=null
  if(!wheelRun){log();wheelRun=beginZoom(pos(e))}
  clearTimeout(zoomTimer);zoomTimer=setTimeout(()=>{zoomTimer=null;wheelRun=null;zoomEnds()},160)
  const tick=-clamp(e.deltaY*(e.deltaMode?20:1),-120,120)
  applyZoom(wheelRun,way.scroll(wheelRun,tick*.0018/Math.LN2))
},{passive:false});
function cafeViews(){
 const cards=cafeAngles.map(([id,title,lens])=>'<button class="placeCard" data-cafe="'+id+'"><img alt="" src="cards/cafe-'+id+'.jpg"><span><small>'+lens.toLocaleString()+' mm</small><strong>'+title+'</strong></span></button>').join('')
 dialog('Pier Café · Seattle','<div id="viewGrid">'+cards+'</div><p>Walk through the open door or frame a flower through the glass. Select the wing with the microscope to inspect it. Undo returns to your previous composition.</p>',true,true)
 for(const button of $('viewGrid').children)button.onclick=()=>{
   if(!Number.isFinite(cafeRange(scene)))return
   const next=saveFrame(scene);leaveDetail(next)
   delete next.landing
   Object.assign(next,cafeView(scene,button.dataset.cafe))
   $('dialog').close();stopProbe();visit(next,false)
   syncDestination()
 }
}
$('vantage').onclick=()=>{
 if(loaded&&!daily&&!saveBusy&&!crossing&&Number.isFinite(cafeRange(scene)))return cafeViews()
 const field=scene.field,views=viewpoints[field]
 if(!views||!loaded||daily||saveBusy||crossing)return
 const shuffled=underWater()&&scene.seed!==6739
 const cards=views.map(({name,lens},i)=>{
   const label=shuffled&&[1,2].includes(i)?'Specimen '+i:name
   return '<button class="placeCard" data-view="'+i+'"><img alt="" src="'+field+(i?'-view'+i:'')+'.jpg"><span><small>'+lens+' mm</small><strong>'+label+'</strong></span></button>'
 }).join('')
 dialog(scene.name+' · Views','<div id="viewGrid">'+cards+'</div><p>Each view sets the camera and ideal lens. '+(underWater()?'The current returns to its first instant. ':'')+'Previews show the original seed. Undo restores your shot.</p>',true,true)
 for(const button of $('viewGrid').children)button.onclick=async()=>{
   const index=Number(button.dataset.view),previous=scene
   button.disabled=true
   try{
     const next=saveFrame(scene);leaveDetail(next)
     if(next.ox||next.oz){
       const origin=await fieldDestination(field,next.seed,next.date,next.hour)
       if(scene!==previous||!button.isConnected||!$('dialog').open)return
       shiftEdits(next,o=>{o.x+=next.ox||0;o.z+=next.oz||0})
       Object.assign(next,{key:origin.key,ox:0,oz:0,start:origin.start,lat:origin.lat,lon:origin.lon})
     }
     if(!frameAt(next,index))return
     walk.set(false,false);stopMotion(false);log();$('dialog').close()
     stopProbe();setOn($('pan'),false);scene=next
     switchMode('Camera');paint();syncDestination(index)
   }catch(e){notify('Could not load the viewpoint. Try again.')}
   finally{button.disabled=false}
 }
}
$('aerial').onclick=()=>{
 if(underWater()||!urban()||saveBusy||!loaded)return;
 walk.set(false,false);stopMotion(false);log();
 leaveDetail(scene)
 if(scene.landing){
   const {landing}=scene;delete scene.landing
   if(landing.flight){landing.yaw=scene.yaw;delete landing.flight}
   const [x,,z]=scene.target
   if(Math.hypot(x-landing.target[0],z-landing.target[2])>.25){
     const h=mapOf(scene).buildings.reduce((y,[roof,poly,,,,f])=>inside(x,z,poly)?Math.max(roof+(f?.up||0)+1.8,y):y,heightAt(scene.ground,x,z,Infinity)+1.62)
     Object.assign(scene,{...landing,yaw:scene.yaw,target:[x,h,z]})
   }else Object.assign(scene,landing)
 }else{
   const {target,yaw,pitch,lens,focus,optic,profile,stop,blades}=scene;
   scene.landing={target:[...target],yaw,pitch,lens,focus,optic,profile,stop,blades};
   const rise=Math.max(178,target[1]+35);
   Object.assign(scene,{target:[target[0],Math.min(350,rise),target[2]],lens:26,pitch:1.08,focus:rise,optic:0,profile:undefined,blades:0})
 }
 af.compose(scene)
 switchMode('Camera');paint()
};
$('resetView').onclick=()=>{
 if(urban()){
   log();leaveDetail(scene);delete scene.landing;delete scene.viewpoint;setOn($('pan'),false);scene.target=scene.start.slice(0,3);
   [scene.yaw,scene.pitch,scene.lens,scene.focus]=scene.start.slice(3);scene.optic=0;af.compose(scene);switchMode('Camera');paint();notify('View reset');return
 }
 setOn($('pan'),false);log();const def=generate(scene.type,scene.seed);def.sensor=scene.sensor;frameSilk(def,pic.clientWidth,pic.clientHeight);
 for(let k of ['yaw','pitch','distance','target','lens','focus'])scene[k]=def[k];
 af.compose(scene)
 scene.optic=def.optic||0;scene.profile=undefined;if(subject()){scene.stop=def.stop;scene.blades=def.blades}switchMode('Camera');paint();notify('Camera reset')
};
$('grid').onclick=()=>{setOn($('grid'),!slider('grid'));$('gridlines').hidden=!slider('grid')};
$('hist').onclick=()=>{setOn($('hist'),!slider('hist'));$('histogram').hidden=!slider('hist');room.metering=slider('hist');if(room.metering&&room.renderer()&&!room.busy&&!playing)paint();else histogram()};
$('clean').onclick=()=>{
 let on
 room.gate.glide(()=>{on=document.body.classList.toggle('clean')})
 const name=on?'Show controls':'Full view'
 $('clean').innerHTML=icon(on?'shrink':'expand')
 $('clean').setAttribute('aria-label',name)
 $('clean').title=name+' (H)'
 reticleOff()
};
// The body turns in the hands. The scene, the lens and the light stay.
function turnCamera(){
 if(saveBusy||!loaded||crossing||daily||qualityPanel.busy)return
 const s=controlView?.panel.scene??scene,next=room.gate.turn()
 if(controlView)room.gate.glide(()=>{s.upright=next})
 else{log();reticleOff();room.gate.glide(()=>{scene.upright=next})}
 buttons();paint()
}
$('turn').onclick=turnCamera
let lastBounds='';
const sizeWatch=new ResizeObserver(()=>{
 let s=pic.clientWidth+','+pic.clientHeight;
 if(lastBounds===s)return;lastBounds=s;
 drawRuler();stripArrows();if(!saveBusy)paint()
});
sizeWatch.observe(pic);
// A child sheet can be dismissed one level at a time. Preserve the parent's
// live controls, focus and scroll offset. A committed action closes the stack.
function childSheet(open){
 const box=$('dialog')
 const nodes=[...box.childNodes],focus=document.activeElement,scroll=box.scrollTop
 const wide=box.classList.contains('wide'),prior=box.oncancel
 open()
 if(!box.open||nodes[0]===box.firstChild)return
 function restore(){
   box.replaceChildren(...nodes)
   box.classList.toggle('wide',wide)
   box.oncancel=prior
   box.scrollTop=scroll
   focus.focus({preventScroll:true})
 }
 box.oncancel=e=>{e.preventDefault();restore()}
 const back=document.createElement('button')
 back.setAttribute('aria-label','Back')
 back.innerHTML=icon('back')
 back.onclick=restore
 box.querySelector('.dialogTitle').prepend(back)
 back.focus()
}
function dialog(title,body,wide=false,resume=false){
 $('dialog').oncancel=null
 const resumeWalk=resume&&walk.active&&playing&&urban();
 stopProbe();walk.settle(false);stopMotion();const box=$('dialog');
 if(resumeWalk)box.addEventListener('close',()=>requestAnimationFrame(()=>{
   if(!room.goal&&!room.pendingGoal&&!$('refinePicker')&&walk.active&&urban()&&!inFlight&&!crossing&&!playing&&!box.open&&!$('matter')&&!saveBusy&&!qualityPanel.busy){
     $('motion').click();autoPlay=true
   }
 }),{once:true});
 box.setAttribute('aria-labelledby','sheetTitle');box.classList.toggle('wide',wide);
 box.innerHTML='<div class="dialogTitle"><h2 id="sheetTitle">'+title+'</h2><button id="close" aria-label="Close">'+icon('close')+'</button></div>'+body;
 $('close').onclick=()=>box.close();if(!box.open)box.showModal();box.scrollTop=0
}
$('dialog').onclick=e=>{
 if(e.target===$('dialog')){let b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}
};
$('share').onclick=()=>{
 const link=inHall()?new URL('pavilion.html',location.href).href:linkTo(scene,location.href,{includeText:true}),native=typeof navigator.share==='function';
 const photo=roll[0],note=inHall()?'This link opens the public exhibition. Your own photographs and edits stay in this browser.':!link?'Setup links omit custom map locations. You can share a saved photograph.':'Anyone with the link can open this setup.'+(urban()&&scene.objects.some(o=>o.form===4)?' Your lettering is included in this link.':'')+(silk()?' Silk starts in its initial pose. Prints stay private.':'')+(scene.optic>=6?' The receiver gets an ideal lens at a similar focal length. Imported profiles stay private.':'');
 dialog('Share '+(urban()?scene.name:sceneTitle(scene)),'<p>'+note+'</p>'+(link?'<div class="galleryActions"><button id="copySetup" class="primary">Copy setup link</button>'+(native?'<button class="secondary" id="sendSetup">'+icon('share')+' Share link</button>':'')+'</div><input id="setupURL" aria-label="Setup link" readonly>':'')+(photo?'<div class="galleryActions"><button class="secondary" id="shareLast">'+icon('gallery')+' Open last photo</button></div>':'')+'<p><a href="explore.html">Explore the scenes ↗</a></p>');
 if(link){
   const field=$('setupURL');field.value=link;field.onclick=()=>field.select();
   $('copySetup').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('copySetup').textContent='Link copied'}catch{field.select();$('copySetup').textContent='Select and copy below'}};
   if(native)$('sendSetup').onclick=()=>navigator.share({title:'LumenTrace',url:link}).catch(e=>{if(e.name!=='AbortError')field.select()})
 }
 if(photo)$('shareLast').onclick=()=>childSheet(()=>showShot(photo))
};
function openSlide(mode,seed){
 const url=new URL('drop.html',location.href)
 url.searchParams.set('slide',mode)
 if(validSeed(seed))url.searchParams.set('seed',seed)
 else if(underWater())url.searchParams.set('seed',scene.seed)
 const m=readSlide(url.href)
 if(m){
   if(mode===8&&inFlower()&&scene.wildlife!==0)return inspectWing()
   if(!validSeed(seed)&&scene.continuum){m.continuum=descend(here(scene),'slide',[mode,m.seed]);m.time=scene.time;m.seed=m.continuum.seed}
   exploreSurface(m,scene)
 }
}
function resumeView(index){
 const saved=journeys[index]
 if(!saved)return
 if(index===journeys.length-1)return returnTrip()
 return travel(async()=>{
   const s=returnToSite(carrySky(scene,returnScene(saved.scene,scene)),scene)
   if(s.type===6&&s.sunMode!==6&&s.continuum)sunlight(s)
   if(s.field==='pavilion')await prepareHall(s)
   else if(saved.geo)attach(mapKey(s),saved.geo)
   log();scene=s;obj=saved.obj;switchMode(saved.mode);active=saved.active;sync();paint()
 },index)
}
function journeyTo(id,seed=null,throughGate=false,address=null){
 const june=id==='bells'?'alpine':id==='eclipse'?'canyon':null
 if(id==='rain-glass')id=13
 if(id==='cafe')seed||=scene.worldSeed||scene.seed
 if(june)seed||=scene.field===june?here(scene).root:fields.find(f=>f.id===june).seed
 if(id==='earth'){$('dialog').close();return flyEarth(seed)}

 if(id==='stop')return resumeView(seed)
 if(id==='sample'){$('dialog').close();setOn($('dive'),false);$('dive').click();return}
 if(/^slide[0-8]$/.test(id)){$('dialog').close();openSlide(+id.at(-1),seed);return}
 if(id==='back')return returnTrip()
 if(id==='pavilion'&&inHall())return browsePrints()
 return travel(async()=>{
   const original=scene
   const linked=validSeed(seed)
   const date=address?.date||worldDate(scene)
   if(linked&&!address&&id!=='pavilion'){
     const w=universe(seed,here(original))
     address=id==='seattle'||id==='cafe'?seattle(w):descend(w,'world',id)
   }
   // Backtracking and walking a circuit are distinct. Keep Return history
   // intact and restore the latest matching world on a linked portal circuit.
   const saved=previousVisit(address)||(throughGate&&linked&&id!=='pavilion'&&journeys.findLast(({scene:s})=>worldID(s)===id&&(s.worldSeed||s.seed)===seed&&(!s.continuum||sameLocation(address,s.continuum))))
   // Reopening a different setup on the same map changes the viewpoint,
   // never the identity of its materials or the resident edits. The
   // scene we are leaving may have more recent edits than the cache.
   const last=address&&!original.privatePin&&sameLocation(here(original),address)?original:saved?.scene
   const switchSetup=last&&worldID(last)!==id&&
     (last.field==='alpine'||last.field==='canyon'||last.key==='tokyo'||last.key==='seattle')
   const cached=!switchSetup&&(last===original?state():saved)
   if(cached){
     const s=clone(cached.scene)
     if(cached.geo)attach(mapKey(s),cached.geo)
     else await prepareVisit(s)
     visit(s,false)
   }else if(typeof id==='number'){
     await next(id,linked?seed:defaults[id])
   }else if(id==='lab')visit(await tableSetup(seed),false)
   else if(id==='pavilion')visit(await prepareHall(),false)
   else if(id==='cafe'){
     const s=carry(original,await arrival(address))
     Object.assign(s,cafeView(s,'window'),{preset:'cafe'})
     visit(s,false)
   }else if(june){
     const s=await fieldDestination(june,seed,'2026-06-14',june==='alpine'?20.45:18.92)
     s.time=address.time
     composeInstallation(s,last)
     address={...address,date:s.date,hour:s.hour,weather:s.weather,wind:s.wind,rain:s.rain}
     visit(s,false)
   }else if(id==='after-rain'){
     const s=await destination(0,date)
     s.originCity='tokyo'
     if(address)s.seed=address.seed
     visit(afterRain(s,switchSetup?last:null),false)
   }
   else{
     const i=spots.findIndex(([,key])=>key===id)
     const peak=overlooks.find(p=>p.id===id)
     if(id==='seattle'&&address?.kind==='street')visit(carry(original,await arrival(address)),false)
     else if(i>=0){const s=await destination(i,date);s.originCity=id;if(address)s.seed=address.seed;visit(s)}
     else if(peak)visit(await overlookDestination(id,date))
     else if(landmarkNamed(id))visit(carry(original,await landmarkView(id,date)),false)
     else{
       const stop=groveSpot(id)?seasonStop(id):null
       const s=await fieldDestination(stop?'alpine':id,seed,stop&&!linked?stop.date:date,stop?.hour,0,0,id)
       // Keep the photographer's sensor and color profile. Each destination
       // starts at a lens & view point composed for its subject.
       for(const setting of ['sensor','upright','film','wb'])s[setting]=scene[setting]
       visit(s,false)
     }
   }
   if(original!==scene){
     if(linked)scene.worldSeed=seed
     if(address){
       if(cached||scene.type===10||scene.type===7)advanceTo(scene,address.time)
       bindWorld(scene,address)
       if(switchSetup&&!june&&id!=='after-rain')installEdits(scene,last)
       replayEdits(scene,address.time)
       if(scene.type===6&&scene.sunMode!==6){if(!scene.field&&!original.field&&original.type===6)carrySky(original,scene);sunlight(scene)}
       sync();paint()
     }
     scene.worldDate=id==='pavilion'?date:scene.date||date
     buttons()
   }
 })
}
function takeGate(o){
 const [id,title]=gateways[o.gate]
 notify('Entering '+title)
 return journeyTo(id,scene.worldSeed||scene.seed,true)
}
function openSeason(){
 if(!urban()||underWater()||inHall()||daily||saveBusy)return
 const was=scene
 seasonPanel(scene,dialog,async (s,button,play)=>{
   if(s.date!==was.date)await warm(s)
   if(scene!==was||!button.isConnected||!$('dialog').open)return
   if(play)walk.set(false,false)
   $('dialog').close();log()
   const expose=frame=>{scene=frame;room.history.clear();sync();paint()}
   if(play){
     yearRun=playYear(s,warm,expose,()=>notify('The next month could not be rendered'))
     yearRun.signal.addEventListener('abort',()=>{yearRun=null},{once:true})
   }
   expose(s)
   if(!play)notify(calendarLabel(s.date)+' · '+timeLabel(s.hour))
 })
}
const arrive=s=>{const root=scene.worldSeed;if(validSeed(root))s.worldSeed=root;visit(s)}
const standIn=async place=>arrive(await standAt(place,scene.worldDate||scene.date||'2026-06-14',scene.hour??15))
$('mapBtn').onclick=()=>atlas(scene,dialog,s=>travel(async()=>arrive(s)))
$('timePlace').onclick=openSeason
function surfaceState(){
 return surfaceOf({ready:loaded,busy:crossing||saveBusy||qualityPanel.busy,
   sheet:$('dialog').open||!!$('scaleFilm')?.open,scope:!!$('matter'),orbit:inFlight})
}
async function visitLetter({destination:id},seed=null){
 if(document.body.classList.contains('clean'))$('clean').click()
 if(id==='reunion')return travel(async()=>{
   const s=await arrival(universe(scene.worldSeed||8322,{date:'2026-06-18',hour:20.78,weather:.25,rain:.38}))
   Object.assign(s,cafeView(s,'window'))
   visit(s,false)
   notify('Thursday · Pier Café · 20:47',5000)
 })
 if(id==='exhibition'){
   if(!book.prints())return
   return travel(async()=>{
     attach('pavilion',pavilionMap(6))
     const hall=pavilion(street('pavilion','The Pavilion','2026-06-14',20.84,null,false))
     Object.assign(hall,{target:[0,1.76,0],yaw:8*Math.PI/9,pitch:-.01,lens:17,focus:12,juneShow:true})
     hall.start=[...hall.target,hall.yaw,hall.pitch,hall.lens,hall.focus]
     visit(await prepareHall(hall),false)
     notify('Six frames for June · Open Story for her last letter',6000)
   })
 }
 if(id==='alpine'||id==='canyon'){
   await journeyTo(id==='alpine'?'bells':'eclipse',seed)
   notify(id==='alpine'?'Find a second light in the lake':'Step left to make an eclipse',3200)
   return
 }
 if(id===13)return travel(async()=>{
   const pane=generate(13,defaults[13])
   if(urban()&&!inHall()&&!underWater())mountWindow(pane,scene,room.city)
   else {pane.lightField=3;await prepareWindow(pane)}
   visit(pane,false)
 })
 return journeyTo(id)
}
function pairs(exit=null,fly=null){
 const jump=callback=>async arg=>{
   if(exit)await exit()
   if(document.body.classList.contains('clean'))$('clean').click()
   await callback(arg)
 }
 pairsUI({roll:()=>roll,dialog,review:jump(showShot),
   fly:fly||jump(city=>flyEarth(undefined,null,flyoverView(new URLSearchParams({flyover:city,altitude:520})))),
   visit:jump(city=>journeyTo(city))})
}
function explore(start=0,leave=null,recenter=null,fly=null){
 const layer=surfaceState()
 if(daily||layer==='locked'||layer==='sheet'||(layer!=='camera'&&!leave))return
 let committed=false
 chooseWorld(scene,dialog,async(id,seed)=>{
   if(committed||surfaceState()!=='sheet')return
   committed=true
   $('dialog').close()
   if(leave)await leave()
   if(document.body.classList.contains('clean'))$('clean').click()
   return journeyTo(id,seed)
 },journeys,start,layer)
 book.insert({exit:leave,recenter})
 const assignments=document.createElement('div')
 assignments.id='photoTrips'
 $('storyLink').before(assignments)
 assignments.append($('storyLink'))
 const count=[...cityPairs(roll).values()].filter(p=>p.air&&p.street).length
 const pairLink=document.createElement('button')
 pairLink.id='pairLink'
 pairLink.innerHTML=icon('layers')+'<strong>Above and below</strong><span>'+count+' / 6</span>'
 pairLink.onclick=()=>pairs(leave,fly)
 assignments.append(pairLink)
}
$('world').onclick=()=>explore()
$('micro').onclick=()=>explore(2)
if(!daily){
 const brand=document.querySelector('body>header .brand')
 brand.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();explore()}}
 $('world').insertAdjacentHTML('afterbegin','<strong>Explore</strong>')
 $('world').setAttribute('aria-label','Explore destinations')
 $('world').setAttribute('aria-haspopup','dialog')
 $('world').title='Explore destinations (X)'
 $('gallery').insertAdjacentHTML('afterend','<button id="tools" aria-label="Camera menu" aria-haspopup="dialog" title="Camera menu">•••</button>')
 $('tools').onclick=()=>{
   if(surfaceState()!=='camera')return
   const list=[['globe','Earth orbit','O'],['mapBtn','Map & date','M'],['micro','Microscope & slides',''],['new','New scene','N'],['share','Share setup',''],['guide','Field guide','?']]
   dialog('Camera menu','<div id="toolList">'+list.map(([id,title,key])=>'<button data-command="'+id+'">'+title+'<kbd>'+key+'</kbd></button>').join('')+
     '<a id="challengeLink" target="_blank" rel="noopener">Daily challenge <span>↗</span></a></div>',false,true)
   $('challengeLink').href=$('dailyLink').href
   for(const b of $('toolList').querySelectorAll('button'))b.onclick=()=>{
     const id=b.dataset.command
     if(['guide','share'].includes(id))return childSheet(()=>$(id).click())
     $('dialog').close();$(id).click()
   }
 }
}
$('guide').onclick=()=>{
 dialog('Field guide',`
 <details ${wetPane()?'open':''}><summary>Rain Glass · photographing droplets</summary><p>In Liquid, tap to place a drop or drag to pan across the glass. Drop size sets the radius for your next tap, measured as an equivalent water footprint. Try 0.5 mm and 3 mm on the same pane. Set Rain and Wet film to zero to isolate a single bead. Press Play or P to watch drops merge and run. Lower Speed to catch a collision. Freeze lets the photograph refine. Drag Time to revisit a moment in the 20-second loop. Clear drops removes only the ones you placed.</p><p>Try water and glycerol at the same instant. Lower Tilt to slow the flow or increase Wetting to flatten the drops. The liquid settings are illustrative. A shutter tap traces up to 0.2 seconds of drop motion at the current velocity. For longer trails, use Sequences.</p><p>In Camera, tap a bead to focus, then adjust Focus in 0.1 mm steps near the glass. Choose a view in Light. Open Rain Glass from a street or landscape to put the pane in front of your camera. J returns to the original view. Location views trace the district through the pane. Blue hour, Sunrise and Studio use fixed light maps. Compare ƒ/4 and ƒ/16 to see how the aperture shapes distant lights. Pupil → Auto averages direct background light across the iris when the pane is nearly face-on and in focus. Sampled uses individual aperture rays for that light too. Increase the photo sample count to reduce grain.</p></details>
 <details ${underWater()?'open':''}><summary>Microscopic world</summary><p>Choose Micro for Living Drop and nine microscope slides. Select Swim, then steer with the left thumbstick and drag to look. Use the vertical arrows or Q and E to change height. Tap a specimen to focus. Track keeps the selected point under your finger as it moves. Inspect brings it closer. Scroll or pinch for finer structure. Back returns to the original view. Play sets the current in motion. Views takes you straight to the diatom disc, a silica shell and the floor of the drop.</p><p>Press Z or tap the microscope on the side to select a surface. Micro narrows the field around that point. Where light can show no more detail, an electron beam forms the picture. Swim in 3D takes you into the water. The scale is relative and the optics use apparent scene distances.</p></details>
 <details ${inHall()?'open':''}><summary>Through the print · J</summary><p>Press X to explore. Choose The Pavilion in Discover to visit your prints. Touch a print or walk through it to visit its world. J retraces each trip, with the camera right where you left it. Head to the far side for your six newest photographs. The gallery lives in this browser.</p><p>Use the microscope or press Z and tap any surface to find a new pattern. Magnify, change the light, capture a photograph or follow the material into a related scene. Tap the sky in this mode to visit Far Meridian. These transitions and microscopic views are artistic interpretations of scale. In Objects, use + and choose Portal to connect two places. Select a destination, switch to Camera, and walk through or tap the opening. Use Return to retrace your journey.</p></details>
 <details ${silk()?'open':''}><summary>Nocturne · photographing time</summary><p>In Silk, pull a fold and let go. Touch the sky for wind or tap the lake to set off a ripple. Press Play or Freeze (P), or send a Gust (B). Switch on Sound (S) to pluck the fabric. Higher notes live on the right edge of the weave. A brighter print brings out higher harmonics.</p><p>Freeze and drag Rewind to travel back up to four seconds. Play branches from that moment. Continuous integrates the shutter interval, Strobe samples five instants and Trichrome exposes red, green and blue in sequence. Start at ½ second. Motion previews show the latest instant. Hold still or take a photo to see the full exposure.</p><p>Print wraps a local image, sample or Gallery shot around the cloth. Photograph the result and print it again. Reopen restores the recorded exposure and its sampled poses. Use Camera to orbit, focus or change lenses and Light to move the three lamps.</p><p>The cloth uses position constraints with two moving anchors and contact with a flat water surface. Water ripples perturb reflection normals. The sky and silk sheen are stylized. At rest, the path tracer samples area lights, diffuse interreflection and reflected paths across up to 13 poses per shutter interval.</p></details>
 <details ${silk()||wetPane()?'':'open'}><summary>Street photography</summary><p>Press O or tap the compass to choose a location on Earth. Drag the globe, scroll or pinch to change altitude, and tap to set a pin. Earth map also accepts coordinates. Land here opens the ground camera. Drag the view to look around. Tap Walk and steer with the left thumbstick. Drag the view to turn. On a keyboard use WASD, Shift to run and the arrow keys to look. Press P to walk and look around with the mouse without dragging. Click or press Escape to release the mouse. E and Q change height. V switches between street and aerial views. Double-tap a surface or choose Macro and tap to frame it close up. Scroll or pinch to follow the picked ray from telephoto into macro. Deep focus uses an ideal pinhole. Lens DOF restores the aperture. Keep zooming to follow the same surface under the pointer. Micro sets a smaller field. Choose Film, press F or open Scale film under Sequences to record a zoom. Return trip retraces the camera path. The line in the frame names what forms the picture. Follow the material through its molecules or lattice, an atom, a nucleus and a proton to 0.5 am, the smallest scale that experiments have reached. Back or Escape restores your camera. Flowers appears beside the compass near a planting. Track bee follows a visiting worker. Wing selects a visible patch on the moving wing. In Seattle, Views offers three compositions at Pier Café, including a view through its glass. Freeze street holds the moment while you move. Escape exits walking. In Street, set local time, camera height, wetness, crowds and traffic. Use Play for movement. Tap the date badge to move through the year, or choose Maple grove under Worlds. A seasonal growth model responds to latitude and date. Link seed reuses one number across generated destinations. Try a one-second shutter as cars pass.</p><p>Keep walking to load nearby blocks. The six city starts are bundled. Custom pins and extended walks request tiles for the area from OpenFreeMap and optionally elevation from AWS. If Earth cannot load map or height data, it marks the landscape as generated. Custom pins follow sampled terrain with inferred ground cover and locally level roads and foundations. The surrounding terrain extends about 36 km. Zoom in to resolve finer architecture. Generated worlds work locally and New changes the seed. Heights are partly estimated. Lighting follows the selected date and local clock. Architecture, crowds, weather and traffic are simulated, including for dates in the past. Rural views may be sparse.</p></details>
 <details><summary>What forms the picture</summary><p>Zoom in far enough and light can show no more detail. From a field of about 60 µm the colours fade and a scanning electron microscope takes over. Its pictures are grey, because electrons have no colour. Below 300 nm the beam crosses a thin foil, and a scanning transmission electron microscope shows single columns of atoms. Inside an atom no lens works any more. The picture becomes a map of electric charge, reconstructed from the way X-rays and electrons scatter. Inside a proton it shows the quarks and gluons that a beam of that energy can resolve. The zoom ends at 0.5 am. Nobody has seen further.</p><p>The line in the frame names the probe, its wavelength or energy, the smallest detail it can show here and the particles behind a white pixel. Tap it to see what is measured, mapped or inferred. The grain in these pictures is counting noise, so fewer particles give more grain. Model shows a coloured drawing instead. A drawing has no resolution limit and no grain.</p></details>
 <details><summary>Exploring Earth</summary><p>Press O or use the compass to open Earth. The Earth shutter downloads a JPEG and saves a local Gallery copy. Reopen restores the altitude, heading, pin, weather and clock. Location data stays out of downloaded images. Drag to orbit. Scroll, pinch or hold Q to descend under the camera. Land here jumps to the selected pin. Use WASD to move, Shift to speed up, E to rise back into orbit and Q to descend. While flying, scroll to change height. Use Shift and scroll on the ground to regain altitude. V switches to an aerial camera and lands where you have moved. On a phone use Walk and the arrows. Local city maps are bundled. Custom pins request map and terrain data. If providers are unavailable, the place is labeled as generated.</p><p>Look for flowers along paths and open ground. Select a flower with the lens or tap Macro when a flower bed is in view. A worker bee may be visiting. Track it or touch its wing to study the membrane. Use Pupal cells to compare an illustrated earlier stage of wing development. Return restores the previous camera.</p></details>
 <details><summary>Sequences</summary><p>Select the layers beside the camera badge to stack focus, integrate motion over time, or program three camera poses. Develop the linear image before saving. PFM retains the simulated radiance. Reopen in Gallery returns to the starting camera.</p></details>
 <details><summary>Sunlight and street objects</summary><p>Tap the time badge to set the date or play a year from the same tripod. Stop on a month to take a photograph. Light uses the map date and location for sunrise, solar noon, warm evening light and twilight. Front, Side and Backlight aim a manual sun relative to the camera. Tap the image to reposition it or choose Clock to restore the calculated direction. Sky fill lifts shadows. City lights changes the signs and windows.</p><p>Choose Lamp or Objects to add local lights, glass and metal. Tap the frame to place or select, drag to move across it and set Distance to push a prop farther away. The crosshair focuses on a prop. Use the stack icon to duplicate. Objects remain in place when you walk. You can add 24 objects including lamps. Built-in installation parts have their own slots. Use + to add a sculpture. Press T to create a sign or edit selected text. Choose Light to tint the lettering, or adjust Glow to make glass, metal or porcelain emit light. Nearby road users respond to solid props.</p></details>
 <details><summary>Flowers, portraits and macro</summary><p>In Garden, pull a blossom, then release it. The stems bend, collide and settle. Breeze or P toggles playback. Gust or B sends a pulse through the bed. Freeze to hold an arrangement for the shutter. Reset restores the stems. Use Camera to orbit or Light to move a softbox.</p><p>Try Flowers at ƒ/2 with the Helios-44M, then stop down to ƒ/8. Tap a flower centre to refocus. In Macro, tap the beetle or a water bead and adjust Focus by 0.1 mm. The Ideal zoom models lens extension in Macro.</p><p>Open Studio lights. Choose a rig, select Key, Fill or Rim, then drag across the photograph to move that lamp. Try zero fill power and a large key. New scene varies the seed. Portrait uses Infinite, a 3D head scan by Lee Perry-Smith, under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank">CC BY 3.0</a>.</p></details>
 <details><summary>Light across scales</summary><p>Move close to a flower or frame it with a telephoto lens. Once the view resolves its petals, the detailed planting and its surroundings share the same light paths. Choose Macro to orbit the bloom. Lamps and reflective objects placed nearby remain in the scene. Field light adjusts the solar key, fill and rim for your close-up. Tap a petal or wing in the street to track the point under your finger. Pinch or scroll to move closer. Double-tap for a life-size view. The microscope starts with the field light projected onto the wing. Choose Pupal cells separately to compare development.</p></details>
 <details><summary>Sensor and renderer</summary><p>Tap the camera badge in the frame. The sensor changes the shape of the frame, the framing, pixel pitch and noise. Try ISO 3200 on a one-inch sensor and on full frame. Final photos model diffraction, clipped 14-bit sensor values, photon noise and electronic read noise. Performance &amp; quality lets you compare lens coatings and save a DNG negative alongside your JPEG. Open the shot in Gallery to download either file. The displayed range estimates saturation relative to the read and quantization floor. Choose Native as the photo’s long edge for one pixel per photosite. The processor badge shows the current live rendering size. GPU first requests WebGPU and falls back to WebAssembly. Use Native to lock resolution, Detail for a sharper adaptive view, or Speed to prioritize motion. The photo has its own size and samples. Fixed lenses use published prescriptions and focus where the middle of the frame is sharpest at the aperture you chose. Aberrations and clipping can shift focus at the edges.</p><p>The motion target adjusts viewfinder resolution as you move. WebGPU accelerates the viewfinder, Earth, material studies and exported photographs on compatible hardware. WebAssembly prepares optical tables and caustics and provides a CPU fallback. Test speed times a small exposure of your composition. In a city, Test walk measures five seconds of completed frames, then restores your position. Temporal filtering runs on WebGPU. Fixed lenses use a sampled projection curve. The ↑ after the traced size means the preview is reconstructed at display size.</p><p><a target="_blank" href="research.html">Research, implementation and measurements</a></p><p><a target="_blank" href="credits.txt">Lens prescriptions and map credits</a></p></details>
 <p>Shuffle finds a new vantage point and time nearby or generates a new studio composition. At a wild pin it looks for a visible shore, a stand of trees or an open view using the local terrain and sun. Tap the world name to switch locations. Each shot in your gallery keeps a copy of the scene so you can shoot it again.</p>
 <details><summary>Studio experiments</summary><p>Tap a glass sphere. Open the aperture to ƒ/1.4 and zoom to 85 mm. Tap the distant sky and watch focus shift. In Water, set the shutter to 1 second, then compare it with 1/1000. Leave Auto exposure on to compare motion and focus at the same brightness.</p></details>
 <details><summary>Controls and gestures</summary><p>Drag to orbit. Pinch or scroll to zoom in on what is under your fingers, all the way into macro. A fixed lens cannot zoom, so the camera walks closer. Tap the four arrows to pan, or hold Shift as you drag. On a phone, swipe across the settings to see more. Select a setting and tap or slide along its scale. In Light, drag to reposition the source. In Objects, tap a subject to select it, then drag to move it. Drag X, Y or Z to move along a single world axis. The arrows under Live cycle through subjects, including any outside your frame.</p><p>Space takes a photo. N shuffles. G toggles thirds. C turns the camera. H hides the controls. R resets the view. Ctrl/⌘ Z undoes an edit. The gallery is stored in this browser. Download a shot for a permanent copy.</p></details>
 <details><summary>Focus</summary><p>Tap what should be sharp. The camera remembers the spot and keeps it in focus while you zoom, orbit or walk. When it leaves the picture, focus goes to whatever the focus square covers. AF beside the Focus value shows that this is on.</p><p>Turn the Focus dial to focus by hand. The value then shows MF and stays there until your next tap. Through a window the camera focuses on the view behind it. For the glass itself hold Alt and tap, or turn the dial to it before you tap.</p></details>
 <details><summary>Light and glass</summary><p>Camera rays follow Fresnel reflection, Snell refraction, internal reflection and color absorption through the objects. Enable Dispersion to split RGB paths through glass and water. For photographs, choose Performance &amp; quality → Photo · light transport → 12 bands. Each group of four samples covers 410–685 nm. The renderer estimates spectra from the scene colors and the glass indices. It traces each wavelength through the lens and the scene, with natural dispersion at the Off setting. Separate overlapping objects for clean refraction. Raise metal roughness and rotate the object to steer the brushed reflection.</p><p>Try the Polarizer in Film. Aim down at the water, then compare 0° with 90°. The filter weights the first dielectric reflection by polarization. It assumes unpolarized illumination and costs one stop in manual mode.</p><p>Water uses a moving wave surface with a refractive boundary and an underwater floor. The sky and distant landscapes are procedural environments. Scattering, shadows and wave intersections are approximations. This renderer does not solve full indirect light transport.</p></details>
 <details><summary>Exposure and lenses</summary><p>A thin lens samples a circular or polygonal aperture. Aperture changes defocus, ISO adds modeled noise, and shutter time averages wave motion. Manual brightness scales with ISO × shutter time / f-number². Auto compensates those brightness changes, with EV for creative adjustments.</p><p>Ideal zoom covers 6–2,400 mm. At very close focus a virtual relay extends the front lens beyond its native magnification. Open Camera & lens and press Compare to pin a preview. Pick a different lens or body and drag the split line to compare. The viewfinder shows the whole sensor in its own shape and turns with the window. Press C to turn the camera yourself. Performance &amp; quality can fill the window with the middle of the frame. Photos always record the whole sensor. The preview accumulates samples while the camera is still. Fine noise is normal in glass and defocused lights.</p></details>
 <details><summary>Finding caustics</summary><p>Choose Sun pool. Open Water, then slide Pool depth between 6 and 30 cm. Watch the bright spot in the big sphere’s shadow tighten and spread. In Light, widen the source to soften it.</p><p>For each settled lighting setup, the renderer sends 589,824 rays from the light through the objects and waves to the tiles. This pass uses the middle of the exposure and a single refractive index per material. The moving preview uses simpler shadows.</p></details>
 <details><summary>What is real in a mapped city</summary><p>In Camera, tap a building, a shop, a tree or the street, then choose Details. Every line says how it is known. Mapped facts come from OpenStreetMap: outlines, heights, materials, roofs, street surfaces, shop names, trees and street furniture. Where nobody has mapped a wall or a roof, it follows tagged buildings nearby or what is usual in the region, and the card says so. Interiors, goods, traffic and people are simulated.</p></details>
 <details><summary>Behind the skyline</summary><p>Neon rain’s forward view uses 535 building footprints in downtown Seattle. Heights come from map tags, floor counts or estimates. Terrain, surrounding buildings and window lights are artistic interpretations.</p><p><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · <a href="skyline.txt" download="seattle-skyline.txt">Projected data</a> under <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a></p></details>
 <div class="galleryActions"><a class="secondary" href="lab.html">${icon('layers')} 2D optics lab</a><a class="secondary" href="wave.html">Wave table ↗</a></div>`)
};
function idbPut(item,del=false){
 return new Promise(resolve=>{
   if(!db)return resolve(false);
   try{
     const tx=db.transaction('shots','readwrite');let os=tx.objectStore('shots');
     if(del)os.delete(item.id);else os.put(item);
     tx.oncomplete=()=>resolve(true);tx.onerror=tx.onabort=()=>resolve(false)
   }catch{resolve(false)}
 })
}
function readRoll(){
 try{
   let req=indexedDB.open('lumen-camera-v1',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('shots',{keyPath:'id'});
   req.onsuccess=()=>{
     db=req.result;let oq=db.transaction('shots').objectStore('shots').getAll();
     oq.onsuccess=()=>{let seen=new Set(roll.map(x=>x.id));roll.push(...oq.result.filter(x=>!seen.has(x.id)));roll.sort((a,b)=>b.id-a.id);rollUI();daily?.restore();if(inHall()&&roll.length)refreshHall()}
   }
 }catch{}
}
function rollUI(){
 book?.update()
 $('gallery').querySelector('b').hidden=!roll.length;$('gallery').querySelector('b').textContent=roll.length;
 $('last').style.backgroundImage=roll[0]?'url('+roll[0].url+')':'none';$('last').innerHTML=roll[0]?'':icon('gallery')
}
const exif=s=>[one(s.lens,2)+' mm',...(s.inspect?[one(s.inspect.ratio,2)+'× relay']:[]),irisLabel(s),s.shutter>.125?time(s.shutter):time(s.shutter)+' s','ISO '+s.iso,s.wb+' K',plus(s.ev)+' EV',formats[s.sensor||0][0],lensOf(s)[0],...(s.type===13?[paneName(s),float(s.time,' s'),s.seed.toString(36).toUpperCase()]:[])];
function showShot(item){
 let s=item.scene;
 dialog(shotName(item),'<img class="photo" alt="Ray-traced photograph" src="'+item.url+'"><p class="exif">'+shotData(item).concat(item.stats?[item.stats.w+' × '+item.stats.h,item.stats.backend+' · '+item.stats.n+' spp · '+(item.stats.bounces??10)+' bounces · '+(item.stats.timing?.total??item.stats.seconds).toFixed(1)+' s']:[]).map(x=>'<span>'+x+'</span>').join('')+'</p><div class="galleryActions"><button class="secondary" id="allShots">'+icon('gallery')+' Gallery</button><button class="secondary" id="drapeShot">'+icon('silk')+' Print on silk</button><button class="secondary" id="reopen">'+icon('reset')+' Reopen</button><a class="primary" href="'+item.url+'" download="Lumen-'+item.id+'.jpg">'+icon('download')+' Save</a><button aria-label="Delete shot" id="removeShot">'+icon('trash')+'</button></div>',true);
 if(item.stats?.timing){
   const t=item.stats.timing
   const line=document.querySelector('#dialog .exif span:last-child')
   if(line)line.title=['Prepare','Expose','Develop','Encode'].map(k=>k+' '+t[k.toLowerCase()].toFixed(2)+' s').join(' · ')
 }
 if(item.stats?.stops){
   const m=document.createElement('span')
   m.textContent=item.stats.stops.toFixed(1)+' stops · '+(100*item.stats.clip).toFixed(2)+'% clipped'
   m.title='Modeled sensor range and proportion of photosites at saturation'
   document.querySelector('#dialog .exif').append(m)
 }
 if(item.raw instanceof Blob){
   const b=document.createElement('button')
   b.id='downloadDNG';b.className='secondary';b.innerHTML=icon('download')+' DNG'
   b.title='Save uncompressed digital negative · '+(item.raw.size/1e6).toFixed(1)+' MB'
   b.onclick=()=>{
     const a=document.createElement('a')
     a.href=URL.createObjectURL(item.raw);a.download='Lumen-'+item.id+'.dng'
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   }
   const jpeg=$('removeShot').previousElementSibling
   jpeg.innerHTML=icon('download')+' JPEG'
   $('removeShot').before(b)
 }
 if(navigator.canShare&&navigator.share){
   const b=document.createElement('button');b.className='secondary';b.textContent='Share photo';
   b.onclick=async()=>{
     try{
       const bytes=Uint8Array.from(atob(item.url.split(',')[1]),ch=>ch.charCodeAt(0));
       const file=new File([bytes],'Lumen-'+item.id+'.jpg',{type:'image/jpeg'});
       if(navigator.canShare({files:[file]}))await navigator.share({files:[file],title:'LumenTrace'});
       else b.textContent='Use Save instead'
     }catch(err){if(err.name!=='AbortError')b.textContent='Use Save instead'}
   };
   $('removeShot').before(b)
 }
 $('allShots').onclick=gallery;$('drapeShot').onclick=()=>printSilk(item.url);
 if(daily&&item.daily===daily.day()){
   const b=document.createElement('button');b.className='primary';b.textContent='Review daily take';b.onclick=()=>daily.review(item);$('removeShot').before(b)
 }
 $('reopen').onclick=()=>daily||item.orbit||item.matter?reopenShot(item).catch(()=>notify('Cannot reopen this shot')):travel(()=>reopenShot(item));
 const remove=$('removeShot')
 remove.onclick=async()=>{
   if(!remove.dataset.sure){remove.dataset.sure=1;remove.textContent='Delete?';return}
   remove.disabled=true
   await idbPut(item,true);roll=roll.filter(x=>x.id!==item.id);rollUI();
   // The user may have closed this shot while IndexedDB was writing.
   // Never replace a newer dialog after decoding the Pavilion prints.
   if(remove.isConnected&&$('dialog').open)gallery()
   if(inHall())await refreshHall()
 }
}
function gallery(){
 if(!roll.length){
   dialog('Gallery','<p>Your photographs will appear here. Press the white shutter button to capture your first shot.</p><p>Photos and camera settings stay in this browser. Download the images you want to keep.</p>');galleryDoor();return
 }
 dialog('Gallery','<div class="tiles">'+roll.map((item,i)=>'<button data-shot="'+i+'"><img loading="lazy" alt="Saved photograph" src="'+item.url+'"><strong>'+shotName(item)+'</strong><small>'+shotData(item).slice(0,4).join(' · ')+'</small></button>').join('')+'</div>',true);
 galleryDoor();
 for(let b of $$('[data-shot]'))b.onclick=()=>childSheet(()=>showShot(roll[+b.dataset.shot]))
}
$('gallery').onclick=gallery;$('last').onclick=()=>roll.length?showShot(roll[0]):gallery();
// Every viewfinder shutter uses the active quality and detector controls.
// Keep cancellation tied to the owner even when its controls are removed.
async function exposeFromView(signal){
 if(saveBusy||qualityPanel.busy||crossing)throw Error('An exposure is already in progress.')
 signal.throwIfAborted()
 const stop=()=>qualityPanel.stop()
 signal.addEventListener('abort',stop,{once:true})
 saveBusy=true;document.body.classList.add('saving');$('shoot').disabled=true
 try{return await qualityPanel.shoot()}
 finally{
   signal.removeEventListener('abort',stop)
   saveBusy=false;document.body.classList.remove('saving');$('shoot').disabled=false
 }
}
async function take(format){
 if(saveBusy||!loaded||qualityPanel.busy||crossing)return;
 if($('matter')?.camera)return $('matter').camera.photograph()
 if(inFlight)return document.querySelector('#earthFlight .efPhoto')?.click()
 if(pendingInput||ride.active){ride.stop();paint()}
 walk.settle(false);stopMotion(false);saveBusy=true;document.body.classList.add('saving');$('shoot').disabled=true;
 clearTimeout(zoomTimer);zoomTimer=null;
 $('flash').classList.remove('go');void $('flash').offsetWidth;$('flash').classList.add('go');
 feedback('render',0,1);
 try{
   // Queue the optional visibility test before the exposure reuses the
   // worker. A dropped pick must never prevent a shutter press or Escape.
   const look=()=>book?witness(scene,pic.clientWidth,pic.clientHeight,(x,y)=>room.pick(x,y,1300)).catch(()=>null):null
   const proof=look()
   const {url,stats,raw,png}=await qualityPanel.shoot(format==='png')
   if(png){
     const download=document.createElement('a')
     download.href=URL.createObjectURL(png)
     download.download='Lumen-'+scene.experiment.city+'.png'
     download.click()
     setTimeout(()=>URL.revokeObjectURL(download.href),15000)
   }
   // An exposure cancels a question that still waits for finer geometry.
   let result=await proof
   if(result?.lost)result=await look()
   const item={id:Date.now(),url,stats,raw,daily:daily?.day(),scene:saveFrame(scene),geo:savedMap()};
   if(result?.ok)item.letter=result.id
   roll.unshift(item);rollUI();const stored=await idbPut(item);
   if(daily){daily.review(item);return}
   const letter=book.saved(item)
   if(letter||result&&!result.lost&&book.tracking){
     guideLetter()
     return notify((stored?'Saved':'Session only')+' · '+(letter||result.tip),4100)
   }
   notify(stored?(stats.fallback?'GPU interrupted · ':'')+stats.backend+' · '+stats.w+' × '+stats.h+(raw?' · JPEG + DNG':'')+' · Saved to Gallery':'Saved for this session · download from Gallery',2700)
 }catch(error){notify(error.name==='AbortError'?'Exposure cancelled':'Exposure interrupted · try a smaller size')}
 finally{
   saveBusy=false;$('shoot').disabled=false;
   if(inHall()&&!(scene.juneShow&&book?.prints())&&hallPhotos!==roll.slice(0,6).map(x=>x.id).join('/'))refreshHall();document.body.classList.remove('saving');
   feedback(room.busy?'render':'ready');if(room.aspect!==room.gate.aspect)paint()
 }
}
$('shoot').onclick=take;
document.onkeydown=e=>{
 if(saveBusy&&e.key==='Escape'){qualityPanel.stop();return}
 if(controlView&&!$('dialog').open&&!e.target.matches('input,textarea,select,[contenteditable=true]')){
   if(e.key===' '&&!e.repeat&&!e.target.matches('button:focus-visible')){e.preventDefault();return take()}
   if(e.key==='Escape')return $('matter')?.camera?.close()??agentEarth?.exit()
   if(e.key.toLowerCase()==='c'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)return turnCamera()
 }
 if(surfaceState()!=='camera')return;
 if(e.target.matches('input,textarea,select,[contenteditable=true]'))return;
 if(shelves?.emit('key',e))return
 if(e.key==='Escape'){
   if(ride.active)return ride.finish()
   if(armed){armed=null;surfaceUI();return}
   if(scene.inspect&&!slider('dive')&&!e.repeat)return $('surfaceBack').click()
   const action=escapeAction({probe:slider('dive'),subject:subjectLock,walk:walk.active,pan:slider('pan'),clean:document.body.classList.contains('clean')})
   if(action&&!e.repeat){
     e.preventDefault()
     if(action==='probe')stopProbe()
     else if(action==='subject')releaseSubject()
     else if(action==='walk')walk.set(false)
     else $(action).click()
   }
   return
 }
 if(e.key===' '&&e.target.matches('button:focus-visible'))return;
 const k=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();undo(!e.shiftKey);return}
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(k==='f'&&!daily&&!e.repeat){e.preventDefault();return filmSubject()}
 if(k==='k'&&book&&!e.repeat)return book.open()
 if(k==='x'&&!daily&&!e.repeat)return explore()
 if(k===' '){e.preventDefault();if(!e.repeat)take();return}
 if(k==='t'&&urban()&&!daily&&!e.repeat&&!e.target.matches('input')){e.preventDefault();propSheet(true);return}
 if(walk.handle(e))return;
 if(e.target.matches('input'))return;
 if(wetPane()&&!e.repeat&&k==='p')$('motion').click();
 if(flowers()&&!e.repeat&&mode==='Garden'){
   if(k==='p')$('motion').click();
   if(k==='b')$('breeze').click()
 }
 if(silk()&&!e.repeat){
   if(k==='p')$('runSilk').click();
   if(k==='b')$('gust').click();
   if(k==='s')$('listen').click()
 }
 if(k==='z'&&!e.repeat)$('dive').click();
 if(k==='v'&&!e.repeat)$('aerial').click();
 if(!daily&&k==='j'&&!e.repeat&&!$('passage').hidden)$('passage').click();
 if(!daily&&k==='l')openKit();
 if(!daily&&k==='m')$('mapBtn').click();
 if(!daily&&k==='o'&&!e.repeat)flyEarth()
 if(!daily&&k==='n'&&!e.repeat)$('new').click();
 if(k==='h'&&!e.repeat)$('clean').click();
 if(k==='g')$('grid').click();
 if(k==='c'&&!e.repeat)turnCamera();
 if(k==='r')$('resetView').click();
 if(k==='?')$('guide').click();
 if(k==='arrowleft'||k==='arrowright')step(k==='arrowleft'?-1:1)
};
async function openCamera(){
 startup('Preparing the lens and sensor…',1);
 let resumed=resumeTab()
 const engine=room.init((resumed?.type??firstType)===8,firstType===6&&query.has('live')&&!location.hash);
 const direct=!daily&&readSlide(location.href)
 const wingParent=direct?.mode===8&&direct.continuum?.kind==='wing'?{...garden(direct.continuum),time:direct.time}:null
 const spot=initial.field==='alpine'?new URLSearchParams(location.search).get('spot'):null;
 const world=async()=>{
   if(resumed){
     try{
       await engine
       return await prepareVisit(resumed)
     }catch(e){console.warn('Resuming',e.message);resumed=null}
   }
   if(!daily&&document.body.dataset.scene==='pavilion'){await engine;return prepareHall()}
   if(daily)return daily.start(destination,fieldDestination,timeLabel);
   if(labStart)return tableSetup(initial.seed,initial.lab)
   if(wingParent){
     const s=flowerCamera(bindWorld(generate(7,wingParent.seed),wingParent))
     seedBlooms(s,subjectBase(s))
     return s
   }
   if(landing)return arrival(universe(initial.seed||8322,{date:initial.date,hour:initial.hour}))
   if(firstType===13){
     const pane=generate(13,initial.seed||defaults[13])
     const id=query.get('through'),i=spots.findIndex(s=>s[1]===id)
     const seed=+query.get('siteSeed')
     const {date,hour}=route(new URLSearchParams({date:query.get('siteDate'),hour:query.get('siteHour')??'default'}),'')
     const field=windowFields.includes(id)||id==='orbit',peak=overlooks.some(p=>p.id===id)
     if(field||i>=0||peak){
       const ground=field?await fieldDestination(id,validSeed(seed)?seed:null,date,hour,initial.ox,initial.oz):
         peak?await overlookDestination(id,date,hour):await destination(i,date,hour)
       const site=decodeWorld(query.get('site'))
       if(site)bindWorld(ground,site)
       if(validSeed(seed))ground.seed=seed
       return mountWindow(pane,ground)
     }
     return pane
   }
   if(firstType!==6)return generate(firstType,initial.seed||defaults[firstType]);
   if(!daily&&query.has('live')&&!location.hash){
     const scenes=await shelves.module('scenes')
     const entry=scenes?.findScene(query.get('live'))
     if(entry){
       liveEntry=entry
       const s=await scenes.prepareScene(entry,undefined,room)
       if(entry.id==='shoal'&&query.has('chase')){
         const {openChase}=await import('./school-pair.js?v=a24778a34563')
         const comparison=openChase(s,query.get('chase'),room.gate?.aspect)
         if(comparison)liveEntry={...entry,comparison}
       }
       return s
     }
   }
   if(initial.field){
     const stop=groveSpot(spot)?seasonStop(spot):null;
     return fieldDestination(initial.field,initial.seed,initial.date??stop?.date,initial.hour??stop?.hour,initial.ox,initial.oz,spot)
   }
   if(initial.overlook)return overlookDestination(initial.overlook,initial.date,initial.hour);
   if(initial.town)return standAt({...initial.town,kind:'town'},initial.date??'2026-06-14',initial.hour??15)
   if(initial.landmark)return landmarkView(initial.landmark,initial.date,initial.hour)
   return destination(initial.city,initial.date,initial.hour)
 };
 const [,s]=await Promise.all([engine.then(()=>startup(firstType===6?'Building the district…':'Preparing the scene…',2)),world()]);
 startup('Setting the light…',3);
 if(resumed){scene=s;initialGlobe=false}
 else{
 scene=s.type===8&&!room.hasPortrait?generate(7,defaults[7]):!daily&&rainPreset&&s.type===6?afterRain(s):s;
 frameSilk(scene,pic.clientWidth,pic.clientHeight);
 if(!daily){
   if(groveSpot(spot)&&scene.spot!==spot)grove(scene,spot);
   if(query.get('installation')==='june'&&!scene.ox&&!scene.oz&&['alpine','canyon'].includes(scene.field)&&!scene.objects.length)composeInstallation(scene)
   const frame=new URLSearchParams(location.search).get('viewpoint')
   if(/^[0-5]$/.test(frame))frameAt(scene,+frame)
   const locationModel=decodeWorld(query.get('at'))
   if(!landing&&locationModel){
     const kind=locationModel.kind
     if((kind==='street'&&s.key==='seattle')||(kind==='flower'&&s.type===7&&s.seed===locationModel.seed)||
        (kind==='drop'&&s.field==='drop')||kind==='world'){
       bindWorld(scene,locationModel)
       if(kind==='street')shoreCamera(scene)
       if(kind==='world'&&s.type===6&&spots.some(a=>a[1]===s.key)){s.originCity=s.key;s.seed=locationModel.seed}
       if(kind==='flower'){flowerCamera(scene);seedBlooms(scene,subjectBase(scene))}
     }
   }
   if(inFlower()&&!scene.surround){
     const result=await groundFor(macroSite(here(scene)))
     if(result){
       attachSite(scene,result.ground,result.patch)
       siteLights(scene,result.ground,result.patch.heading)
     }
   }
   if(cafeStart&&Number.isFinite(cafeRange(scene)))Object.assign(scene,cafeView(scene,cafeStart),{preset:'cafe'})
   scene=restoreLink(scene,location.hash);
   if(initial.ahead){scene.ahead=initial.ahead;await warm(scene)}
   const linked=+new URLSearchParams(location.search).get('linkSeed')
   if(!landing&&!locationModel&&scene.type===6&&scene.originCity&&validSeed(linked||initial.seed)){
     bindWorld(scene,locationFrame(universe(linked||initial.seed,scene),scene.originCity))
   }else if(validSeed(linked)&&!scene.continuum){scene.worldSeed=linked;scene.worldDate=initial.date||scene.date}
 }
 }
 if(wetPane())await prepareWindow(scene)
 if(!resumed&&wingParent){Object.assign(scene,{distance:.33,optic:0,lens:205,pitch:.31,yaw:-.17,stop:16});aimAtBee()}
 switchMode(wetPane()?'Liquid':silk()?'Silk':flowers()&&!inFlower()?'Garden':scene.type===8?'Light':'Camera');
 startup(liveEntry?.field?'Opening the lake…':liveEntry?'Opening the street…':'Tracing the first frame…',4);
 await new Promise(requestAnimationFrame);
 // A direct live link starts playback on its first presentation.
 // Spend a single motion frame on the opening view. A paused visit
 // still settles at full detail, including reduced-motion starts.
 opening=true;paint(!!liveEntry&&!liveEntry.comparison&&!still.matches)
 if(direct&&!resumed){
   exploreSurface(direct,scene)
   $('matter')?.addEventListener('close',()=>syncDestination(),{once:true})
 }
}
// A single camera serves the street, sub-metre garden and microscope views.
let inFlight=false,tracking=false,presented=0,agentEarth=null,initialGlobe=landing&&!cafeStart
const inFlower=()=>scene.type===7&&scene.continuum?.kind==='flower'
const instruments=document.createElement('div')
instruments.id='fieldBar'
instruments.innerHTML=`<button id="globe" title="Explore Earth (O)" aria-label="Explore Earth">
<svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="9" stroke="currentColor" stroke-width="1"/><g id="needle"><path fill="#ffae7b" d="M10 2.6 13.1 10H6.9Z"/><path fill="white" d="M10 17.4 13.1 10H6.9Z"/></g></svg><span></span></button>
<button id="macroHere" hidden>Flowers</button><button id="lockBee" hidden>Track bee</button><button id="toWing" hidden>Wing</button>`
$('timePlace').after(instruments)
const sequenceButton=document.createElement('button')
sequenceButton.id='sequences'
sequenceButton.title='Focus stack, long exposure and camera moves'
sequenceButton.setAttribute('aria-label','Sequences')
sequenceButton.innerHTML=icon('layers')+'<span>Sequences</span>'
if(!daily)$('bag').after(sequenceButton)
sequenceButton.onclick=async()=>{
 if(daily||!loaded||saveBusy||crossing||qualityPanel.busy)return
 const original=scene
 try{
   const {openBracket}=await import('./bracket.js?v=a24778a34563')
   if(original!==scene||saveBusy||crossing)return
   openBracket({room,scene,dialog,near:nearLimit(),scale:scene.landing?.flight?null:filmSubject,save:async item=>{
     roll.unshift(item);rollUI();const ok=await idbPut(item);if(inHall())refreshHall();return ok
   }})
 }catch(e){console.error(e);notify('Could not load Sequences')}
}
function nearFlowers(){
 if(!urban()||offEarth()||!room.city||room.city.key!==scene.key)return null
 return nearbyHabitat(scene,room.city,9,p=>visiblePatch(scene,p,pic.clientWidth,pic.clientHeight))
}
// Update the instrument with camera orientation, never a waypoint or target
// distance. Macro access is spatial and appears only by a real planting.
let inReach=null
function fieldBar(){
 const flower=inFlower()
 instruments.hidden=daily||!(urban()&&!offEarth()||flower)||!['Camera','Street','Garden'].includes(mode)
 if(instruments.hidden)return
 const h=flower?0:clearance(scene)
 const alt=flower?'Macro':compass(scene.yaw)+'  ·  '+(h>=1000?one(h/1000,2)+' km':(h<10?h.toFixed(1):Math.round(h))+' m')
 readings($('globe').lastChild,alt)
 $('needle').style.transform='rotate('+(-scene.yaw)+'rad)'
 inReach=scene.inspect?null:nearFlowers()
 $('macroHere').hidden=!inReach
 $('lockBee').hidden=$('toWing').hidden=!flower||scene.wildlife===0
 const lock=tracking?'Release':'Track bee'
 if($('lockBee').textContent!==lock)$('lockBee').textContent=lock
 $('lockBee').setAttribute('aria-pressed',String(tracking))
}
function shoreCamera(s){
 s.name='Seattle waterfront';s.seed=s.continuum.seed;s.originCity='seattle'
 Object.assign(s,waterfront(s))
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 sunlight(s)
 return s
}
async function arrival(w){
 const a=seattle(w)
 if(!places.has('seattle'))attach('seattle',await fetch('./locations/seattle.json?v=a24778a34563').then(r=>r.json()))
 return warm(shoreCamera(bindWorld(street('seattle','Seattle waterfront',a.date,a.hour),a)))
}
function carry(from,to){
 for(const key of ['film','wb','sensor','upright','polar','ev','blades'])to[key]=from[key]
 return to
}
async function landed(pin){
 const {city,lat,lon,date,hour,seed}=pin
 const near=city?null:chartAt(lat,lon)
 // Another camera position inside the same extract must not reroll every
 // tree, window and moving subject. Privacy still follows the pin itself.
 const w=locationFrame(universe(seed,pin),near?.distance<chartRadius?near.chart:city,lat,lon)
 if(city==='seattle')return arrival(w)
 let s
 if(city){
   s=await destination(spots.findIndex(q=>q[1]===city),date,hour)
   s.originCity=city
 }else{
   const nearby=near
   if(nearby.distance<chartRadius){
     s=await destination(spots.findIndex(q=>q[1]===nearby.chart),date,hour)
     const [x,z]=nearby.centre.map(n=>n*1000)
     const h=mapOf(s).buildings.reduce((high,[roof,poly])=>inside(x,z,poly)?Math.max(roof+1.8,high):high,1.62)
     s.target=[x,h,z];s.originCity=nearby.chart;s.privatePin=true
   }else{
     // Use real coverage when available. A failed download must not
     // silently turn a real location into a fictional one.
     try{
       s=await pinCamera(lat,lon,date,hour,false,true)
     }catch{
       const {biomeAt}=await import('./pin-terrain.js?v=a24778a34563')
       const home={lat,lon,biome:await biomeAt(lat,lon)}
       s=await terrainCamera(home,w.seed,date,hour)
     }
     s.privatePin=true
   }
 }
 s.seed=w.seed
 bindWorld(s,w);sunlight(s)
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
// Remember the view of the site before the arriving camera replaces it.
// Only the pin of a bundled city has one. Any other pin is the place.
function composed(s,pin,bridge){
 if(!bridge.flight||!pin.city||s.privatePin||s.landing?.flight)return
 const [x,y,z]=s.target
 bridge.flight.home={x,y,z,yaw:s.yaw}
}
function approach(s,pin,bridge,reuse=false){
 districtApproach(s,mapOf(s),pin,bridge,{width:pic.clientWidth,height:pic.clientHeight},reuse)
}
function instrumentAt(s){
 const {yaw,pitch,lens,focus,optic,profile,stop,blades}=s.landing||s
 return {key:s.key,camera:{yaw,pitch,lens,focus,optic,profile,stop,blades}}
}
function orbitalEdits(root){
 const districts={}
 function save(s){
   if(!s||s.type!==6||s.field||s.privatePin||!s.continuum||s.continuum.root!==root)return
   const key=s.originCity||s.key
   if(!spots.some(place=>place[1]===key))return
   districts[key]=districtEdits(s)
 }
 for(const {scene:s} of locations.values())save(s)
 save(scene.surround?.ground)
 save(scene)
 return districts
}
async function flyEarth(seed,restore=null,initialState=null){
 if(inFlight||crossing||saveBusy||daily)return
 wheelRun=armed=lastTap=null;surfaceUI()
 stopProbe();inFlight=true;walk.set(false,false);stopMotion(false)
 const w=restore?universe(restore.source.seed,restore.source):validSeed(seed)&&seed!==scene.continuum?.root?universe(seed,here(scene)):scene.continuum?here(scene):universe(scene.worldSeed||scene.seed,scene)
 let resumeFilm=room.cover(true)
 room.deferred=scene
 const close=()=>{agentEarth=null;inFlight=false;resumeFilm()}
 let ahead=null
 const address=pin=>JSON.stringify([pin.city,pin.lat,pin.lon,pin.date,pin.hour,pin.seed])
 try{
   const {earthFlight}=await import('./earth.js?v=a24778a34563')
   let origin=pier
   if(urban()&&!offEarth()&&!scene.field){
     origin=scene.originCity==='seattle'&&!scene.ox&&!scene.oz&&Math.hypot(scene.target[0]-scene.start[0],scene.target[2]-scene.start[2])<.01&&!scene.privatePin?pier:groundPoint(scene)
     if(scene.originCity&&scene.originCity!=='seattle'&&!scene.privatePin&&!scene.ox&&!scene.oz&&Math.hypot(scene.target[0]-scene.start[0],scene.target[2]-scene.start[2])<.01)origin=scene
   }else if(inFlower())origin=scene.site||macroSite(w)
   const localSite=!restore&&urban()&&scene.ground?{map:places.get(scene.key),home:scene.home,seed:scene.seed}:null
   const previous=!restore&&urban()&&!scene.field&&w.root===(scene.worldSeed||scene.seed)?instrumentAt(scene):null
   await earthFlight({bind:bindView,onTurn:turnCamera,refresh:sync,refreshValues,onShoot:exposeFromView,onAgent:controller=>{agentEarth=controller},localSite,room,initialState,districts:orbitalEdits(w.root),raw:room.raw,coating:room.coating,previous,yaw:urban()?scene.yaw:0,...detector(scene),stop:scene.stop,seed:w.root,date:w.date,hour:w.hour,weather:w.weather,time:w.time,wind:w.wind,rain:w.rain,lat:origin.lat,lon:origin.lon,onBeyond:at=>shelves?.set('cosmos',true,{at,wheel:true}),onClose:close,
     ...(restore?{...restore.source,...restore.settings,districts:restore.districts,initialState:restore.state}:{}),
     onExplore:(exit,recenter,fly)=>explore(0,exit,recenter,fly),onReview:showShot,onPairs:pairs,
     onStory:(exit,recenter)=>book.open({exit,recenter}),onStoryReady:book.update,
     onSave:async item=>{
       roll.unshift(item);rollUI();book.saved(item)
       const ok=await idbPut(item)
       if(inHall())refreshHall()
       return ok
     },
     // Fetch and build the destination while the camera is still falling.
     onApproach:pin=>{ahead={key:address(pin),scene:landed(pin).catch(()=>null)}},
     onLand:async (pin,bridge,settings,districts)=>{
       const frame=presented
       const sameOrigin=Math.abs(pin.lat-origin.lat)<1e-7&&Math.abs(pin.lon-origin.lon)<1e-7
       const same=!restore&&urban()&&!scene.field&&w.root===(scene.worldSeed||scene.seed)&&
         (pin.city&&scene.key===pin.city&&!scene.privatePin||sameOrigin)
       // A new landing renders its own first frame. Never let an old
       // covered exposure satisfy the landing presentation fence.
       resumeFilm(same&&!bridge)
       let success=false
       if(same){
         advanceTo(scene,pin.time)
         const {date,hour,wind,weather,rain,time}=pin
         const moved=scene.date!==date||Math.abs(scene.hour-hour)>1e-8
         bindWorld(scene,{...here(scene),date,hour,wind,weather,rain,time})
         installEdits(scene,districts?.[scene.originCity||scene.key])
         if(moved)sunlight(scene)
         Object.assign(scene,detector(settings),{stop:settings.stop})
         if(bridge){
           log();leaveDetail(scene)
           if(bridge.ray)await trackSurvey(room,scene,bridge.ray)
           else{
             if(bridge.flight&&!sameOrigin){
               const [x,y,z,yaw,pitch,lens,focus]=scene.start
               Object.assign(scene,{target:[x,y,z],yaw,pitch,lens,focus});af.compose(scene)
             }
             composed(scene,pin,bridge)
             approach(scene,pin,bridge)
           }
           switchMode('Camera');paint()
         }else if(sameOrigin&&scene.landing?.flight)$('aerial').click()
         else if(pin.city&&Math.hypot(scene.target[0]-scene.start[0],scene.target[2]-scene.start[2])>1)$('resetView').click()
         syncDestination();success=true
       }else{
         await travel(async()=>{
           const entry=Object.assign(carry(scene,ahead?.key===address(pin)&&await ahead.scene||await landed(pin)),detector(settings),{stop:settings.stop})
           const prior=districts?.[entry.key]||previousVisit(entry.continuum)?.scene
           installEdits(entry,prior)
           if(bridge?.ray)await trackSurvey(room,entry,bridge.ray)
           else if(bridge){composed(entry,pin,bridge);approach(entry,pin,bridge)}
           await warm(entry)
           visit(entry,false);success=true
         },false,!!bridge)
       }
       if(!success){resumeFilm=room.cover(true);return false}
       if(!same||bridge){
         const start=performance.now()
         while(frame===presented&&performance.now()-start<2300)await new Promise(requestAnimationFrame)
       }
       if(scene.home)notify('Map unavailable · generated '+scene.home.biome,5000)
       return (resume,fast,contacts=[])=>{
         close()
         if(!bridge)return
         if(bridge.travel){
           if(bridge.ray&&scene.inspect)travelBy(scene,-bridge.travel/Math.LN2)
           else travelHeight(bridge.travel)
           paint()
         }
         if(contacts.length===2){
           for(const e of contacts){
             try{pic.setPointerCapture(e.pointerId);pts.set(e.pointerId,pos(e))}
             catch{} // A contact can end before the district is ready.
           }
           if(pts.size===2)beginPinch()
         }
         if(bridge.flight){walk.land(bridge.flight);return}
         if(bridge.ray)notify('Site tracked · Scroll or pinch to approach',2500)
         else if(!scene.home)notify('Q / E or scroll to fly · V to land',2600)
         if(resume)walk.handle({key:'q',shiftKey:fast,preventDefault(){}})
       }
     }})
 }catch(error){close();console.error(error);notify('Earth view unavailable · The camera is ready')}
}
function flowerCamera(s,source,patch){
 const site=source?groundPoint(source,patch):macroSite(here(s))
 s.site={lat:site.lat,lon:site.lon}
 const light={...s,...s.site}
 sunlight(light)
 const approach=source&&patch?macroPose(source,patch):{distance:.57,target:[...bloomCentre],focus:.548}
 Object.assign(s,{optic:0,lens:75,stop:8,auto:true},approach)
 siteLights(s,source||light,patch?.heading)
 return s
}
function openFlower(patch){
 if(!urban()||!patch||crossing||daily||saveBusy)return
 return travel(async()=>{
   const w=habitatFrame(scene,patch)
   const s=carry(scene,flowerCamera(bindWorld(generate(7,w.seed),w),scene,patch))
   attachSite(s,scene,patch,room.city)
   s.wildlife=hasWorker(scene,patch)?scene.wildlife||1:0
   const cached=previousVisit(w)?.scene
   enterBed(s,scene,patch)
   if(cached?.blooms&&scene.planting?.seed!==s.seed&&!scene.plantings?.[s.seed]){
     s.blooms=clone(cached.blooms)
     if(cached.forces)s.forces=clone(cached.forces)
     s.lights=clone(cached.lights)
     if(cached.time!==s.time)advanceTo(s,s.time)
   }
   visit(s,false)
 })
}
// Links to a wing or flower retain the planted site even without a local
// navigation stack. Never reconstruct a private map pin from a hash.
async function groundFor(site){
   if(!site.id||!site.field&&!site.city)return null
   const w=site.base
   let s
   if(site.field){
     const dx=Math.round(site.east/192)*192,dz=Math.round(site.north/192)*192
     s=await fieldDestination(site.field,w.root,w.date,w.hour,dx,dz)
   }else if(site.city==='seattle'&&w.kind==='street')s=await arrival(w)
   else s=await destination(spots.findIndex(a=>a[1]===site.city),w.date,w.hour)
   if(!s)return
   bindWorld(s,w)
   if(site.city){s.originCity=site.city;s.seed=site.groundSeed??s.seed}
   const patch={anchor:[site.east,1,site.north],heading:pier.heading,waterfront:w.kind==='street'&&Math.hypot(site.east-pier.anchor[0],site.north-pier.anchor[2])<.02}
   Object.assign(s,habitatView(s,patch))
   s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
   sunlight(s)
   return {ground:s,patch}
}
function leaveFlower(){
 const site=macroSite(here(scene))
 if(!site.id)return flyEarth()
 return travel(async()=>{
   const layer=scene.surround||await groundFor(site)
   if(!layer)return
   const s=leaveBed(returnScene(layer.ground,scene),scene)
   if(s.sunMode!==6)sunlight(s)
   visit(carry(scene,s),false)
 },true)
}
function aimAtBee(){
 const b=subjectBase(scene)
 if(!b.butterfly)return
 const center=pollinatorPose(b,scene.blooms?.points||b.rest,scene.time)
 scene.target=center;scene.focus=scene.distance
}
function followBee(){
 if(!inFlower()||scene.wildlife===0||saveBusy||crossing)return
 if(tracking){stopMotion();return}
 log();walk.set(false,false);stopProbe()
 Object.assign(scene,{distance:.33,optic:0,lens:205,pitch:.31,yaw:-.17,stop:16})
 aimAtBee();tracking=true;sync();paint(true);startGarden()
}
async function inspectWing(){
 if(!inFlower()||scene.wildlife===0||saveBusy||crossing)return
 if(scene.inspect?.site?.wing)return $('surfaceMicro').click()
 stopMotion()
 const original=scene
 const result=await visibleWing(scene,pic.clientWidth,pic.clientHeight,(x,y)=>
   scene===original?room.pick(x,y,1500,scene.auto):null)
 if(original!==scene||saveBusy||crossing)return
 if(!result)return notify('Bring the bee into view, then tap a visible wing or use Track bee')
 frameDetail(result.hit,takeHome(),result.x,result.y)
}
$('globe').onclick=()=>flyEarth()
$('macroHere').onclick=()=>openFlower(inReach)
$('lockBee').onclick=followBee
$('toWing').onclick=inspectWing

// Keep the WebMCP boundary on the same camera and editor transitions as the
// human controls. Only pass a snapshot to a render, never the private roll.
function freezeView(){
 const scope=$('matter')?.camera
 if(scope)return scope.pause()
 if(inFlight)return agentEarth?.pause()
 clearTimeout(zoomTimer);zoomTimer=wheelRun=armed=lastTap=null
 ride.finish()
 walk.set(false,false);stopMotion(false);stopProbe();releaseSubject()
 if(pendingInput)paint()
}
function agentHost(){
 const earth=()=>inFlight?agentEarth:null
 const scope=()=>$('matter')?.camera
 const privateView=()=>!earth()&&!!(inHall()||scene.photo||scene.paneSite?.field==='pavilion')
 // Tools always see the whole sensor, also behind a finder that fills the
 // window. Their coordinates are fractions of what a photograph records.
 const size=()=>{
   const {width,height}=room.gate.whole
   return {width,height}
 }
 async function ready(signal){
   const start=performance.now()
   while(!loaded||initialGlobe||inFlight&&!earth()){
     signal?.throwIfAborted()
     if(performance.now()-start>45000||$('load').classList.contains('failed'))throw Error('Camera unavailable. Reload the page or try another scene.')
     await new Promise(r=>setTimeout(r,40))
   }
 }
 function blocked(open=false){
   if(saveBusy||crossing||qualityPanel.busy||room.exporting||drag||gesture||yearRun||earth()?.state().busy)return 'The camera is in use. Finish the edit or exposure and retry.'
   if(preparingFilm||$('scaleFilm')?.open)return 'Close Scale film first.'
   if($('dialog').open&&!(open&&$('lettersBook')))return 'Close the open camera dialog before continuing.'
   if($('agentTray')?.shadowRoot?.querySelector('dialog[open]'))return 'Close the capture review before continuing.'
   return false
 }
 const pause=freezeView
 function modify(transform,added=false,destination,goesOn=false){
   if(scope()){pause();scope().change(transform(saveFrame(scope().scene)));return sync()}
   if(earth())throw Error('Open a camera scene first.')
   const next=transform(saveFrame(scene))
   if(next.time===scene.time)edited(scene,next)
   pause()
   const from=scene,seen=room.observation
   function commit(value){
     if(from!==scene||room.observation!==seen||saveBusy)
       throw Error('The view changed during the move. Retry at the new position.')
     if(!goesOn)log()
     if(value.key!==scene.key)room.history.clear()
     af.carry(scene,value)
     scene=value;obj=added?scene.objects.length-1:Math.max(0,Math.min(obj,scene.objects.length-1))
     switchMode('Camera');paint()
   }
   if(destination&&next.stream&&!next.inspect)
     return visitRegion(next,destination.signal).then(commit)
   commit(next)
 }
 async function open(id,seed,index){
   if(scope()){
     await scope().close()
     if(id==='return')return
   }
   if($('dialog').open)$('dialog').close()
   const flight=earth()
   if(id==='land'){
     if(!flight)throw Error('Open earth before landing.')
     await flight.land()
     return
   }
   if(flight){
     if(id==='earth'&&!seed)return
     flight.exit()
     if(id==='return')return
   }
   if(id==='earth'){await flyEarth(seed);if(!earth())throw Error('Earth is unavailable.');return}
   pause()
   const previous=scene
   if(id==='return'){
     if(scene.inspect){log();backFromDetail();ride.finish();return}
     if(!journeys.length&&!inFlower())throw Error('No earlier scene.')
     await returnTrip()
   }else if(id==='nearby-flower'){
     const patch=nearFlowers()
     if(!patch)throw Error('Aim at a nearby flower bed or open flowers.')
     await openFlower(patch)
   }else if(id==='shuffle'){
     if(inHall())throw Error('Choose a public scene to shuffle.')
     await travel(()=>next(scene.type,seed))
   }else if(/^slide[0-8]$/.test(id)){
     openSlide(+id.at(-1),seed)
     if(!scope())throw Error('Specimen unavailable.')
     return
   }else await journeyTo(id,seed)
   if(scene===previous)throw Error('Destination unavailable. Try another seed or scene.')
   if(index!=null)modify(s=>{
     if(!frameAt(s,index))throw Error('Viewpoint unavailable here.')
     return s
   })
 }
 // Any place on Earth that dist/find.js has found, at the hour that it is here now.
 async function stand(place){
   if(scope())await scope().close()
   if($('dialog').open)$('dialog').close()
   earth()?.exit()
   pause()
   const previous=scene
   await travel(()=>standIn(place))
   if(scene===previous)throw Error('The map of '+place.name+' did not arrive.')
 }
 async function pick({x,y,aspect,action='probe',radius=1.9,strength=1,throughGlass}){
   pause()
   if(scope())return scope().pick(pickFrame({x,y,aspect},size()),action)
   const flight=earth()
   if(flight)await flight.ready()
   const original=scene,{width,height}=size()
   const gate=pickFrame({x,y,aspect},{width,height})
   const core=action==='core'
   if(core){
     if(flight||!trackedInfo(scene)?.science)throw Error('Zoom in below 30 µm first.')
     gate.core=true
   }
   gate.surface=!(throughGlass??(action!=='macro'&&action!=='track'))
   if(flight&&(action==='track'||action==='macro')){
     const hit=await flight.track(gate)
     if(action==='macro')modify(s=>{detailZoom(s,Math.max(1.25,detailLimits(s).life));return s})
     return {hit}
   }
   const hit=await room.pick(gate.x,gate.y,8000,(action==='macro'||action==='track')&&scene.auto,gate)
   if(!hit||scene!==original)throw Error('Ray unavailable. Retry after the view settles.')
   const sky=hit[0]===-2
   const point=sky?null:[hit[2],hit[3],hit[4]]
   const wave=flight?null:waterReading(scene,hit,room.city)
   const patch=!flight&&urban()&&!sky&&findHabitat(scene,room.city,hit)
   if(flight&&action!=='probe'){
     if(action!=='focus'||sky)throw Error('Choose a visible point on Earth.')
     await flight.set({focus:Math.min(1000,hit[1])})
     return {hit:{point,depth:hit[1],sky:false,flower:false,object:null}}
   }
   if(core||action==='macro'||action==='track'){
     if(!selection(hit))throw Error('Choose a nearby surface.')
     modify(s=>{
       if(!lockSurface(s,hit,gate,action!=='track'))throw Error('Surface is too close.')
       return s
     })
   }else if(action==='focus'){
     const {left,top}=room.gate.whole,px={x:x*width+left,y:y*height+top}
     modify(s=>{if(s.inspect)s.inspect.deep=false;return s})
     af.choose(scene,hit,aspect?null:px,{instant:true})
     refreshValues();paint()
     mark.lock({x:px.x/pic.clientWidth,y:px.y/pic.clientHeight},focusLabel(scene.focus))
   }else if(action==='splash'){
     modify(s=>{splashAt(s,hit,strength);return s})
   }else if(action==='drop'){
     if(!wetPane()||sky||![61,62].includes(hit[5])||Math.abs(hit[2])>.042||Math.abs(hit[3])>.034)
       throw Error('Aim closer to the centre of the Rain Glass pane.')
     if(scene.dabs.length>=32)throw Error('This pane already holds 32 placed drops.')
     modify(s=>{s.dabs.push([hit[2]*1000,hit[3]*1000,radius,Math.max(0,s.time-(s.epoch||0))]);return s})
   }else if(action==='flower'){
     if(!patch)throw Error('No flower bed at this point.')
     await openFlower(patch)
   }
   const site=hit.section&&trackedInfo(scene,{site:hit.section.site,field:scene.inspect?.field}),place=flight?null:await whatIs(original,hit).catch(noFacts)
   return {hit:{point,depth:sky?null:hit[1],sky,flower:!!patch,object:hit[0]>=0?hit[0]:null,...wave&&{water:wave},...site&&{site},...place&&{place}}}
 }
 function lock(expectedEarth){
   const reason=blocked()
   if(reason||expectedEarth!==earth()||privateView())throw Error(reason||'View changed while preparing the capture.')
   if(!earth())pause()
   saveBusy=true
   document.body.classList.add('saving')
   $('shoot').disabled=true
   // Keep steering and edits out of the locked exposure.
   const guard=e=>{
     if(e.composedPath().includes($('agentTray')))return
     if(e.key==='Escape')return
     e.preventDefault();e.stopImmediatePropagation()
   }
   const events=['keydown','pointerdown','wheel','click']
   for(const type of events)window.addEventListener(type,guard,{capture:true,passive:false})
   return ()=>{
     for(const type of events)window.removeEventListener(type,guard,true)
     document.body.classList.remove('saving')
     saveBusy=false;$('shoot').disabled=false
     if(!earth())feedback(room.busy?'render':'ready')
   }
 }
 async function archive(snapshot,{canvas,raw,stats}){
   if(scope())return scope().archive({canvas,raw,stats,scene:snapshot})
   if(earth())return earth().archive({canvas,raw,stats,scene:snapshot})
   const item={id:Date.now(),url:await printURL(canvas,stats.observation),stats,raw,scene:snapshot,geo:savedMap()}
   roll.unshift(item);rollUI()
   return {id:item.id,stored:await idbPut(item)}
 }
 async function finishEdit(){
   if(!instrumentEditor)return
   await instrumentEditor.ready
   instrumentEditor?.close()
 }
 return {finishEdit,freeze:pause,scene:()=>scope()?.scene??scene,place:()=>scope()||earth()?null:placeOf(scene),stand,controller:earth,snapshot:()=>earth()?.snapshot()??saveFrame(scope()?.scene??scene),earth,modify,open,pick,size,ready,blocked,privateView,lock,archive,room}
}
const host=agentHost()
if(!daily){
 let showShelf=()=>{}
 shelves=shelve({
   scene:()=>scene,city:()=>room.city??null,room,playing:()=>playing,
   visit:(s,quick=false)=>{if(saveBusy||crossing||inFlight||qualityPanel.busy||room.exporting)return false;visit(s,false,quick);return true},
   seek:(time,quick=false,install)=>{
     if(!Number.isFinite(time)||time<0||saveBusy||crossing||inFlight||qualityPanel.busy||room.exporting||!urban()||scene.riding)return false
     // A preview reads the existing tape. Finishing a previous edit here
     // would record its inverse when the playhead moves behind the edit.
     if(install&&scene.inspect)return false
     stopMotion(false);transaction=null
     if(install){log();transaction=null;install(scene)}
     advanceTo(scene,time,{city:room.city})
     shelves?.emit('seek',scene)
     refreshValues();paint(quick)
     return true
   },
   play:on=>{if(!!on!==playing)$('motion').click()},change:(edit,goesOn)=>host.modify(s=>edit(s)??s,false,undefined,goesOn),close:id=>shelves.set(id,false),act:(edit,quiet)=>{if(!quiet)log();const before={...scene};edit(scene);edited(before,scene)},redraw:(quick,controls)=>{if(controls)refreshValues();paint(quick)},
   call:async(tool,input={})=>{await window.lumenMCP?.ready;return window.lumenMCP.callTool('lumen_'+tool,input)},
   tell:notify,sheet:(title,html,wide)=>{dialog(title,html,wide);return $('dialog')},
   globe:()=>agentEarth?.edge?.()??null,
   layer:id=>{
     const el=$(id)??Object.assign(document.createElement('div'),{id,className:'layer'})
     if(!el.isConnected)$('gate').append(el)
     return el
   }
 },{show:()=>showShelf()})
 gestures(pic,(...said)=>loaded&&!saveBusy&&!crossing&&shelves.emit(...said))
 showShelf=shelfMenu($('worldTools'),$('worldMenu'),()=>shelves)
 showShelf()
}
if(!daily&&window.top===window){
 const registration=import('./webmcp.js?v=a24778a34563').then(({installWebMCP})=>installWebMCP(host))
   .catch(error=>console.warn('Lumen agent controls unavailable',error))
 const registry=window.toolManager||document.modelContext
 try{registry?.waitForToolsUntil?.(registration)}
 catch(error){console.warn('WebMCP discovery delay unavailable',error)}
}

openCamera().catch(error=>{console.error('Camera initialization',error);startup('Unable to open this scene. Check the connection and retry.',0)});
