// ── 👨‍👩‍👧 Joshage "All about us": questions about the people playing ──
//
// One question per line, under its category:
//   "The question with {name} and a ____|fib;fib;fib;fib"
//
//   {name} is swapped for the player in the hot seat. Write it so it never needs
//   he/she/they (use the name again, or "'s"), and so ANYONE could answer it:
//   an 11-year-old and a grandma.
//   The voice says "they/their" instead of the name, so stick to words that work
//   with both ("{name} would…", "{name}'s…", "{name} is/has/was…").
//   Fibs — for "🎲 Lie for me" and padding.
//
// After changing anything here, run  node scripts/joshage-voice.mjs  so the 🎙️
// voice clips get recorded.

const ABOUT = {
  fave: { label: '⭐ Favourites', lines: [
    "{name}'s favourite smell is ____.|petrol;freshly cut grass;burnt toast;new trainers",
    "{name}'s favourite dinosaur is the ____.|T. rex;Stegosaurus;Diplodocus;Velociraptor",
    "{name}'s favourite film is ____.|Shrek;Paddington 2;Home Alone;Toy Story",
    "{name}'s favourite song to sing in the car is ____.|Bohemian Rhapsody;Let It Go;Mr Brightside;Baby Shark",
    "{name}'s favourite subject at school is/was ____.|PE;art;maths;lunch",
    "{name}'s favourite word is ____.|bumfuzzle;wobble;splendid;pickle",
    "{name}'s favourite game to play is ____.|Monopoly;Uno;hide and seek;Minecraft",
    "{name}'s perfect Sunday is spent ____.|in pyjamas all day;at the beach;playing video games;eating a roast dinner",
    "{name}'s most treasured thing is ____.|an old teddy;a signed football;a phone;a lucky sock",
    "{name}'s favourite cartoon character of all time is ____.|Scooby-Doo;SpongeBob;Bugs Bunny;Danger Mouse",
    "{name}'s favourite sound is ____.|rain on a tent;a can being opened;a cat purring;the ice cream van",
    "{name}'s favourite month of the year is ____.|December;July;October;May",
    "{name}'s favourite thing to wear is ____.|a massive hoodie;odd socks;a football shirt;pyjamas",
    "{name}'s favourite TV programme is ____.|Taskmaster;Bake Off;Doctor Who;Match of the Day",
    "{name}'s favourite bird is the ____.|puffin;pigeon;robin;owl",
    "{name}'s favourite shop to wander round is ____.|B&Q;Lidl's middle aisle;a sweet shop;a garden centre",
    "{name}'s favourite book ever is ____.|The Gruffalo;The Hobbit;a joke book;the Guinness World Records",
    "{name}'s favourite villain is ____.|Darth Vader;Cruella de Vil;the Grinch;Feathers McGraw",
    "{name}'s favourite sport to watch is ____.|darts;snooker;curling;football",
    "{name}'s favourite room in the house is ____.|the kitchen;the bathroom;the shed;bed",
    "{name}'s favourite emoji is ____.|the poo;the crying laughing face;the skull;the dancing lady",
    "{name}'s favourite day of the week is ____.|Friday;bin day;Saturday;Tuesday",
    "{name}'s favourite number is ____.|7;42;13;100",
    "{name}'s favourite thing about winter is ____.|big coats;hot chocolate;snow days;going to bed early",
    "{name}'s favourite sea creature is the ____.|octopus;seahorse;crab;blobfish",
    "{name}'s favourite joke is about ____.|a chicken;a cheese;a penguin;a man walking into a bar",
  ] },
  food: { label: '🍔 Food & drink', lines: [
    'The weirdest thing {name} has ever eaten is ____.|a raw onion;a dog biscuit;a cold fish finger sandwich;a jelly baby dipped in ketchup',
    "{name}'s favourite crisp flavour is ____.|prawn cocktail;pickled onion;ready salted;Marmite",
    "{name}'s favourite pizza topping is ____.|pineapple;anchovies;extra cheese;sweetcorn",
    "{name}'s favourite sandwich filling is ____.|cheese and pickle;jam;crisps;tuna and sweetcorn",
    'The food {name} absolutely hates is ____.|mushrooms;olives;Brussels sprouts;rice pudding',
    "{name}'s favourite sweets are ____.|Haribo;wine gums;fizzy cola bottles;Maltesers",
    '{name} could happily eat ____ every day for a year.|chips;pasta;cereal;pizza',
    "{name}'s weirdest food combo is ____.|chips in ice cream;jam on cheese;crisps in a sandwich;Nutella on toast with salt",
    "{name}'s last meal on Earth would be ____.|a full English;beans on toast;a massive curry;fish and chips",
    "{name}'s order at the chippy is ____.|battered sausage;just scraps;cod and mushy peas;a chip butty",
    "{name}'s signature dish is ____.|burnt toast;spaghetti bolognese;a fried egg;pancakes",
    "The one thing {name} would never share is ____.|chips;chocolate;the last Yorkshire pudding;a drink",
    "{name}'s favourite breakfast is ____.|Coco Pops;a bacon sandwich;cold pizza;nothing at all",
    "The food {name} pretends to like is ____.|salad;Grandma's trifle;sushi;olives",
    "{name}'s favourite sauce is ____.|ketchup;brown sauce;gravy;garlic mayo",
    "The vegetable {name} would ban forever is ____.|cauliflower;sprouts;beetroot;peas",
    "{name}'s favourite pudding is ____.|sticky toffee pudding;trifle;apple crumble;a Viennetta",
    "The best bit of a roast dinner for {name} is ____.|the roast potatoes;the gravy;the crackling;when it's over",
    "The strangest thing in {name}'s kitchen is ____.|a jar from 1998;an avocado slicer;a single chopstick;squid ink",
    "{name}'s favourite drink is ____.|tea;Vimto;hot chocolate;tap water",
    "The biscuit {name} would grab first from the tin is the ____.|chocolate digestive;custard cream;pink wafer;shortbread",
    "{name}'s secret midnight snack is ____.|cheese from the packet;dry cereal;cold sausages;a spoonful of peanut butter",
    "The most of one thing {name} has ever eaten in one go is ____.|nine pancakes;a whole cheesecake;fourteen fish fingers;a family bag of crisps",
    "{name}'s topping of choice on toast is ____.|Marmite;peanut butter;beans;jam",
    "If {name} opened a restaurant, it would only serve ____.|cheese;soup;things on sticks;breakfast",
  ] },
  oops: { label: '🙈 Embarrassing', lines: [
    "{name}'s worst ever injury came from ____.|a trampoline;a door;a Lego brick;a bike",
    'The worst present {name} ever got was ____.|a single sock;a book about tax;a used candle;a photo of the person who gave it',
    "{name}'s go-to dance move is ____.|the robot;the floss;the worm;the chicken dance",
    "The most embarrassing thing in {name}'s bedroom is ____.|a cuddly rabbit;a mouldy cup;a boy band poster;a pile of pants",
    "The last thing {name} broke was ____.|a mug;the remote;a window;a promise",
    "{name}'s worst haircut ever looked like ____.|a mushroom;a startled hedgehog;a toilet brush;a Lego man",
    "The silliest place {name} has ever fallen asleep is ____.|on the toilet;in a cinema;on a bus;at the dinner table",
    "The silliest thing {name} has ever cried about is ____.|a dropped ice cream;an advert;a dead wasp;losing at Uno",
    "The most trouble {name} ever got into was for ____.|drawing on a wall;fibbing;a water fight;eating someone's birthday cake",
    "{name} once accidentally called a teacher ____.|Mum;Grandad;babe;by the dog's name",
    "The worst thing {name} has ever stepped in is ____.|dog poo;wet cement;a trifle;a slug, barefoot",
    "{name}'s most embarrassing nickname is ____.|Stinky;Noodle;Captain Pants;Wobbles",
    "The song {name} is embarrassed to love is ____.|Barbie Girl;Baby Shark;Agadoo;Dancing Queen",
    "The thing {name} always forgets is ____.|keys;people's names;the bins;to flush",
    "{name} would be mortified if everyone saw ____.|that search history;a certain school photo;the sock drawer;a diary",
    "The worst thing {name} has ever cooked was ____.|black fish fingers;a raw cake;soup with a plaster in it;exploding eggs",
    "The most lost {name} has ever been was in ____.|IKEA;a corn maze;a car park;Birmingham",
    "{name}'s worst ever fancy dress costume was ____.|a bin bag;a banana;half a horse;a sad pumpkin",
    "The lie {name} tells most often is ____.|I'm nearly there;I've brushed my teeth;I love it, thank you;five more minutes",
    "The worst thing {name} has ever dropped down the toilet is ____.|a phone;a toothbrush;a toy car;somebody's watch",
    "The most embarrassing thing {name} has done in public is ____.|waved at a stranger;walked into a glass door;sung out loud with headphones on;fallen off a chair",
    "{name}'s worst swimming pool moment involved ____.|losing some trunks;a belly flop;a floating plaster;a verruca sock",
    "The text {name} sent to the wrong person was about ____.|toilet roll;a secret crush;the boss;what's for tea",
    "{name}'s most ridiculous purchase ever was ____.|a banana costume;a singing fish;an exercise bike;a hat for the cat",
  ] },
  weird: { label: '🤪 Secretly weird', lines: [
    "{name}'s secret talent is ____.|juggling oranges;burping the alphabet;talking backwards;wiggling both ears",
    '{name} is secretly scared of ____.|ducks;buttons;the dark;cotton wool',
    '{name} has a weird habit of ____.|humming while eating;counting stairs;talking to plants;sniffing books',
    "{name}'s strangest ever dream was about ____.|flying sheep;teeth falling out;a talking toaster;being chased by a giant egg",
    "{name}'s most useless skill is ____.|whistling with fingers;touching nose with tongue;spinning a pen;naming every Pokémon",
    "{name}'s hidden collection is ____.|rubber ducks;fridge magnets;keyrings;stones",
    "The oldest thing {name} owns is ____.|a coin;a teddy;a jumper;a tin of beans",
    "When nobody's watching, {name} likes to ____.|sing into a hairbrush;eat with both hands;talk to the pets;dance in the kitchen",
    "The strangest thing {name} has ever found is ____.|a false tooth;a message in a bottle;one roller skate;a live crab",
    "{name}'s party trick is ____.|a rubbish card trick;balancing a spoon on a nose;an impression of a goat;the splits",
    "The thing under {name}'s bed right now is ____.|a suitcase;three odd socks;a plate;nothing but dust",
    "{name}'s lucky charm is ____.|a pebble;a pair of pants;a keyring;a four-leaf clover",
    "{name} does a really good impression of ____.|a pigeon;the King;a satnav;Gollum",
    "The weirdest thing {name} believed as a child was ____.|the moon was following the car;cows made chocolate milk;teachers lived at school;apple pips grow inside you",
    "The thing {name} spends far too long doing is ____.|choosing what to watch;sitting on the toilet;looking for things;scrolling",
    "{name}'s irrational enemy is ____.|a goose;the printer;next door's cat;one particular traffic light",
    "The first thing {name} does every morning is ____.|check the phone;groan;stroke the cat;look out of the window",
    "The strangest thing in {name}'s pockets or bag is ____.|a conker;an old receipt;half a biscuit;a tiny screwdriver",
    "{name} can't fall asleep without ____.|a fan on;one foot out of the covers;socks;a podcast",
    "The random fact {name} loves telling people is about ____.|octopuses;the Romans;toilets;how long worms are",
    "{name} is oddly brilliant at ____.|parallel parking;peeling oranges in one go;guessing the time;opening jars",
    "The noise {name} makes when standing up sounds like ____.|a creaky door;a walrus;a deflating balloon;nothing, total silence",
    "If {name} talks in the night, it's usually about ____.|work;dragons;sandwiches;football",
    "The smell that {name} secretly likes is ____.|wet dog;felt tips;swimming pools;old books",
  ] },
  whatif: { label: '🦸 What if…?', lines: [
    'If {name} could have any animal as a pet, it would be a ____.|giraffe;sloth;penguin;tiny horse',
    'If {name} were a biscuit, the biscuit would be a ____.|custard cream;soggy digestive;pink wafer;Jammie Dodger',
    "{name}'s superhero name would be ____.|Captain Snooze;The Crumb;Doctor Sock;Biscuit Man",
    'In a fire, {name} would save ____ first.|the telly;a teddy;the biscuit tin;a games console',
    "If {name} ruled the world, the first new law would be ____.|no school on Mondays;free sweets for everyone;bedtime is banned;everyone must wear hats",
    'For one day, {name} would swap lives with ____.|the King;a dolphin;a famous footballer;the family cat',
    "If {name} could have a superpower, it would be ____.|invisibility;flying;super speed;talking to animals",
    'If {name} were an ice cream flavour, it would be ____.|mint choc chip;rum and raisin;plain vanilla;bubblegum',
    'The made-up place {name} would most like to live is ____.|Hogwarts;Narnia;Willy Wonka\'s factory;Bikini Bottom',
    "If {name} won a million pounds, the first thing to buy would be ____.|a castle;a helicopter;a lifetime of crisps;a llama farm",
    "If {name} had a time machine, the first stop would be ____.|the dinosaurs;ancient Egypt;last Tuesday;the year 3000",
    "On a desert island, the one thing {name} would take is ____.|a pillow;a guitar;suncream;a tin opener",
    "In a zombie attack, {name}'s weapon would be ____.|a frying pan;a cricket bat;a wet towel;a hoover",
    "If {name} were an animal, it would be a ____.|badger;goldfish;meerkat;grumpy camel",
    "If {name} could be invisible for a day, the plan would be to ____.|rob a sweet shop;scare people;sneak into a football match;have a nap in peace",
    "If {name} got a tattoo tomorrow, it would be of ____.|a dolphin;a sausage roll;somebody's name;a tiny anchor",
    "If {name} had a boat, it would be called ____.|Boaty McBoatface;Soggy Bottom;The Titanic 2;Sinky",
    "If {name} could have dinner with anyone ever, it would be ____.|Einstein;Elvis;David Attenborough;Henry the Eighth",
    "If {name} were a piece of furniture, it would be a ____.|beanbag;wobbly stool;bunk bed;haunted wardrobe",
    "If aliens landed, {name} would offer them ____.|a cup of tea;the dog;a packet of crisps;somebody else",
    "If {name} had a statue, the statue would be holding ____.|a remote control;a sandwich;a sword;a mug",
    "If {name} started a band, the band would be called ____.|The Soggy Socks;Loud Dads;Cheese Riot;Three Wet Pigeons",
    "The film of {name}'s life would star ____.|Tom Hanks;Olivia Colman;The Rock;a potato in a wig",
    "The film of {name}'s life would be called ____.|Late Again;Snack to the Future;The Big Nap;Where Are My Keys?",
    "If {name} could only wear one colour forever, it would be ____.|black;orange;purple;navy blue",
    "If {name} had a robot, its main job would be ____.|homework;making tea;washing up;tickling people",
    "If {name} were a ghost, the haunting would happen at ____.|a chip shop;Buckingham Palace;school;the neighbours' house",
    "If {name} could delete one thing from the world, it would be ____.|wasps;Mondays;traffic;itchy labels",
  ] },
  past: { label: '👶 Back in the day', lines: [
    "{name}'s first ever word was ____.|biscuit;no;cat;uh-oh",
    'The best thing {name} has ever won is ____.|a goldfish;a cuddly toy;a spelling bee;a raffle hamper',
    "{name}'s best ever school trip was to ____.|a farm;the Science Museum;a castle;a chocolate factory",
    'The most famous person {name} has ever met is ____.|a Blue Peter presenter;a footballer;a weather forecaster;Father Christmas',
    "{name}'s favourite toy when little was ____.|a wooden train;a stuffed rabbit;a plastic sword;a cardboard box",
    "As a small child, {name} wanted to grow up to be ____.|a bin lorry driver;a ballerina;a dinosaur;a spy",
    "{name}'s first pet was ____.|a hamster called Dave;a goldfish;a stick insect;a snail in a jar",
    "The naughtiest thing {name} did as a child was ____.|flooding the bathroom;cutting a sibling's hair;hiding the car keys;biting the dentist",
    "{name}'s earliest memory is of ____.|falling off a slide;a birthday cake;a scary clown;being sick in a car",
    "The best birthday {name} ever had was at ____.|a bowling alley;home in the garden;a swimming pool;Alton Towers",
    "{name}'s first ever best friend was called ____.|Oliver;Sophie;Gary;Mr Wiggles",
    "The teacher {name} will never forget was known for ____.|throwing chalk;terrible breath;amazing stories;shouting",
    "The first film {name} saw at the cinema was ____.|The Lion King;Finding Nemo;E.T.;Frozen",
    "{name}'s worst subject at school is/was ____.|French;maths;PE;handwriting",
    "In the school play, {name} was ____.|a sheep;third shepherd;a tree;the back end of a donkey",
    "The first thing {name} ever saved up for was ____.|a bike;a Game Boy;a skateboard;a massive Lego set",
    "{name}'s childhood hero was ____.|a Power Ranger;Grandad;David Beckham;Postman Pat",
    "The food {name} hated as a child but likes now is ____.|mushrooms;curry;tomatoes;blue cheese",
    "The longest {name} has ever stayed awake was because of ____.|a sleepover;New Year's Eve;a video game;toothache",
    "The game {name} played most in the playground is/was ____.|British Bulldog;tag;football;marbles",
    "The bravest thing {name} has ever done is ____.|jumping off a high board;holding a tarantula;telling the truth;eating a chilli",
    "The proudest moment of {name}'s life so far was ____.|learning to ride a bike;winning a race;passing a test;finishing a giant pizza",
    "The best den {name} ever built was made of ____.|sofa cushions;branches;cardboard boxes;bed sheets",
    "The worst smell from {name}'s childhood is ____.|school dinners;Grandad's car;the hamster cage;boiled cabbage",
  ] },
  moan: { label: '😤 Moans & groans', lines: [
    "{name}'s pet hate is ____.|loud chewing;wet socks;slow walkers;people who say 'literally'",
    'The most annoying noise to {name} is ____.|nails on a blackboard;a car alarm;someone slurping;a ticking clock',
    "The chore {name} would pay to never do again is ____.|the washing up;hoovering;changing the bed;emptying the bins",
    "The most annoying thing about {name}'s family is ____.|the snoring;the singing;nobody listens;the queue for the bathroom",
    "The song {name} never wants to hear again is ____.|Baby Shark;Last Christmas;the Crazy Frog;Agadoo",
    "The film everyone loves but {name} can't stand is ____.|Titanic;Star Wars;Frozen;Cats",
    "The sport {name} finds most boring is ____.|golf;cricket;Formula 1;snooker",
    "The most overrated food according to {name} is ____.|avocado;sushi;lobster;pizza",
    "The word {name} can't stand is ____.|moist;yummy;hubby;slacks",
    "The quickest way to annoy {name} is ____.|nicking chips;being late;poking;humming",
    "The worst job in the world for {name} would be ____.|dentist;toilet cleaner;clown;teacher",
    "The fashion {name} would ban is ____.|Crocs;skinny jeans;socks with sandals;tiny sunglasses",
    "The insect {name} would happily get rid of is the ____.|wasp;mosquito;daddy long-legs;earwig",
    "The thing {name} always argues about is ____.|board game rules;the thermostat;whose turn it is;directions",
    "The worst place to be stuck, for {name}, would be ____.|a lift;a traffic jam;a shoe shop;an opera",
    "The worst weather for {name} is ____.|drizzle;boiling hot;wind;fog",
    "The thing that gives {name} the ick is ____.|hair in a plughole;toenail clippings;baby talk;wet bread",
    "The rule {name} thinks is the most stupid is ____.|no elbows on the table;shoes off in the house;school uniform;bedtime",
    "The celebrity {name} finds most annoying is ____.|Simon Cowell;Piers Morgan;Peppa Pig;Mr Blobby",
    "The gadget that drives {name} mad is ____.|the printer;the smoke alarm;self-service tills;the telly remote",
    "The thing {name} always loses is ____.|one sock;the car keys;glasses;patience",
    "The Christmas thing {name} would cancel is ____.|sprouts;paper hats;carol singers;charades",
  ] },
  dream: { label: '🚀 Dreams & plans', lines: [
    "{name}'s dream job is ____.|astronaut;chocolate taster;zookeeper;professional napper",
    '{name} would win a gold medal in ____.|napping;eating crisps;losing the TV remote;arguing',
    "The one thing {name} wants to do before turning 100 is ____.|skydive;see a penguin;learn the piano;write a book",
    "The skill {name} most wants to learn is ____.|juggling;sword fighting;Spanish;how to moonwalk",
    "In ten years' time, {name} will be ____.|famous;living abroad;exactly the same;a millionaire",
    "{name}'s dream house would have ____ in it.|a slide;a cinema;a swimming pool;a secret tunnel",
    "{name}'s dream car is ____.|a Ferrari;a tractor;an ice cream van;a pink Mini",
    "The world record {name} could actually break is ____.|longest sulk;most toast eaten;loudest sneeze;fastest nap",
    "{name}'s next big plan is ____.|a new haircut;getting a dog;tidying the bedroom;taking over the world",
    "The TV show {name} would love to be on is ____.|Gladiators;Bake Off;Mastermind;I'm a Celebrity",
    "{name}'s specialist subject on Mastermind would be ____.|cheese;Harry Potter;football stickers;the history of crisps",
    "The musical instrument {name} would love to play is the ____.|drums;bagpipes;saxophone;triangle",
    "The thing {name} would most like to invent is ____.|a homework machine;self-washing pants;a teleporter;silent crisps",
    "{name}'s future memoir would be called ____.|Oops;It Wasn't Me;Mostly Snacks;How to Be Brilliant",
    "The animal {name} would most like to ride is ____.|an ostrich;a dolphin;a rhino;an elephant",
    "The famous person {name} would most like as a neighbour is ____.|David Attenborough;Ed Sheeran;Paddington;Mr Bean",
    "{name}'s perfect Friday night is ____.|a takeaway and a film;dancing;an early night;gaming till late",
    "The accent {name} would most like to have is ____.|Scottish;Australian;French;pirate",
    "The one wish {name} would ask a genie for is ____.|more wishes;a dragon;no more school or work;perfect hair",
    "The language {name} would most like to speak is ____.|Japanese;Spanish;Welsh;Cat",
    "The question {name} would ask a fortune teller is about ____.|money;love;football results;what's for tea",
  ] },
  away: { label: '🏖️ Holidays & days out', lines: [
    "{name}'s best ever holiday was in ____.|Cornwall;Spain;Disneyland Paris;a caravan in Wales",
    "{name}'s favourite thing to do at a theme park is ____.|the log flume;eating candy floss;the biggest rollercoaster;the gift shop",
    "The country {name} most wants to visit is ____.|Japan;Iceland;Australia;Brazil",
    "The worst holiday {name} ever had was ruined by ____.|rain;food poisoning;seagulls;a broken tent",
    "The thing {name} always forgets to pack is ____.|a toothbrush;pants;a charger;swimming stuff",
    "The furthest {name} has ever been from home is ____.|New York;Skegness;Australia;Egypt",
    "On a long car journey, {name} is always the one ____.|asking are we there yet;being sick;asleep;eating everything",
    "At the seaside, the first thing {name} does is ____.|get an ice cream;run into the sea;complain about sand;find the arcade",
    "{name}'s favourite ice lolly is ____.|a Twister;a Fab;a Calippo;a Solero",
    "The best zoo animal, according to {name}, is the ____.|red panda;gorilla;meerkat;otter",
    "The worst souvenir {name} ever brought home was ____.|a stick of rock;a straw donkey;a fridge magnet;sunburn",
    "The first ride {name} would run to at the fair is ____.|the dodgems;the waltzers;the ghost train;the teacups",
    "The scariest ride {name} has ever been on is ____.|Nemesis;a pedalo;a donkey;the waltzers",
    "The thing {name} misses most about home on holiday is ____.|proper tea;bed;the pets;the wifi",
    "Camping would be better for {name} if it had ____.|a proper toilet;no spiders;a telly;a hotel",
    "The best day out {name} ever had was at ____.|a safari park;the beach;Legoland;a football match",
    "The poshest place {name} has ever been is ____.|a castle hotel;Harrods;a wedding;first class on a train",
    "The animal that once attacked {name} was ____.|a seagull;a goose;a goat;a very small dog",
    "The best thing about a hotel, for {name}, is ____.|the breakfast buffet;tiny shampoos;bouncing on the bed;the lift",
    "The city {name} likes best is ____.|London;York;Paris;Edinburgh",
  ] },
  xmas: { label: '🎄 Christmas & parties', lines: [
    "The best Christmas present {name} ever got was ____.|a bike;a puppy;a PlayStation;a drum kit",
    "{name}'s favourite Christmas film is ____.|Elf;Home Alone;The Snowman;Die Hard",
    "{name}'s favourite Christmas song is by ____.|Slade;Mariah Carey;Wham!;Shakin' Stevens",
    "{name}'s favourite Quality Street is the ____.|purple one;green triangle;toffee penny;strawberry one",
    "On Christmas morning, {name} wakes up at ____.|4am;6am;half past nine;lunchtime",
    "The Christmas dinner item {name} would fight for is ____.|pigs in blankets;roast potatoes;stuffing;cranberry sauce",
    "The New Year's resolution {name} always breaks is ____.|no chocolate;going running;being nicer;going to bed on time",
    "At a party, {name} can usually be found ____.|by the food;on the dance floor;hiding in the kitchen;stroking the dog",
    "{name}'s karaoke song would be ____.|Dancing Queen;I Will Survive;Wonderwall;Sweet Caroline",
    "The Halloween costume {name} would most like to wear is ____.|a vampire;an inflatable dinosaur;a toilet;a ghost",
    "{name}'s ideal birthday cake would be shaped like ____.|a hedgehog;a football;a dinosaur;another cake",
    "The party game {name} always wins is ____.|musical chairs;pass the parcel;charades;sleeping lions",
    "The worst cracker prize {name} ever got was ____.|a tiny comb;nail clippers;a plastic moustache;nothing at all",
    "The Easter egg {name} would pick first is ____.|a Creme Egg;Mini Eggs;a Lindt bunny;a Smarties one",
    "The person {name} finds hardest to buy presents for is ____.|Dad;Grandma;a sister;everyone",
    "The thing {name} would leave out for Father Christmas is ____.|a mince pie;a beer;a protein shake;a bill",
    "The Secret Santa gift {name} would hate the most is ____.|a mug;bath salts;socks;a diet book",
    "The board game {name} takes far too seriously is ____.|Monopoly;Scrabble;Cluedo;Hungry Hippos",
    "{name}'s job at Christmas is always ____.|peeling sprouts;handing out presents;falling asleep;finding the batteries",
    "The most {name} would ever spend on a party is ____.|a fiver;ten thousand pounds;fifty quid;nothing",
  ] },
}

