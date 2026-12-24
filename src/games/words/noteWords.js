// ── ✂️ Dodgy Note: the magnets and the prompts ──────────────
//
// Two decks (the host picks in the lobby):
//   innocent — silly, for everyone
//   innuendo — 😏 for grown-ups. THE GOLDEN RULE: nothing in it is actually
//              rude. Every word and every prompt must be 100% innocent on its
//              own ("moist", "plunger", "marrow"). The rudeness only ever
//              happens in people's heads. If a word is rude by itself, it
//              doesn't go in. No kids or school stuff in this deck either.
//
// Want to add some? Magnets: just add words, with | between them.
// Prompts: one per line.

const list = (s) => s.split('|').map((w) => w.trim()).filter(Boolean)
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean)

// Little words. Everyone ALWAYS gets the core ones, or you can't make a sentence.
// Endings start with "-" and snap onto the word before: lick + -ing.
export const CORE = list('I|you|my|your|the|a|and|to|in|with|is|was|-s|-s|-ing|-ed')
export const EXTRA = list('it|he|she|they|we|me|him|her|his|their|of|on|for|from|at|under|not|no|never|very|too|more|will|can|have|like|because|but|so|all|this|that|what|why|up|down|out|please|again|-ly|-er|-y|-est|!|?')

const SHARED = {
  who: list('Grandma|Grandad|Dave|Susan|Kevin|Barbara|Nigel|the vicar|the King|a plumber|a stranger|the neighbour|my boss|a farmer|the postman|Brenda|a pirate|the butcher|a wizard|my nemesis'),
  things: list('sausage|trousers|biscuit|wheelie bin|custard|caravan|pudding|shed|bucket|sponge|goose|teapot|gravy|cheese|spoon|pigeon|sofa|hat|sandwich|kettle|potato|wellies|ferret|jelly|bath|badger|crumpet|umbrella|pants|sock|garden|banana|moustache|onion|cardigan|bagpipes|elbow|knees|face|secret|money|problem|night|regret'),
  doing: list('eat|want|need|love|hide|smell|squeeze|wobble|explode|whisper|touch|steal|throw|bring|make|look|get|give|put|scream|cry|dance|wash|find|hold|drop|run|wear|sit|poke|wrestle|apologise|try|stop|start'),
  desc: list('big|tiny|enormous|soggy|wet|secret|sweaty|sad|magnificent|disappointing|suspicious|hairy|wonky|angry|warm|cold|old|sticky|loud|terrible|lovely|dangerous|unexpected|mysterious|wrinkly|smelly'),
}

const INNOCENT = {
  who: list('Mum|Dad|a robot|my teacher|the dog|a zombie|Santa|a ninja|the baby|a dinosaur|a goblin|my cat|the Prime Minister|a unicorn'),
  things: list('bum|fart|bogey|toilet|slime|burp|nappy|poo|spaghetti|homework|spaceship|volcano|trampoline|penguin|llama|toenail|earwax|armpit|cabbage|unicycle|pizza|rubber duck|hamster|cannon|monster|ketchup|marshmallow|nostril|baked beans|dungeon|octopus|sprouts'),
  doing: list('sneeze|dribble|tickle|burp|lick|fart|fly|bounce|wiggle|chase|burst|juggle|flush|zoom|sniff|melt|invade|bury|headbutt|yodel|splat|squirt'),
  desc: list('slimy|stinky|invisible|radioactive|fluffy|grumpy|crunchy|evil|mouldy|gigantic|bouncy|bald|haunted|squishy|illegal|itchy|purple|bonkers|frozen|electric'),
}

const INNUENDO = {
  who: list('the milkman|the bishop|the window cleaner|a fireman|my chiropractor|the lodger|Sir Clive|Aunt Maureen|the organist|a sailor|the bus driver|the WI|a judge from Bake Off|the locksmith|the gardener|both of them'),
  things: list('plums|melons|buns|baps|nuts|cucumber|courgette|marrow|hose|pole|pipe|rod|bush|beaver|cockerel|meat|package|helmet|trombone|flute|organ|plunger|jugs|cream|tool|drill|nail|ballcock|gusset|muffin|ladder|back passage|front door|oil|dumplings|doorbell|baguette|cannon|glove|tent|knob of butter|spotted dick|tradesman’s entrance|undercarriage|handful|inches|marmalade|stopcock|clean towel|sausage roll|both hands'),
  doing: list('lick|suck|blow|pump|stroke|handle|mount|grease|polish|dunk|spread|thrust|rub|tug|pull|jiggle|ride|bang|nibble|swallow|grip|stuff|butter|insert|grind|finish|bend|wiggle|knead|moisten|tickle|inflate|dangle|unbutton|erect|slip|moan|plug|taste|glaze'),
  desc: list('moist|stiff|firm|floppy|long|thick|slippery|swollen|hard|soft|juicy|tight|loose|throbbing|greasy|bulging|dangling|limp|well-oiled|hand-reared|meaty|exposed|damp|eager|rigid|plump|lukewarm|bouncy|deep|satisfying|tender|vigorous|unwashed|girthy|double-jointed|ready'),
}

