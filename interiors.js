// What a room behind a shop front, a door or a portal looks like, by the word
// that the map has for the place and by the country. One row for a kind of
// room, data only. Where it is and how large, dist/premises.js finds out, how
// the things of a row stand in it, dist/furnish.js.
//
//   title    what the place card calls it
//   of       words of the map for its trade
//   in       countries whose manner it is, everywhere if there are none
//   serves   what must be said of its trade, its kitchen or its name as well,
//   but      and what must not
//   size     least and most width, least and most depth in metres
//   ceiling  how high it is where the storey allows it
//   door     how one gets in: slide, hinge, revolve or open all day, for all or by
//            country, or else what is usual there
//   front    the door of a public building that is no shop: a row of dist/gates.js,
//            for all or by country
//   tall     true for a hall that goes up to the roof, hall: what holds it up, the
//            words of dist/halls.js
//   hours    when such a place is usually open, on a clock that runs on after
//            midnight, closed: days of the week, 0 for Sunday
// The first row that fits is taken, so special ones stand before general ones.
export const interiors={
 // Where one eats and drinks.
 ramen:{title:'Ramen counter',of:'restaurant fast_food',in:'jp',serves:/ramen|noodle|soba|udon|beef_bowl|つけ麺|curry|gyoza|dumpling|ラーメン|らーめん|拉麺|そば|うどん|吉野家|松屋|すき家|餃子/i,size:[3.4,5.4,6,10],ceiling:2.6,hours:[11,24],
  use:'self',floor:'ceramic-tile #6a5a4c|3f3a36',walls:'plaster-smooth #efe2c4|e8dcc0',dado:'1.05 pine #8a5a34',ceil:'plaster-smooth #ece6d8',kelvin:3500,plan:`
   run bar ramen.place off1.7 from1.5 to-.3 keep.75
   run bar stove|shelf.dishes|stove behind
   hang hood over=stove
   run seat jp.two from1.5 to-.6 gap.25
   run seat jp.four turn90 from1.5
   spot door machine.tickets$c8281e
   wall bar menu.strips y1.95
   wall seat menu.strips y1.75 from1.2
   wall seat frame.print$c8281e|e0b050 y.95 n2 %.8
   wall back clock.ball y1.8 n1
   spot corner crate.beer
   hang noren over=door y1.72
   hang lamp.cone over=ramen.place y1.75
   hang lamp.strip p2.4`},
 'ramen.abroad':{title:'Ramen counter',of:'restaurant fast_food',serves:/ramen|noodle|udon/i,size:[4,6.5,7,11],ceiling:3,hours:[11.5,22],
  use:'dining',floor:'concrete-polished ~.3/.5',walls:'brick-painted #e8e4da|2c2e30',dado:'1 pine #b98a5a',ceil:'paint #85888c|e8e6e0',kelvin:2700,plan:`
   run bar ramen.place off1.7 from2 to80% keep.8
   run bar stove|shelf.dishes|stove behind
   hang hood over=stove
   fill long.six|jp.two
   run seat jp.two from1.5 gap.4
   run front window.bar
   wall seat menu.board y1.3 n1
   wall seat frame.print$c8281e|2a3a5a y1.2
   spot corner plant.tall
   hang noren over=door y1.75
   hang lamp.cone over=ramen.place y1.8
   hang duct line p2.5 wide5
   hang lantern.round p2.6 y2.2`},
 sushi:{title:'Sushi counter',of:'restaurant fast_food',serves:/sushi|寿司|鮨|すし/i,size:[3.6,6,6,10],ceiling:2.6,hours:[11.5,22.5],
  use:'dining',floor:'granite-grey ~.3/.4',walls:'lime-render #e6d9bc|dccfae',dado:'.9 pine #c9a472',ceil:'pine #d8b88a',kelvin:2700,plan:`
   run bar sushi.place off1.4 from1.6 to-.2 keep.8
   run bar shelf.sake|shelf.dishes behind
   run seat jp.two from1.5 gap.3
   fill jp.two
   spot window vase
   spot corner coat.stand
   wall back clock.ball y1.95 n1
   wall all menu.strips y1.6 %.7
   wall seat frame.print$b8443a|c9a24a y1.2 n2
   hang noren over=door y1.72
   hang lamp.cone$c9a05a over=sushi.place y1.7
   hang lantern.round p2.6`},
 izakaya:{title:'Izakaya',of:'pub bar restaurant',in:'jp',serves:/^pub$|居酒屋|酒場|izakaya|yakitori|焼き鳥|やきとり|串|鳥貴族|和民|磯丸|てけてけ|standing/i,size:[4.4,8,7,12],ceiling:2.5,hours:[17,28],
  use:'dining',floor:'concrete-polished ~.25/.4',walls:'lime-render #d8b98a|c9a878',dado:'1.1 walnut #4a3020',ceil:'pine #a87f55',kelvin:2500,plan:`
   run bar izakaya.place off1.4 from1.6 to75% keep.75
   run bar shelf.sake|shelf.dishes|shelf.sake behind
   run seat koagari from1.5
   fill crates.two|jp.two gap.8
   spot corner kegs
   spot back crates
   wall all menu.strips y1.6 %.8
   wall seat frame.print$e0b050|c8281e|3a6a8a y1.15 %.6
   hang noren$7a1f1c|25365c over=door y1.72
   hang lantern.red over=izakaya.place|koagari|crates.two y1.75
   hang lamp.cone p2.2 y1.95`},
 'snack.jp':{title:'Counter bar',door:'hinge',of:'bar nightclub',in:'jp',size:[2.8,4.6,5,9],ceiling:2.4,hours:[18,28],
  use:'dining',floor:'wool-carpet #4a2226|2a2c3a',walls:'velvet #4a1f2a|2f2a3f',dado:'1 walnut #3a2418',ceil:'paint #6a5a50',kelvin:2400,plan:`
   run bar snack.place off1.35 from.9 to-.4 keep.65
   run bar shelf.bottles behind
   run seat banquette.two$6a1f2f from1.4
   wall back screen.wall y1.35 n1
   wall seat lamp.wall.shade y1.6 n1
   wall seat frame.print y1.35
   on counter.bar beer %.35
   hang lamp.cone$7a1f2a over=snack.place y1.65
   hang lamp.globe p2.4 y1.95`},
 'dining.jp':{title:'Japanese dining room',of:'restaurant food_court caterer',in:'jp',size:[5,9,7,13],ceiling:2.6,hours:[11,23],
  use:'dining',floor:'oak ~.3/.5',walls:'lime-render #ece2cc|e2d4b4',dado:'.9 pine #b08050',ceil:'plaster-smooth #f0eadc',kelvin:2800,plan:`
   run back counter.shop=pine off1.7 keep.8
   run back stove|shelf.dishes|stove behind
   hang hood over=stove
   on counter.shop till.desk n1
   on counter.shop bowls|condiments %.6
   run seat jp.four turn90 gap.15 from1.5
   run bar jp.two gap.3 from1.5
   fill jp.four|jp.two
   wall seat menu.strips y1.65
   wall bar menu.strips|frame.print y1.35 %.7
   spot window plant.tall
   spot door umbrella.stand
   hang noren over=door y1.72
   hang lantern.round p2.4 y2`},
 kissaten:{title:'Kissaten',of:'cafe',in:'jp',but:/coffee_shop|starbucks|スターバックス|tully|タリーズ|doutor|ドトール|ブルーボトル|blue bottle|bubble_tea/i,size:[4,7.5,6.5,11],ceiling:2.6,hours:[8,22],
  use:'dining',floor:'walnut ~.3/.45',walls:'plaster-smooth #d9c39a|cdb488',dado:'1.15 walnut #4a2c1a',ceil:'plaster-smooth #e6d6b4',kelvin:2600,plan:`
   run bar velvet.place off1.35 from1.6 to70% keep.75
   run bar shelf.glasses$5a3a24|shelf.bottles behind
   on counter.bar siphons n2
   on counter.bar cake.stand n1
   run seat velvet.two$6a1f24|2f4a3a from1.3
   fill velvet.pair$6a1f24|2f4a3a
   run back shelf.books n2
   spot corner plant.tall
   spot door umbrella.stand
   wall seat frame.wide|frame.print y1.4
   wall back clock.ball y1.7 n1
   hang lamp.silk$c98a4a over=velvet.two|velvet.pair y1.6
   hang lamp.globe p2.6 y2.05`},
 bacaro:{title:'Bacaro',of:'bar pub cafe wine restaurant',in:'it',serves:/bacar|osteri|ostari|cantin|enotec|cicchet|wine_bar|vini\b|vino/i,size:[3.4,6,5,9],ceiling:2.7,hours:[10,23],
  use:'dining',floor:'terrazzo #9a6a52|b08a70',walls:'lime-render #e0c290|d8b888',dado:'1.1 walnut #4a2f1c',ceil:'oak #9c7850',kelvin:2500,plan:`
   run bar case.deli n1 off1.35 from1.4 keep.8
   run bar zinc.stand off1.35 to75% keep.8
   run bar shelf.wine|shelf.bottles behind
   on counter.zinc glasses.wine %.7
   on counter.zinc taps n1
   run seat barrel.two from1.4 gap.35
   fill barrel.two|two$5a3a20
   wall bar hams y1.9 n1
   wall seat shelf.pots y1.75 n2
   wall seat frame.print|menu.board y1.2 %.8
   spot corner barrels
   hang lamp.murano p2.2 y1.95`},
 'bar.it':{title:'Italian coffee bar',of:'cafe bar',in:'it',size:[3.6,7,5.5,10],ceiling:3,hours:[7,21],
  use:'self',floor:'terrazzo #c9b8a0|a8a49a',walls:'plaster-smooth #f0e6d0|e6dcc4',dado:'1.2 walnut #5a3622',ceil:'plaster-smooth #f4efe4',kelvin:2900,plan:`
   run bar case.pastry n1 off1.35 from1.3 keep.9
   run bar counter.stone off1.35 to70% keep.9
   run bar shelf.bottles|shelf.glasses|shelf.bottles behind
   on counter.stone machine.espresso n1
   on counter.stone cup.saucer %.7
   on counter.stone box.paper|jar.sweets n2
   run seat cafe.two from1.4 gap.4
   fill cafe.two
   wall seat mirror.wide y1.25 n2
   wall seat frame.print y1.35
   wall back clock.ball y1.9 n1
   spot door freezer.chest
   hang lamp.globe p2.2 y2.25`},
 trattoria:{title:'Trattoria',of:'restaurant',in:'it',size:[5,9,7,14],ceiling:3,hours:[12,23],
  use:'dining',floor:'terrazzo #b0704a|a88a6a',walls:'lime-render #e8cf9a|e4bf8a|ead8b8',dado:'1 pine #6a4428',ceil:'oak #a5825a|efe6d4',kelvin:2600,plan:`
   run back counter.shop=walnut n2 off1.25 keep.8
   run back shelf.wine n2 behind
   on counter.shop bottles n2
   fill cloth.four|cloth.two gap.9
   run seat cloth.two gap.6 from1.4
   run bar cloth.two gap.6 from1.4
   spot corner coat.stand
   spot window plant.tall
   wall long frame.wide|frame.print|mirror.wide y1.3 %.8
   wall back shelf.pots y1.75 n1
   hang lamp.murano|lamp.silk$e8d0a0 p2.4 y2.1`},
 bistro:{title:'Paris café',of:'cafe bar pub',in:'fr',size:[5,9,7,12],ceiling:3.2,hours:[7,25],
  use:'dining',floor:'ceramic-tile #c9b490|a88a68',walls:'plaster-smooth #ecdcb8|e4d0a4',dado:'1.1 walnut #5a3420',ceil:'plaster-smooth #ecdfc2',kelvin:2700,plan:`
   run bar zinc.place off1.35 from1.6 to65% keep.9
   run bar shelf.bottles|shelf.glasses$5a3a24 behind
   on counter.zinc machine.espresso n1
   on counter.zinc till.desk n1
   on counter.zinc beer|cup.saucer|cake.stand %.45
   run seat bistro.wall$7c2c22|2f4a3a|5a2430 from1.3
   run bar bistro.wall$7c2c22|2f4a3a from68%
   fill cafe.two gap.8
   wall seat mirror.wide y1.2 p2.4
   wall seat frame.print y1.25
   wall bar menu.board y1.4 from65%
   spot door coat.stand
   spot window plant.tall
   hang lamp.globe p2.3 y2.35`},
 brasserie:{title:'Brasserie',of:'restaurant',in:'fr',size:[5.5,11,8,15],ceiling:3.5,hours:[12,24],
  use:'dining',floor:'ceramic-tile #d8c9a4|8a7a64',walls:'plaster-smooth #f0e2c0|e8d6ae',dado:'1.15 walnut #5a3018',ceil:'plaster-smooth #f2e8d0',kelvin:2700,plan:`
   run bar zinc.place off1.35 from1.5 to45% keep.9
   run bar shelf.bottles|shelf.glasses$5a3018 behind
   on counter.zinc machine.espresso n1
   on counter.zinc till.desk n1
   run seat brasserie.wall$7a1f1c|1f4a3a|6a2a30 from1.2
   run bar brasserie.wall$7a1f1c|1f4a3a from48%
   run back brasserie.wall$7a1f1c|1f4a3a
   fill cloth.two|cloth.four gap.85
   wall seat mirror.wide y1.2 p2.2
   wall bar mirror.wide y1.2 p2.2 from48%
   wall long lamp.wall.shade y1.6 p2.4
   spot door coat.stand
   spot window plant.tall
   hang lamp.globe p2.6 y2.5`},
 pub:{title:'Pub',of:'pub bar',in:'uk',size:[6,11,8,13],ceiling:3,hours:[11,23],
  use:'dining',floor:'wool-carpet #5a2226|2f3f34',walls:'paint #c9b07a|8a9a7a',dado:'1.3 walnut #4a2a18',ceil:'plaster-smooth #d8c08a',kelvin:2600,plan:`
   run bar pub.place off1.35 from22% to72% keep.9
   run bar shelf.bottles behind
   on counter.bar pumps n2
   on counter.bar taps n1
   on counter.bar beer %.4
   spot back fireplace
   run seat pub.wall$5a1f22|2f4a34 from1.3
   run bar pub.wall$5a1f22|2f4a34 from75%
   fill pub.three gap.85
   wall seat mirror.wide|frame.wide y1.3 p2
   wall back frame.print y1.5 %.8
   wall seat lamp.wall.shade y1.75 p2.6
   spot door umbrella.stand
   spot corner coat.stand
   hang lamp.silk$b8443a|c9a24a p2.5 y2.15`},
 tavern:{title:'Tavern',of:'pub',size:[5,9,8,13],ceiling:3.1,hours:[12,26],
  use:'dining',floor:'oak ~.25/.4',walls:'brick-red',dado:'1.2 walnut #3f2718',ceil:'paint #cbbfa6|8c7358',kelvin:2500,plan:`
   run bar bar.place off1.35 from1.6 to72% keep.85
   run bar shelf.bottles behind
   on counter.bar taps n2
   on counter.bar beer %.4
   run seat booth.four$5a1f1c|2f3f34 from1.4
   spot back pool.table turn90 gap1.1
   fill high.two|two$4a2f1c
   wall bar screen.wall y2.0 n1 from72%
   wall seat frame.print|frame.wide y1.45 %.8
   spot corner kegs
   spot corner machine.game
   hang lamp.cone$1f3f2a over=bar.place y1.95
   hang lamp.bell over=pool.table y1.75
   hang lamp.cone p2.4 y2.1`},
 bar:{title:'Bar',of:'bar nightclub casino brewery',size:[4.4,8,8,14],ceiling:3.1,hours:[16,26],
  use:'dining',floor:'concrete-polished ~.2/.35',walls:'paint #2f3a3f|3a2a30|26332c',dado:'1.1 walnut #2f2018',ceil:'paint #45474e',kelvin:2400,plan:`
   run bar bar.place off1.35 from1.4 to72% keep.85
   run bar shelf.bottles behind
   on counter.bar taps n1
   on counter.bar candle|glasses.wine %.6
   run seat lounge.wall$2f5a4a|6a2430|24406a from1.3
   fill high.two|lounge.pair$2f5a4a|6a2430 gap.85
   run back shelf.records n2
   wall seat painting.tall|frame.print y1.3 %.7
   spot corner plant.tall
   hang lamp.cone$b8863a|17181a over=bar.place y1.85
   hang lamp.globe p2.6 y2.2`},
 gelateria:{title:'Ice cream parlour',of:'ice_cream restaurant fast_food cafe',serves:/^ice_cream$|cuisine=.*(?:ice_cream|frozen_yogurt|gelat)|gelat/i,size:[3.4,6,4.5,8],ceiling:3,hours:[11,23],
  use:'sales',floor:'terrazzo #e6ded0|d8c8b8',walls:'ceramic-tile #f0ece2|bfe0d6',ceil:'plaster-smooth #f8f4ea',kelvin:3300,plan:`
   run bar case.gelato off1.35 from.6 to80% keep1
   run bar shelf.glasses behind
   on case.gelato till.desk n1
   on case.gelato cones|jar.sweets n2
   wall bar menu.lit y1.65 from.6 to80%
   run seat bench.shop$e88aa0|7ac0b0 from1.2 gap.4
   fill cafe.two gap.8
   wall seat frame.print$e88aa0|f0c84a|7ac0b0 y1.2
   spot window plant.tall
   hang lamp.globe p1.9 y2.3`},
 asian:{title:'Chinese and Asian restaurant',of:'restaurant fast_food',serves:/chinese|asian|thai|vietnam|korea|taiwan|dim_sum|dumpling|singapor|indones|nepal/i,size:[5,9,8,14],ceiling:3,hours:[11.5,22.5],
  use:'dining',floor:'ceramic-tile #8a5a44|a89a88',walls:'plaster-smooth #f0dcae|ecd2a0',dado:'.95 walnut #7a2418',ceil:'plaster-smooth #f2e8d4',kelvin:3000,plan:`
   run back counter.shop$8a1f1c n3 off1.4 keep.8
   run back shelf.dishes|shelf.bottles behind
   on counter.shop till.desk n1
   on counter.shop bowls|jar.sweets %.5
   fill round.four$9a2a20|jp.four$8a3a24
   run seat jp.four$8a3a24 turn90 gap.15 from1.4
   run bar jp.two$8a3a24 gap.35 from1.4
   wall seat frame.wide|frame.print$c8281e|c9a23a y1.4 %.8
   wall bar menu.board|frame.wide y1.35 %.7
   spot window plant.tall
   spot corner tank.fish wide4.4
   spot door baskets$c8281e
   hang lantern.red p2.5 y2.05
   hang lamp.globe p3 y2.4`},
 pizzeria:{title:'Pizza counter',of:'restaurant fast_food',serves:/pizza|italian_pizza/i,size:[4,7,6,11],ceiling:3,hours:[11,23],
  use:'self',floor:'ceramic-tile #b0583a|8a8478',walls:'ceramic-tile #f0ece2',dado:'1.1 ceramic-tile #a8281e|2f5a3a',ceil:'plaster-smooth #f0ead8',kelvin:3000,plan:`
   spot back oven
   run bar counter.shop$b8241e off1.65 from1.4 to75% keep.9
   run bar fridge.drinks|shelf.dishes behind
   on counter.shop pizzas %.8
   on counter.shop till.desk n1
   wall bar menu.lit y2.05 from1.4 to75%
   run seat check.two gap.4 from1.3
   fill check.two|check.four gap.85
   run front window.bar
   wall seat frame.print|frame.wide y1.3 %.8
   hang lamp.cone$a8281e p2.2 y2.05`},
 diner:{title:'Diner',of:'restaurant fast_food',in:'us',serves:/american|burger|diner|breakfast|sandwich|bagel|donut|doughnut|chicken|barbecue|steak|hot_dog|fries|wings/i,size:[5,10,8,14],ceiling:3,hours:[7,23],
  use:'dining',floor:'linoleum #d8d2c4|b8c4c0',walls:'plaster-smooth #f0e6d2|dfe8e2',dado:'1 ceramic-tile #c8322a|2f7a7a',ceil:'paint #f2eee4',kelvin:3000,plan:`
   run bar diner.place$c8322a|2f7a7a off1.7 from1.8 to85% keep.9
   run bar stove|shelf.dishes|stove behind
   hang hood over=stove
   on counter.stone cake.stand n2
   on counter.stone till.desk n1
   on counter.stone napkins %.4
   wall bar menu.lit y2.0 from1.8 to85%
   run seat booth.four$c8322a|2f7a7a from1.3
   run back booth.four$c8322a|2f7a7a
   fill diner.four$c8322a|2f7a7a
   wall seat frame.print|frame.wide y1.35 %.8
   wall back clock.ball y1.9 n1
   hang lamp.globe over=booth.four|diner.four y1.85
   hang lamp.strip p2.6`},
 takeaway:{title:'Counter service',of:'fast_food food_court caterer',size:[4,8,6,11],ceiling:3,hours:[10,23],
  use:'self',floor:'ceramic-tile #c9c4ba|8a8a86',walls:'ceramic-tile #f2f0ea|e8d8b8',ceil:'paint #f4f2ec',kelvin:3800,plan:`
   run back counter.shop$c8281e|2f7a4a|e08a1c off1.7 keep1
   run back stove|fridge.drinks|shelf.dishes behind
   hang hood over=stove
   on counter.shop till.desk n2
   on counter.shop box.paper|case.hot|napkins %.6
   wall back menu.lit y2.05
   run seat steel.two$c8281e|2f7a4a|e08a1c gap.4 from1.2
   fill steel.two$c8281e|2f7a4a|e08a1c
   run front window.bar
   wall long frame.print$c8281e|2f7a4a|e08a1c y1.3 %.7
   spot door baskets
   hang lamp.panel p2.2`},
 restaurant:{title:'Restaurant',of:'restaurant biergarten',size:[5,10,8,14],ceiling:3.2,hours:[12,23],
  use:'dining',floor:'oak ~.3/.5',walls:'plaster-smooth #e8e0d0|3f4a48|d9cdb8',dado:'.9 oak #6a4a30',ceil:'plaster-smooth #f0ebe0',kelvin:2700,plan:`
   run bar bar.place off1.35 from1.6 to50% keep.85
   run bar shelf.bottles behind
   on counter.bar glasses.wine|beer %.5
   on counter.bar till.desk n1
   run seat banquette.two$2f4a44|6a3a2a|3a3f52 from1.3
   run bar banquette.two$2f4a44|6a3a2a from52%
   fill wood.four|wood.two
   wall seat painting.tall|mirror.wide|frame.wide y1.25 p2.2 %.9
   wall back shelf.pots|frame.print y1.5 n2
   spot corner coat.stand
   spot window plant.tall
   hang lamp.cone over=bar.place y1.9
   hang lamp.silk|lamp.globe p2.5 y2.2`},
 coffee:{title:'Coffee shop',of:'cafe',size:[4,8,6.5,12],ceiling:3.1,hours:[7,20],
  use:'self',floor:'concrete-polished ~.35/.55',walls:'plaster-smooth #f2eee4|e4ddd0',dado:'1 ceramic-tile #e8ece8|2f4a44',ceil:'paint #f0eee8|74777b',kelvin:2800,plan:`
   run bar case.pastry n1 off1.35 from1.6 keep1
   run bar counter.shop off1.35 to65% keep1
   run bar shelf.glasses$b08a5a behind
   on counter.shop machine.espresso n1
   on counter.shop till.desk n1
   on counter.shop box.paper|jar.sweets %.5
   wall bar menu.board y1.65 from1.6 to65%
   run front window.bar
   run seat sofa.table$6a5a48|3a4a44 from1.4 n1
   run seat two$c9a878 from40% gap.35
   fill long.six|cafe.two|two$c9a878
   run back shelf.books n1
   spot corner plant.tall
   wall seat frame.print y1.35 %.8
   hang lamp.bell$2a2c2e|e8e4da over=counter.shop|long.six y1.95
   hang duct line p2.5 wide5
   hang lamp.globe|lamp.bell$2a2c2e p2.6 y2.3`},
 // Food to take home.
 konbini:{title:'Konbini',door:'slide',of:'convenience',in:'jp',size:[7,12,9,15],ceiling:2.7,hours:[0,24],
  use:'market.jp',floor:'ceramic-tile #ecece8|e2e4e2',walls:'paint #f6f6f2',ceil:'paint #fafaf6',kelvin:5000,plan:`
   run seat counter.shop$e8e6de off1.35 from1.5 to55% keep1.1
   run seat shelf.goods behind
   on counter.shop till.desk n2
   on counter.shop case.hot n1
   on counter.shop box.paper n1
   wall seat menu.lit y2.0 from1.5 to55%
   run back fridge.drinks
   run bar fridge.open from1.6
   run front rack.magazines n5
   spot door atm
   spot door baskets$3a7ac0|c8281e
   isles gondola.low aisle1.1
   run seat fridge.open from60%
   spot window machine.capsule
   hang lamp.strip p2 turn0`},
 supermarket:{title:'Supermarket',door:'slide',of:'supermarket department_store wholesale',size:[8,16,10,20],ceiling:3.2,hours:[8,22],
  use:'sales',floor:'terrazzo #dcd8ce|cfd2d0',walls:'paint #f2f1ec',ceil:'paint #f4f4f0',kelvin:4000,plan:`
   run front checkout off.9 gap1.1 n4 plain
   spot door baskets$2f7a3a|c8281e
   run bar stand.fruit from18% to50%
   run bar shelf.goods from50%
   run back fridge.open
   run seat fridge.drinks|shelf.goods from30%
   isles gondola aisle1.3 from4.2
   spot window freezer.chest
   isles gondola aisle1.05 from2.2 slim8
   wall all poster.lit|menu.board y2.0 p2.2 %.7
   hang lamp.strip p2.2`},
 corner:{title:'Corner shop',of:'convenience newsagent tobacco variety_store e-cigarette kiosk lottery cannabis',size:[3.4,7,6,11],ceiling:2.9,hours:[7,23],
  use:'sales',floor:'linoleum #c9c4b8|a8a8a0',walls:'paint #f0ede4',ceil:'paint #f4f2ea',kelvin:4000,plan:`
   run seat counter.shop n2 off1.35 from1.3 keep.9
   run seat shelf.goods n2 behind
   on counter.shop till.desk n1
   on counter.shop jar.sweets|box.paper %.8
   run back fridge.drinks
   run bar rack.magazines n2 from1.2
   run bar shelf.goods
   run seat shelf.goods from30%
   isles gondola.low aisle1 from1.6
   wall long poster.lit|menu.board|frame.print y1.25 p1.3 %.7
   spot window freezer.chest
   spot window stand.fruit
   spot door rack.cards
   hang lamp.strip p2.2`},
 bakery:{title:'Bakery',of:'bakery pastry',size:[3.6,6.5,4.5,8],ceiling:3,hours:[7,20],
  use:'sales',floor:'ceramic-tile #c9a07a|b8a88c',walls:'plaster-smooth #f4e8d0|efe0c4',dado:'1.1 ceramic-tile #e8ecec|8ab0b8',ceil:'plaster-smooth #f8f2e4',kelvin:2900,plan:`
   run back case.pastry|case.pastry|counter.shop=oak off1.35 keep1
   run back shelf.bread behind
   on counter.shop till.desk n1
   on case.pastry cake.stand|box.paper|bread.board %.6
   run bar shelf.bread|baguettes from1.3 to-2.4 n3
   run front window.bar n2
   fill cafe.two n2 gap.8
   wall seat menu.board y1.2 n1
   wall seat frame.print|frame.wide y1.3 %.7
   hang lamp.bell$e8e2d2|c9803a over=case.pastry y1.95
   hang lamp.globe p2.2 y2.3`},
 fishmonger:{title:'Fishmonger',door:'open',of:'seafood',size:[3.6,7,5,9],ceiling:3,hours:[8,18],
  use:'sales',floor:'ceramic-tile #8a9498|a8b0b0',walls:'ceramic-tile #f0f4f4',dado:'1.2 ceramic-tile #2f6a8a',ceil:'paint #f2f4f2',kelvin:4500,plan:`
   run bar slab.ice off.75 from1.2 to-1 keep1
   run back worktop keep.7
   on worktop scales n1
   run seat fridge.open|stand.fruit from1.3
   fill slab.ice gap1.1 n2
   fill crate.beer$7a9ab8|barrel gap.8 n3
   wall bar menu.board y1.4
   wall seat frame.wide y1.5
   hang lamp.bell$2f6a8a over=slab.ice y1.9
   hang lamp.strip p2.4`},
 greengrocer:{title:'Greengrocer',door:'open',of:'greengrocer farm',size:[3.6,7,5,9],ceiling:3,hours:[8,19.5],
  use:'sales',floor:'concrete-polished ~.4/.55',walls:'brick-painted #f0ece0',ceil:'pine #c9b088',kelvin:3500,plan:`
   run back counter.shop=pine off1.35 n2 keep.9
   run long stand.fruit from1.3
   run front stand.fruit
   run back shelf.goods behind
   on counter.shop scales n1
   on counter.shop till.desk n1
   isles stall.fruit aisle1.1
   wall long menu.board y1.6 p2.4 %.7
   hang lamp.bell$2f5a3a p2 y2`},
 wine:{title:'Wine shop',of:'wine alcohol beverages winery',size:[3.6,7,6,10],ceiling:2.9,hours:[10,20.5],
  use:'sales',floor:'oak ~.25/.45',walls:'lime-render #e4d4b4|d8c4a0',ceil:'oak #ab8a60',kelvin:2800,plan:`
   run back counter.shop=walnut off1.25 n2 keep.9
   run back shelf.wine behind
   on counter.shop till.desk n1
   on counter.shop glasses.wine|box.paper n1
   run long shelf.wine from1.3
   fill barrels|crates.wine gap.9
   isles stall.wine aisle1.1
   spot window barrel
   hang lamp.cone p2 y2.05`},
 sweets:{title:'Confectioner',of:'confectionery chocolate tea coffee',size:[3.4,6,5,8],ceiling:3,hours:[10,20],
  use:'sales',floor:'ceramic-tile #e4d4c4|c9b8a4',walls:'plaster-smooth #f4e4dc|e4ece4',ceil:'plaster-smooth #f8f2ea',kelvin:3000,plan:`
   run back case.pastry off1.3 keep.9
   run back shelf.gifts$e8c8c0|c8d8cc behind
   on case.pastry till.desk n1
   on case.pastry jar.sweets|cake.stand %.8
   run bar shelf.gifts$e8c8c0|c8d8cc from1.3
   run seat shelf.gifts$e8c8c0|c8d8cc from1.3
   fill table.sweets gap.9
   wall all frame.print$e8a0a8|8ab0a0 y1.4 %.8
   wall seat clock.ball y1.9 n1
   hang lamp.globe p1.9 y2.25`},
 deli:{title:'Delicatessen',of:'deli cheese butcher pasta spices food health_food caterer nutrition_supplements',size:[3.6,7,5.5,9],ceiling:3,hours:[9,20],
  use:'sales',floor:'ceramic-tile #a8583a|c4b8a0',walls:'ceramic-tile #f2eee2',dado:'1 ceramic-tile #2f5a44|7a2f24',ceil:'plaster-smooth #f6f0e2',kelvin:3000,plan:`
   run bar case.deli off1.35 from1.2 to85% keep1
   run bar shelf.goods|shelf.wine behind
   on case.deli scales n1
   on case.deli till.desk n1
   on case.deli cheese|bread.board|box.paper %.7
   wall bar hams y2.05 from1.2 to85%
   run seat shelf.goods|shelf.wine|shelf.goods from1.2
   run back fridge.drinks
   fill barrel|crate.table gap.8 n5
   spot window baguettes
   hang lamp.bell$2f5a44|7a2f24 over=case.deli y1.95
   hang lamp.globe p2.3 y2.35`},
 // Things to buy.
 bookshop:{title:'Bookshop',of:'books',size:[4.5,10,7,14],ceiling:3,hours:[10,20],
  use:'sales',floor:'oak ~.3/.5',walls:'plaster-smooth #f0e8d8|3a4a44',ceil:'plaster-smooth #f4eee2',kelvin:2900,plan:`
   run seat counter.shop=walnut n2 off1.25 from1.5 keep.9
   run seat shelf.books.shop n2 behind
   on counter.shop till.desk n1
   on counter.shop books.stack|box.paper %.8
   run bar shelf.books.shop
   run back shelf.books.shop
   run seat shelf.books.shop
   isles shelves.books aisle1.3 from3.4 n3
   fill table.books gap1.05
   spot window table.books
   spot door rack.cards
   spot corner steps
   spot back armchair$6a3a24
   hang lamp.cone$2f4a3a|e4dcc8 over=table.books y2
   hang lamp.globe p2.4 y2.4`},
 shoes:{title:'Shoe shop',door:'slide',of:'shoes bag leather',size:[4,8,6,11],ceiling:3,hours:[10,20],
  use:'sales',floor:'oak ~.4/.6',walls:'plaster-smooth #f0ebe2|dcd4c8',ceil:'plaster-smooth #f6f3ec',kelvin:3200,plan:`
   run back counter.shop off1.25 n2 keep.9
   run back shelf.shoes behind
   on counter.shop till.desk n1
   run long shelf.shoes from1.2
   fill bench.pair$a8764a|3a3f44 gap1
   spot window table.shoes
   spot corner mirror.tall
   wall all frame.wide|frame.print y1.5 p2.2 %.7
   hang lamp.spots p2`},
 optician:{title:'Optician',of:'optician sunglasses hearing_aids',size:[4,7,6,10],ceiling:2.9,hours:[10,19.5],
  use:'sales',floor:'oak ~.5/.7',walls:'plaster-smooth #f4f2ec',ceil:'paint #f8f7f3',kelvin:4000,plan:`
   run long shelf.glasses.eye from1.2
   run back counter.shop off.9 n2 keep.9
   on counter.shop till.desk n1
   fill desk.two$d9c4a0 gap.9
   fill vitrine|table.glass gap.85 n3
   spot window vitrine
   spot corner plant.tall
   wall back frame.print y1.4
   hang lamp.panel p2`},
 jeweller:{title:'Jeweller',of:'jewelry jewellery watches gold_dealer watchmaker pawnbroker',size:[3.4,6,5,9],ceiling:2.9,hours:[10,19.5],
  use:'sales',floor:'wool-carpet #5a5a62|7a6a5a',walls:'silk #d8ccb4|b8b4a8',dado:'.9 walnut #4a3020',ceil:'plaster-smooth #f4eee2',kelvin:3000,plan:`
   run bar vitrine off1.3 from1.3 keep.9
   run bar cabinet.glass gap.3 behind
   run back vitrine off1.3 keep.9
   run back cabinet.glass gap.3 behind
   run seat cabinet.glass gap.5 from1.4
   on vitrine till.desk n1
   spot window vitrine
   spot corner velvet.chair$2f3f5a|7a2430
   wall seat mirror.wide|frame.print y1.2 n2
   hang lamp.spots p1.8
   hang lamp.chandelier p6`},
 perfumery:{title:'Perfumery',door:'slide',of:'cosmetics perfumery hairdresser_supply',size:[4,8,6,10],ceiling:2.9,hours:[10,20],
  use:'sales',floor:'marble-white',walls:'plaster-smooth #f6efe8|f0e0dc',ceil:'paint #faf6f0',kelvin:3500,plan:`
   run long shelf.perfume from1.2
   run back shelf.perfume
   isles stall.perfume aisle1.2 from1.8
   fill table.sweets gap1
   spot door counter.till
   spot corner mirror.tall
   hang lamp.spots p1.9`},
 'souvenir.it':{title:'Shop for masks and glass',door:'open',of:'gift souvenir masks craft pottery art handicraft',in:'it',serves:/^(?:gift|souvenir|masks|craft|pottery|handicraft)$|mask|masch|glass|vetr|murano/i,size:[3.4,6.5,4.5,9],ceiling:3,hours:[10,20],
  use:'sales',floor:'terrazzo #c9a88a|b8b0a4',walls:'plaster-smooth #f0e4cc|e4d4b4',ceil:'plaster-smooth #f4ecda',kelvin:2900,plan:`
   run back counter.shop$7a1c2a n2 off1.25 keep.9
   run back shelf.glassware behind
   on counter.shop till.desk n1
   run seat shelf.glassware from1.2
   run front shelf.glassware n2
   wall bar wall.masks y.55 from1.2
   fill vitrine$7a1c2a|table.sweets gap.9
   spot door rack.cards
   hang lamp.murano p1.8 y2`},
 souvenir:{title:'Souvenir shop',door:'open',of:'gift souvenir party craft pottery handicraft stationery religion candles second_hand charity',size:[3.6,7,6,10],ceiling:3,hours:[10,21],
  use:'sales',floor:'linoleum #c9bca4|a8b0ac',walls:'paint #f4eee0',ceil:'paint #f6f4ec',kelvin:3500,plan:`
   run seat counter.shop n2 off1.3 from1.3 keep.9
   run seat shelf.gifts n2 behind
   on counter.shop till.desk n1
   on counter.shop jar.sweets|box.paper %.8
   run bar shelf.gifts|shelf.toys
   run back shelf.gifts
   run seat shelf.gifts
   fill table.gifts|rack.cards gap.9
   spot window rack.cards
   spot door rack.cards
   hang lamp.strip p2.2`},
 fabric:{title:'Cloth shop',of:'fabric sewing haberdashery',size:[4.4,10,7,15],ceiling:3.3,hours:[9,18.5],closed:[0],
  use:'sales',floor:'oak ~.2/.35',walls:'plaster-smooth #ece6d8|d8dcd8',ceil:'paint #f2efe6',kelvin:3800,plan:`
   run seat counter.shop=oak n2 off1.3 from1.4 keep.9
   run seat rack.fabric n2 behind
   on counter.shop till.desk n1
   on counter.shop box.paper n1
   run front mannequins gap.6
   run bar rack.fabric from1.2
   run back rack.fabric
   run seat rack.fabric
   isles stall.fabric aisle1.15 from1.6 n2
   fill table.clothes gap.95
   spot corner mirror.tall
   hang lamp.strip p2.1`},
 instruments:{title:'Shop for instruments',of:'musical_instrument',size:[5,10,7,14],ceiling:3.2,hours:[10.5,19.5],
  use:'sales',floor:'oak ~.35/.5',walls:'plaster-smooth #e8dfce|4a4038',ceil:'paint #f0ebe0',kelvin:3000,plan:`
   run back counter.shop=walnut n2 off1.3 from50% keep.9
   run back shelf.records|shelf.books behind
   on counter.shop till.desk n1
   spot window grand
   spot centre grand
   run bar piano.stool gap.4 from1.4 n4
   run seat cellos gap.3 from1.6 n2
   run seat piano.stool gap.4 from50% n2
   fill grand gap1 n1
   wall bar rack.guitars y1.45
   wall seat rack.guitars y1.35
   spot corner plant.tall
   hang lamp.spots p2.1`},
 gallery:{title:'Gallery',of:'art gallery frame photo photographer photo_studio',size:[5,10,7,14],ceiling:3.8,hours:[10,19],
  use:'gallery',floor:'oak ~.5/.7',walls:'plaster-smooth #f8f7f3',ceil:'paint #f8f8f5',kelvin:3500,plan:`
   wall all painting.large|painting.tall|painting.square y.85 p2.6
   wall front frame.print y1.1
   spot door desk.gallery
   spot centre sculpture gap.8
   fill sculpture|bench.gallery|case.tall gap1.3 n8
   spot corner easel.sign
   spot window plant.tall
   hang lamp.spots p1.9`},
 antiques:{title:'Furniture and antiques',of:'furniture joiner antiques interior_decoration houseware bed lighting carpet kitchenware household_linen upholsterer curtain flooring',size:[5,10,7,13],ceiling:3.2,hours:[10,19],
  use:'sales',floor:'oak ~.2/.4',walls:'plaster-smooth #dccfb4|8a9a8c|b8a88a',ceil:'plaster-smooth #efe8d8',kelvin:2700,plan:`
   run bar chest|cabinet.glass|shelf.books|chest gap.15
   run seat shelf.library|chest|piano gap.2 from1.3
   run back shelf.library|fireplace
   spot centre lounge$7a4a34|3f5a54
   fill antique.a|antique.b|antique.c gap.85
   spot window globe.table
   spot door desk.gallery
   wall long mirror.wide|frame.wide|frame.print y1.35 %.9
   wall back painting.large|frame.wide y1.5
   hang lamp.chandelier p3.4
   hang lamp.silk p2.6 y2.2`},
 florist:{title:'Florist',door:'open',of:'florist garden_centre plants',size:[3.6,6.5,5,9],ceiling:3,hours:[9,20],
  use:'sales',floor:'concrete-polished ~.4/.5',walls:'brick-painted #e8ece2|c9d4c4',ceil:'paint #f0f0e8',kelvin:3500,plan:`
   run front rack.plants|rack.blooms
   run bar rack.blooms|rack.plants from1.2
   run back counter.shop=oak off1.3 n2 keep.9
   run back shelf.gifts$d8e0cc behind
   on counter.shop box.paper|flowers.tulips %.9
   on counter.shop till.desk n1
   run seat plants.table|plant.tall|plants.table from1.2 gap.1
   fill plants.table gap.9
   spot corner plant.tall
   spot door vase
   hang lamp.bell$3f5a44 p2 y2.05`},
 pharmacy:{title:'Pharmacy',door:'slide',of:'pharmacy chemist medical_supply herbalist',size:[4,8,6,10],ceiling:3,hours:[8.5,20],
  use:'sales',floor:'ceramic-tile #e8eae6|dcdcd4',walls:'paint #f8f8f4',ceil:'paint #fafaf8',kelvin:4200,plan:`
   run back counter.shop off1.3 keep1
   run back shelf.pharmacy behind
   on counter.shop till.desk n2
   on counter.shop box.paper|jar.sweets %.4
   run bar shelf.pharmacy from1.2
   run seat shelf.pharmacy|shelf.perfume from1.2
   isles gondola.low aisle1.2 from1.5 n3
   fill rack.cards n1
   spot door scales.person
   hang lamp.panel p2`},
 records:{title:'Record shop',of:'music video hifi',size:[4.4,8,7,12],ceiling:3,hours:[11,21],
  use:'sales',floor:'concrete-polished ~.25/.4',walls:'paint #3a3f48|e8e0d0|7a2f2a',ceil:'paint #6c6f73',kelvin:2800,plan:`
   run seat counter.shop=plywood n2 off1.3 from1.4 keep.9
   run seat shelf.records n2 behind
   on counter.shop turntable n1
   on counter.shop till.desk n1
   run bar bin.records from1.2
   run back bin.records
   run seat bin.records
   isles stall.records aisle1.1 from1.6
   wall bar wall.posters y1.35
   wall seat wall.posters y1.35
   wall back rack.guitars y1.35
   spot corner armchair$7a3a24
   hang duct line p2.5 wide5
   hang lamp.bell$b8443a|2a2c2e p2.2 y2.1`},
 electronics:{title:'Electronics shop',door:'slide',of:'electronics mobile_phone computer camera telecommunication mobile_phone_accessories electronics_repair electrical photo_booth',size:[5,11,7,14],ceiling:3.2,hours:[10,20.5],
  use:'sales',floor:'ceramic-tile #d4d6d6|a8acac',walls:'paint #f4f4f2|e0e4e6',ceil:'paint #f8f8f6',kelvin:4000,plan:`
   run back counter.shop$e8e8e4 off1.35 n3 keep.9
   run back shelf.goods behind
   on counter.shop till.desk n2
   run bar shelf.tech from1.2
   run seat shelf.tech from1.2
   fill table.devices gap1.05
   wall long screen.tv y1.4
   wall back board.lit$2a2c30|1f4a7a|c8281e y2.1
   spot window table.devices
   hang lamp.panel p2.1`},
 toys:{title:'Toy shop',door:'slide',of:'toys games hobby model baby_goods',size:[5,9,7,12],ceiling:3,hours:[10,20],
  use:'sales',floor:'linoleum #e8d8a8|a8c8d0',walls:'paint #f4ecd8|c8dce4',ceil:'paint #f8f4ea',kelvin:3500,plan:`
   run seat counter.shop$e84a3a|3a8ad0 n2 off1.3 from1.4 keep.9
   run seat shelf.toys n2 behind
   on counter.shop till.desk n1
   on counter.shop jar.sweets n1
   run bar shelf.toys from1.2
   run back shelf.toys
   run seat shelf.toys
   fill table.toys gap1
   spot window teddy.chair
   spot corner machine.capsule
   wall all wall.posters y2.1 p2.4 %.7
   hang lamp.globe p2.1 y2.35`},
 collector:{title:'Shop for collectors',of:'anime collector video_games comics',size:[4.4,8,7,12],ceiling:2.7,hours:[11,21],
  use:'sales',floor:'linoleum #c4c4c0|8a8c90',walls:'paint #f0f0f2',ceil:'paint #f4f4f4',kelvin:4800,plan:`
   run seat counter.shop n2 off1.3 from1.4 keep.9
   run seat shelf.figures n2 behind
   on counter.shop till.desk n1
   run bar shelf.figures from1.2
   run back shelf.figures
   run seat shelf.figures
   isles stall.figures aisle1.05 from1.6
   run front machine.capsule
   wall long wall.posters y2.1
   hang lamp.strip p1.9`},
 clothes:{title:'Clothes shop',door:'open',of:'clothes boutique fashion fashion_accessories tailor outdoor sports mall second_hand military_surplus wigs hat',size:[5,12,8,16],ceiling:3.2,hours:[10,20],
  use:'sales',floor:'oak ~.4/.65',walls:'plaster-smooth #f2eee6|d8d0c4',ceil:'paint #f4f2ec',kelvin:3200,plan:`
   run front mannequins gap.5
   run back cabin n3 keep.9
   run back counter.shop off.9 n2 keep.9
   run bar shelf.clothes|shelf.clothes|rails from1.3 gap.0
   run seat shelf.clothes|rails|shelf.clothes from1.3
   on counter.shop till.desk n1
   on counter.shop box.paper n1
   fill rails.pair|table.clothes|rails gap1
   spot corner mirror.tall
   wall long frame.print|wall.hats y1.3 n2
   hang lamp.spots p2`},
 pets:{title:'Pet shop',door:'slide',of:'pet pet_grooming aquatics',size:[4.4,9,6.5,12],ceiling:3,hours:[10,20],
  use:'sales',floor:'linoleum #c8c0ae|b8c4b8',walls:'paint #eef2e8|e8dcc8',ceil:'paint #f6f6f2',kelvin:4200,plan:`
   run seat counter.shop=oak n2 off1.3 from1.4 keep.9
   run seat shelf.goods n2 behind
   on counter.shop till.desk n1
   on counter.shop jar.sweets n1
   run bar tank.fish gap.05 from1.3 n3
   run bar shelf.goods
   run back shelf.goods|shelf.toys
   run seat shelf.goods
   isles gondola.low aisle1.15 from1.6 n2
   spot window baskets
   spot corner plant.tall
   wall bar frame.print$2f6a4a|c8783a y1.55 n3
   wall back menu.board y2.05 n1
   hang lamp.strip p2.1`},
 kitchens:{title:'Kitchens and baths',door:'slide',of:'kitchen bathroom_furnishing fireplace tiles',size:[5,10,7,13],ceiling:3.1,hours:[10,19],closed:[0],
  use:'sales',floor:'oak ~.4/.6',walls:'plaster-smooth #f4f2ec|dcd8cc',ceil:'paint #f8f7f3',kelvin:3500,plan:`
   run bar worktop|stove|worktop from1.3
   hang hood over=stove
   run seat basin.mirror gap.25 from1.5 to60% n3
   run seat shelf.dishes|shelf.pots from62%
   run back shelf.dishes|shelf.pots
   fill island.kitchen gap.95 n3
   spot door desk.gallery
   on worktop bowls|bottles|moka|vase %.7
   wall seat frame.wide|frame.print y1.4 from62% n1
   spot corner plant.tall
   hang lamp.bell$2a2c2e|b87a3a over=island.kitchen y2
   hang lamp.spots p2.1`},
 motorcycles:{title:'Motorcycle showroom',door:'slide',of:'motorcycle',size:[5,12,7,14],ceiling:3.4,hours:[9.5,19],closed:[0],
  use:'sales',floor:'concrete-polished ~.45/.6',walls:'paint #ecebe6|3a3d41',ceil:'paint #e8e8e4',kelvin:4000,plan:`
   run back counter.shop$2a2c2e n2 off1.35 keep.9
   run back shelf.helmets behind
   on counter.shop till.desk n1
   run bar bike.big$1f3f5c|8a1f1c|26282b|2f5a3a gap.4 from1.3 to75%
   run seat bike.small$8f2a26|e4e0d2|2f6a7a|3a3c40 gap.4 from1.5 to75%
   run bar shelf.helmets from76%
   run seat shelf.helmets from76%
   fill bike.big$8a1f1c|26282b|d8862a gap.85 n3
   spot corner tyres
   wall bar poster.lit|frame.wide y1.75 p1.8
   wall seat screen.tv|poster.lit y1.75 p1.8
   hang lamp.strip p2.1`},
 // Services.
 salon:{title:'Beauty and massage',door:'hinge',of:'beauty massage nails sauna',size:[3.8,7,6,10],ceiling:2.8,hours:[10,20],
  use:'sales',floor:'oak ~.3/.45',walls:'plaster-smooth #f0e6dc|d8c8bc|c4ccc0',dado:'1 ceramic-tile #e8ded0|8a9a8c',ceil:'paint #f8f4ee',kelvin:3000,plan:`
   spot door desk.gallery
   run bar couch.place$e4ded0|8a6a5a gap.7 from35% keep.7
   run bar shelf.perfume from1.2 n1
   run seat basin.stool gap.35 from1.5 keep.7 n2
   run seat shelf.perfume from55%
   run back shelf.perfume|chest
   spot corner plant.tall
   spot window vase
   wall bar frame.wide|frame.print y1.35 %.7
   wall back clock.ball y1.9 n1
   hang lamp.silk p2.2 y2.15`},
 tattoo:{title:'Tattoo studio',door:'hinge',of:'tattoo piercing',size:[4,7,6,10],ceiling:3,hours:[12,20],
  use:'hair',floor:'ceramic-tile #2a2c2e|c8c4bc',walls:'brick-painted #3a3c3e|e8e4da|7a2a24',ceil:'paint #d8d6d0',kelvin:3800,plan:`
   spot door desk.gallery
   run bar tattoo.place gap.7 from1.6 keep.7
   run seat bench.shop$1c1d1f n2 from1.4
   run seat chest|cabinet.glass from50%
   run back chest|cabinet.glass|chest
   wall back wall.posters|frame.print y1.5 p.9
   wall bar wall.posters|frame.print y1.4 p1
   wall seat frame.print$8a1f1c|1c1d1f y1.1 p.8 %.9
   spot corner coat.stand
   hang lamp.bell$1c1d1f p2 y2.1`},
 police:{title:'Front desk of the police',door:'slide',of:'police',size:[5,9,6,10],ceiling:3,hours:[0,24],
  use:'office',floor:'linoleum #a8acae|b4b0a4',walls:'paint #eef0f0',dado:'1.1 painted-wood #24406a',ceil:'paint #f4f4f2',kelvin:4200,plan:`
   run back reception$24406a n2 off1.35 keep1.1
   run back shelf.books|chest behind
   on reception monitor n2
   run bar bench.station gap.4 from1.4 n3
   run seat seats.linked from1.4 n2
   fill seats.island gap1.1 n3
   fill rack.cards|plant.tall gap1 n3
   wall bar board.photos|frame.print y1.25 %.9
   wall seat frame.print|menu.board y1.25 n3
   wall back clock.ball y2.05 n1
   spot door rack.cards
   spot corner plant.tall
   hang lamp.panel p2.1`},
 garage:{title:'Garage',door:'open',of:'car_repair tyres car_parts',size:[5,12,8,14],ceiling:3.8,hours:[8,18],closed:[0],
  use:'workshop',floor:'concrete-cast ~.3/.4',walls:'concrete-block #d8d6cc',dado:'1.4 paint #2f5f8a|b8322a',ceil:'paint #d8d8d2',kelvin:4500,plan:`
   run back shelf.hardware|chest|shelf.hardware
   run bar tyres gap.12 from1.4 to55%
   run bar shelf.hardware from56%
   run seat worktop from1.4 to50%
   run seat drum gap.12 from52% n3
   on worktop toolbox n1
   spot corner ladder
   spot door desk.gallery
   wall seat rack.tools y1.3 to50%
   wall bar frame.print y1.5 to50% n2
   fill lift.car gap.9 n3 main
   fill tyres|drum|motorcycle gap.9 n4
   hang lamp.strip p2.2`},
 barber:{title:'Hairdresser',door:'hinge',of:'hairdresser',size:[3.6,6.5,6,10],ceiling:2.9,hours:[9.5,19.5],
  use:'hair',floor:'ceramic-tile #d8d4cc|4a4c4e',walls:'plaster-smooth #f2efe8|3f4f4c',dado:'1 ceramic-tile #f0f0ec|2f4a4a',ceil:'paint #f6f5f0',kelvin:3500,plan:`
   spot door desk.gallery
   run bar barber gap.35 from1.5 keep.8
   run back barber n1 keep.6 slim2.8
   run bar bench.shop$7a2f24|2f4a4a n1 from1.4 slim2.8
   run bar shelf.perfume from45% to75% n2 slim2.8
   run seat bench.shop$7a2f24|2f4a4a n2 from1.4
   run seat barber gap.35 from40% keep.8
   run back shelf.perfume n2
   spot corner coat.stand
   wall seat frame.print|poster.lit y1.2 %.8
   wall back clock.ball y1.8 n1
   hang lamp.globe over=barber y2.05
   hang lamp.panel p2`},
 laundry:{title:'Laundry',of:'laundry dry_cleaning',size:[3.4,6,6,10],ceiling:2.8,hours:[7,23],
  use:'laundry',floor:'ceramic-tile #b8c0c4|d8d8d2',walls:'paint #eef2f2|d8e4e8',ceil:'paint #f6f6f4',kelvin:4500,plan:`
   run bar washer.stack from1
   run back washer.stack
   run seat bench.shop$2f6a9a gap.3 from1.3 n2
   run seat washer.stack from45%
   isles laundry.table aisle1.1 n2
   spot door machine.tickets$2a5a8a
   spot corner basket$3a7ab0|c84a4a
   wall seat frame.print$2f6a9a y1.3
   hang lamp.strip p2`},
 bank:{title:'Bank',door:'slide',of:'bank bureau_de_change money_lender money_transfer',size:[5,11,7,12],ceiling:3.3,hours:[9,17],closed:[0,6],
  use:'office',floor:'granite-grey ~.5/.7',walls:'plaster-smooth #f0efea',dado:'1.1 walnut #5a4030',ceil:'paint #f6f6f2',kelvin:4000,plan:`
   run back desk.clerk$3a4a5a off.85 gap.1 keep1.2
   run front atm n3 plain gap.15
   run seat desk.two from1.6 gap.6 n3
   run bar bench.shop$2f4a6a from1.4 gap.4 n3
   fill ropes n1 gap1 deep7
   fill seats.island|lounge.pair$2f4a6a|1f4a3a gap1.1 n3 wide6
   fill rack.cards|plant.tall gap1 n3
   wall bar frame.wide|screen.wall y1.4 n3
   wall back board.lit$1f4a7a|7a1f24|2a5a3a y2.2
   spot corner plant.tall
   hang lamp.panel p2.1`},
 post:{title:'Post office',door:'slide',of:'post_office public',size:[5,9,6,11],ceiling:3.2,hours:[9,18],closed:[0],
  use:'office',floor:'linoleum #b8b4a8|a4acb0',walls:'paint #f2f0e8',dado:'1.1 painted-wood #c8a83a|a8322a|3a5a8a',ceil:'paint #f6f5f0',kelvin:4000,plan:`
   run back desk.clerk$c8a83a|a8322a off.85 gap.1 keep1.2
   run bar table.high from1.4 n3 gap.6
   run seat shelf.gifts|machine.tickets$c8a83a from1.4 n4
   run seat bench.shop$3a5a8a from55%
   fill ropes n1 gap1 deep7
   fill table.high|rack.cards gap1 n4
   wall bar menu.board|frame.print y1.4 %.8
   wall back board.lit$c8a83a|a8322a|3a5a8a y2.15
   spot door atm
   hang lamp.panel p2.1`},
 agency:{title:'Agency',of:'travel_agency estate_agent insurance ticket copyshop printing employment_agency funeral_directors luggage_storage cleaning psychic',size:[4.4,8,6,10],ceiling:2.9,hours:[9.5,18.5],closed:[0],
  use:'office',floor:'oak ~.4/.6',walls:'plaster-smooth #f4f1ea|dce4e4',ceil:'paint #f8f7f3',kelvin:3800,plan:`
   fill desk.two$d9c4a0 gap.95
   run bar desk.two$d9c4a0 turn90 gap.8 from1.5
   run front photos.stand
   wall long photos.wall y1.05 p1.2 %.8
   run back shelf.books|shelf.books|chest
   spot corner plant.tall
   spot door lounge.pair$3a5a6a
   hang lamp.panel p2`},
 pachinko:{title:'Pachinko parlour',door:'slide',of:'gambling adult_gaming_centre',in:'jp',size:[6.5,14,9,18],ceiling:3,hours:[10,22.75],
  use:'foyer',floor:'wool-carpet #7a2a2c|2c3a6a',walls:'paint #f2e6cc',dado:'.9 marble-dark',ceil:'paint #f2eee2',kelvin:5000,plan:`
   run back counter.shop$c8281e n3 off1.35 keep1
   run back shelf.gifts behind
   on counter.shop till.desk n1
   run bar pachinko.place from1.6
   run seat pachinko.place from1.6
   isles stall.pachinko aisle1 from1.8
   spot door machine.tickets$c8281e
   spot corner plant.tall
   wall back board.lit$c8281e|2a3a8a y2.15
   hang lamp.panel p2.2`},
 karaoke:{title:'Karaoke, front desk',door:'slide',of:'karaoke_box',size:[4,8,5,9],ceiling:2.7,hours:[11,29],
  use:'lounge',floor:'ceramic-tile #3a3440|c8bcae',walls:'paint #e8dcc4|6a3a7a|2a4a7a',dado:'1 plastic-gloss #c8322a|2a56a0',ceil:'paint #e8e4e0',kelvin:3500,plan:`
   run back reception$c8281e|2a3a8a n2 off1.3 keep1
   run back shelf.bottles|shelf.glasses behind
   on reception monitor n1
   spot back lift.doors
   run bar fridge.drinks from1.3 n2
   run bar machine.capsule|machine.claw$e04a8a n3
   run seat banquette$7a2a8a|c83a5a|2a3a8a from1.4 n3
   fill high.two gap1 n2
   spot door easel.sign
   spot corner plant.tall
   wall seat poster.lit|screen.tv y1.35 p1.4
   wall bar menu.lit y2 n2
   hang lamp.globe p2.2 y2.2`},
 arcade:{title:'Game arcade',door:'open',of:'amusement_arcade adult_gaming_centre gambling internet_cafe escape_game bowling_alley',size:[6,12,8,16],ceiling:2.9,hours:[10,24],
  use:'foyer',floor:'linoleum #b9b4d0|c8c4cc',walls:'paint #e6e2f2|f2e4ea',dado:'1 plastic-gloss #3a4ab0|d0407a',ceil:'paint #e4e4ea',kelvin:4500,plan:`
   run back counter.shop n2 off.9
   run front machine.claw gap.15
   run long machine.game$2a56c0|c83a78|2f9a78 gap.12 from1.2
   run back machine.claw$e04a8a|3a9ad0 gap.15
   isles stall.games aisle1.3 from2
   spot door machine.tickets$e0a020
   wall long screen.tv|poster.lit y1.8 %.5
   hang lamp.panel p2.6`},
 gym:{title:'Gym',of:'fitness_centre sports_centre dance dojo',size:[7,13,8,16],ceiling:3.2,hours:[6,23],
  use:'gym',floor:'rubber #2a2c2e|3a3c40',walls:'paint #ecebe6|b9c2c8',ceil:'paint #d8d8d4',kelvin:4000,plan:`
   run front treadmill turn180 gap.3
   run back rack.weights
   run bar rack.weights from50%
   run seat bench.shop$1c1d1f from1.3 gap.6 n3
   fill bench.gym gap.85
   spot door desk.gallery
   wall bar mirror.wide y.5 p1.1 from45%
   wall back mirror.wide y1.1 p1.1
   wall seat screen.tv|frame.print y1.5 n3
   hang duct line p2.5 wide5
   hang lamp.strip p2.3`},
 hardware:{title:'Hardware shop',door:'slide',of:'hardware doityourself trade repair locksmith key_cutter shoemaker plumber glaziery paint',size:[4.2,10,6.5,14],ceiling:3.1,hours:[8,19],
  use:'sales',floor:'linoleum #b4aea0|9a9c9c',walls:'paint #eeeae0|dcd8cc',ceil:'paint #f0eee8',kelvin:4000,plan:`
   run seat counter.shop=plywood n2 off1.3 from1.4 keep.9
   run seat shelf.hardware n2 behind
   on counter.shop till.desk n1
   on counter.shop toolbox n1
   run bar shelf.paint|shelf.hardware|shelf.hardware from1.2
   run back shelf.hardware|shelf.paint
   run seat shelf.hardware|shelf.paint
   isles stall.hardware aisle1.05 from1.6
   spot corner ladder
   spot door baskets$e0a020
   wall seat rack.tools y1.4 n1
   hang lamp.strip p2.1`},
 workshop:{title:'Bicycle workshop',door:'hinge',of:'bicycle bicycle_rental',size:[4.4,8,6,11],ceiling:3.1,hours:[9.5,19],
  use:'workshop',floor:'concrete-polished ~.35/.5',walls:'brick-painted #ece8de',ceil:'paint #e4e2da',kelvin:3800,plan:`
   run back counter.shop=plywood off1.4 n2 keep.9
   run back chest|shelf.goods behind
   on counter.shop till.desk n1
   on counter.shop toolbox n1
   run bar bicycles gap.12 from1.2
   run seat bicycles gap.12 from1.2 to60%
   run seat chest|drum from62% gap.1
   fill stand.bike$b8242a|2f6a9a gap.8 n2
   spot corner ladder
   wall bar rack.tools y1.25
   wall seat rack.tools|frame.print y1.35
   hang lamp.strip p2.1`},
 // Halls.
 'lobby.jp':{title:'Lobby with a panel of rooms',door:'slide',privacy:[.85,1.85],of:'love_hotel',size:[4,7,5,8],ceiling:2.6,hours:[0,24],
  use:'entrance',floor:'marble-dark',walls:'velvet #a8788a|7f86b0',dado:'1 marble-dark',ceil:'plaster-smooth #d8ccd4',kelvin:2600,plan:`
   run back counter.shop=marble-dark off1 n2 wide8
   spot centre fountain.small gap.9
   wall bar panel.rooms y.6 n1
   spot bar plant.tall
   spot back lift.doors
   spot back lift.doors wide7
   run seat banquette$7a2f5a|3a2f5a n2
   fill lounge.small$7a2f5a|3a2f5a gap1.1 n4 wide7
   spot seat machine.capsule wide6
   spot window plant.tall
   wall back mirror.wide y1.1 n2
   wall seat frame.wide y1.2 p2.2
   spot corner vase
   hang lamp.chandelier p3.2
   wall long lamp.wall.shade y1.6 p5`},
 lobby:{title:'Hotel lobby',door:{us:'revolve',uk:'revolve',else:'slide'},of:'hotel hostel guest_house motel',size:[6,13,7,14],ceiling:3.8,hours:[0,24],
  use:'lounge',floor:'marble-white',walls:'plaster-smooth #efe6d4|d8c9ac|3a4446',dado:'1.05 walnut #5a3a26',ceil:'plaster-smooth #f4eee0',kelvin:2700,plan:`
   run bar reception off1 from40% to85% keep1.1
   wall bar rack.keys y1.05 from40% to85%
   on reception monitor turn180 n2
   on reception flowers.tulips|lamp.reading n2
   spot back lift.doors
   spot back lift.doors
   spot seat lounge$6a3a2c|3a4a5a|7a6a50
   fill lounge.small$6a3a2c|3a4a5a|7a6a50 gap1
   spot door trolley
   spot window plant.tall
   spot corner plant.tall
   run seat shelf.books n2 from60%
   spot corner clock.floor
   wall seat painting.large|frame.wide y1.2 p3
   wall back painting.tall|mirror.wide y1.1
   hang lamp.chandelier p4.4
   wall long lamp.wall.shade y1.7 n1
   hang lamp.silk p2.8 y2.6`},
 foyer:{title:'Foyer',door:{us:'revolve',else:'hinge'},of:'theatre cinema music_venue studio events_venue',size:[8,14,7,13],ceiling:4,hours:[11,24],
  use:'foyer',floor:'wool-carpet #7a1f28|2f2a4a',walls:'plaster-smooth #e8d8b4|7a2a30',dado:'1.2 marble-dark',ceil:'plaster-smooth #f0e4c8',kelvin:2700,plan:`
   run back counter.stone off1.65 from20% to80% keep1
   run back shelf.bottles|fridge.drinks|shelf.glasses behind
   on counter.stone popcorn n1
   on counter.stone till.desk n2
   on counter.stone jar.sweets %.5
   wall back menu.lit y2.15 from20% to80%
   wall long poster.lit y1 p1.5
   fill high.two gap1.2
   fill ropes n1 gap1 from40%
   run seat banquette$7a1f28 from30% n4
   run bar machine.tickets$2a2c34 from30% n2 gap.3
   spot corner plant.tall
   hang lamp.chandelier p4
   hang lamp.globe p2.6 y2.7`},
 exchange:{title:'Hall of jewellers',door:'open',of:'marketplace',serves:/jewel|diamond|exchange|gold/i,size:[7,14,10,20],ceiling:3.2,hours:[10,18],closed:[0],
  use:'sales',floor:'marble-white',walls:'plaster-smooth #efeae0|d8dfe2',ceil:'paint #f6f6f2',kelvin:4000,plan:`
   run bar vitrine off1.3 gap.0 from1.3 keep.9
   run bar cabinet.glass behind
   run seat vitrine off1.3 gap.0 from1.3 keep.9
   run seat cabinet.glass behind
   isles vitrine aisle1.2 from1.5
   on vitrine lamp.reading %.25
   wall back board.lit$2a2620|1f2f4a y2.15
   spot door stool.round
   hang lamp.panel p2.1`},
 market:{title:'Market hall',door:'open',of:'marketplace',size:[8,16,10,20],ceiling:4.5,hours:[7,18],
  use:'market',floor:'concrete-polished ~.3/.5',walls:'brick-red',ceil:'pine #b89a70',kelvin:3500,plan:`
   isles stall.fruit|stall.fish|stall.deli aisle1.8 from1.2
   run long stand.fruit|case.deli|slab.ice from1.5 off.9 gap.4
   run back shelf.wine|shelf.bread
   spot corner barrels
   hang lamp.bell$2f5a3a|b8443a p2.6 y2.7`},
 library:{title:'Library',front:{us:'glass',jp:'glass',it:'arch',else:'stone'},of:'library',size:[7,14,9,16],ceiling:3.8,hours:[9,20],
  use:'library',floor:'oak ~.3/.45',walls:'plaster-smooth #ece4d0|e0d8c4',ceil:'plaster-smooth #f4eee0',kelvin:2900,plan:`
   run bar shelf.library from1.2
   run back shelf.library
   run seat reception n2 off1 from1.4 to40% keep1
   on reception monitor turn180 n1
   run seat shelf.library from42%
   fill reading gap1.1
   spot corner globe.table
   spot window lounge.pair$6a4a34
   wall seat frame.wide|clock.ball y1.6 to40%
   hang lamp.globe p2.6 y2.7`},
 aquarium:{title:'Aquarium hall',front:{us:'glass',jp:'glass',it:'arch',else:'stone'},of:'aquarium',size:[7,14,9,18],ceiling:4,hours:[10,18],
  use:'entrance',floor:'wool-carpet #2c3c4a',walls:'paint #1c3a4e|22344a',ceil:'paint #20303e',kelvin:5000,plan:`
   run back tank.wall main
   run bar tank.wall from1.7
   run seat tank.wall from2.4
   spot door desk.gallery
   fill bench.gallery|tank.fish gap1.5 n4
   hang lamp.spots p3`},
 museum:{title:'Museum hall',front:{us:'glass',jp:'glass',it:'arch',else:'stone'},of:'museum arts_centre',size:[7,14,9,18],ceiling:4.6,hours:[10,18],
  use:'gallery',floor:'oak ~.35/.5',walls:'plaster-smooth #ece8e0|8a3a34|3f5a58',ceil:'plaster-smooth #f4f1ea',kelvin:3500,plan:`
   wall all painting.old|painting.large|frame.wide|painting.old|painting.tall y1 p2.8
   spot centre bench.gallery gap1.2
   spot centre statue.venus gap1.2
   fill wall.exhibit|antiquity|case.tall|wall.exhibit|case.tall gap1.15 n12
   spot door desk.gallery
   spot corner plant.tall
   hang lamp.spots p2.2`},
 // Public buildings, and offices behind one door.
 'church.it':{title:'Church',of:'church chapel cathedral basilica',in:'it',size:[9,18,14,34],ceiling:14,tall:true,front:'temple',door:'hinge',hours:[8,19],
  use:'church',floor:'terrazzo #b9a288|c4b49c',walls:'lime-render #ece4d2|e6dcc6',ceil:'lime-render #f0eadc',kelvin:2700,
  hall:{bay:4.8,arch:'round',roof:'vault',glass:'pale',trim:'limestone ~.75',column:'marble-white ~.6'},plan:`
   spot back altar off1.7 keep1.6 deep9
   spot back altar off.9 keep1 flat9
   wall back painting.altar y2 n1
   rows pew|pew.short from3 to-5 aisle1.6 deep11
   rows pew.short|pew from1.6 to-3 aisle1.05 off.4 flat11
   run seat altar n2 from25% gap4
   run bar confessional n1 from35%
   run bar stand.candles n1 from60%
   spot door font
   wall long painting.altar|painting.old|painting.altar y1.9 p4.4 %.85
   hang lamp.chandelier line p5.5 y42%`},
 'church.jp':{title:'Church',of:'church chapel cathedral',in:'jp',size:[6,10,8,16],ceiling:5.5,tall:true,front:'glass',door:'hinge',hours:[9,18],
  use:'church',floor:'oak ~.4/.55',walls:'lime-render #f2eee4',ceil:'pine #d8b88a',kelvin:3000,
  hall:{bay:2.6,arch:'pointed',roof:'beams',aisles:false,glass:'pale',beam:'pine #b98a5a'},plan:`
   spot back lectern off1.6
   wall back crucifix y2 n1
   rows pew|pew.short from2.6 to-3.6 aisle1.2 off.6
   run seat piano n1 from75%
   spot corner vase
   hang lamp.globe p2.8 y60%`},
 church:{title:'Church',of:'church chapel cathedral basilica',size:[9,20,15,36],ceiling:15,tall:true,front:'gothic',door:'hinge',hours:[8,19],
  use:'church',floor:'limestone #b3a386|a89c86',walls:'limestone #dccbaa|d2c09a|cdbb98',ceil:'lime-render #e8dcc0',kelvin:2700,
  hall:{bay:4.6,arch:'pointed',roof:'vault',glass:'stained',trim:'limestone #e4d5b6',column:'limestone #d8c7a4'},plan:`
   spot back altar off1.7 keep1.6 deep9
   spot back altar off.9 keep1 flat9
   wall back crucifix y2.7 n1
   rows pew|pew.short from3 to-5 aisle1.6 deep11
   rows pew.short|pew from1.6 to-3 aisle1.05 off.4 flat11
   run bar confessional n1 from35%
   run seat stand.candles n2 from40% gap4
   run bar organ n1 from70%
   spot door font
   hang lamp.chandelier line p5 y42%`},
 station:{title:'Station hall',of:'train_station station transportation ferry_terminal',size:[12,26,9,22],ceiling:5.4,front:'hall',door:'open',hours:[4.8,24.8],
  use:'station',floor:'terrazzo #a8a49a|b8b2a4',walls:'ceramic-tile #e2e4e0|dcd8cc',dado:'1.1 granite-grey ~.5',ceil:'paint #dfe2e2',kelvin:4200,
  hall:{pillars:6.6,column:'ceramic-tile #dfe2de',trim:'stainless-steel ~.5'},plan:`
   run back gate.fare n9 off3.4 gap.9 keep1.6 from12% to88% wide5
   run back bench.station gap1.6 behind
   run bar machine.tickets n6 from2
   run seat fridge.drinks|atm|fridge.drinks from2 n3
   wall all map.transit y1 p6
   spot seat booth.shop wide14
   fill bench.station|rack.magazines|bench.station|bin gap2.2 n8
   hang board.trains line p5 y2.7 n2
   hang lamp.strip p2.6`},
 underground:{title:'Entrance of the underground',of:'subway_entrance',size:[3.4,6.5,6,11],ceiling:2.8,front:'stairs',door:'open',hours:[5,24.8],
  use:'underpass',floor:'terrazzo #8e8c86|a09c92',walls:'ceramic-tile #eceee8|d8d2c0',ceil:'paint #d8dadb',kelvin:4000,plan:`
   spot back stairs.down|stairs.narrow keep1 main deep4.6
   spot back stairs.narrow turn90 keep1 main flat4.6
   run bar machine.tickets n2 from1.6
   wall seat map.transit y1 n1
   wall bar poster.lit y.9 n1
   wall seat poster.lit y.9 n2
   hang lamp.strip p3.4`},
 palazzo:{title:'Ground floor hall of a palace',of:'palace government public civic townhall courthouse office company coworking_space',in:'it',size:[5,9,9,20],ceiling:4.2,front:'arch',door:'hinge',hours:[8,20],
  use:'entrance',floor:'terrazzo #b48a6a|a89a86',walls:'lime-render #dcc49a|d8c8a8',dado:'1.2 marble-white ~.5',ceil:'oak #8a6a48',kelvin:2700,
  hall:{bay:1.1,roof:'beams',aisles:false,beam:'oak #5a4028'},plan:`
   spot back sculpture
   run bar bench.station=walnut n2 from2 gap3
   run seat bench.station=walnut n1 from50%
   run seat reception n1 off.95 from2
   spot centre palace.table
   run bar chair.velvet$7a1f2a|2f4a3a gap2.2 from4 n3
   spot corner plant.tall
   spot door plant.tall
   wall long painting.old|mirror.wide|painting.old y1.5 p2.6 %.9
   hang lamp.murano line p4 y2.6`},
 // What everybody in a house shares: the hall behind its door, and the landings.
 'stair.hall':{title:'Hall of a house',of:'house_door',size:[2.35,3.1,7.2,9.6],ceiling:5,front:'house',door:'hinge',hours:[0,24],
  use:'staircase',floor:'terrazzo #b9ab98|8f8a80|c9bfa8',walls:'lime-render #e6dcc6|d9d6c8|d5dccf',dado:'1.2 painted-wood #7d8a78|a08a68|6f7f8a|8a4a3a',ceil:'paint #f0ece0',kelvin:2900,plan:`
   run bar letterboxes n1 from1.1
   spot seat pram|umbrella.stand|bicycle
   wall seat meter.cupboard y1.2 n1
   hang lamp.globe p3 y2.3`},
 'stair.landing':{title:'Landing',of:'house_landing',size:[2.35,3.1,7.2,9.6],ceiling:5,front:'house',door:'hinge',hours:[0,24],steps:'oak #8a6a46|6f5236|a58a66',
  use:'staircase',floor:'oak #8a6a46|7a5a3a|9a7a56',walls:'lime-render #e6dcc6|d9d6c8|d5dccf',dado:'1.1 painted-wood #7d8a78|a08a68|6f7f8a|8a4a3a',ceil:'paint #f0ece0',kelvin:2900,plan:`
   spot window plant.tall
   spot corner umbrella.stand|shoes.heap|bicycle
   hang lamp.globe p3 y2.2`},
 reception:{title:'Reception of offices',of:'office government company coworking_space public civic townhall courthouse lawyer association',size:[5,9,6,12],ceiling:3.4,front:{us:'glass',jp:'glass',else:'stone'},hours:[8,19],closed:[0,6],
  use:'office',floor:'marble-white ~.4/.6',walls:'plaster-smooth #e9e6df|d8dcdc',dado:'1.1 walnut #5a3f2a',ceil:'paint #f4f4f1',kelvin:3800,plan:`
   run back reception n3 off1.35 keep1
   run bar lift.doors gap.5 n3 from40%
   spot centre lounge$3a4a5a|5a4a3a|2f4a40 gap1 wide6.5
   run seat sofa from1.4 n2 gap.8
   fill lounge.pair$3a4a5a|5a4a3a gap1.1 n4
   fill sculpture|plant.tall gap1.3 n3 wide7
   wall back screen.tv y1.5 n1
   on reception monitor n1
   spot corner plant.tall
   spot window plant.tall
   wall seat painting.large|frame.wide y1.1 n2
   hang lamp.spots p1.9`},
 waiting:{title:'Waiting room',of:'clinic dentist doctors hospital veterinary',size:[4.4,7.5,6,10],ceiling:2.8,front:{us:'glass',jp:'glass',else:'stone'},hours:[8.5,18.5],closed:[0],
  use:'waiting',floor:'linoleum #c9c4b6|b4bcb8',walls:'plaster-smooth #eef0ea|e4eae6',dado:'.95 beech #d2b07c',ceil:'paint #f5f5f2',kelvin:4000,plan:`
   run back reception=beech n2 off1.3 keep.9
   run back shelf.books behind
   on reception monitor n1
   run seat seats.linked from1.3
   run bar seats.linked from1.3 to70%
   fill seats.island gap1.1 n3
   fill table.low gap1 n1
   wall long frame.print y1.2 %.8
   wall back clock.ball y1.9 n1
   spot window plant.tall
   spot corner tank.fish wide5
   hang lamp.strip p2.2`},
 classroom:{title:'Classroom',of:'school university college kindergarten prep_school language_school music_school driving_school conference_centre',size:[5.5,8,6.5,10],ceiling:3,front:{us:'glass',jp:'glass',else:'stone'},hours:[9,21],closed:[0],
  use:'class',floor:'linoleum #b9a888|a4aca4',walls:'plaster-smooth #f0eee4|e6eae4',ceil:'paint #f5f5f2',kelvin:4000,plan:`
   wall back board.school|board.school.short y.85 n1
   spot back lectern off1
   rows school.place from1.7 to-2.4 p1.35 aisle.95 off.35
   run front shelf.books n1
   wall bar map.transit|frame.wide y1.2 n2
   spot corner plant.tall
   hang lamp.strip p2`},
 shop:{title:'Shop',of:'',size:[4,8,6,11],ceiling:3,hours:[10,20],
  use:'sales',floor:'oak ~.35/.55',walls:'plaster-smooth #f2eee6|e0d8ca',ceil:'paint #f5f3ed',kelvin:3200,plan:`
   run back counter.shop off1.3 n2 keep.9
   run back shelf.gifts behind
   on counter.shop till.desk n1
   run bar shelf.gifts|shelf.goods from1.3
   run seat shelf.gifts from1.3
   fill table.gifts|rack.cards|table.clothes gap.9
   spot window mannequins
   spot corner plant.tall
   wall all frame.wide|frame.print y1.5 p2.2 %.7
   hang lamp.spots p2.2`},
}
// Groups that stand together: a thing on a line, its place u v and its turn in
// the group's own frame, in metres and degrees. After that y.3 for its height,
// top for on top of the first thing, %.6 for the chance that it is there, &.05
// for how far out of line it stands. name/it is the group as it is in Italy.
export const sets={
 'palace.table':`
   rug 0 0 0
   table.low 0 0 0
   vase 0 0 0 top`,
 'school.place':`
   desk.school 0 0 0
   chair.wood -.28 -.42 0 &.03
   chair.wood .28 -.42 0 &.03`,
 // Tables with their chairs.
 'cafe.two':`
  table.cafe 0 0 0
  chair 0 -.5 0 &.05
  chair 0 .5 180 &.05
  cup.saucer .12 .08 0 top %.5
  coat 0 -.5 0 %.12`,
 'cafe.two/fr':`
  table.cafe 0 0 0
  chair -.32 -.42 35 &.05
  chair .32 -.42 -35 &.05
  cup.saucer .12 .08 0 top %.6
  coat -.32 -.42 35 %.12`,
 two:`
  table.square 0 0 0
  chair.wood 0 -.56 0 &.04
  chair.wood 0 .56 180 &.04
  candle .02 .05 0 top %.5`,
 'wood.two':`
  table.square 0 0 0
  chair.wood 0 -.56 0 &.04
  chair.wood 0 .56 180 &.04
  dinner 0 0 0 top %.85
  coat 0 .56 180 %.15`,
 'wood.four':`
  table.square 0 0 0
  chair.wood 0 -.58 0 &.04
  chair.wood 0 .58 180 &.04
  chair.wood -.58 0 90 &.04
  chair.wood .58 0 -90 &.04 %.8
  dinner 0 0 0 top %.85
  coat 0 .58 180 %.2
  bag .42 .5 30 %.2`,
 'steel.two':`
  table.square 0 0 0
  chair.steel 0 -.54 0 &.05
  chair.steel 0 .54 180 &.05
  napkins .05 .1 20 top %.6`,
 'cloth.two':`
  table.cloth 0 0 0
  chair.wood 0 -.62 0 &.04
  chair.wood 0 .62 180 &.04
  dinner 0 0 0 top %.9
  bottle.wine .22 0 0 top %.35
  coat 0 -.62 0 %.12`,
 'cloth.two/fr':`
  table.cloth 0 0 0
  chair 0 -.62 0 &.04
  chair 0 .62 180 &.04
  dinner 0 0 0 top %.9
  bottle.wine .22 0 0 top %.35
  coat 0 -.62 0 %.12`,
 'cloth.four':`
  table.cloth 0 0 0
  chair.wood 0 -.64 0 &.04
  chair.wood 0 .64 180 &.04
  chair.wood -.64 0 90 &.04
  chair.wood .64 0 -90 &.04 %.85
  dinner 0 0 0 top %.9
  bottle.wine .1 .02 0 top %.35
  coat -.64 0 90 %.15
  bag .45 -.5 20 %.15`,
 'check.two':`
  table.cloth.check 0 0 0
  chair.wood 0 -.62 0 &.04
  chair.wood 0 .62 180 &.04
  pizza 0 -.18 0 top %.4
  beer .22 .1 0 top %.5`,
 'check.four':`
  table.cloth.check 0 0 0
  chair.wood 0 -.64 0 &.04
  chair.wood 0 .64 180 &.04
  chair.wood -.64 0 90 &.04
  chair.wood .64 0 -90 &.04
  pizza 0 -.15 0 top %.6
  beer .25 .15 0 top %.5`,
 'jp.two':`
  table.square=pine 0 0 0
  chair.wood 0 -.55 0 &.03
  chair.wood 0 .55 180 &.03
  condiments .22 0 90 top`,
 'jp.four':`
  table.jp 0 0 0
  chair.wood -.3 -.56 0 &.03
  chair.wood .3 -.56 0 &.03
  chair.wood -.3 .56 180 &.03
  chair.wood .3 .56 180 &.03
  condiments .42 0 90 top
  bowl.ramen -.3 -.15 0 top %.2
  coat .3 .56 180 %.12`,
 'round.four':`
  table.tulip 0 0 0
  chair.wood 0 -.8 0 &.05
  chair.wood 0 .8 180 &.05
  chair.wood -.8 0 90 &.05
  chair.wood .8 0 -90 &.05
  bowls 0 0 0 top %.6`,
 'diner.four':`
  table.diner 0 0 0
  chair.velvet -.3 -.62 0 &.03
  chair.velvet .3 -.62 0 &.03
  chair.velvet -.3 .62 180 &.03
  chair.velvet .3 .62 180 &.03
  napkins .42 0 90 top`,
 'long.six':`
  table.long 0 0 0
  chair.wood -.7 -.6 0 &.05
  chair.wood 0 -.6 0 &.05
  chair.wood .7 -.6 0 &.05 %.85
  chair.wood -.7 .6 180 &.05
  chair.wood 0 .6 180 &.05 %.85
  chair.wood .7 .6 180 &.05
  cup.saucer -.6 -.18 0 top %.6
  cup.saucer .65 .2 0 top %.5
  books.stack .1 .1 25 top %.25
  coat .7 .6 180 %.2`,
 'high.two':`
  table.high 0 0 0
  stool.bar 0 -.5 0 &.05
  stool.bar 0 .5 180 &.05 %.85
  beer .1 .05 0 top %.4
  candle -.08 -.05 0 top %.6`,
 'pub.three':`
  table.square=walnut 0 0 0
  stool -.52 -.1 90 &.05
  stool .5 .08 -90 &.05
  chair.wood$4a2a18 0 -.58 0 &.04
  beer .12 .1 0 top %.6
  beer -.15 -.08 0 top %.4
  coat 0 -.58 0 %.2`,
 'velvet.pair':`
  table.square=walnut 0 0 0
  chair.velvet 0 -.6 0 &.03
  chair.velvet 0 .6 180 &.03
  cup.saucer .1 -.15 0 top %.6`,
 'barrel.two':`
  barrel 0 0 0
  stool.bar -.56 .05 90 &.04 %.8
  stool.bar .56 -.05 -90 &.04 %.8
  glasses.wine 0 0 0 y.95 %.8`,
 'crates.two':`
  crate.beer 0 0 0
  crate.beer 0 0 0 y.31
  board.table 0 0 0 y.62
  crate.beer 0 -.52 0 &.04
  crate.beer 0 .52 0 &.04
  beer .12 0 0 y.65 %.7`,
 // Benches along a wall and the tables before them.
 'banquette.two':`
  banquette 0 0 0
  table.square 0 .64 0
  chair.velvet 0 1.24 180 &.03
  dinner 0 .64 0 y.752 %.8`,
 'bistro.wall':`
  banquette 0 0 0
  table.cafe 0 .62 0
  chair 0 1.14 180 &.05
  cup.saucer .1 .7 0 y.74 %.5`,
 'brasserie.wall':`
  banquette 0 0 0
  table.cloth 0 .68 0
  chair 0 1.32 180 &.04
  dinner 0 .68 0 y.765 %.9`,
 'pub.wall':`
  banquette 0 0 0
  table.square=walnut 0 .64 0
  stool .05 1.2 180 &.05
  beer .1 .6 0 y.752 %.5`,
 'velvet.two':`
  banquette 0 0 0
  table.square=walnut 0 .64 0
  chair.velvet 0 1.24 180 &.03
  cup.saucer .1 .5 0 y.752 %.6`,
 'lounge.wall':`
  banquette 0 0 0
  table.cafe 0 .66 0
  pouf .05 1.2 180 &.05
  candle .05 .6 0 y.74 %.8
  glasses.wine 0 .72 0 y.74 %.4`,
 'booth.four':`
  booth -.82 0 90
  table.diner 0 0 90
  booth .82 0 -90
  napkins 0 -.42 0 y.752`,
 koagari:`
  platform 0 0 0
  table.low 0 0 0 y.38
  zabuton -.3 -.6 0 y.38 &.03
  zabuton .3 -.6 0 y.38 &.03
  zabuton -.3 .6 180 y.38 &.03
  zabuton .3 .6 180 y.38 &.03
  condiments .45 0 90 y.722
  beer .05 .1 0 y.722 %.4`,
 // Counters with their stools. Who serves stands behind.
 'ramen.place':`
  counter.ramen 0 0 0
  stool.round -.3 .66 180 &.03
  stool.round .3 .66 180 &.03
  bowl.ramen -.3 .22 0 y.77 %.2`,
 'sushi.place':`
  counter.sushi 0 0 0
  stool.round -.3 .66 180 &.03
  stool.round .3 .66 180 &.03`,
 'izakaya.place':`
  counter.sushi$8a5a34 0 0 0
  stool.round -.3 .66 180 &.03
  stool.round .3 .66 180 &.03
  beer -.2 .25 0 y.78 %.3`,
 'bar.place':`
  counter.bar 0 0 0
  stool.bar -.3 .62 180 &.04
  stool.bar .3 .62 180 &.04 %.85`,
 'snack.place':`
  counter.bar 0 0 0
  stool.bar -.3 .6 180 &.03
  stool.bar .3 .6 180 &.03`,
 'pub.place':`
  counter.bar 0 0 0
  stool.bar .05 .64 180 &.06 %.6`,
 'velvet.place':`
  counter.bar 0 0 0
  stool.bar -.3 .62 180 &.03
  stool.bar .3 .62 180 &.03`,
 'zinc.place':`
  counter.zinc 0 0 0
  stool.bar .05 .62 180 &.05 %.65`,
 'zinc.stand':`
  counter.zinc 0 0 0`,
 'diner.place':`
  counter.stone 0 0 0
  stool.diner -.3 .66 180
  stool.diner .3 .66 180`,
 'window.bar':`
  shelf.window 0 0 0
  stool.bar -.3 .42 180 &.05
  stool.bar .3 .42 180 &.05 %.8
  cup.saucer .25 .02 0 y1.062 %.4`,
 // Soft seats.
 lounge:`
  sofa 0 0 0
  rug 0 1.05 90
  table.glass 0 1.05 0
  armchair -.5 2.1 180 &.04
  armchair .5 2.1 180 &.04
  books.stack .2 1.1 20 y.47 %.6`,
 'lounge.small':`
  armchair 0 0 0 &.03
  table.glass 0 1 0
  armchair 0 2 180 &.03`,
 'lounge.pair':`
  armchair -.45 0 60 &.03
  armchair .85 0 -60 &.03
  table.cafe .2 .15 0
  candle .2 .15 0 y.74 %.5`,
 'sofa.table':`
  sofa 0 0 0
  table.glass 0 .95 0
  cup.saucer .1 .9 0 y.47 %.7`,
 'velvet.chair':`
  chair.velvet 0 0 0`,
 'bench.pair':`
  bench.shop 0 -.24 180
  bench.shop 0 .24 0`,
 // Desks.
 'desk.two':`
  desk.shop 0 0 0
  chair.office 0 -.72 0 &.04
  chair.velvet -.32 .64 180 &.04
  chair.velvet .34 .64 180 &.04 %.8
  monitor .32 .02 160 top`,
 'desk.gallery':`
  desk.shop 0 .4 0
  chair.office .05 -.28 0 &.03
  monitor .3 .38 180 y.742
  flowers.tulips -.48 .45 0 y.742 %.6`,
 'counter.till':`
  counter.shop 0 .4 0
  till.desk 0 .4 0 y.94
  box.paper .42 .4 0 y.94`,
 'desk.clerk':`
  counter.shop 0 0 0
  screen.desk 0 .06 0 y.94
  monitor -.3 -.08 180 y.94
  chair.office 0 -.66 0 &.04`,
 reading:`
  table.reading 0 0 0
  chair.wood$6a4226 -.82 -.82 0 &.04
  chair.wood$6a4226 -.27 -.82 0 &.04
  chair.wood$6a4226 .28 -.82 0 &.04
  chair.wood$6a4226 .82 -.82 0 &.04
  chair.wood$6a4226 -.82 .82 180 &.04
  chair.wood$6a4226 -.27 .82 180 &.04
  chair.wood$6a4226 .28 .82 180 &.04
  chair.wood$6a4226 .82 .82 180 &.04
  coat .28 .82 180 %.4`,
 barber:`
  basin.mirror 0 0 0
  chair.barber 0 1.05 180`,
 // Stands and tables of a shop.
 'stall.fruit':`
  stand.fruit 0 .92 0
  stand.fruit 0 -.92 180`,
 'stall.fish':`
  slab.ice 0 .9 0
  slab.ice 0 -.9 180`,
 'stall.deli':`
  case.deli 0 .9 0
  case.deli 0 -.9 180`,
 'stall.wine':`
  shelf.wine.low 0 .2 0
  shelf.wine.low 0 -.2 180`,
 'bike.big':`
  motorcycle 0 0 0 &.05`,
 'bike.small':`
  scooter 0 0 0 &.05`,
 'couch.place':`
  couch.massage 0 0 0
  basket .62 -.6 0 %.6
  stool.round$e4ded0 .66 .3 0 &.06`,
 'basin.stool':`
  basin.mirror 0 0 0
  chair.velvet$c8a49a 0 .95 180 &.05`,
 'tattoo.place':`
  chair.barber$1c1d1f 0 0 30
  stool.round$1c1d1f .75 .15 0 &.05
  chest$2a2c2e .8 -.62 0 %.8`,
 grand:`
  piano.grand 0 0 0
  stool$17181a 0 -1.2 0 &.03`,
 'piano.stool':`
  piano 0 0 0
  stool$17181a 0 .72 180 &.03`,
 cellos:`
  cello 0 0 0
  violin .7 0 0`,
 'island.kitchen':`
  worktop 0 .36 0
  worktop 0 -.36 180
  bowls -.2 .3 0 y.9 %.8
  stool.bar -.35 1.05 180 &.05
  stool.bar .3 1.05 180 &.05`,
 'pachinko.place':`
  machine.pachinko$c8281e 0 0 0
  stool.round$8a2a20 0 .58 0 &.02`,
 'stall.pachinko':`
  machine.pachinko$c8281e 0 .2 0
  machine.pachinko$2a4ab8 0 -.2 180
  stool.round$8a2a20 0 .78 0 &.02
  stool.round$8a2a20 0 -.78 0 &.02`,
 'stall.fabric':`
  rack.fabric 0 .25 0
  rack.fabric 0 -.25 180`,
 'stall.hardware':`
  shelf.hardware 0 .18 0
  shelf.paint 0 -.2 180`,
 'stall.records':`
  bin.records 0 .4 0
  bin.records 0 -.4 180`,
 'stall.figures':`
  shelf.figures 0 .2 0
  shelf.figures 0 -.2 180`,
 'stall.perfume':`
  shelf.perfume 0 .19 0
  shelf.perfume 0 -.19 180`,
 'stall.games':`
  machine.game$c83a78 0 .44 0
  machine.game$2a56c0 0 -.44 180`,
 'shelves.books':`
  shelf.books.low 0 .18 0
  shelf.books.low 0 -.18 180`,
 'table.sweets':`
  table.tulip 0 0 0
  jar.sweets 0 .25 0 top
  cake.stand -.3 -.15 0 top
  jar.sweets .22 -.22 30 top`,
 'table.gifts':`
  table.books.plain 0 0 0
  jar.sweets -.45 0 0 top %.6
  globe .4 .1 0 top %.6
  bowls 0 .1 0 top
  teddy -.1 -.15 0 top %.4`,
 'table.toys':`
  table.books.plain 0 0 0
  teddy -.42 -.1 0 top
  blocks.wood .1 .05 0 top
  football .5 .12 0 top
  cube.puzzle -.1 .28 0 top`,
 'table.shoes':`
  table.books.plain 0 0 0
  shoes -.4 .1 0 top
  shoes 0 -.05 0 top
  shoes .4 .1 0 top`,
 'crate.table':`
  crate 0 0 0
  crate 0 0 0 y.27
  crate 0 0 0 y.54`,
 'crates.wine':`
  crate.wine 0 0 0
  crate.wine 0 0 0 y.2
  crate.wine .55 .05 0
  crate.wine .1 0 90 y.4 %.7`,
 barrels:`
  barrel 0 0 0
  glasses.wine 0 0 0 y.95`,
 kegs:`
  keg 0 0 0
  keg .42 .02 0
  keg .2 0 0 y.532 %.7`,
 crates:`
  crate.beer 0 0 0
  crate.beer 0 0 0 y.31
  crate.beer 0 0 0 y.62
  crate.beer .47 0 0
  crate.beer .47 0 0 y.31 %.7`,
 mannequins:`
  mannequin 0 0 0`,
 rails:`
  rail.clothes 0 0 0`,
 'rails.pair':`
  rail.clothes -.55 0 0 &.03
  rail.clothes .55 0 0 &.03`,
 'seats.island':`
  seats.linked 0 .3 0
  seats.linked 0 -.3 180`,
 'plants.table':`
  table.books.plain 0 0 0
  plants.shelf -.35 .2 0 top
  plants.shelf .35 .2 0 top
  plants.shelf -.35 -.2 0 top
  plants.shelf .35 -.2 0 top`,
 'globe.table':`
  table.cafe 0 0 0
  globe 0 0 0 top`,
 'teddy.chair':`
  chair.wood$c8282a 0 0 0
  teddy 0 -.02 0 y.45`,
 'laundry.table':`
  table.folding 0 0 90
  basket .1 1.1 0 %.7
  basket 0 .3 0 y.9 %.5`,
 'photos.stand':`
  board.photos 0 0 180`,
 ropes:`
  post.rope -.95 0 0
  post.rope .95 0 0
  rope 0 0 0`,
 bicycles:`
  bicycle 0 0 0`,
 'antique.a':`
  chest$6a4428 0 0 0
  clock.table -.3 0 0 top
  lamp.reading .4 0 0 top`,
 'antique.b':`
  table.dining 0 0 0
  chair.velvet$7a2f2a -.4 -.7 0 &.03
  chair.velvet$7a2f2a .4 -.7 0 &.03
  chair.velvet$7a2f2a -.4 .7 180 &.03
  lamp.bauhaus .3 0 0 top
  bowls -.35 0 0 top`,
 'antique.c':`
  armchair$3f5a54 0 0 0
  table.cafe .75 .05 0
  globe .75 .05 0 y.74`,
 antiquity:`
  plinth 0 0 0
  bust.nefertiti 0 0 0 y1.05`,
}
// The light that each use needs, in lux at the height of a table, and who says so.
// day is what it has by day where that is more: EN 17037 asks for 300 lux of
// daylight in half of a room where people stay. A nave gets some of it through its
// windows. A museum and an arcade are no lighter then than in the evening.
export const uses={
 dining:{lux:100,day:300,source:'IES RP-1-12: casual dining 100 lux at the table'},
 self:{lux:200,day:300,source:'EN 12464-1, 29.4: self-service restaurants 200 lux'},
 sales:{lux:300,source:'EN 12464-1, 27.1: sales areas 300 lux'},
 'market.jp':{lux:500,source:'EN 12464-1, 27.1: sales areas 300 to 750 lux'},
 market:{lux:300,source:'EN 12464-1, 27.1: sales areas 300 lux'},
 hair:{lux:500,source:'EN 12464-1, 14.1: hairdressing 500 lux'},
 gym:{lux:200,day:300,source:'EN 12193: weightlifting, class III, 200 lux'},
 laundry:{lux:300,source:'EN 12464-1, 16.2: washing 300 lux'},
 office:{lux:300,source:'EN 12464-1, 29.1: reception and cash desks 300 lux'},
 workshop:{lux:300,source:'EN 12464-1, 18.4: rough and medium machining 300 lux'},
 stairs:{lux:100,source:'EN 12464-1, 9.2: stairs 100 lux'},
 // The stairs of a house have a window on every landing.
 staircase:{lux:100,day:300,source:'EN 12464-1, 9.2: stairs 100 lux'},
 entrance:{lux:100,source:'EN 12464-1, 28.1: entrance halls 100 lux'},
 foyer:{lux:200,source:'EN 12464-1, theatres, concert halls and cinemas: lobby and foyer 200 lux'},
 lounge:{lux:200,day:300,source:'EN 12464-1, 28.3: lounges 200 lux'},
 gallery:{lux:200,source:'Museums Galleries Scotland: at most 200 lux on oil paintings'},
 library:{lux:200,day:300,source:'EN 12464-1, 33.1: bookshelves 200 lux'},
 station:{lux:200,source:'EN 12464-1, 53.4: ticket halls and station halls 200 lux'},
 underpass:{lux:100,source:'EN 12464-1, 53.2: passenger subways with a medium number of people 100 lux'},
 church:{lux:100,day:150,source:'EN 12464-1, 28.1: entrance halls 100 lux, a nave has no value of its own'},
 waiting:{lux:200,day:300,source:'EN 12464-1, 37.1: waiting rooms 200 lux'},
 class:{lux:500,source:'EN 12464-1, 36.1: classrooms 500 lux'},
}
// The rows that name a trade, in their order.
const byTrade=new Map()
for(const [name,row] of Object.entries(interiors))for(const trade of new Set(row.of.split(' ')))byTrade.set(trade,[...byTrade.get(trade)??[],[name,row,row.in?.split(' ')]])
// What must be said of a place is looked for in its trade, its kitchen, its
// brand and its names together.
export function kindOf(q,country){
 const said=[q.kind,q.facts?.cuisine&&'cuisine='+q.facts.cuisine,q.name,q.en].filter(Boolean)
 for(const [name,row,where] of byTrade.get(q.kind)??[])
   if((!where||where.includes(country))&&(!row.serves||said.some(w=>row.serves.test(w)))&&!said.some(w=>row.but?.test(w)))return name
 return 'shop'
}
