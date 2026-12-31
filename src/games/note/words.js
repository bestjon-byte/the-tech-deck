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
// Prompts: one per line. A prompt is always a MESSAGE to get across to somebody
// ("Tell someone you've blocked the toilet"), never a question to answer.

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
  Tell someone you've blocked the toilet
  Tell your teacher the dog really did eat your homework
  Warn everyone about the smell in the car
  Confess that you ate the last mince pie
  Tell Grandma her cooking made you ill
  Demand a ransom for a stolen teddy
  Tell your boss you're not coming in today
  Break it to someone that their hamster has escaped
  Apologise for being sick on the bus
  Tell a friend they've got something up their nose
  Ask the neighbours to give your ball back
  Warn a swimmer about the shark
  Tell someone their trousers have split
  Tell Santa you've been good (you haven't)
  Ask for a day off to look after a dragon
  Tell the King he's sitting in your seat
  Let someone know there's a spider on their head
  Return a jumper you hate to the person who knitted it
  Tell your flatmate to wash up for once
  Admit you broke the telly
  Persuade someone to swap lunches with you
  Tell the pilot you need a wee
  Quit your job at the zoo
  Tell the barber you hate your haircut
  Call for help from inside a wheelie bin
  Tell someone their baby is ugly, politely
  Tell the dentist why you bit them
  Warn the village that a giant is coming
  Complain that there's a hair in your soup
  Tell your family you've joined the circus
  Ask a stranger to help you out of a tree
  Explain to the police why you're dressed as a chicken
  Tell someone you've sat on their cake
  Tell the aliens they've landed on the wrong planet
  Beg the ice cream van to come back
  Tell your brother you've sold his bike
  Tell someone they snore like a walrus
  Say sorry to a goose
  Tell the lifeguard who weed in the pool
  Convince your parents to buy a llama
  Tell the bride you've lost the ring
  Dump your imaginary friend
  Tell a burglar he's got the wrong house
  Tell the vet what your cat swallowed
  Tell someone it was you who farted
  Order a pizza without saying pizza
  Tell the tooth fairy she's underpaid you
  Warn the next person who uses this tent
  Tell your class the school trip is cancelled
  Tell a vampire you're not on the menu
  Ask someone to stop singing
  Tell Grandad his false teeth are in your drink
  Tell the postman why the dog has his trousers
  Tell the captain the ship is sinking
  Thank someone for a present you can't stand
`)

const INNUENDO_PROMPTS = lines(`
  Tell your flatmate you walked in and saw everything
  Ask the neighbours to keep the noise down at night
  Tell the plumber your problem is getting urgent
  Compliment the vicar on the size of his marrow
  Tell your date you'd like to see them again
  Tell your date you'd rather not see them again
  Tell the doctor where it hurts
  Explain to the fire brigade how you got stuck
  Ask someone to rub sun cream on your back
  Invite the neighbours round for a dip in the hot tub
  Tell the baker you're very impressed with their buns
  Ask the hardware shop for something longer
  Tell the masseur to go a bit harder
  Tell the masseur to stop immediately
  Confess what you did on the office photocopier
  Tell the whole campsite why your caravan was rocking
  Tell someone their towel has slipped
  Complain that your package was smaller than advertised
  Invite someone up for a coffee
  Tell your partner you're far too tired tonight
  Tell your partner you fancy an early night
  Ask the butcher for his biggest sausage
  Tell the window cleaner you've seen him looking
  Tell the life drawing class the model hasn't turned up
  Apologise to the host for the state of the bedsheets
  Tell the yoga class what just happened to your leggings
  Tell your ex you want your things back
  Ask the gardener to see to your bush
  Tell someone they've left their curtains open
  Break it to the bride that you know the best man rather well
  Tell the hotel why you need a new mattress
  Tell the trombone player his technique needs work
  Ask a stranger to help you with your zip
  Propose to someone you met this morning
  Tell your boss you sent that photo by mistake
  Warn the next guest about the bed
  Thank the plumber for being so thorough
  Tell the tailor it's too tight down there
  Tell the organist he's pulled out the wrong stop
  Tell someone you've been admiring their melons
  Tell your lodger the walls are very thin
  Ask someone to hold your pole while you tie your shoelace
  Tell the Scotsman the wind has caught his kilt
  Persuade someone to join your naturist club
  Leave the naturist club, with your reasons
  Tell the choir you can't get that high any more
  Tell the camping shop you can't get it up on your own
  Tell the airport what's buzzing in your suitcase
  Tell the pub what you saw behind the bins
  Let your partner down gently about their cooking
  Tell the farmer his cockerel woke you up
  Ask your chiropractor to do that thing again
  Tell the bishop you've ruined his cushions
  Tell a colleague you heard them on the train toilet
  Tell someone you've finished and they haven't
`)

export const DECKS = {
  innocent: { ...join(SHARED, INNOCENT), prompts: INNOCENT_PROMPTS },
  innuendo: { ...join(SHARED, INNUENDO), prompts: INNUENDO_PROMPTS },
}
export const deckOf = (id) => DECKS[id] ?? DECKS.innocent