const join = (a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, [...new Set([...a[k], ...b[k]])]]))

const INNOCENT_PROMPTS = lines(`
  Write a note from a kidnapper who has stolen the biscuits
  Explain why you're late
  Write a warning sign for Grandma's house
  What's the monster under the bed really thinking?
  Write a very bad birthday card
  Break the news: the hamster has escaped
  What is that smell?
  Invent a new law
  Write the worst review ever of a holiday park
  Tell the King why you're in his bath
  What does the dog write in its diary?
  Write a sign for a zoo cage with nothing in it
  Describe Christmas dinner at your house
  Write a love letter to a sandwich
  Explain what happened to the TV
  Write the first line of a terrible film
  What did the aliens say when they landed in Tesco?
  Give the worst advice ever
  Write a spell that goes wrong
  What's in the mystery pie?
  Describe your best dance move
  Write a complaint to Santa
  What does the baby say when it finally talks?
  Write an apology to a goose
  Explain gravity
  Describe swimming to somebody who's never seen water
  Write the school dinner menu
  What's really behind the locked door?
  Write a pirate's shopping list
  Invent a superhero and say what they do
  What did Grandad shout at the football?
  Sell us your old socks
  Write a weather forecast for a very bad day
  Leave a note for the burglar
  What's the secret ingredient?
  Describe a wee in the woods
  Write the rules of a brand new sport
  What is the caretaker hiding?
  Explain why there's a pigeon in the kitchen
  Write a slogan for the world's worst toilet paper
  Tell your family you're moving to the moon
  What did the ghost come back to say?
  Write a text you'd never want to send to your teacher
  Describe the worst caravan holiday ever
  Write a bedtime story in one sentence
  Explain what you were doing in the wheelie bin
  Give a medal to somebody and say what for
  What do cats say about us?
`)

const INNUENDO_PROMPTS = lines(`
  What the vicar shouted when his marrow won first prize
  The plumber's face said it all. What did he say out loud?
  Describe your first time putting up a tent
  Write a review of the village baking contest
  What did the window cleaner see?
  Leave a note for the milkman
  Explain to the doctor how it got stuck
  Write a slogan for a sausage factory
  Give someone advice on handling a very large courgette
  What the brass band conductor whispers before every concert
  Write a small ad for something you've barely used
  Describe how you like your crumpet
  What did the yoga instructor say that emptied the room?
  Complain to the hotel about the noise next door
  Write the opening line of a steamy novel set in a garden centre
  Explain what you and the neighbour were doing in the shed
  What did the Bake Off judge say about your buns?
  Write a sign for the gentlemen's changing room
  Teach a beginner to play the trombone
  Describe the massage you didn't enjoy
  Write a caption for the fire brigade's charity calendar
  Tell your boss why you were on the photocopier
  What's the secret to a really good stuffing?
  Apologise for what happened in the hot tub
  Write a toast to the bride and groom that ends the wedding
  What did Grandma confess after three sherries?
  Explain why the caravan was rocking
  Write a dating profile for a lonely farmer
  Describe the plunger incident
  What did the lifeguard shout through the megaphone?
  Write the instructions for a flat-pack bed
  Tell the butcher exactly what you're after
  What's written on the wall of the pub toilets?
  Describe your worst ever blind date
  Write a thank-you card to a very thorough plumber
  What the organist does when nobody's listening
  Explain the stain
  Write a warning label for a hot water bottle
  What did you find in the lost property at the spa?
  Give a pep talk to a nervous cucumber grower
  Write a text you meant to send to someone else
  Describe what's under the kilt without upsetting anyone
  Sell a second-hand mattress
  What did the satnav say that made you pull over?
  Write the parish newsletter's biggest ever scandal
  Describe unwrapping a very disappointing package
  What the neighbours put in their letter of complaint
  How do you know when it's done?
`)

export const DECKS = {
  innocent: { ...join(SHARED, INNOCENT), prompts: INNOCENT_PROMPTS },
  innuendo: { ...join(SHARED, INNUENDO), prompts: INNUENDO_PROMPTS },
}
export const deckOf = (id) => DECKS[id] ?? DECKS.innocent
