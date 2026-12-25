// What lies behind a window, by the use of a building and the trade of a shop.
// A program is a row: its name, the share of its windows that are lit in the
// evening, and the words of the map that lead to it. The number is the place
// in the table, it is written into walls and belongs to saved scenes, so rows
// are only added at the end. The look of a room is drawn by the kernels.
// Where a trade shares its word with a use the trade is marked: a sports shop
// sells clothes, a building for sports is a gym.
const rows=[
 ['none',0,''],
 ['living',.55,'flats house living residential'],
 ['bedroom',.35,'dormitory'],
 ['kitchen',.6,''],
 ['office',.5,'office government company estate_agent coworking_space telecommunication lawyer insurance financial association diplomatic'],
 ['meeting',.4,'conference_centre events_venue townhall courthouse'],
 ['shop',.9,'shop variety_store general convenience_goods gift souvenir second_hand charity copyshop stationery ticket lottery hardware doityourself trade party pet art craft photo video music musical_instrument'],
 ['clothes',.95,'clothes boutique fashion shoes bag fashion_accessories tailor leather shop=sports outdoor department_store mall fabric watches optician sunglasses sewing haberdashery'],
 ['grocery',1,'supermarket convenience greengrocer deli cheese butcher seafood health_food alcohol wine beverages tea coffee spices food marketplace pasta farm winery'],
 ['books',.85,'books newsagent library'],
 ['restaurant',.9,'restaurant fast_food food_court biergarten caterer'],
 ['cafe',.95,'cafe ice_cream confectionery chocolate pastry'],
 ['bar',.8,'bar pub nightclub karaoke_box casino gambling brewery'],
 ['bank',.7,'bank bureau_de_change money_transfer money_lender pawnbroker'],
 ['pharmacy',1,'pharmacy chemist medical_supply perfumery cosmetics'],
 ['salon',.9,'hairdresser beauty massage tattoo nails'],
 ['hotel',.45,'hotel hostel guest_house motel love_hotel'],
 ['lobby',.95,'lobby'],
 ['class',.35,'school university college kindergarten prep_school language_school music_school driving_school dojo'],
 ['clinic',.6,'clinic dentist doctors hospital veterinary'],
 ['gym',.9,'fitness_centre sports_centre dance bowling_alley sports'],
 ['museum',.5,'museum arts_centre aquarium'],
 ['stage',.4,'theatre cinema music_venue studio'],
 ['nave',.35,'church cathedral chapel mosque synagogue shrine temple place_of_worship monastery'],
 ['workshop',.4,'industry industrial warehouse workshop car_repair printer photographer electrician carpenter bicycle motorcycle printing shoemaker locksmith key_cutter repair'],
 ['stair',.7,'stairway'],
 ['cars',.8,'parking garage garages car car_rental taxi'],
 ['store',.15,'storage storage_rental outpost hut service'],
 ['hall',.9,'station train_station transportation public_transport ferry_terminal'],
 ['laundry',.95,'laundry dry_cleaning'],
 ['electronics',1,'electronics mobile_phone computer hifi camera electronics_repair mobile_phone_accessories electrical'],
 ['arcade',1,'amusement_arcade adult_gaming_centre video_games escape_game internet_cafe toys games theme_park hobby collector anime model'],
 ['furniture',.85,'furniture interior_decoration kitchenware houseware bed carpet lighting antiques curtain upholsterer bathroom_furnishing household_linen flooring'],
 ['florist',.9,'florist garden_centre plants'],
 ['bakery',.95,'bakery'],
 ['jewellery',1,'jewelry jewellery gold_dealer'],
 ['gallery',.8,'gallery art_gallery'],
 ['travel',.7,'travel_agency post_office police public'],
 ['palace',.3,'palace castle civic']
]
export const programs=Object.freeze(rows.map(([name,lit],id)=>Object.freeze({id,name,lit})))
const words=new Map()
for(const [id,[,,text]] of rows.entries())for(const w of text.split(' '))if(w)words.set(w,id)
export const programId=name=>programs.findIndex(p=>p.name===name)
// The first word that leads anywhere decides: the trade, then the use, then
// the kind of building. An unknown trade is a shop.
export function programOf(...found){
 for(const w of found)if(w&&words.has(w))return programs[words.get(w)]
 return programs[1]
}
export const tradeProgram=trade=>programs[words.get('shop='+trade)??words.get(trade)??(trade?6:1)]