export const MIXED = 'mix'
export const ABOUT_CATS = [{ id: MIXED, label: '🎲 Mixed' }, ...Object.entries(ABOUT).map(([id, c]) => ({ id, label: c.label }))]
export const ABOUT_PROMPTS = Object.entries(ABOUT).flatMap(([cat, { lines }]) => lines.map((line) => {
  const [text, fibs] = line.split('|')
  return { cat, text, fibs: fibs.split(';').map((s) => s.trim()) }
}))

// Fill in the player's name.
export const aboutText = (prompt, name) => prompt.text.replaceAll('{name}', name)

// `n` questions (indexes) from a category. Ones this room hasn't seen come first
// (`seen` = their texts, oldest first), then the ones it saw longest ago. "Mixed"
// takes turns round the categories, so nobody gets three about crisps.
export function pickAbout(n, { cat = MIXED, seen = [], skip = [], rnd = Math.random } = {}) {
  const age = new Map(seen.map((t, i) => [t, i + 1])) // never seen = 0
  const order = ABOUT_PROMPTS
    .map((p, i) => ({ i, cat: p.cat, age: age.get(p.text) ?? 0, r: rnd() }))
    .filter((p) => (cat === MIXED || p.cat === cat) && !skip.includes(p.i))
    .sort((a, b) => a.age - b.age || a.r - b.r)
  const used = {}
  const out = []
  while (out.length < n && order.length) {
    let best = 0
    if (cat === MIXED) {
      // Fewest-used category among the ones as fresh as the freshest left.
      const fresh = (p) => (order[0].age ? p.age === order[0].age : !p.age)
      order.forEach((p, k) => { if (fresh(p) && (used[p.cat] ?? 0) < (used[order[best].cat] ?? 0)) best = k })
    }
    const [p] = order.splice(best, 1)
    used[p.cat] = (used[p.cat] ?? 0) + 1
    out.push(p.i)
  }
  return out
}
