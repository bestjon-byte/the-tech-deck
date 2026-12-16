// ── 🤪 Gobbledygook: the phrases ───────────────────────────
//
// Every line is   'Real phrase|Gobbledygook'
//   Real phrase  — what the judge sees (hold to see).
//   Gobbledygook — what everyone else sees: nonsense words that SOUND like
//                  the real phrase when you say them out loud, fast.
//
// Writing good ones:
//   • Say it out loud in a BRITISH accent. "Car" is "cah", "her" is "huh",
//     so "Pole Lab Air" really does sound like "polar bear" over here.
//   • Use real words where you can ("Bay Cough" = Bake Off) — it makes
//     people read them as words and miss the real phrase. That's the fun.
//   • Split the sounds in the WRONG places ("Mint Spies" = mince pies).
//   • Don't just copy the real words ("Fro Zen" is too easy).
// Family-friendly only. Add more lines any time!

const RAW = {
  sayings: {
    name: 'Sayings', emoji: '🗣️',
    lines: `
      A nice cup of tea|Ann Ice Cup Pov Tea
      Piece of cake|Pea Sov Cake
      Better late than never|Bettal Eight Than Nev Ah
      It's raining cats and dogs|It Strain Ing Cat Sand Dogs
      Once upon a time|Won Sup Honour Thyme
      Every cloud has a silver lining|Ever Eek Loud Azza Silva Lie Ning
      The early bird catches the worm|Thee Earl Lee Bird Cat Chez Thur Worm
      Don't count your chickens|Dough Count Yaw Chick Ins
      Look before you leap|Luke Bee Four Ewe Leap
      Actions speak louder than words|Ack Shuns Peak Loud Ah Then Wards
      Two heads are better than one|Tue Head Czar Bet Ah Then Won
      Practice makes perfect|Prac Tis Make Spur Fect
      Bob's your uncle|Bob Sure Run Kull
      Hold your horses|Hole Jaw Hoar Says
      Break a leg|Bray Kale Egg
      Cool as a cucumber|Cool Azzer Queue Come Bah
      Over the moon|Oh Ver Thumb Oon
      Let the cat out of the bag|Letter Cat Tout Ov Thub Ag
      Easy peasy lemon squeezy|Ease Ee Pea Sea Lem Mon Squeeze Ee
      A fish out of water|Ah Fish Shout Of War Tuh
      Fit as a fiddle|Fit Azza Fid Dull
      Mind the gap|Mine Thug Ap
      Keep calm and carry on|Key Pea Car Mand Ca Ree On
      Out of the blue|Ow Tov Thub Loo
      Spill the beans|Spill Thub Eans
      Rain on my parade|Rain Nom Eye Par Raid
      Hit the nail on the head|Hit Then Ail On Thur Head
      When in Rome|Wen Nin Roam
      Not my cup of tea|Knot Mike Up Pov Tea
      Speak of the devil|Spee Cove The Dev Ill
    `,
  },
  screen: {
    name: 'Films, TV & games', emoji: '🎬',
    lines: `
      Harry Potter|Hairy Pot Tah
      Toy Story|Toil Store Re
      The Lion King|Thur Lie Un King
      Finding Nemo|Fine Ding Knee Mo
      Doctor Who|Dock Tah Hoo
      Wallace and Gromit|Wall Iss Sand Grow Mitt
      The Wizard of Oz|Thur Whizzer Dove Oz
      Jurassic Park|Jaw Rah Sick Pahk
      Shrek|Shh Wreck
      The Simpsons|Thus Imp Sons
      Mary Poppins|Mare Rip Opp Inns
      Peppa Pig|Pep Purr Pig
      Strictly Come Dancing|Strict Lee Come Darn Sing
      The Great British Bake Off|Thug Rate Brit Ish Bay Cough
      Despicable Me|Dess Pick A Bull Me
      Spider-Man|Spy Dum Ann
      Ghostbusters|Goes Bust Ahs
      Home Alone|Hoe Mall Own
      Back to the Future|Bag Tooth Uh Few Chur
      Beauty and the Beast|Bew Tee Ann Thub East
      Match of the Day|Mat Chov Thur Day
      The Jungle Book|Thur Jun Gull Book
      Inside Out|Inn Sigh Doubt
      Minecraft|My Ink Raft
      Fortnite|Fort Knight
      Mario Kart|Mah Ree Oak Art
      Paddington|Pad Ding Tun
      Blue Peter|Blew Pea Tah
    `,
  },
  songs: {
    name: 'Songs', emoji: '🎵',
    lines: `
      Happy birthday to you|Hap Pee Birth Date Two Ewe
      Twinkle twinkle little star|Twin Kill Twin Kill Lit Tull Stah
      Baa baa black sheep|Bar Bab Lack Sheep
      Old MacDonald had a farm|Ole Mack Don Old Hadder Farm
      The wheels on the bus|Thur Wheel Zon Thub Bus
      Row row row your boat|Roe Roe Roe Yaw Boat
      Let it go|Lett Tea Go
      Rule Britannia|Rool Brit Tan Ear
      God save the King|Gods Ave Thur King
      The hokey cokey|Thur Ho Kee Co Kee
      Head, shoulders, knees and toes|Hed Shoal Duhs Knee Sand Toes
      If you're happy and you know it|If Your Hap Pee And Ewe No Wit
      Yellow submarine|Yell Oh Sub Ma Reen
      We will rock you|Weave Ill Rock Ewe
      Bohemian Rhapsody|Bow He Me Hen Rap So Dee
      Dancing Queen|Darn Sink Ween
      Baby Shark|Bay Beash Ark
      Hey Jude|Hay Chewed
      Shake it off|Shay Kit Off
      Mr Blue Sky|Miss Tub Lew Sky
      Sweet Caroline|Swee Carrow Line
      Don't stop me now|Doan Stop Mean Ow
      Ten green bottles|Tang Reen Bot Ulls
      Wonderwall|Won Dah Wall
    `,
  },
  british: {
    name: 'Very British', emoji: '🇬🇧',
    lines: `
      Fish and chips|Fish Shin Chips
      Buckingham Palace|Buck King Ham Pallets
      Sunday roast|Sun Dare Oast
      Yorkshire pudding|York Shah Put Inn
      Beans on toast|Bean Zon Toast
      Bacon sandwich|Bay Kins Sand Witch
      Loch Ness Monster|Lock Nesmon Stah
      Double-decker bus|Dub Bell Deck Ab Us
      London Underground|Lun Don Nun Duh Ground
      Red telephone box|Red Tell If Own Box
      Wimbledon|Whim Bull Done
      Scotch egg|Scot Cheg
      Cheese and pickle|Chee Zan Pick Ull
      Bangers and mash|Bang Us Sand Mash
      Full English breakfast|Fool Ing Lish Breck Fast
      Bank holiday|Bang Colly Day
      Queue jumping|Cue Jump Ping
      Fish fingers|Fish Fing Gahs
      Tower of London|Tao Ah Rov Lun Done
      Sticky toffee pudding|Stick Eat Off Fee Put Ding
      Hot cross buns|Hock Ross Buns
      Edinburgh Castle|Ed Ann Bra Car Sull
      Isle of Wight|Eye Love White
      Cup of tea and a biscuit|Cup Ov Tea Ann Dabbis Kit
    `,
  },
  christmas: {
    name: 'Christmas', emoji: '🎄',
    lines: `
      Jingle Bells|Gin Gull Bells
      Merry Christmas|Mare Ree Kris Muss
      Rudolph the Red-Nosed Reindeer|Rude Olf The Red No Zed Rain Dear
      Frosty the Snowman|Frost Teeth Us No Man
      Christmas pudding|Kris Muss Put Ding
      Mince pies|Mint Spies
      Deck the halls|Deck Thur Hauls
      Silent Night|Sigh Lunt Knight
      Santa Claus|San Tack Laws
      Christmas cracker|Kris Muss Crack Ah
      Brussels sprouts|Brush Ulls Prouts
      All I want for Christmas is you|Or Lie Want Fork Riss Mass Is Ewe
      Last Christmas|Lars Kris Muss
      Stocking filler|Stock King Fill Ah
      The Twelve Days of Christmas|Thut Welve Day Zov Kris Muss
      We wish you a merry Christmas|Wee Wish Shoe Ah Mare Ree Kris Muss
      Elf on the shelf|Elf Hon Thush Elf
      Boxing Day|Bock Sing Day
      Mistletoe|Miss Ull Toe
      Turkey and stuffing|Turk Keen Stuff Ing
      Pigs in blankets|Pig Sin Blank Kits
      Christmas jumper|Kris Muss Jump Ah
      Away in a manger|A Way Inner Main Jah
      Father Christmas|Far Thor Kris Muss
    `,
  },
  animals: {
    name: 'Animals', emoji: '🐾',
    lines: `
      Hippopotamus|Hip Hop Pot Tam Us
      Crocodile|Crock Odd Isle
      Kangaroo|Can Gar Rue
      Polar bear|Pole Lab Air
      Guinea pig|Gin Nip Ig
      Golden retriever|Gold Ann Rit Reave Ah
      Hedgehog|Head Jog
      Orangutan|Or Rang Goo Tan
      Rhinoceros|Rye Nos Sir Ross
      Octopus|Hock Top Us
      Butterfly|But Tah Fly
      Ladybird|Lay Deeb Urd
      Jellyfish|Gel Leaf Ish
      Tyrannosaurus rex|Tie Ran Oh Saw Rust Wrecks
      Penguin|Pen Gwyn
      Flamingo|Flu Ming Go
      Chimpanzee|Chim Pansy
      Sea lion|Seal Eye Un
      Killer whale|Kill Ah Wail
      Bumblebee|Bum Bulb Ee
      Dalmatian|Dull May Shun
      Stick insect|Stick Kin Sect
      Woodpecker|Would Peck Ah
      Caterpillar|Cat Tap Pillar
      Alligator|Ally Gate Ah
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
