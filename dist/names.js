// What people are called and how old they are: tables of names by country, sex and
// decade of birth, of family names, and the age pyramids. Nothing but text; lives.js
// reads it. Of each decade the most common names carry their share of all births, as
// the source has it, up to 24 names. The next 40 to 130 follow without a number and
// share what is left evenly, so that no common name is more common here than there.
//
// Measured, read from the tables on 24 December 2026:
//   us  Given names: Social Security Administration, national baby names, births of
//       1930 to 2008 and 2010 to 2017 (public domain), from the copies
//       hadley/data-baby-names and babynames for R (CC0). Family
//       names: Census Bureau, Frequently Occurring Surnames in the 2010 Census, the
//       top 1,000 (public domain).
//   uk  Given names of births of 1930 to 2009, and family names: how many citizens of
//   fr  the United Kingdom and of France bear them in Wikidata (CC0). Of several given
//       names the first one counts. Those are people of note and no census: among the
//       old there are more men than women, among the young many play football or act,
//       and the family names are those of all times. Rare ones are a handful of people.
//   it  Given names: residents by age and sex at the end of 2025, open data of Chivasso,
//       Orbassano, Magenta, Piacenza, Sassuolo, Bussolengo, Chiavari, Mentana, Pescara,
//       Taranto, Bitonto, Milazzo, Mascalucia and Budoni, the north, the middle and the
//       south weighted by their people. Family names: the same towns, Reggio Emilia
//       2016, Firenze 2013 and Lecce 2018, for each name without the town where it is
//       most at home (all CC BY 4.0). The bands are a year late: 1991 to 2000.
//   jp  Given names, how they are spoken, for 1930 to 2009, and family names: how many
//       people of Japan bear them in Wikidata (CC0). Those are people of note and no
//       census, and among the old there are more men than women. Japan has no open table.
//   age United Nations, World Population Prospects 2024, population by five years of
//       age and sex, medium variant for 2026 (CC BY 3.0 IGO).
// Assumed:
//   uk  All given names of the 2010s, from general knowledge, in an order that nobody
//   fr  has counted, so that all of them are equally common.
//   jp  How a given name is written, and all given names of the 2010s, from general
//       knowledge, in an order that nobody has counted.
// Whoever was born elsewhere is missing where a table counts births. A handful of words
// that would read as an insult or a sermon on a card are left out.

// The first year of each column.
export const decades=[1930,1940,1950,1960,1970,1980,1990,2000,2010]

