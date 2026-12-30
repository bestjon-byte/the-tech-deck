// ── 🤪 Gobbledygook: the phrases ───────────────────────────
//
// Every line is   'Real phrase|Gobbledygook'
//   Real phrase  — what the judge sees (hold to see).
//   Gobbledygook — what everyone else sees: nonsense words that SOUND like
//                  the real phrase when you say them out loud, fast.
//
// Writing good ones (the first batch was FAR too easy — everyone got them
// instantly, because half the words were the answer's own words):
//   • ONLY real words — no sound-bits like "Ah", "Ee", "Tah", "Kris Muss".
//     Real words make people read them as words and miss the phrase.
//   • NONE of the answer's words, and nothing that LOOKS like them
//     ("Yeast Tenders" is just EastEnders with a Y on).
//   • Split the sounds in the WRONG places: "Kip Carmen Kerry Yon" =
//     keep calm and carry on. "Budge Your Ego" = budgerigar.
//   • Say it out loud in a BRITISH accent ("car" = "cah"): "Pole Lab Air".
//   • Check them:  python3 scripts/gobble-check.py   (see the top of it)
// Family-friendly only. Add more lines any time!

const RAW = {
  sayings: {
    name: 'Sayings', emoji: '🗣️',
    lines: `
      Raining cats and dogs|Reign Inc Kat Sand Doug's
      Bob's your uncle|Bop Sure Ankle
      Hold your horses|Hole Jaw Hoar Sis
      Break a leg|Bray Kale Egg
      Keep calm and carry on|Kip Carmen Kerry Yon
      Under the weather|Hun Dither Whether
      A fish out of water|Effie Shout Of Warder
      Cool as a cucumber|Ghoul Has A Queue Come Bar
      Barking up the wrong tree|Bar Kin Gupta Ron Three
      Cat got your tongue|Cad Gotcha Tung
      Home sweet home|Holmes Wheat Ohm
      Mind the gap|Mine Thug App
      The best thing since sliced bread|Thebes Fink Sins Lies Dread
      Not my cup of tea|Knot Mike Uppity
      Hit the nail on the head|Hither Nylons Ahead
      Every dog has its day|Avery Doug Hazard Stay
      It's not rocket science|Hit Snot Raw Kit Sigh Ants
      Pull your socks up|Pool Yaws Ox Up
      On cloud nine|Honk Loud Nein
      In the nick of time|Inner Knickers Thyme
      Ants in your pants|Ant Sinew Punts
    `,
  },
  screen: {
    name: 'Films, TV & games', emoji: '🎬',
    lines: `
      Harry Potter|Hair Rip Otter
      The Lion King|Thor Lie Inking
      Finding Nemo|Fine Dinghy Mow
      Wallace and Gromit|Wool Listen Grow Mitt
      The Wizard of Oz|Thor Whizzer Dove Oz
      Mary Poppins|Mare Rip Opens
      Strictly Come Dancing|Stick Leak Hum Darn Sing
      The Great British Bake Off|Thug Rate Bridge Itch Bay Cough
      Despicable Me|Diss Pick A Bull Me
      Spider-Man|Spy Dam Ann
      Ghostbusters|Goes Bust Us
      Home Alone|Hoe Mall Own
      Back to the Future|Bag Tooth A Fuchsia
      Inside Out|Inn Sigh Doubt
      Minecraft|My Ink Raft
      Fortnite|Four Tonight
      Mario Kart|Marry Oak Art
      Paddington|Patting Tonne
      Blue Peter|Blew Pita
      EastEnders|Eased Hen Doors
      Pokémon|Poke Aim On
      Sonic the Hedgehog|Saw Nicked A Head Jog
      The Lord of the Rings|Thor Lauder Fur Wrings
      Monsters, Inc.|Man Stirs Ink
      Ant and Dec|Anton Deck
      The Gruffalo|Thug Rough A Low
      Thomas the Tank Engine|Tom Muster Tang Ken Gin
      Fireman Sam|Fryer Man's Ham
      Postman Pat|Pose Mump Hat
      Roblox|Robe Locks
      Kung Fu Panda|Kong Phew Ponder
      The Incredibles|Thin Credit Bulls
      Ice Age|Eye Sage
      Animal Crossing|Annie Milk Raw Sing
    `,
  },
  songs: {
    name: 'Songs', emoji: '🎵',
    lines: `
      Twinkle twinkle little star|Tween Kill Tween Kill Lid Tools Tar
      Baa baa black sheep|Bar Barb Lax Heap
      Old MacDonald had a farm|Hole Mack Don Hold Hat Off Arm
      The wheels on the bus|Thor Weal Zone Thor Buzz
      Row row row your boat|Roe Roe Rory Bought
      Rule Britannia|Roo Libre Tanya
      God save the King|Gods Aver Thick Kin
      Head, shoulders, knees and toes|Hedge Older's Neeson Tows
      If you're happy and you know it|Effie Yore Hap Ian Dew No Wit
      Yellow Submarine|Yale Owes Up Murrain
      We will rock you|Weave Ill Raw Queue
      Bohemian Rhapsody|Bow He Mean Rap Sod He
      Dancing Queen|Darn Sink Wean
      Baby Shark|Bay Beach Ark
      Hey Jude|Hay Chewed
      Shake it off|Shay Kit Hoff
      Mr Blue Sky|Miss Tub Lou Skye
      Sweet Caroline|Swede Carry Lion
      Don't stop me now|Dome Stub Mean Ow
      Hakuna Matata|Ha Coon Ammo Tar Tar
      Who let the dogs out|Hula Thud Ox Owt
      Livin' on a Prayer|Liv Inn Honour Pear
      Incy Wincy Spider|Inns He Wins He Spied Her
      The Grand Old Duke of York|Thug Rand Hold Juke Of Yolk
      Mary had a little lamb|Marry Hatter Lit Tool Am
    `,
  },
  british: {
    name: 'Very British', emoji: '🇬🇧',
    lines: `
      Fish and chips|Fission Ships
      Buckingham Palace|Book King Hum Pallets
      Sunday roast|Some Dare Oast
      Yorkshire pudding|Yolk Sure Put Inn
      Beans on toast|Bee Zone Tossed
      Bacon sandwich|Bake Inns Hand Witch
      Loch Ness Monster|Lock Nest Man Stir
      Double-decker bus|Dub Bull Dekker Buzz
      London Underground|Land On Hun Dug Round
      Red telephone box|Rhett Tell Ivan Bucks
      Wimbledon|Whim Bull Done
      Bangers and mash|Pang Us Sand Marsh
      Bank holiday|Bang Collar Day
      Queue jumping|Cue Chump Ping
      Hot cross buns|Hock Ross Bonds
      Edinburgh Castle|Eden Borough Car Sell
      Isle of Wight|Eye Love White
      Cup of tea and a biscuit|Copper Tee Hand Abyss Kit
      Cornish pasty|Core Niche Pass Tea
      Toad in the hole|Tow Dinner Whole
      Afternoon tea|Haft A Noon Tee
      Tea and crumpets|Tee Ink Rum Pits
    `,
  },
  christmas: {
    name: 'Christmas', emoji: '🎄',
    lines: `
      Jingle Bells|Gin Gulp Ells
      Merry Christmas|Mare Rick Risk Muss
      Rudolph the Red-Nosed Reindeer|Rude Alf Thread Knows Drain Dear
      Frosty the Snowman|Froth Teeth Us No Man
      Christmas pudding|Crisp Muss Putting
      Mince pies|Mint Spies
      Deck the halls|Dekker Hauls
      Silent Night|Sigh Lunt Knight
      Santa Claus|San Tack Laws
      Christmas cracker|Cress Mask Rack Up
      Brussels sprouts|Bruce Hull Spouts
      All I want for Christmas is you|Or Lie Wan Fork Risk Mass Is Ewe
      Last Christmas|Lass Crisp Muss
      Elf on the shelf|Elfin Dash Alf
      Boxing Day|Bach Sinned Hay
      Mistletoe|Missal Toe
      Pigs in blankets|Picks Inn Bling Kits
      Christmas jumper|Crisp Mass Chomper
      Away in a manger|Aweigh Inner Main Jaw
      Father Christmas|Far Thor Crisp Muss
      Let it snow|Lettuce Know
      Christmas tree|Kris Mystery
      Sleigh bells ring|Slave Ell String
      Nativity play|Gnat Ivy Tee Plea
    `,
  },
  animals: {
    name: 'Animals', emoji: '🐾',
    lines: `
      Hippopotamus|Hip Hop Potter Muss
      Crocodile|Croak Odd Aisle
      Kangaroo|Can Guru
      Polar bear|Pole Lab Air
      Guinea pig|Ginny Pick
      Hedgehog|Head Jog
      Orangutan|Or Rang Goo Tan
      Rhinoceros|Rye Gnaws Sir Ross
      Octopus|Hawk Top Us
      Ladybird|Laid He Bard
      Jellyfish|Gel Lee Fiche
      Tyrannosaurus rex|Tie Ran Owes Sore Us Wrecks
      Penguin|Ping Win
      Flamingo|Flu Ming Go
      Chimpanzee|Jim Pansy
      Sea lion|Seal Eye Hun
      Killer whale|Kilo Wail
      Bumblebee|Bum Bulb He
      Dalmatian|Dull May Shun
      Stick insect|Stitch Kin Sacked
      Woodpecker|Would Packer
      Caterpillar|Gather Pillow
      Alligator|Ally Gaiter
      Elephant|Ella Font
      Hamster|Hum Stir
      Budgerigar|Budge Your Ego
      Tortoise|Taught Us
      Armadillo|Army Dill Owe
      Porcupine|Pork You Pine
      Grasshopper|Grace Hopper
      Labrador|Lob Radar
      Meerkat|Mere Cad
    `,
  },
}

// Every phrase, numbered: { id, cat, real, gob }.
export const PHRASES = Object.entries(RAW).flatMap(([cat, c]) =>
  c.lines.trim().split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [real, gob] = l.split('|').map((s) => s.trim())
    return { cat, real, gob }
  }),
).map((p, id) => ({ id, ...p }))

export const CATEGORIES = Object.entries(RAW).map(([id, c]) => ({ id, name: c.name, emoji: c.emoji }))
export const MIXED = { id: 'mixed', name: 'Mixed bag', emoji: '🎲' }

export const getCategory = (id) => CATEGORIES.find((c) => c.id === id) ?? MIXED

// The phrase ids in a category ('mixed' = all of them).
export const phrasesIn = (cat) => PHRASES.filter((p) => cat === 'mixed' || p.cat === cat).map((p) => p.id)
