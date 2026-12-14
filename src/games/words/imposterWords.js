// ── 🕵️ Imposter word bank ──────────────────────────────────
//
// Every line is   'Word|Twin|Hint'
//   Word — the secret word everyone (except the Imposter) gets
//   Twin — a SIMILAR word, given to the Imposter in Undercover mode. Close
//          enough to fool them ("Penguin" vs "Puffin"), different enough to
//          catch them out. Not a synonym — "Sofa" vs "Couch" would be unfair.
//   Hint — a vague nudge for the Imposter in Clueless mode (if the host turns
//          hints on). It should help them bluff, NOT give the word away.
//
// Family-friendly only — Joshua plays this. Add more lines any time; each
// category needs at least 12 words (the caught Imposter guesses from 12).

const RAW = {
  animals: {
    name: 'Animals', emoji: '🐾',
    words: `
      Penguin|Puffin|Ice
      Elephant|Rhino|Memory
      Giraffe|Zebra|Tall
      Lion|Tiger|Pride
      Kangaroo|Koala|Australia
      Shark|Dolphin|Fin
      Owl|Bat|Night
      Frog|Toad|Pond
      Snake|Lizard|Skin
      Monkey|Gorilla|Swing
      Rabbit|Hamster|Burrow
      Horse|Donkey|Farm
      Bee|Wasp|Summer
      Spider|Ant|Legs
      Crocodile|Hippo|River
      Octopus|Jellyfish|Sea
      Panda|Koala|Zoo
      Dog|Wolf|Walk
      Cat|Fox|Whiskers
      Parrot|Peacock|Feathers
      Sheep|Goat|Field
      Pig|Cow|Mud
      Hedgehog|Squirrel|Garden
      Butterfly|Ladybird|Wings
      Whale|Seal|Ocean
      Camel|Llama|Sand
      Mouse|Rat|Small
      Eagle|Vulture|Sky
      Duck|Swan|Bread
      Snail|Slug|Slow
    `,
  },
  food: {
    name: 'Food & Drink', emoji: '🍕',
    words: `
      Pizza|Pasta|Italy
      Chocolate|Sweets|Treat
      Banana|Mango|Peel
      Sandwich|Wrap|Lunch
      Ice cream|Ice lolly|Summer
      Spaghetti|Noodles|Twirl
      Burger|Hot dog|Bun
      Pancake|Waffle|Syrup
      Apple|Pear|Tree
      Carrot|Parsnip|Root
      Popcorn|Crisps|Cinema
      Cheese|Butter|Fridge
      Strawberry|Raspberry|Red
      Cake|Muffin|Birthday
      Soup|Stew|Bowl
      Biscuit|Cracker|Tea
      Chips|Mashed potato|Salt
      Orange juice|Lemonade|Glass
      Tea|Hot chocolate|Mug
      Watermelon|Pineapple|Seeds
      Sausage|Bacon|Barbecue
      Honey|Jam|Jar
      Cereal|Porridge|Spoon
      Curry|Chilli|Spicy
      Sushi|Fish and chips|Fish
      Doughnut|Bagel|Hole
      Peas|Sweetcorn|Freezer
      Egg|Potato|Boil
    `,
  },
  home: {
    name: 'Around the House', emoji: '🏠',
    words: `
      Sofa|Armchair|Comfy
      Bed|Hammock|Pillow
      Fridge|Freezer|Cold
      Toothbrush|Hairbrush|Bathroom
      Television|Computer|Screen
      Bath|Shower|Water
      Clock|Watch|Tick
      Lamp|Candle|Light
      Mirror|Window|Glass
      Oven|Microwave|Hot
      Washing machine|Dishwasher|Soap
      Stairs|Ladder|Climb
      Kettle|Toaster|Kitchen
      Door|Gate|Handle
      Vacuum cleaner|Broom|Dust
      Bin|Recycling box|Rubbish
      Fork|Spoon|Drawer
      Umbrella|Raincoat|Wet
      Towel|Blanket|Fluffy
      Plant pot|Vase|Soil
      Scissors|Knife|Sharp
      Light bulb|Torch|Switch
      Curtains|Blinds|Window
      Sink|Bath|Tap
      Phone|Tablet|Charger
    `,
  },
  places: {
    name: 'Places', emoji: '🗺️',
    words: `
      Beach|Swimming pool|Towel
      Hospital|Doctor's surgery|Waiting
      School|Library|Bag
      Zoo|Safari park|Tickets
      Airport|Train station|Suitcase
      Cinema|Theatre|Seats
      Supermarket|Market|Shopping
      Castle|Palace|Tower
      Park|Garden|Grass
      Museum|Art gallery|Old
      Space|The Moon|Stars
      Jungle|Forest|Trees
      Restaurant|Café|Menu
      Playground|Skate park|Fun
      Farm|Stables|Muddy
      Bakery|Sweet shop|Smell
      Church|Town hall|Wedding
      Funfair|Circus|Candyfloss
      Igloo|Tent|Shelter
      Island|Lighthouse|Sea
      Hotel|Campsite|Holiday
      Bowling alley|Arcade|Games
      Police station|Fire station|Siren
      London|Paris|City
      North Pole|Iceland|Snow
    `,
  },
  jobs: {
    name: 'Jobs', emoji: '👷',
    words: `
      Doctor|Nurse|Hospital
      Teacher|Librarian|Pens
      Firefighter|Police officer|Uniform
      Chef|Baker|Kitchen
      Astronaut|Pilot|Sky
      Farmer|Gardener|Outside
      Dentist|Optician|Appointment
      Builder|Plumber|Tools
      Footballer|Tennis player|Fans
      Hairdresser|Barber|Scissors
      Vet|Zookeeper|Animals
      Train driver|Pilot|Travel
      Postman|Delivery driver|Parcel
      Magician|Clown|Show
      Singer|Dancer|Stage
      Shopkeeper|Waiter|Customers
      Lifeguard|Swimming teacher|Whistle
      Scientist|Inventor|Experiment
      Detective|Spy|Clues
      Artist|Photographer|Picture
      Bus driver|Taxi driver|Passengers
      Judge|Referee|Rules
      Pirate|Sailor|Ship
      Mechanic|Engineer|Oil
      YouTuber|TV presenter|Camera
    `,
  },
  sport: {
    name: 'Sports & Games', emoji: '⚽',
    words: `
      Football|Rugby|Goal
      Tennis|Badminton|Racket
      Swimming|Diving|Pool
      Golf|Snooker|Club
      Cricket|Baseball|Bat
      Basketball|Netball|Hoop
      Chess|Draughts|Board
      Hide and seek|Tag|Playground
      Skiing|Snowboarding|Snow
      Cycling|Skateboarding|Helmet
      Boxing|Karate|Punch
      Bowling|Darts|Score
      Horse riding|Show jumping|Saddle
      Running|Hurdles|Trainers
      Gymnastics|Trampolining|Flip
      Ice skating|Roller skating|Rink
      Surfing|Sailing|Waves
      Fishing|Canoeing|River
      Monopoly|Snakes and ladders|Dice
      Hockey|Lacrosse|Stick
      Volleyball|Dodgeball|Team
      Table tennis|Air hockey|Spin
      Cards|Dominoes|Shuffle
      Video games|Board games|Controller
      Rock climbing|Abseiling|Rope
      Jigsaw|Lego|Pieces
    `,
  },
  school: {
    name: 'School', emoji: '🎒',
    words: `
      Pencil|Pen|Desk
      Ruler|Protractor|Straight
      Rubber|Sharpener|Mistake
      Homework|Test|Deadline
      Playground|Field|Break
      Lunchbox|Pencil case|Zip
      Maths|Science|Lesson
      Whiteboard|Noticeboard|Wall
      Backpack|Suitcase|Straps
      Calculator|Computer|Buttons
      Glue stick|Sellotape|Sticky
      Spelling test|Times tables|Practise
      Assembly|Sports day|Hall
      Library|Classroom|Quiet
      Uniform|PE kit|Wear
      Book|Comic|Pages
      Scissors|Hole punch|Paper
      Map|Globe|World
      School trip|Holiday|Coach
      Detention|Time out|Trouble
      Microscope|Telescope|Look
      History|Geography|Past
      Music|Art|Creative
      Paintbrush|Crayon|Colour
    `,
  },
  transport: {
    name: 'Transport', emoji: '🚗',
    words: `
      Car|Taxi|Road
      Bicycle|Scooter|Wheels
      Aeroplane|Helicopter|Sky
      Train|Tram|Tracks
      Boat|Submarine|Water
      Bus|Coach|Stop
      Rocket|Satellite|Countdown
      Hot air balloon|Kite|Float
      Motorbike|Quad bike|Helmet
      Tractor|Digger|Muddy
      Skateboard|Surfboard|Tricks
      Ambulance|Fire engine|Siren
      Canoe|Rowing boat|Paddle
      Lorry|Van|Delivery
      Horse and cart|Sleigh|Pull
      Cruise ship|Pirate ship|Sea
      Ice cream van|Food truck|Music
      Cable car|Ski lift|Mountain
      Underground|Monorail|Tunnel
      Jet ski|Speedboat|Splash
      Unicycle|Tricycle|Balance
      Glider|Parachute|Wind
      Police car|Racing car|Fast
    `,
  },
  nature: {
    name: 'Nature & Weather', emoji: '🌦️',
    words: `
      Rainbow|Sunset|Colours
      Thunderstorm|Hurricane|Dark clouds
      Snow|Hail|Winter
      Volcano|Earthquake|Rumble
      Waterfall|River|Splash
      Moon|Sun|Sky
      Star|Planet|Night
      Tree|Bush|Leaves
      Flower|Weed|Garden
      Ocean|Lake|Waves
      Cave|Tunnel|Dark
      Fog|Cloud|Grey
      Sunflower|Daisy|Seeds
      Mushroom|Acorn|Forest
      Wind|Tornado|Blow
      Puddle|Pond|Wellies
      Desert|Mountain|Hot
      Icicle|Snowflake|Drip
      Leaf|Feather|Fall
      Lightning|Fireworks|Flash
      Iceberg|Glacier|Floating
      Seashell|Starfish|Beach
      Grass|Moss|Green
      Dandelion|Clover|Wish
    `,
  },
  fantasy: {
    name: 'Fantasy & Fairy Tales', emoji: '🐉',
    words: `
      Dragon|Dinosaur|Scales
      Unicorn|Pegasus|Magic
      Wizard|Witch|Spell
      Mermaid|Fairy|Song
      Ghost|Zombie|Spooky
      Giant|Troll|Big
      Fairy|Elf|Tiny
      Princess|Queen|Crown
      Knight|Soldier|Sword
      Robot|Alien|Metal
      Superhero|Villain|Powers
      Vampire|Werewolf|Night
      Magic carpet|Broomstick|Fly
      Treasure chest|Piggy bank|Gold
      Genie|Fairy godmother|Wish
      Goblin|Gnome|Small
      Time machine|Teleporter|Travel
      Invisibility cloak|Magic mirror|Secret
      Haunted house|Graveyard|Creaky
      Mummy|Skeleton|Ancient
      Pirate|Viking|Ship
      Crystal ball|Magic wand|Future
      Leprechaun|Goblin|Rainbow
      Scarecrow|Snowman|Hat
    `,
  },
  christmas: {
    name: 'Christmas', emoji: '🎄',
    words: `
      Santa|Elf|Red
      Reindeer|Polar bear|North
      Christmas tree|Wreath|Lights
      Presents|Stocking|Morning
      Snowman|Gingerbread man|Buttons
      Mince pie|Christmas pudding|Dessert
      Cracker|Party hat|Joke
      Advent calendar|Countdown|Doors
      Carol singing|Nativity play|Choir
      Turkey|Sprouts|Dinner
      Tinsel|Baubles|Sparkly
      Candy cane|Lollipop|Stripes
      Sleigh|Sledge|Snow
      Mistletoe|Holly|Green
      Chimney|Fireplace|Roof
      Elf on the Shelf|Toy soldier|Watching
      Christmas jumper|Scarf|Knitted
      Pantomime|Circus|Behind you
      Boxing Day|New Year's Eve|Leftovers
      Star|Angel|Top
      Wrapping paper|Gift bag|Sellotape
      Snow globe|Music box|Shake
      Selection box|Chocolate coins|Sweets
      Santa's grotto|Toy shop|Queue
    `,
  },
  clothes: {
    name: 'Clothes', emoji: '👕',
    words: `
      T-shirt|Jumper|Sleeves
      Wellies|Trainers|Rain
      Hat|Helmet|Head
      Pyjamas|Dressing gown|Bedtime
      Scarf|Gloves|Winter
      Sunglasses|Goggles|Eyes
      Swimming costume|Wetsuit|Wet
      Crown|Tiara|Royal
      Socks|Slippers|Feet
      Jeans|Shorts|Legs
      Dress|Skirt|Twirl
      Raincoat|Puffer jacket|Zip
      Watch|Bracelet|Wrist
      Cape|Cloak|Swish
      Tie|Bow tie|Smart
      Football kit|School uniform|Number
      Flip-flops|Sandals|Summer
      Onesie|Costume|Cosy
      Necklace|Earrings|Shiny
      Belt|Braces|Trousers
      Wedding dress|Ball gown|Special
      Bobble hat|Earmuffs|Cold
      Ballet shoes|Football boots|Laces
      Armour|Spacesuit|Protect
    `,
  },
  hobbies: {
    name: 'Things to Do', emoji: '🎨',
    words: `
      Painting|Drawing|Mess
      Baking|Cooking|Oven
      Camping|Picnic|Outside
      Reading|Writing|Quiet
      Dancing|Singing|Music
      Gardening|Farming|Soil
      Lego|Playdough|Build
      Sleepover|Party|Night
      Magic tricks|Juggling|Practice
      Photography|Filming|Smile
      Knitting|Sewing|Needle
      Karaoke|Disco|Loud
      Birdwatching|Stargazing|Patient
      Hiking|Jogging|Hills
      Snorkelling|Scuba diving|Fish
      Kite flying|Paper aeroplanes|Wind
      Pottery|Sculpture|Clay
      Origami|Paper chains|Fold
      Treasure hunt|Escape room|Clues
      Slime making|Science experiment|Gooey
      Building a sandcastle|Rock pooling|Bucket
      Going to the cinema|Watching TV|Popcorn
      Pillow fight|Water fight|Giggles
      Bubble blowing|Balloon animals|Pop
    `,
  },
}

// { id, name, emoji, entries: [{ word, twin, hint }] } for every category.
export const CATEGORIES = Object.entries(RAW).map(([id, c]) => ({
  id,
  name: c.name,
  emoji: c.emoji,
  entries: c.words.trim().split('\n').map((line) => {
    const [word, twin, hint] = line.trim().split('|')
    return { word, twin, hint }
  }),
}))

export const MIXED = { id: 'mixed', name: 'Mixed bag', emoji: '🎲' }

export function getCategory(id) {
  return CATEGORIES.find((c) => c.id === id) ?? null
}
