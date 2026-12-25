// Whoever writes what they want gets it, and a sentence about something else is left alone.
import assert from 'node:assert/strict'
import {wished} from '../dist/ride-words.js'
for(const [text,want] of [
 ['take me to Rialto',{to:'Rialto'}],['Take me to the Eiffel Tower, please'.replace(',',''),{to:'Eiffel Tower'}],['a taxi to Place des Vosges',{to:'Place des Vosges',tile:'taxi'}],['take a water taxi to the Rialto bridge',{to:'Rialto bridge',tile:'boat'}],['take me by gondola to San Marco',{to:'San Marco',tile:'gondola'}],['row me to San Polo',{to:'San Polo',tile:'gondola'}],['take me to the Rialto by boat',{to:'Rialto',tile:'boat'}],
 ['Bring us to Shibuya Station by taxi',{to:'Shibuya Station'}],['drive to Pont Neuf',{to:'Pont Neuf'}],['drive me to Le Marais',{to:'Le Marais'}],
 ['drive',{drive:true}],['Drive a car',{tile:'car',drive:true}],['ride the tram',{tile:'tram',drive:false}],['get in the taxi',{tile:'taxi',drive:false}],
 ['sail',{tile:'boat',drive:false}],['ride a bike',{tile:'bicycle',drive:true}],['take the bus',{tile:'bus',drive:false}],['sail in a gondola',{tile:'gondola',drive:false}],['get into a boat',{tile:'boat',drive:false}],
 ['fly',{craft:'gull'}],['fly like a bird',{craft:'gull'}],['fly a drone',{craft:'drone'}],['I want to fly a small plane',{craft:'plane'}],['take a balloon ride',{craft:'balloon'}],
 ['go to the edge of space',{craft:'stratos'}],['take me up in a glider',{craft:'glider'}],['get out',{out:true}],['stop the car',{out:true}],['land',{out:true}],
 ['a red car on the corner',null],['more traffic',null],['make it rain',null],['paint the bus green',null],['put a drone on the table',null],['a plane tree in the square',null],
 ['walk me to the Rialto bridge',{to:'Rialto bridge',foot:true}],['Show me the way to Piazza San Marco',{to:'Piazza San Marco',foot:true}],['walk',null],['show me the menu',null],
 ['how old is this tram',null],['go to Venice',null],['take a picture',null],['',null],[undefined,null]
])assert.deepEqual(wished(text),want,text)
console.log('ride-words: ok')