// By country women and then men. First name after name with the births per 10,000 in
// each column, blank where it is not among the most common, then the others: "25" are
// those of the columns 2 to 5. In Japan the ways to write a name follow it.
export const given={
 us:[
  [`Barbara 269,288,177|Betty 272|Dorothy 190|Mary 519,434,319,185|Patricia 200,277,235|Shirley 208|Carol ,198|Linda ,338,290|Nancy ,169,146|Sandra ,177|Deborah ,,219|Debra ,,170|Donna ,,137|Karen ,,168,150|Susan ,,222,150|Kimberly ,,,140,139|Lisa ,,,266,138|Amy ,,,,165|Angela ,,,,137|Heather ,,,,125,104|Jennifer ,,,,356,241|Melissa ,,,,154,119|Michelle ,,,,151|Amanda ,,,,,200,96|Ashley ,,,,,189,153|Elizabeth ,,,,,108,88|Jessica ,,,,,254,153|Nicole ,,,,,114|Sarah ,,,,,148,114|Stephanie ,,,,,118|Brittany ,,,,,,96|Emily ,,,,,,121,114|Samantha ,,,,,,114|Taylor ,,,,,,87|Emma ,,,,,,,89,103|Hannah ,,,,,,,81|Madison ,,,,,,,98|Ava ,,,,,,,,82|Isabella ,,,,,,,,92|Olivia ,,,,,,,,95|Sophia ,,,,,,,,99`,`00 Anna|Annie|Dolores|Eleanor|Evelyn|Geraldine|Irene|Louise|Marjorie|Mildred|Norma|Ruby
01 Alice|Doris|Elaine|Frances|Helen|Lois|Marie|Phyllis
02 Beverly|Gloria|Jane|Jean|Joan|Joyce|Judith|Marilyn|Martha|Peggy|Rose|Ruth|Virginia|Wanda
03 Ann|Carol|Carolyn|Janet|Janice
04 Donna|Nancy
05 Sandra
06 Margaret
07 Catherine
08 Elizabeth
11 Carole|Joanne
12 Betty|Bonnie|Dorothy|Gail|Judy|Shirley
13 Connie|Diane
14 Brenda|Cheryl|Pamela|Sharon
15 Karen|Kathleen|Susan
16 Christine|Cynthia
17 Diana
22 Cathy|Jo|Kathryn|Vicki
23 Cindy|Debbie|Kathy|Lynn|Paula|Sheila|Sherry
24 Denise|Robin|Teresa|Theresa
25 Julie|Lisa
26 Laura
27 Rebecca
28 Katherine|Maria
33 Annette|Beth|Debra|Kim|Laurie|Renee|Suzanne|Terri
34 Barbara|Dawn|Deborah|Gina|Jill|Linda|Lori|Michele|Rhonda|Tammy|Tina|Tracy|Wendy
35 Patricia|Valerie
36 Kelly
37 Amy|Angela|Christina|Jacqueline|Jennifer|Leslie|Melissa|Michelle|Stephanie
38 Andrea
44 Christy|Heidi|Tanya|Tonya
45 April|Brandy|Carrie|Dana|Holly|Kristin|Misty|Stacey|Stacy|Tara
46 Alicia|Crystal|Erica|Jamie|Kristen|Monica|Shannon|Tiffany|Veronica
47 Amanda|Amber|Danielle|Erin|Jessica|Megan|Rachel|Sara
48 Anna|Emily|Mary|Melanie|Nicole|Sarah
55 Bethany|Brandi|Brittany|Candice|Kristina|Krystal|Latoya|Natasha
56 Brittney|Caitlin|Cassandra|Chelsea|Erika|Lindsay|Lindsey|Meghan|Whitney
57 Courtney|Jenna|Kathryn|Katie|Vanessa
58 Alexandra|Allison|Alyssa|Brooke|Hannah|Jasmine|Julia|Kayla|Kimberly|Lauren|Leah|Natalie|Samantha|Victoria
66 Angelica|Bianca|Cheyenne|Emma|Heather|Kaitlin|Kelsey|Miranda|Sabrina
67 Alexandria|Breanna|Briana|Gabrielle|Haley|Jordan|Kaitlyn|Katelyn|Marissa|Olivia|Shelby|Sierra
68 Abigail|Alexa|Alexis|Autumn|Bailey|Brianna|Caroline|Destiny|Grace|Hailey|Mackenzie|Madeline|Madison|Mariah|Molly|Morgan|Paige|Savannah|Sydney
77 Adriana|Angelina|Ava|Daniela|Gabriela|Gracie|Isabel|Isabella|Jada|Sophia
78 Aaliyah|Addison|Amelia|Ariana|Arianna|Ashley|Audrey|Avery|Brooklyn|Chloe|Claire|Ella|Evelyn|Gabriella|Isabelle|Jade|Jocelyn|Kaylee|Kennedy|Kylie|Lillian|Lily|Madelyn|Makayla|Maya|Mia|Mya|Nevaeh|Riley|Sofia|Sophie|Taylor|Zoe
88 Alice|Annabelle|Aria|Aubree|Aubrey|Aurora|Bella|Brielle|Camila|Charlotte|Clara|Cora|Delilah|Eleanor|Elena|Eliana|Ellie|Eva|Gianna|Hadley|Harper|Hazel|Jordyn|Khloe|Kinsley|Layla|Liliana|Lilly|London|Lucy|Luna|Lydia|Mila|Naomi|Natalia|Nora|Paisley|Payton|Penelope|Peyton|Piper|Quinn|Reagan|Ruby|Rylee|Sadie|Scarlett|Serenity|Skylar|Stella|Valentina|Violet|Vivian|Zoey`],
  [`Charles 279,241,177,127,95|David 151,277,374,373,260,200,123,86|Donald 262,165,134|George 177,140,89|James 504,527,413,349,259,186,119,78|John 450,470,390,363,234,168,117,78|Joseph 166,152,146,145,143,156,127,94|Richard 305,316,262,190,118|Robert 544,502,407,331,231,168,100|Thomas 169,230,223,166,109,92|William 384,369,290,215,165,129,106,92,81|Edward ,116,92|Gary ,141,162|Jerry ,112|Kenneth ,131,128,115|Larry ,167,121|Michael ,212,407,427,413,346,224,121,75|Paul ,121,123,124|Ronald ,186,133,93|Daniel ,,118,124,143,180,132,97|Dennis ,,101|Mark ,,183,223,113|Stephen ,,102|Steven ,,162,148,110|Timothy ,,95,142,106|Anthony ,,,104,102,110,105,92|Brian ,,,134,190,122|Christopher ,,,125,280,290,175,98|Gregory ,,,95|Jeffrey ,,,154,118|Kevin ,,,138,124,98|Scott ,,,137,113|Eric ,,,,124,106|Jason ,,,,273,154|Joshua ,,,,83,206,160,112|Matthew ,,,,163,239,171,108|Adam ,,,,,102|Andrew ,,,,,148,132,98|Brandon ,,,,,121,126,70|Jonathan ,,,,,120,96,70|Justin ,,,,,151,107|Nicholas ,,,,,116,134,88|Ryan ,,,,,145,117,84|Alexander ,,,,,,90,84,73|Austin ,,,,,,93|Jacob ,,,,,,146,132,86|Kyle ,,,,,,87|Tyler ,,,,,,128,81|Zachary ,,,,,,110|Ethan ,,,,,,,95,77|Liam ,,,,,,,,82|Mason ,,,,,,,,82|Noah ,,,,,,,,90`,`00 Clarence|Earl|Herbert|Leroy|Marvin|Melvin|Michael
01 Ernest|Francis|Fred|Harry|Leonard|Norman
02 Albert|Eugene|Harold|Howard|Jack|Louis|Ralph|Stanley
03 Arthur|Henry|Joe|Roy|Walter|Wayne|Willie
04 Billy|Bobby|Gerald|Lawrence|Roger
05 Carl|Frank|Gary|Jerry|Larry|Ronald
06 Raymond
07 Edward|Kenneth|Paul
08 Anthony|Daniel
12 Ronnie
13 Bruce|Dale
14 Danny|Jimmy|Johnny|Terry
15 Dennis|Douglas|Philip|Russell
16 Peter
17 Alan|Mark|Patrick|Stephen
18 Samuel|Steven|Timothy
22 Allen
23 Barry|Glenn|Martin|Mike|Randall|Ricky|Steve
24 Rodney
25 Craig|Randy
26 Gregory|Jeffrey|Keith|Phillip|Scott
27 Brian
28 Andrew|Christopher|Eric|Kevin
33 Chris|Dean|Jay|Jeff|Tim
34 Jon|Tony|Troy
35 Curtis|Donald|Jeffery|Todd
36 Bradley|George|Shawn
37 Sean
38 Bryan|Jason|Jonathan|Jose|Matthew|Vincent
44 Jamie|Marc
45 Brent|Chad|Derrick|Jacob
46 Brett|Corey|Cory|Derek|Dustin|Erik|Shane|Travis
47 Jeremy|Jesse|Joel|Kyle|Marcus|Victor
48 Aaron|Adam|Antonio|Benjamin|Brandon|Carlos|Juan|Justin|Nathan|Nicholas|Ryan
55 Alexander|Mario
56 Casey
57 Cody|Jared|Seth|Trevor
58 Adrian|Alex|Austin|Charles|Christian|Evan|Gabriel|Ian|Jeremiah|Jesus|Jordan|Lucas|Luis|Luke|Nathaniel|Richard|Tyler|Wesley|Zachary
66 Brendan|Dalton|Devon|Dillon|Ethan|Francisco|Mitchell|Ricardo|Taylor
67 Alejandro|Colin|Dakota|Devin|Garrett|Jake|Jorge|Mason|Miguel|Noah|Oscar|Spencer|Tanner
68 Angel|Blake|Caleb|Cameron|Chase|Cole|Colton|Connor|Dylan|Elijah|Hunter|Isaac|Isaiah|Jack|Logan|Thomas
77 Aidan|Alexis|Brady|Caden|Eduardo|Jaden|Kaden|Kaleb|Liam|Nicolas|Preston|Riley
78 Aiden|Ashton|Brayden|Bryce|Carson|Carter|Cooper|Diego|Dominic|Gavin|Hayden|Henry|Ivan|Jackson|Jayden|Josiah|Julian|Landon|Maxwell|Owen|Parker|Robert|Sebastian|Tristan|Wyatt|Xavier
88 Asher|Axel|Ayden|Bentley|Braxton|Brody|Bryson|Camden|Damian|David|Declan|Easton|Eli|Elias|Ezra|Giovanni|Grayson|Greyson|Hudson|Jace|James|Jaxon|Jaxson|John|Jonah|Joseph|Joshua|Kayden|Leo|Leonardo|Levi|Lincoln|Mateo|Max|Micah|Miles|Nolan|Oliver|Roman|Ryder|Santiago|Sawyer|Theodore`],
 ],
 uk:[
  [`Ann 252|Anne 257,,197|Barbara 186|Elizabeth 267,246,169,,,,96|Jane 171,185,265,193|Jean 200|Margaret 324,230|Mary 305,212|Patricia 195|Shirley 167|Susan ,264,244,134|Helen ,,169,167,163,107|Linda ,,148|Sarah ,,204,293,299,222,150|Alison ,,,167|Amanda ,,,126|Caroline ,,,143|Emma ,,,138,224,180,157,131|Lucy ,,,126,159,133,127,131|Claire ,,,,156,100|Kate ,,,,147,120|Lisa ,,,,124|Rachel ,,,,140,120,107|Amy ,,,,,129,134|Anna ,,,,,102,86|Charlotte ,,,,,100,160|Emily ,,,,,133,137,148|Gemma ,,,,,98|Hannah ,,,,,140,231,120|Jessica ,,,,,138,165|Katie ,,,,,109,114|Laura ,,,,,249,124|Rebecca ,,,,,140,137|Sophie ,,,,,133,200|Alice ,,,,,,96|Chloe ,,,,,,94|Georgia ,,,,,,94|Holly ,,,,,,99|Lauren ,,,,,,142|Megan ,,,,,,107|Olivia ,,,,,,94|Grace ,,,,,,,125`,`00 Audrey|Brenda|Carole|Doreen|Dorothy|Josephine|Joyce|Juliet|Marion|Norma|Rita
01 Eileen|Joan|Judy|June|Maureen|Pat|Sylvia
02 Pamela|Pauline|Penelope|Rosemary|Sheila|Valerie
03 Diana|Diane|Frances|Gillian|Jacqueline|Janet|Jill
04 Christine|Judith|Wendy
05 Angela|Sally|Susan
06 Catherine|Fiona|Heather|Jenny|Julia|Ruth
07 Alison|Caroline|Claire|Helen|Jennifer|Sarah
08 Anna
11 Anita|Shirley|Veronica
12 Hilary|Jean|Patricia|Sandra
13 Ann|Barbara|Carol|Lesley|Linda|Liz
14 Sue
15 Anne|Julie
17 Joanna|Kate|Victoria
23 Margaret
24 Deborah|Maria
25 Amanda|Clare|Kathryn
27 Alexandra|Karen|Katherine|Laura|Lisa|Louise|Mary|Rachel
28 Charlotte|Emma|Lucy
33 Carolyn|Debbie
34 Andrea|Katharine|Philippa|Sharon|Suzanne|Tracey
35 Jo|Joanne|Melanie|Vanessa
36 Georgina|Michelle|Nicola|Sara
37 Rebecca|Samantha
38 Alice|Elizabeth|Emily|Harriet|Sophie
44 Dawn|Lorna|Tina
45 Katy|Polly
46 Kelly|Natalie|Stephanie
47 Amy|Gemma|Jane|Katie|Kirsty|Lauren|Natasha|Zoe
48 Daisy|Eleanor|Hannah|Jessica|Olivia
55 Annabel|Ashley|Camilla|Leanne|Rachael|Stacey|Vicky
56 Danielle|Hayley|Louisa|Lydia|Melissa|Nicole
57 Alex|Beth|Francesca|Jade|Jodie|Naomi|Sophia
58 Chloe|Ella|Ellie|Georgia|Grace|Holly|Lily|Megan|Poppy|Rose
66 Alicia|Becky|Cara|Chelsea|Frances|Jemma|Lara|Leah|Robyn|Shannon|Yasmin
67 Abbie|Aimee|Bethan|Caitlin|Jenna
68 Abigail|Amber|Amelia|Eliza|Erin|Florence|Freya|Imogen|Isabella|Jasmine|Mia|Millie|Molly|Phoebe|Rosie|Ruby
77 Abby|Isabelle|Josie|Lucia|Niamh
78 Eva|Maisie|Maria|Matilda
88 Amelie|Annabelle|Ava|Bella|Darcey|Darcie|Elsie|Emilia|Esme|Evelyn|Evie|Gracie|Harper|Isla|Ivy|Layla|Lilly|Lola|Martha|Maryam|Maya|Nancy|Penelope|Scarlett|Sienna|Sofia|Summer|Thea|Violet|Willow|Zara`],
  [`Alan 190,205,166|Anthony 143,135,98|Brian 245,153|David 476,559,484,406,271,240,105,174|George 142,,,,,,155|Ian 144,148,169,193,117|James 162,146,179,219,347,373,244,180|John 1004,822,558,340,183,152,,145|Michael 385,386,249,192,176,187,125,130|Peter 420,418,354,205,110|Richard 181,279,270,247,226,143|Robert 173,203,187,166,131,119|William 157,134,116,96|Andrew ,133,199,263,199,159|Christopher ,188,174,110,99,114|Colin ,108|Mike ,102|Paul ,172,296,383,314,159|Roger ,140|Tony ,107|Charles ,,140,109|Chris ,,103,99,150,190|Jonathan ,,97,125,113,99|Mark ,,183,372,262,184|Martin ,,131,123|Nicholas ,,101,109|Philip ,,106|Simon ,,149,209,191|Stephen ,,194,144,102,95|Steve ,,159,164,137|Andy ,,,111,117|Gary ,,,136|Kevin ,,,96|Daniel ,,,,110,125,156|Jason ,,,,104|Lee ,,,,115|Matthew ,,,,146,154,155,115|Neil ,,,,109|Thomas ,,,,102,150,164|Adam ,,,,,141,131|Ben ,,,,,152,168,115|Jamie ,,,,,120,105|Luke ,,,,,98,127|Ryan ,,,,,107,148|Sam ,,,,,100,161|Scott ,,,,,95,95|Tom ,,,,,164,219|Alex ,,,,,,147|Harry ,,,,,,127|Jack ,,,,,,230,162|Joe ,,,,,,141|Jordan ,,,,,,160|Josh ,,,,,,147|Joshua ,,,,,,96|Liam ,,,,,,112|Oliver ,,,,,,156,168`,`00 Arthur|Donald|Harry|Jack|Kenneth|Ron|Ronald
01 Dennis|Norman
02 Bill|Bob|Bobby|Eric|Frank|Geoffrey|Jimmy|Ken|Ray|Roy
03 Derek|Gordon|Jim|Malcolm|Roger|Terry
04 Barry|Hugh|Jeremy|Keith|Robin
05 Colin|Dave|Graham|Mike|Timothy|Tony
06 Charles|Philip
07 Andrew|Christopher|Joe|Mark|Martin|Nicholas|Patrick|Paul|Tom
08 Edward|Henry|Thomas
12 Billy|Geoff
13 Clive|Mick|Trevor
14 Adrian|Julian|Nigel
15 Neil|Phil|Tim
16 Andy
17 Chris|Jonathan|Simon|Stephen|Steve|Stuart
18 George
22 Francis
24 Rupert
25 Brian
26 Gary|Kevin|Steven
27 Jon|Nick
28 Adam|Alex|Alexander|Daniel|Matthew
34 Ben|Duncan|Guy|Iain|Justin|Wayne
35 Carl
36 Danny|Darren|Dean|Gareth|Jason|Lee|Marcus|Rob|Shaun
37 Alan|Anthony|Craig|Dominic|Jamie|Matt|Scott|Sean
38 Oliver
44 Graeme
45 Christian|Gavin|Marc
47 Dan|Ross|Ryan|Sam
48 Benjamin|Harry|Jack|Joseph|Luke|Nathan|William
56 Ashley|Frederick|Greg|Jay|Rhys
57 Aaron|Callum|Ian|Jordan|Josh|Kyle|Liam|Peter|Will
58 Charlie|Jake|Joshua|Lewis|Max|Rory|Samuel|Toby
66 Billy|Bradley|Calum|Conor|Joel|John|Matty|Robbie
67 Cameron|Connor|Kieran|Louis|Owen|Reece|Richard|Robert|Tyler
68 Dylan|Elliot|Ethan|Jacob|Ollie
77 Finlay|Jeremy|Jim|Morgan
78 Alfie|Archie|Harrison|Sebastian
88 Albie|Arlo|Arthur|Blake|Bobby|Caleb|Carter|David|Elijah|Finley|Frankie|Freddie|Harley|Harvey|Hugo|Hunter|Isaac|Jackson|James|Jaxon|Jayden|Jenson|Jude|Leo|Logan|Louie|Luca|Lucas|Mohammed|Noah|Oscar|Reggie|Reuben|Riley|Roman|Ronnie|Teddy|Theo|Theodore|Tommy|Zachary`],
 ],
 fr:[
  [`Anne 174,163,178,285,203,102|Colette 178|Françoise 415,462,344,154|Jacqueline 365,217|Michèle 182,245|Monique 356,284,161|Nicole 297,293,147|Anne-Marie ,180|Annie ,196,176|Catherine ,297,374,369,112|Chantal ,184,187|Christiane ,171|Danielle ,188|Dominique ,130,248,97|Geneviève ,128|Marie ,161,157,113,121,223,206,124|Martine ,209,360,118|Brigitte ,,255,104|Christine ,,215,288|Isabelle ,,202,473,260|Patricia ,,119,119|Sylvie ,,254,378,122|Véronique ,,117,210|Agnès ,,,120|Claire ,,,98,107,140|Corinne ,,,154|Fabienne ,,,118|Florence ,,,196,124|Hélène ,,,102,106|Laurence ,,,186,127|Nathalie ,,,411,244|Pascale ,,,150|Sandrine ,,,111,241|Sophie ,,,211,239,127|Valérie ,,,298,160|Caroline ,,,,139,136|Christelle ,,,,166|Cécile ,,,,128|Céline ,,,,201,179|Delphine ,,,,171|Emmanuelle ,,,,103|Julie ,,,,94,223,144|Karine ,,,,183|Stéphanie ,,,,227|Séverine ,,,,136|Virginie ,,,,173,122|Audrey ,,,,,159|Aurélie ,,,,,204|Camille ,,,,,127,216,142|Charlotte ,,,,,99,139|Marion ,,,,,141,183|Pauline ,,,,,124,159|Sarah ,,,,,99,121|Élodie ,,,,,121|Émilie ,,,,,120|Anaïs ,,,,,,111|Chloé ,,,,,,114|Justine ,,,,,,97|Laura ,,,,,,178|Lucie ,,,,,,92|Léa ,,,,,,129|Manon ,,,,,,173,124|Marine ,,,,,,156|Mathilde ,,,,,,116|Jade ,,,,,,,167`,`00 France|Ginette|Maria|Micheline|Odette|Yvonne
01 Andrée|Arlette|Janine|Jeanne|Liliane|Madeleine|Marie-Claire|Renée|Simone|Suzanne|Thérèse|Yvette
02 Claude|Denise|Francine|Gisèle|Josette|Marie-Thérèse|Michelle|Éliane
03 Anne-Marie|Annick|Annie|Bernadette|Christiane|Claudine|Danielle|Danièle|Geneviève|Marie-Claude|Mireille|Odile|Évelyne
04 Brigitte|Chantal|Dominique|Martine|Élisabeth
05 Catherine|Christine|Florence
07 Claire|Hélène
08 Marie
12 Josiane|Marie-Françoise|Michele
13 Colette|Elisabeth|Evelyne|Jocelyne|Joëlle|Marie-Christine|Marie-France|Marie-Hélène|Maryse
14 Béatrice|Nadine|Patricia
15 Agnès|Laurence|Véronique
17 Isabelle|Sophie|Sylvie
22 Marie-José|Sylviane
23 Ghislaine|Jacqueline|Marie-Pierre|Michèle
24 Corinne|Fabienne|Frédérique|Muriel|Pascale
25 Nathalie|Sabine|Valérie
26 Carole|Cécile|Emmanuelle|Sandrine
27 Caroline
33 Agnes|Beatrice|Lydie|Marianne|Maryline|Monique|Murielle|Nicole|Régine|Viviane
34 Bénédicte|Marie-Laure|Nadia|Valerie|Veronique
35 Christelle|Karine|Magali|Sonia|Séverine
36 Aline|Anne-Sophie|Céline|Delphine|Laure|Sandra|Stéphanie|Virginie
37 Alexandra|Julie|Marion|Myriam
38 Sarah
44 Barbara|Françoise|Géraldine|Ingrid|Katia|Natacha|Rachel
45 Angélique|Anne-Laure|Carine|Laetitia|Marina|Nadège|Stephanie|Vanessa
46 Aude|Emilie|Estelle|Gaëlle|Laëtitia|Maud|Sabrina|Élodie
47 Amandine|Amélie|Audrey|Aurore|Aurélie|Marine|Mélanie|Émilie
48 Alice|Anna|Camille|Charlotte|Chloé|Elsa|Juliette|Laura|Lucie|Mathilde|Pauline
56 Adeline|Alexia|Cindy|Clémentine|Jennifer|Jessica|Ophélie
57 Coralie|Justine|Laurie|Lucile|Morgane
58 Anaïs|Clara|Clémence|Emma|Jeanne|Julia|Louise|Léa|Manon|Noémie|Élise
66 Esther|Johanna|Joséphine
67 Alizée|Anne|Carla|Coline|Elisa|Mélissa|Solène
68 Adèle|Agathe|Constance|Célia|Eva|Gabrielle|Inès|Jade|Lisa|Lola|Lou|Léna|Margaux|Margot|Nina|Océane|Romane|Zoé
77 Axelle|Chiara|Flavie|Ines|Kenza|Laurine|Lea|Maria|Oriane|Sara
78 Ambre|Lilou|Lina|Maëlle|Victoire
88 Alicia|Alix|Apolline|Aya|Capucine|Charlie|Emy|Giulia|Héloïse|Iris|Lana|Lise|Louna|Lya|Lyna|Léonie|Maëlys|Mia|Mila|Olivia|Romy|Rose|Roxane|Sofia|Valentine|Victoria|Yasmine|Éléna`],
  [`Alain 211,436,369,212|André 273,212|Bernard 265,381,306|Christian 130,271,313,163|Claude 386,264,144|Daniel 135,284,200|François 199,205,196,191,105|Georges 197|Guy 213,157|Gérard 211,321,199|Henri 204|Jacques 466,359,213|Jean 693,347,178|Jean-Claude 211,302,142|Jean-Pierre 236,365,206|Maurice 133|Michel 544,596,437,179|Paul 156,,,,,,105|Philippe 196,187,434,520,160|Pierre 536,340,250,188,108,176,154|René 171,117|Robert 175,115|Roger 142|Yves 159,153,137|Dominique ,109,206,144|Jean-Louis ,151|Jean-Marie ,123|Jean-Paul ,178|Patrick ,143,320,227|Didier ,,175,180|Gilles ,,141,151|Jean-Luc ,,146,127|Marc ,,136,148|Pascal ,,147,295|Serge ,,136|Thierry ,,146,340,107|Bruno ,,,200|Christophe ,,,300,296,99|Eric ,,,186|Frédéric ,,,208,257|Hervé ,,,129|Laurent ,,,308,280|Olivier ,,,262,314,114|Stéphane ,,,184,320|Vincent ,,,117,184,178,111|Éric ,,,180|Alexandre ,,,,125,149,157|Arnaud ,,,,132,96|Benoît ,,,,121,99|Cédric ,,,,108|David ,,,,292,132|Emmanuel ,,,,148|Fabrice ,,,,119|Franck ,,,,123|Guillaume ,,,,152,183,110|Julien ,,,,147,342,163|Jérôme ,,,,203|Nicolas ,,,,271,335,158|Sébastien ,,,,297,193|Xavier ,,,,101|Anthony ,,,,,112,95|Antoine ,,,,,102,132|Benjamin ,,,,,154,105|Damien ,,,,,100|Fabien ,,,,,96|Jonathan ,,,,,109|Jérémy ,,,,,98|Mathieu ,,,,,161,91|Maxime ,,,,,98,167|Romain ,,,,,185,146|Sylvain ,,,,,101|Thomas ,,,,,190,206,152|Clément ,,,,,,128|Florian ,,,,,,116|Hugo ,,,,,,93,178|Lucas ,,,,,,121,157|Quentin ,,,,,,130|Enzo ,,,,,,,131|Louis ,,,,,,,121|Mathis ,,,,,,,123|Théo ,,,,,,,134|Tom ,,,,,,,115`,`00 Alexandre|Edmond|Fernand|Gaston|Henry|Mohamed|Victor|Émile
01 Albert|Gabriel|Lucien|Max|Yvon
02 Joseph|Marcel|Raymond
03 Gilbert|Hubert|Jean-Jacques|Jean-Louis|Jean-Marie|Jean-Paul|Jean-Yves|Joël|Roland
04 Didier|Dominique|Francis|Jean-Luc|Jean-Marc|Jean-Michel|Patrice|Patrick|Richard|Serge
05 Bertrand|Bruno|Denis|Gilles|Hervé|Jean-François|Éric
06 Laurent|Olivier|Xavier
07 Marc|Étienne
08 Antoine|Charles|Louis
11 Gerard|José|Rémy
12 Jacky|Joel|Maurice|Roger
13 Georges|Henri
14 Luc
15 Eric|Pascal|Thierry
16 Frédéric
17 Emmanuel|Nicolas|Vincent
18 Paul
23 André|Guy|René|Robert
24 Jean-Christophe|Régis
25 Fabrice|Jean-Philippe|Lionel
26 Arnaud|Benoît|Christophe|Franck|Jérôme|Stéphane|Sylvain
27 David
33 Gérard|Hugues|Jean-Claude
34 Bernard|Claude|Daniel|Jacques|Jean-Pierre|Yves
36 Cyril|Cédric|Fabien|Jean-Baptiste|Ludovic|Sébastien|Yannick
37 Damien|Guillaume|Jean|Julien|Loïc|Rémi|Yann
38 Alexandre|Raphaël|Thomas
44 Christian|Cyrille|Frederic
45 Alain|Michaël|Michel|Renaud
46 Gaël|Grégory|Karim|Mickaël
47 Adrien|Anthony|Aurélien|Florent|Jonathan|Jérémy|Matthieu
48 Alexis|Benjamin|Clément|Mathieu|Maxime|Romain|Samuel|Simon|William
55 Brice|Johan|Rémy
56 Gaëtan|Geoffrey|Jérémie|Mehdi|Thibaut|Tristan|Yoann
57 Bastien|Florian|François|Jordan|Kevin|Kévin|Philippe|Thibault
58 Arthur|Baptiste|Gabriel|Hugo|Lucas|Martin|Mohamed|Quentin|Valentin|Victor
66 Bryan|Grégoire|Joris
67 Christopher|Corentin|Dorian|Dylan|Giánnis|Mathias|Maxence
68 Axel|Enzo|Jules|Léo|Mathis|Nathan|Noah|Robin|Théo|Tom
77 Christian|Erwan|Félix|Lilian|Mamadou|Mathys|Matteo|Melvin
78 Adam|Ethan|Kylian|Lenny|Maël|Noé|Pierre|Rayan|Sacha
88 Aaron|Amir|Augustin|Ayoub|Camille|Côme|Eden|Eliott|Esteban|Gabin|Gaspard|Ibrahim|Isaac|Ismaël|Joseph|Liam|Lorenzo|Léon|Malo|Marceau|Marius|Mathéo|Naël|Nolan|Oscar|Tiago|Timéo|Yanis|Élie|Évan`],
 ],
 jp:[
  [`Akiko 228,241,150|Hiroko 239,277,168|Kazuko和子 322,227,126|Keiko 312,248,304,251|Kyōko 208,,164|Masako 197,177,117|Michiko 353,206,168|Noriko 208,256,201|Reiko 239,,150|Sachiko 197,170|Yōko 405,298,285,239|Yoshiko ,277|Atsuko ,,168|Junko ,,154|Kumiko ,,131|Mariko ,,150|Mayumi ,,136|Tomoko ,,182,172|Yumiko ,,131|Yūko ,,285,200,177|Kaori ,,,163,193|Aya ,,,,,185`,`00 Ayako綾子/彩子|Chieko千恵子/智恵子|Hideko秀子|Shigeko茂子/重子|Teruko照子/輝子
01 Fusako房子|Kiyoko清子/喜代子
02 Eiko栄子/英子|Fumiko文子/富美子|Harumi春美/晴美|Hisako久子|Ikuko郁子/育子|Kayoko佳代子/加代子|Kimiko公子/君子|Machiko真知子|Mieko美枝子/三枝子|Mitsuko光子/美津子|Miyoko美代子|Setsuko節子|Sumiko澄子|Toshiko敏子/俊子
03 Emiko恵美子|Etsuko悦子|Midori緑/翠|Nobuko信子/伸子
04 Akemi明美/朱美|Atsuko敦子/篤子|Junko順子/純子|Kaoru薫|Takako貴子/孝子|Yasuko靖子/康子|Yoshiko良子/芳子
05 Aiko愛子|Hiromi裕美/弘美|Mariko真理子/麻里子|Mayumi真由美|Naoko直子/尚子|Tomoko智子/知子|Yukiko由紀子/雪子|Yūko裕子/優子
11 Chizuko千鶴子|Marie真理恵/麻里恵|Mikiko美紀子/幹子|Mineko峰子|Motoko素子/元子|Seiko聖子/誠子|Shizuko静子
12 Kazue和江/一恵
13 Naomi直美/尚美
14 Kumiko久美子|Makiko真紀子/牧子|Masami雅美/正美|Reiko玲子/礼子|Yumiko由美子/弓子|Yuriko百合子/由利子
15 Kyōko京子/恭子|Miyuki美幸/深雪|Ryōko涼子/良子
16 Miki美樹/美紀|Yuri百合/友里
22 Chiharu千春|Chikako千佳子/知佳子|Kei恵/圭|Kuniko邦子|Misako美佐子|Rieko理恵子|Ritsuko律子|Sakiko咲子/早紀子|Yoshie芳江/良江
23 Izumi泉|Kumi久美|Mari真理/麻里|Masumi真澄|Minako美奈子|Miyako都
24 Sachiko幸子/祥子
25 Chie千恵/智恵|Emi恵美/絵美|Eriko恵理子/絵里子|Rie理恵/里恵|Yukari由香里/紫|Yumi由美/裕美
26 Hitomi瞳/仁美|Kaori香織/香|Megumi恵
27 Maki真紀/真希
33 Michiko美智子/道子|Natsuko夏子/奈津子|Rika里香/理香|Shiho志保
34 Asako麻子/朝子|Hiroko弘子/浩子/博子|Masako正子/雅子
35 Akiko明子/昭子|Mami真美/麻実|Miho美穂/美保|Mika美香/美佳|Noriko典子/紀子|Sayuri小百合|Tomomi智美/知美
36 Chika千佳/知佳|Kanako加奈子/可奈子
37 Yuka由佳/由香
44 Ayako綾子/彩子|Madoka円|Yōko洋子/陽子
45 Chiaki千秋|Keiko恵子/敬子
46 Akane茜|Asuka明日香|Aya彩/綾|Mai舞/麻衣
47 Ai愛|Ayumi歩美|Nao奈央/菜緒|Risa理沙/里沙|Sayaka沙也加/清香|Yuki由紀/雪
55 Asami麻美|Eri絵里/恵理|Saori沙織
56 Erika絵里香/恵梨香|Erina恵里奈/絵里奈|Kana加奈/佳奈|Manami愛美/真奈美
57 Ayano綾乃/彩乃|Nana奈々|Natsumi夏美/菜摘
58 Airi愛理/愛莉|Chihiro千尋|Haruka遥/春香|Natsuki夏希/菜月|Saki咲希/早紀|Sakura桜/咲良|Yui結衣/唯
66 Arisa亜里沙|Azusa梓|Hikari光|Hikaru光|Kurumi胡桃|Maria真理亜/麻里亜|Marina真理奈/麻里奈|Reina玲奈/麗奈|Rena玲奈/怜奈|Rika里香/理香
67 Anna杏奈|Karen華蓮/可憐|Mayu真由/麻由|Minami美波/南|Momoko桃子|Rino莉乃/梨乃|Yūka優花/優香
68 Akari明里/朱里|Aoi葵|Kanon花音|Misaki美咲|Miyu美優/美結|Mizuki瑞希/瑞季|Nanami七海/奈々美|Riko莉子/理子|Rin凛/鈴|Rina里奈/莉奈|Rio莉央/理緒|Shiori栞/詩織
77 Ami亜美|Hinano日菜乃|Karin花梨|Kokona心菜|Miu美羽|Moka萌花|Momo桃|Nagisa渚|Rinka凛花/凛香|Ririka梨々花/莉々香|Runa瑠奈|Sumire菫
78 Hana花/華|Hina陽菜|Hinata日向/陽向|Honoka穂乃香|Kokoro心|Mei芽衣/芽依|Miku未来/美久|Momoka桃花/百花|Noa乃愛|Rei玲/麗|Sara沙羅/紗良|Yuna優奈/結奈|Yuzuki柚希/柚月
88 An杏|Ayaka彩香/綾香|Ema咲茉/絵麻|Himari陽葵|Ichika一花|Iroha彩葉|Kaede楓|Kaho夏帆/香穂|Koharu小春/心春|Mio美緒/澪|Mitsuki美月/光希|Ririko莉々子/凛々子|Sana紗奈/咲奈|Suzu鈴|Tsumugi紬|Uta詩|Yua結愛/優愛|Yuina結菜/唯奈`],
  [`Hiroshi博/浩/弘/宏 360,267,254,190|Takashi ,,165,,186|Daisuke ,,,,185,175|Yūsuke ,,,,,174|Ryō ,,,,,,207`,`00 Eiichi栄一/英一|Haruo春男/晴夫
01 Fumio文雄/文夫|Kunio邦夫/国男|Minoru実/稔|Mitsuo光男/満男|Takeo武夫/健夫
02 Akio昭夫/明夫|Akira明/昭/彰|Ichirō一郎|Kiyoshi清/潔|Noboru昇/登|Shigeo茂雄/重夫|Shigeru茂/繁|Susumu進|Tadashi正/忠|Tatsuo達夫/辰雄|Tetsuo哲夫/鉄男|Toshio敏夫/俊夫|Yasuo康夫/安雄|Yoshio義雄/良夫|Yukio幸雄/幸夫
03 Hideo英夫/秀雄|Kazuo和夫/一男|Masaaki正明/雅明|Takao孝夫/隆雄|Tsutomu勉/努
04 Hitoshi仁/均|Keiichi敬一/恵一|Kōichi浩一/幸一|Osamu修/治|Shin'ichi真一/伸一
05 Kenji健二/賢治|Kōji浩二/幸司|Masayuki正之/雅之|Takeshi武/健/剛|Yoshihiro義弘/良博|Yutaka豊/裕
06 Takashi隆/孝/崇
07 Masahiro正弘/雅裕
11 Isao勲/功|Katsuhiko勝彦/克彦|Masaru勝/優|Toshiaki敏明/俊明
12 Norio典夫/則夫
13 Kazuhiko和彦/一彦|Yoshiaki義明/良明
14 Masanori正則/雅典|Nobuyuki信之/伸幸|Yoshinori義則/良典
15 Makoto誠/真|Satoshi聡/智|Yasuhiro康弘/泰弘
17 Masato正人/雅人|Yūji雄二/裕司
22 Yōichi洋一/陽一
23 Masahiko正彦/雅彦|Toshiyuki敏之/俊之|Tōru徹/透
24 Hideki秀樹/英樹|Hiroyuki弘之/博之/裕之|Jun'ichi純一/淳一|Yasushi靖/康|Yoshiyuki義之/良幸
25 Akihiro明宏/昭弘|Atsushi淳/篤/敦|Jun淳/純/潤|Kazuhiro和弘/一博|Shinji真二/慎二
26 Hiroaki弘明/博明|Takayuki隆之/貴之
28 Naoki直樹/直輝
33 Hideaki英明/秀明|Katsumi勝美/克己|Katsuya勝也/克也|Tomoyuki智之/友之|Yasuhiko康彦/泰彦
34 Ken'ichi健一/賢一|Manabu学|Tarō太郎
35 Shin'ya真也/慎也|Tetsuya哲也/徹也|Tsuyoshi剛/毅|Yūichi雄一/裕一
36 Kazuya和也/一也|Takahiro隆弘/貴博|Tatsuya達也/竜也
37 Daisuke大輔/大介|Hiroki弘樹/裕樹
44 Kazuyuki和幸/一之|Ken健/賢|Masakazu正和/雅一|Ryūji隆二/竜二|Satoru悟/覚|Toshihiro敏弘/俊博
45 Kei圭/慧|Ryō亮/涼/遼|Shingo真吾/慎吾
46 Kentarō健太郎/謙太郎|Kōhei康平/浩平|Masaki正樹/雅樹|Takuya拓也/卓也|Tomohiro智弘/友博
47 Keisuke圭介/啓介|Shunsuke俊介/駿介|Yūsuke雄介/祐介
55 Junpei純平/淳平|Kyōhei恭平/京平|Takanori孝則/隆典
56 Daichi大地|Kōsuke康介/浩介|Naoto直人/尚人|Shōhei翔平/昌平|Tomoya智也/友也|Yōsuke洋介/陽介
57 Kenta健太/賢太|Ryōsuke亮介/涼介|Shōgo翔吾/省吾|Shōta翔太|Yūya裕也/雄也
58 Daiki大輝/大樹|Hayato隼人/勇人|Kazuki和樹/一輝|Keita圭太/啓太|Ryōta亮太/涼太|Tsubasa翼|Yūki祐樹/勇気
66 Kōdai広大/航大|Masaya雅也/正也|Naoya直也/直哉|Tomoki智樹/友樹|Toshiki俊樹/敏樹|Wataru渉/航|Yoshiki義樹/芳樹
67 Hayate颯|Kazuma一真/和馬|Kōsei康生/光星|Seiya誠也/聖也
68 Kaito海斗/快斗|Kento健人/健斗|Kōki光輝/航希|Ren蓮|Riku陸|Shun俊/駿|Shō翔|Shūto修斗/柊斗|Taiga大河/大雅|Yūma悠真/優真|Yūto悠斗/優斗
77 Atsuki篤樹/敦樹|Hibiki響|Kanta寛太/貫太|Kōtarō幸太郎/光太郎|Reo怜央/玲央|Rikuto陸斗/陸人|Ryōma龍馬/竜馬|Ryūto龍斗/琉斗|Sena星那|Shion詩音/志音|Sōichirō宗一郎/総一郎|Taiki大貴/泰輝|Taisei大成/大晴|Taiyō太陽|Yū優/悠
78 Asahi朝陽/旭|Haruki春樹/陽樹|Hinata陽向/日向|Hiroto大翔/寛人|Kōta康太/航太|Ryūsei流星/龍生|Shōma翔真/翔馬|Sora空/蒼空|Sōta颯太/蒼太|Yamato大和|Yūsei悠生/優成
88 Akito秋人/明人|Aoi碧/葵|Arata新|Eita瑛太/英太|Gaku岳/学|Haruto陽翔/晴人|Issei一成/一生|Itsuki樹|Jin仁/迅|Kanata奏太|Kei圭/慧|Minato湊|Rei玲/怜|Rintarō凛太郎/倫太郎|Ritsu律|Ryō亮/涼/遼|Ryūnosuke龍之介/竜之介|Sōma蒼真/颯真|Takumi匠/拓海|Tatsuki達樹/龍樹`],
 ],
 it:[
  [`Angela 213,212,183,171|Anna 490,422,396,291,176,,121,131,129|Anna Maria 199,241,214|Giuseppina 214,156,140|Lucia 180,163,167,123|Maria 1164,984,826,587,347,271,198,166,138|Rosa 213,209,157,118|Giovanna ,180,138,120|Rita ,157,119|Antonella ,,128,163|Carmela ,,128|Daniela ,,134,196,203|Francesca ,,119,127,262,295,289,214,119|Paola ,,145,233,134|Patrizia ,,202,203|Silvana ,,116|Alessandra ,,,124,163,,,88|Barbara ,,,133,156|Cristina ,,,116|Elena ,,,143,150,,,100,104|Laura ,,,141,153|Monica ,,,151,141|Roberta ,,,143|Stefania ,,,147,168|Silvia ,,,,160,,121|Simona ,,,,178|Chiara ,,,,,160,258,228,149|Federica ,,,,,176,225,120|Sara ,,,,,184,286,316,170|Valentina ,,,,,320,160,101|Alessia ,,,,,,231,238,118|Giorgia ,,,,,,162,222,167|Giulia ,,,,,,328,419,301|Ilaria ,,,,,,133|Martina ,,,,,,263,325,162|Alice ,,,,,,,169,174|Arianna ,,,,,,,100,101|Aurora ,,,,,,,179,267|Beatrice ,,,,,,,111,166|Camilla ,,,,,,,87|Elisa ,,,,,,,134|Gaia ,,,,,,,131,139|Giada ,,,,,,,118|Nicole ,,,,,,,92,122|Rebecca ,,,,,,,95,111|Sofia ,,,,,,,286,352|Emma ,,,,,,,,176|Ginevra ,,,,,,,,158|Greta ,,,,,,,,144|Ludovica ,,,,,,,,104|Noemi ,,,,,,,,103|Vittoria ,,,,,,,,115`,`00 Elvira|Giulia|Ida|Iolanda|Vittoria
01 Assunta|Bruna|Emilia|Francesca|Lidia|Luigia
02 Liliana|Maria Luisa|Maria Pia
03 Adriana|Antonietta|Carla|Filomena|Franca|Giuliana|Giuseppa|Graziella|Luciana|Margherita|Maria Teresa|Marisa|Vincenza
04 Annamaria|Antonia|Gabriella|Isabella|Luisa|Rita|Rosanna|Rosaria|Silvana
05 Carmela|Concetta|Grazia|Teresa
06 Elena|Giovanna
07 Paola
08 Caterina|Laura
11 Adele|Clara|Maddalena|Maria Rosa
12 Annunziata|Ivana|Mirella
13 Cosima|Domenica|Maria Grazia
14 Loredana
17 Daniela
18 Elisabetta
22 Anna Rita|Fiorella|Marilena|Rosalba
23 Maria Cristina|Ornella|Rossana|Sandra|Simonetta
24 Cinzia|Donatella|Nadia|Nicoletta|Raffaella|Tiziana
25 Marina
27 Emanuela|Roberta|Stefania
28 Alessandra|Claudia|Cristina|Silvia
33 Anna Maria
34 Chiara
35 Giulia|Giuseppina|Rossella
36 Annalisa
37 Manuela|Sabrina|Simona|Sonia
38 Federica|Michela|Valeria
44 Katia|Mihaela|Natalia|Patrizia|Romina|Sara|Viviana
45 Alessia|Giorgia
46 Antonella|Arianna|Debora|Rosa
47 Erika|Marianna|Veronica
48 Angela|Eleonora|Elisa|Ilaria|Lucia|Serena|Valentina
55 Anna|Barbara|Luana|Martina|Pamela|Ramona
56 Alice|Ana|Jessica|Monica
57 Fabiana|Vanessa
58 Diana|Giada|Irene|Marta
66 Aurora|Beatrice|Deborah|Erica|Gaia|Miriana|Nicole|Rebecca|Sharon|Sofia
67 Greta|Lucrezia|Ludovica|Marika|Noemi
68 Angelica|Benedetta|Camilla|Carlotta|Cecilia|Denise|Gloria|Letizia|Margherita|Miriam
77 Emma|Ginevra|Jennifer|Lisa|Maddalena|Vittoria
78 Agnese|Anastasia|Anita|Asia|Azzurra|Bianca|Carolina|Flavia|Isabella|Lavinia|Linda|Matilde|Melissa|Michelle|Rachele|Sarah|Sophia|Stella|Viola|Virginia
88 Adele|Ambra|Amelia|Celeste|Chloe|Clara|Clarissa|Cloe|Diletta|Emily|Eva|Gioia|Iris|Isabel|Jasmine|Lara|Maya|Mia|Nina|Olivia|Penelope|Sveva|Victoria|Zoe`],
  [`Angelo 174,199,196,125|Antonio 443,428,378,298,217,192,152,113,116|Bruno 163,122|Carlo 176,153,128|Francesco 355,398,340,314,320,334,384,402,347|Franco 213,195,149|Giorgio 160,125|Giovanni 426,372,324,252,165,127,119,116|Giuseppe 559,544,512,385,302,253,181,125,110|Luigi 360,295,201,144|Mario 264,251,171,117|Pietro 196,173,124|Salvatore 170,183,163,137,106|Vincenzo 153,204,205,146,121|Vittorio 141|Domenico ,161,141,119|Luciano ,130|Michele ,129,132,145,135,123,115|Nicola ,112,126,118,120|Paolo ,125,169,244,157|Roberto ,154,250,307,151|Sergio ,141,118|Claudio ,,205,130|Marco ,,155,310,322,343,253,180,138|Massimo ,,162,243,159|Maurizio ,,199,166|Mauro ,,121,111|Stefano ,,127,224,187,183,129|Alessandro ,,,179,300,290,300,381,273|Andrea ,,,197,350,352,373,333,274|Fabio ,,,158,207,141|Fabrizio ,,,119,98|Daniele ,,,,166,182,127,113|Davide ,,,,149,166,220,218,155|Gianluca ,,,,142|Luca ,,,,215,228,289,216,128|Massimiliano ,,,,131|Matteo ,,,,100,183,269,291,220|Simone ,,,,106,173,257,219,118|Alessio ,,,,,128,154,165,114|Emanuele ,,,,,,93,,104|Federico ,,,,,,153,175,140|Gabriele ,,,,,,111,220,238|Lorenzo ,,,,,,201,308,268|Mattia ,,,,,,151,234,253|Riccardo ,,,,,,128,205,197|Christian ,,,,,,,113,123|Cristian ,,,,,,,107|Filippo ,,,,,,,110|Leonardo ,,,,,,,142,322|Samuele ,,,,,,,133,123|Tommaso ,,,,,,,127,178|Diego ,,,,,,,,146|Edoardo ,,,,,,,,160|Nicolò ,,,,,,,,117`,`00 Augusto|Benito|Romano|Sante
01 Fernando|Gino
02 Alessandro|Andrea|Cesare|Enzo|Ettore|Renato
03 Aldo|Alfredo|Donato|Guido
04 Adriano|Carmine|Giancarlo|Gianfranco|Gianni|Luciano|Piero|Sergio
05 Gabriele|Lorenzo|Marcello
06 Antonino|Umberto
07 Pasquale
08 Alberto|Claudio|Cosimo|Domenico|Enrico|Filippo|Gaetano|Giulio|Michele|Nicola|Paolo|Raffaele|Roberto|Stefano|Vito
11 Eugenio|Felice|Marco
12 Fausto|Renzo|Silvano
13 Emilio|Rocco|Sandro
14 Carmelo|Giuliano
15 Maurizio|Riccardo
16 Mauro
17 Emanuele
18 Giacomo|Massimo|Vittorio
22 Armando|Egidio|Graziano|Tiziano|Walter
23 Bruno|Pierluigi|Valter
24 Cataldo|Rosario
26 Leonardo
27 Danilo|Fabrizio
28 Daniele|Dario|Fabio|Giorgio
33 Antonello|Corrado|Davide|Gian Luca|Ivano|Luca|Matteo
34 Franco
35 Federico
36 Massimiliano|Tommaso
38 Carlo|Gianluca|Mohamed|Pietro
44 Alessio|Cristiano|Emiliano|Omar
45 Marius
46 Christian
47 Diego
48 Ahmed|Angelo|Cristian|Daniel|Ivan|Luigi|Mario|Mirko|Valerio
55 Mattia
56 Ionut
57 Andrei|Nicolò
58 Damiano|Jacopo|Manuel|Michael|Muhammad|Salvatore|Vincenzo
66 Ali|Mohammad|Samuele
67 Alexandru|Edoardo|Tiziano
68 Alex|Denis|Elia|Gianmarco|Kevin|Nicholas|Nicolas|Thomas
77 Dennis|Robert|Sebastiano
78 Adam|Cristiano|David|Flavio|Francesco Pio|Gabriel|Gioele|Loris|Niccolò|Samuel|Youssef
88 Amir|Bryan|Cesare|Enea|Ettore|Giovanni|Liam|Nathan|Noah|Omar|Rayan|Ryan|Santiago|Sebastian`],
 ],
}

// Family names, in the same way: the first with their share per 10,000 people.
export const family={
 us:[`Smith 82.8|Johnson 65.5|Williams 55.1|Brown 48.7|Jones 48.3|Garcia 39.5|Miller 39.4|Davis 37.8|Rodriguez 37.1|Martinez 35.9|Hernandez 35.4|Lopez 29.6|Gonzalez 28.5|Wilson 27.2|Anderson 26.6`,`Thomas|Taylor|Moore|Jackson|Martin|Lee|Perez|Thompson|White|Harris|Sanchez|Clark|Ramirez|Lewis|Robinson|Walker|Young|Allen|King|Wright|Scott|Torres|Nguyen|Hill|Flores|Green|Adams|Nelson|Baker|Hall|Rivera|Campbell|Mitchell|Carter|Roberts|Gomez|Phillips|Evans|Turner|Diaz|Parker|Cruz|Edwards|Collins|Reyes|Stewart|Morris|Morales|Murphy|Cook|Rogers|Gutierrez|Ortiz|Morgan|Cooper|Peterson|Bailey|Reed|Kelly|Howard|Ramos|Kim|Cox|Ward|Richardson|Watson|Brooks|Chavez|Wood|James|Bennett|Gray|Mendoza|Ruiz|Hughes|Alvarez|Castillo|Sanders|Patel|Myers|Long|Ross|Foster|Jimenez|Powell|Jenkins|Perry|Russell|Sullivan|Bell|Coleman|Butler|Henderson|Barnes|Gonzales|Fisher|Vasquez|Simmons|Romero|Jordan|Patterson|Alexander|Hamilton|Graham|Reynolds|Griffin|Wallace|Moreno|West|Cole|Hayes|Bryant|Herrera|Gibson|Ellis|Tran|Medina|Aguilar|Stevens|Murray|Ford|Castro|Marshall|Owens|Harrison|Fernandez|McDonald|Woods|Washington|Kennedy|Wells|Vargas|Henry|Chen|Freeman|Webb|Tucker|Guzman|Burns|Crawford|Olson|Simpson|Porter|Hunter|Gordon|Mendez|Silva|Shaw|Snyder|Mason|Dixon|Munoz|Hunt|Hicks|Holmes|Palmer|Wagner|Black|Robertson|Boyd|Rose|Stone|Salazar|Fox|Warren|Mills|Meyer|Rice|Schmidt|Garza|Daniels|Ferguson|Nichols|Stephens|Soto|Weaver|Ryan|Gardner|Payne|Grant|Dunn|Kelley|Spencer|Hawkins|Arnold|Pierce|Vazquez|Hansen|Peters|Santos|Hart|Bradley|Knight|Elliott|Cunningham|Duncan|Armstrong|Hudson|Carroll|Lane|Riley|Andrews|Alvarado|Ray|Delgado|Berry|Perkins|Hoffman|Johnston|Matthews|Pena|Richards|Contreras|Willis|Carpenter|Lawrence|Sandoval|Guerrero|George|Chapman|Rios|Estrada|Ortega|Watkins|Greene|Nunez|Wheeler|Valdez|Harper|Burke|Larson|Santiago|Maldonado|Morrison|Franklin|Carlson|Austin|Dominguez|Carr|Lawson|Jacobs|O'Brien|Lynch|Singh|Vega|Montgomery|Oliver|Jensen|Harvey|Williamson|Gilbert|Dean|Sims|Espinoza|Howell|Li|Wong|Reid|Hanson|Le|McCoy|Garrett|Burton|Fuller|Wang|Weber|Welch|Rojas|Lucas|Marquez|Fields|Park|Yang|Little|Banks|Padilla|Day|Walsh|Bowman|Schultz|Luna|Fowler|Mejia|Davidson|Acosta|Brewer|May|Holland|Juarez|Newman|Pearson|Curtis|Cortez|Douglas|Schneider|Joseph|Barrett|Navarro|Figueroa|Keller|Avila|Wade|Molina|Stanley|Hopkins|Campos|Barnett|Bates|Chambers|Caldwell|Beck|Lambert|Miranda|Byrd|Craig|Ayala|Lowe|Frazier|Powers|Neal|Leonard|Gregory|Carrillo|Sutton|Fleming|Rhodes|Shelton|Schwartz|Norris|Jennings|Watts|Duran|Walters|Cohen|McDaniel|Moran|Parks|Steele|Vaughn|Becker|Holt|Deleon|Barker|Terry|Hale|Leon|Hail|Benson|Haynes|Horton|Miles|Lyons|Pham|Graves|Bush|Thornton|Wolfe|Warner|Cabrera|McKinney`],
 uk:[`Smith 149.1|Jones 129.6|Williams 97|Brown 79.3|Davies 78.7|Taylor 71.5|Wilson 67.4|Evans 57.4|Thomas 54|Walker 48.6|Roberts 48.4|Scott 45|Johnson 42.3|Campbell 42|Robinson 41.9|Wright 41.8|Lewis 41.1|Thompson 39.7|White 38.4|Wood 37.9|Clarke 35.6|Edwards 35.6|Hughes 35.5|Anderson 34.8`,`Harris|Green|Hall|Martin|Jackson|Young|Clark|Morgan|Moore|Watson|Hill|Murray|King|Turner|Stewart|Cooper|James|Morris|Miller|Bell|Ward|Baker|Allen|Bennett|Mitchell|Russell|Harrison|Hamilton|Adams|Phillips|Robertson|Parker|Graham|Richardson|Shaw|Davis|Gray|Collins|Griffiths|Howard|Kelly|Marshall|Simpson|Palmer|Cox|Lloyd|Butler|Foster|Grant|Bailey|Reid|Ross|Carter|Cook|Richards|Gibson|Henderson|Thomson|Fraser|Gordon|Powell|Hunt|Harvey|Mason|Wilkinson|Barnes|Ellis|Kennedy|Armstrong|Jenkins|Fletcher|Alexander|Chapman|Rogers|Holmes|Mills|Pearson|Owen|Webb|Hunter|Johnston|Spencer|Dixon|Murphy|Fisher|Matthews|Ford|Knight|Lee|Black|Rose|Fox|Douglas|Barker|Burns|Ferguson|Kerr|Wallace|Morrison|Stevenson|Carr|Cameron|Lawrence|Williamson|Atkinson|Elliott|West|Cole|Dawson|Duncan|Bruce|McDonald|Reynolds|Lowe|Stevens|Booth|Burton|Davidson|Oliver|Andrews|Hart|Crawford|Nicholson|Day|Wells|MacDonald|Perry|Lawson|Watts|Brooks|Hudson|Craig|Newman|Page|Walsh|Lindsay|Nelson|Porter|Berry|Bradley|Payne|Sinclair|Curtis|Dean|Freeman|Reed|Cooke|Webster|Gardner|Boyle|Francis|Gill|Gregory|Harper|Rees|Stansfield|Holland|Mann|Burgess|Herbert|Rowe|Woods|Parsons|Dunn|George|Hopkins|O'Brien|Stone|McLean|Cunningham|Hayes|Warren|Barrett|Dickinson|O'Neill|Riley|Sharp|Fleming|Forbes|Morton|Ball|Fowler|Bates|Browne|Greenwood|Paterson|Saunders|Sutton|Gibbs|Harding|Cross|Ryan|Briggs|Cohen|Lane|Mackenzie|May|Newton|Wheeler|Baxter|Blake|Coleman|Holt|Austin|Pearce|Barton|Bird|Lamb|Middleton|Banks|Lucas|Marsh|Barber|Hammond|Higgins|Jordan|Arnold|Chambers|Christie|Hawkins|Lambert|Potter|Robson|Willis|Barlow|Boyd|Gilbert|Hutchinson|Stephens|Stuart|Yates|McKenzie|Buxton|Hardy|Todd|Watkins|Buckley|Ritchie|Shepherd|Kay|Steele|Sutherland|Hope|Law|Miles|Patterson|Pratt|Quinn|Sanders|Stephenson|Vaughan|Bond|Burke|Gallagher|Hodgson|Macdonald|Paul|Barnett|Goodwin|Nicholls|Lynch|Parry|Rhodes|Townsend|Henry|Howell|Millar|Noble|Warner|Benson|Brooke|Clayton|Maxwell|Stanley|Johnstone|Little|Norman|Osborne|Archer|Blair|Heath|MacLeod|O'Connor|Doyle|Jennings|French|McCarthy|Peters|Ramsay|Ashton|Cochrane|Bowen|Milne|Fuller|Griffin|Hutton|Mackay|Sullivan|Sykes|Whitehead|Buchanan|Dobson|Glover|Hicks|Norris|Walton|Woodward|Baldwin|Birch|Holden|Steel|Walters|Balfour|Moss|Slater|Beaumont|Charles|Preston|Seymour|Tucker|Bentley|Spence|Burrows|Gardiner|John|McKay|Poole|Rutherford|Barry|McIntyre|McKenna|Thornton|Adam|Bartlett|Long|Abbott|Bradshaw|Byrne|Coates|Jacobs|Fry|Knowles|Reeves|Sharpe|Blackburn|Corbett|Hewitt|Horton|Montgomery|Simmons|Aitken|Dickson|Dyer|Field|Kemp|Leigh|Logan|Lyons|Norton|Skinner`],
 fr:[`Martin 71.1|Bernard 45.9|Durand 39|Petit 38.8|Dubois 36.4|Bertrand 32.4|Moreau 32|Robert 30.6|Thomas 30.2|Michel 29.5|Richard 29.1|Roux 28.7|Morel 27.2|Fournier 26.8|Simon 26.3|Bonnet 25.5|Laurent 25.2|Blanc 24.2|Leroy 23.7`,`Lefebvre|Girard|Lambert|David|Dupont|Rousseau|Garnier|Roussel|Vidal|Fontaine|Duval|Boyer|Vincent|Masson|Gauthier|Mathieu|Aubert|Mercier|Perrin|Faure|Fabre|Legrand|Giraud|Joly|Gautier|Guérin|Henry|Chevalier|Dumas|André|Clément|Gaillard|Fleury|Meyer|Barbier|Lévy|François|Dumont|Berger|Meunier|Rey|Lemoine|Dufour|Lefèvre|Nicolas|Brun|Picard|Lacroix|Bourgeois|Marchand|Adam|Brunet|Gérard|Arnaud|Blanchard|Leclerc|Roy|Boucher|Morin|Robin|Deschamps|Dupuy|Roche|Carré|Denis|Lemaire|Renard|Cohen|Schneider|Guillaume|Langlois|Rivière|Rolland|Charpentier|Germain|Caron|Colin|Muller|Olivier|Bouvier|Schmitt|Bailly|Klein|Lucas|Philippe|Renaud|Jacob|Marty|Lamy|Leroux|Aubry|Coste|Roger|Maillard|Lecomte|Martinez|Hubert|Noël|Bertin|Dupuis|Marie|Prévost|Bousquet|Perrot|Gros|Pons|Bloch|Carpentier|Humbert|Laporte|Baron|Lebrun|Royer|Cousin|Lagarde|Besson|Guyot|Bazin|Guichard|Marchal|Imbert|Louis|Pelletier|Michaud|Paris|Chauvin|Millet|Benoit|Cordier|Maury|Weber|Gilbert|Jourdan|Leblanc|Pascal|Pierre|Reynaud|Courtois|Chevallier|Boulanger|Jacquet|Albert|Sabatier|Leclercq|Perrier|Huet|Moulin|Collin|Guillot|Lacombe|Blanchet|Dreyfus|Verdier|García|Le Roux|Thibault|Ferrand|Julien|Perret|Barré|Charles|Breton|Jean|Allard|Bouchet|Clerc|Daniel|Lenoir|Pichon|Poulain|Raymond|Berthier|Delmas|Lombard|Mallet|Parent|Brunel|Gillet|Bouchard|Collet|Joubert|Martinet|Poisson|Monnier|Berthelot|Alexandre|Devaux|Didier|Lejeune|Andrieu|Favre|Lafon|Vallet|Delaunay|Dupré|Paul|Fauré|Hervé|Lacoste|Maréchal|Poirier|Rousset|Thierry|Vial|Guyon|Le Gall|Renault|Bigot|Buisson|Camus|Lopez|Pagès|Pasquier|Raynaud|Vaillant|Vallée|Benoist|Guillon|Ménard|Rossi|Étienne|Gaudin|Jullien|Le Roy|Carlier|Godard|Abadie|Bérard|Léger|Mayer|Besnard|Blondel|Delorme|Grenier|Martel|Normand|Laborde|Wagner|Constant|Delage|Legendre|Lévêque|Baudry|Benoît|Fischer|Garcia|Geoffroy|Guilbert|Couturier|Guillou|Hébert|Prat|Salmon|Voisin|Kahn|Keller|Merle|Müller|Pujol|Sauvage|Antoine|Combes|Delaporte|Duclos|Lagrange|Laval|Merlin|Monod|Ricard|Bourdon|Champion|Georges|Jacques|Lafont|Levy|Maurice|Regnault|Rémy|Bouvet|Cartier|Cornu|Coulon|Fouquet|Fourcade|Lefort|Mignot|Ollivier|Hardy|Mangin|Marion|Parmentier|Prieur|Serre|Chauvet|Marquet|Poncet|Walter|Weill|Besse|Bénard|Delattre|Duprat|Lemaître|Marin|Mendy|Tournier|Bruneau|Ferrier|Froment|Hamon|Maurel|Perez|Tessier|Vasseur|Chabert|Duhamel|Fernandez|Gibert|Grégoire|Leduc|Petitjean|Sicard|Castel|Forestier|Guillet|Le Goff|Sanchez|Tardieu|Villard|Villeneuve|Basset|Chapuis|Deshayes|Dubreuil|Lang|Pottier|Roques|Bataille|Becker|Bernier|Gervais|Husson|Jacquot|Labbé|Picot|Seguin|Tavernier|Traoré|Carrère|Dauphin|Guibert|Lasserre|Leconte|Lefranc|Lemonnier|Rigaud|Schwartz|Wolff|Berthet|Cahen|Colas|Guillemot|Jouve|Pérez|Blin|Bourdin|Chambon|Charrier|Ferry|Gosselin|Morvan|Mouton|Riou|Toussaint|Valentin|Baudouin|Bodin|Calvet|Chéron|Delahaye|Gallet|Lesage|Soulier|Valette|Achard|Barthélemy|Bauer|Bouquet|Delacroix|Diallo|Dumoulin|Loiseau|Maurin|Puech|Rodriguez|Avril|Boudet|Cros|Duchesne|Galland`],
 jp:[`Tanaka田中 152.1|Satō佐藤 139.7|Takahashi高橋 131.7|Suzuki鈴木 118.2|Kobayashi小林 110.9|Nakamura中村 110.8|Itō伊藤 107.2|Katō加藤 95.4|Yamamoto山本 90.2|Yoshida吉田 86.3|Watanabe渡辺 75|Inoue井上 63.6|Yamada山田 63|Sasaki佐々木 52.9|Kimura木村 48.6|Matsumoto松本 48.4|Hayashi林 46.3|Mori森 46.2`,`Okada岡田|Yamaguchi山口|Shimizu清水|Murakami村上|Fujii藤井|Ishikawa石川|Ikeda池田|Endō遠藤|Abe阿部|Hasegawa長谷川|Maeda前田|Miura三浦|Fujita藤田|Ono小野|Ishii石井|Nakano中野|Okamoto岡本|Hashimoto橋本|Nakayama中山|Ogawa小川|Gotō後藤|Aoki青木|Nakagawa中川|Yamashita山下|Mizuno水野|Kondō近藤|Nakajima中島|Saitō斎藤|Morita森田|Maruyama丸山|Yokoyama横山|Takeuchi竹内|Murata村田|Matsuda松田|Nishimura西村|Ishida石田|Uchida内田|Ōno大野|Sugiyama杉山|Ōta太田|Yamazaki山崎|Kaneko金子|Fukuda福田|Hoshino星野|Harada原田|Wada和田|Sakamoto坂本|Andō安藤|Tamura田村|Honda本田|Ueda上田|Fujiwara藤原|Yoshikawa吉川|Ōkubo大久保|Noguchi野口|Ueno上野|Hirano平野|Sakai酒井|Ōtsuka大塚|Sano佐野|Ōnishi大西|Imai今井|Makino牧野|Miyazaki宮崎|Iida飯田|Naitō内藤|Saitō斉藤|Sugimoto杉本|Ōshima大島|Nomura野村|Takeda武田|Matsui松井|Nagai永井|Yano矢野|Miyake三宅|Kōno河野|Chiba千葉|Miyamoto宮本|Yasuda安田|Nakanishi中西|Kinoshita木下|Shiraishi白石|Hattori服部|Fujimoto藤本|Ichikawa市川|Akiyama秋山|Arai新井|Kuroda黒田|Taniguchi谷口|Takada高田|Sakurai桜井|Hara原|Kikuchi菊池|Hori堀|Kitamura北村|Igarashi五十嵐|Matsuoka松岡|Matsuo松尾|Kubo久保|Tsuji辻|Honda本多|Okazaki岡崎|Minami南|Ishihara石原|Tachibana橘|Nakata中田|Hirata平田|Koike小池|Okamura岡村|Iwasaki岩崎|Higuchi樋口|Ogura小倉|Yoshimura吉村|Okuda奥田|Kawai河合|Nishida西田|Saeki佐伯|Furukawa古川|Miki三木|Mizutani水谷|Saitō齋藤|Fukushima福島|Kawasaki川崎|Araki荒木|Matsushita松下|Masuda増田|Shibata柴田|Kataoka片岡|Iwata岩田|Amano天野|Ōhashi大橋|Tsuchiya土屋|Asano浅野|Nishi西|Koizumi小泉|Matsuura松浦|Mochizuki望月|Matsunaga松永|Inaba稲葉|Yokota横田|Kikuchi菊地|Okumura奥村|Takano高野|Yamauchi山内|Kitagawa北川|Ōyama大山|Kawaguchi川口|Kawamura川村|Taguchi田口|Uehara上原|Nakahara中原|Hayakawa早川|Takagi高木|Hosokawa細川|Kawakami川上|Yoshino吉野|Okabe岡部|Sugawara菅原|Nakai中井|Kumagai熊谷|Hamada浜田|Shinohara篠原|Kawamura河村|Nagata永田|Kawashima川島|Tachibana立花|Koga古賀|Yamanaka山中|Imamura今村|Inagaki稲垣|Takayama高山|Matsumura松村|Nitta新田|Oda小田|Iwai岩井|Fujimura藤村|Mutō武藤|Morimoto森本|Sakuma佐久間|Aoyama青山|Kojima小島|Oka岡|Narita成田|Katayama片山|Machida町田|Ishibashi石橋|Sakurai櫻井|Adachi足立|Hamada濱田|Matsubara松原`],
 it:[`Rossi 26.7|Russo 24.5`,`Ferrari|Esposito|De Luca|Barbieri|Greco|Bianchi|Bruno|Romano|Leone|Rizzo|Ricci|Marino|Costa|Giordano|Santoro|Fontana|Conte|Rinaldi|Gentile|Grassi|Ferri|Longo|Martini|Parisi|Conti|Gallo|Vitale|Valentini|Basile|Hu|Morelli|Mancini|Martinelli|Bianco|Grasso|Moretti|Coppola|Lombardi|Caputo|Lombardo|Caruso|Fiore|D'Amico|Ferrara|Perrone|Pellegrino|Mele|Amato|De Santis|Palumbo|Orlando|Chen|Gatti|Calabrese|Martino|Mazza|Marini|Rizzi|Mariani|D'Angelo|Carbone|Ferretti|Serra|Testa|Bassi|Benedetti|Montanari|Palmieri|Villani|Napoli|Valenti|Galli|Maggio|Wang|Tosi|De Rosa|Barone|Sala|Messina|Ruggiero|Costantino|Franchini|Silvestri|Marchetti|Catalano|Bellini|Calò|Baroni|Marchi|Leoni|Di Stefano|Villa|Giuliani|Bernardi|Pagano|Maggi|Giorgi|D'Elia|Mazzoni|Zhou|Elia|Spina|Ali|Castelli|Marinelli|Castellano|Monaco|Milani|Oliva|Orlandi|Giovannini|Franco|Toscano|Tarantino|Ruggeri|Cirillo|Natale|La Rosa|Viola|Zhang|Leonardi|De Marco|D'Alessandro|Sorrentino|Monti|Spinelli|Battaglia|Marchese|Bevilacqua|Hoxha|Pastore|D'Agostino|De Simone|Valente|Papa|Olivieri|Giannini|Cipriani|Mosca|Costantini|Farina|Capone|Vinci|Gasparini|Ranieri|Schiavone|Brunetti|Grimaldi|Wu|Maffei|Albanese|Ahmed|Saracino|Leo|Marconi|Fanelli|Garofalo|Simone|Cavallo|Rubino|Pace|Salerno|Falcone|Manfredi|De Angelis|Aiello|Nicolini|Pellegrini|Poggi|Fantini|Miccoli|Pavone|Stella|Ricciardi|Mancuso|Colella|D'Ambrosio|Pinto|D'Amato|Corsi|Rossetti|Pagani|Motta|Arena|Ferraro|Volpe|Lupo|Guerra|Ferrante|Simonetti|Biondi|Di Pietro|Morrone|Durante|Romeo|Raimondi|D'Andrea|Bucci|Lin|Ruggieri|Pepe|Di Bella|Guarnieri|Nardi|Sacco|Lanza|Ferro|Colombo|Palma|Bruni|Pozzi|Torre|Angelini|Vecchi|Pesce|Macrì|Forte|Di Marco|Gatto|Cavallaro|Riccardi|Spagnolo|Molinari|Manca|Puglisi|Clemente|Grillo|Pugliese|Pisano|Bonanno|Borrelli|Fedele|Piazza|Napolitano|Piras|Sanna|Massari|Marra|Berardi|Costanzo|Casella|Bernardini|Ventura|Fortunato|Fornari|Palermo|Colucci|Giuliano|Marrone|Lorusso|Caracciolo|Martucci|Spada|Fusco|Carlucci|Grossi|Battista|Tommasi|Guida|D'Onofrio|Ye|Albano|Mazzei|Palazzo|Di Giovanni|Mantovani|Quaranta|Khan|Miceli|Serafini|Zito|Venturini|Campanella|Mauro|Guglielmi|Neri|Florio|Guarino|Gueye|Cardone|Guidotti|Lentini|Santangelo|Massa|Cassano|De Pasquale|Mazzeo|Alfano|Piccoli|Liu|Savino|Zheng|Danese|Potenza|Bertoni|Bosco|Martelli|Cataldo|Di Lorenzo|Del Vecchio|Galasso|Nigro|Lazzaro|Siciliano|Antonini|Muca|Di Carlo|Liguori|Tedeschi|Manna|Gargiulo|Valentino|Lamberti|Randazzo|Speranza|Di Benedetto|Milano|Valerio|Berti|Antonelli|Barba|Carboni|Bianchini|Di Gregorio|Corradi|Pasini|Ippolito|Meloni|Muhammad|Pisani|Bove|Izzo|Vacca|Gagliardi|Cortese|Croce|Trotta|Basso|Vitiello|Scognamiglio|Di Martino|Gabriele|Carella|Campana|Sabatino|Reale|Lo Presti|Colonna|Bongiovanni|Matera|Fazio|Giusti|De Leo|Monteleone|Altamura|Cosentino|Somma|Lazzari|Grilli|De Felice|Maiorano|Sottile|Grieco|Sergi|Giglio|Fabiano|Rosa|Cozzolino|De Francesco|Amoroso|Abate|Campo|Re|Trovato|Genovese|Novelli|Patti|Ciccone|Montagna|Lopez|Gravina|Del Giudice|Moro|Yang|Fiori|Catania|Petrone|Buono|Granata|De Vito|Margiotta|Di Maria|Daniele|Casale|Di Giorgio|Castagna|Savoia|Campagna|Cela|Lepore|Rotondo|Tortora|Girardi|Giardina|Piacentini|Di Maio|Diallo|Lucci|Aloisio|Terranova|Altieri|Coletta|Festa|Maselli|Quattrocchi|Iorio|Mazzola|Masiello|Di Paola|Balzano|Spano|La Torre|Pecoraro|Salvo|Bonfiglio|Padovani|Raimondo|Patanè|Salvatori|Paradiso|Iannone|Santamaria|Barbera|Vaccaro|Antonacci|Grosso|Miah|Di Gennaro|Salvati|Paparella`],
}

// Of 10,000 people between 5 and 89 so many are 5 to 9, 10 to 14 ... 85 to 89 years old,
// women and then men. '' is the whole world, for a country that has no table here.
export const pyramid={
 us:[[289,311,336,348,336,346,359,345,326,302,314,325,318,274,217,141,80],[303,329,356,370,360,371,383,366,342,314,320,322,302,245,184,111,54]],
 uk:[[288,318,320,308,326,349,350,355,330,335,363,342,302,264,244,172,104],[303,334,335,323,344,362,349,348,323,331,333,312,277,231,214,134,74]],
 fr:[[273,303,325,332,314,294,320,327,334,345,349,350,335,316,297,187,132],[286,318,341,348,325,294,309,311,326,337,329,322,298,266,239,137,81]],
 jp:[[190,218,238,260,261,255,269,305,349,421,382,332,316,337,414,300,232],[199,231,251,273,271,265,279,312,355,427,389,336,310,312,349,223,141]],
 it:[[192,222,250,268,263,273,294,310,356,417,434,423,364,318,299,225,176],[203,235,265,284,290,291,302,314,357,412,419,401,335,280,250,168,111]],
 '':[[425,438,423,400,385,379,387,357,319,303,287,256,204,173,123,73,43],[449,466,451,425,408,401,405,368,325,303,280,242,183,146,96,52,26]],
}
