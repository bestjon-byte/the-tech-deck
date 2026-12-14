// 🖍️ Scribble Whispers starting ideas — offered as 🎲 suggestions when you
// write the first line of your chain (you can always type your own).
// Good ones are funny, drawable in a minute, and easy to get WRONG in an
// interesting way: an animal/person + doing something odd + somewhere.

export const PROMPTS = [
  // animals up to something
  'A cat driving a bus', 'A dog doing homework', 'A shark in a bubble bath', 'A penguin on holiday',
  'A cow on a trampoline', 'A snail winning a race', 'A giraffe in a lift', 'An octopus juggling',
  'A pig in a fancy hat', 'A crocodile at the dentist', 'A hamster lifting weights', 'A horse playing the piano',
  'A frog eating spaghetti', 'A sheep at the hairdresser', 'An elephant hiding behind a tree', 'A bear stuck in a chimney',
  'A goldfish walking a dog', 'A monkey stealing a banana', 'A duck wearing wellies', 'A lion brushing its teeth',
  'A spider knitting a jumper', 'A tortoise on a skateboard', 'A chicken crossing the road', 'A kangaroo with a full pocket',
  'An owl reading the news', 'A bee stuck in a jam jar', 'A zebra at a pedestrian crossing', 'A parrot telling a secret',
  'A worm with a moustache', 'A camel in the rain', 'A seagull stealing chips', 'A bat hanging upside down at school',
  // people & family chaos
  'Dad dancing at a wedding', 'Grandma on a rollercoaster', 'A baby driving a tractor', 'A teacher falling asleep',
  'A footballer missing a penalty', 'A king on a bouncy castle', 'A pirate who lost his ship', 'A chef with a burnt cake',
  'A superhero doing the washing up', 'A wizard with a broken wand', 'A ninja tiptoeing', 'A clown at a funeral',
  'A queen eating a burger', 'A cowboy riding a snail', 'An astronaut eating soup', 'A knight scared of a mouse',
  'A mermaid in a swimming pool', 'A firefighter rescuing a cat', 'A burglar tripping over a rake', 'A magician pulling out a rabbit',
  'A dentist pulling a giant tooth', 'Someone stepping on Lego', 'A goalkeeper doing the splits', 'A ballerina in boxing gloves',
  'A caveman using a phone', 'A vampire at the beach', 'A ghost doing the ironing', 'A zombie at a disco',
  // food doing stuff
  'A pizza with sunglasses', 'An angry broccoli', 'A banana on a skateboard', 'A sandwich that bites back',
  'A doughnut stuck on a nose', 'A melting ice cream', 'A sausage in a sleeping bag', 'Chips falling off a plate',
  'A jelly on a trampoline', 'A carrot running away', 'A boiled egg in a bath', 'A hot dog that is very cold',
  'Spaghetti hair', 'A cake with too many candles', 'A tomato blushing', 'A cheese full of mice',
  // things & places
  'A haunted house', 'A volcano erupting jelly', 'A sinking ship', 'A rocket made of cardboard',
  'A tree house in a storm', 'A snowman in summer', 'A castle made of sweets', 'A traffic jam of tortoises',
  'A rainbow at night', 'A robot falling in love', 'A car with legs', 'A flying toilet',
  'A treasure map', 'An island shaped like a face', 'A bed on the ceiling', 'A washing machine eating socks',
  'A sandcastle being knocked over', 'A UFO stealing a cow', 'A lighthouse in a bath', 'A broken umbrella in the wind',
  'A dragon at a birthday party', 'A unicorn stuck in mud', 'A monster under the bed', 'An alien at the supermarket',
  'A tiny elephant in a teacup', 'A giant hamster wheel', 'A train going through a mountain', 'A hot air balloon made of pants',
  // sports & games
  'A goal from the halfway line', 'Tennis with a frying pan', 'A swimming race with sharks', 'A skier going backwards',
  'Hide and seek gone wrong', 'A tug of war with a dog', 'A bike with square wheels', 'A slam dunk by a giraffe',
  'A snowball fight', 'A sack race', 'A sandcastle competition', 'Musical chairs',
  // christmas & seasons
  'Santa stuck in a chimney', 'A reindeer with a red nose', 'A snowman losing his carrot', 'A Christmas tree falling over',
  'An elf wrapping a car', 'A turkey running away', 'A pumpkin with a scary face', 'An Easter bunny hiding eggs',
  'Fireworks over a castle', 'A sunburnt snowman', 'Building a snowman with no snow', 'A present that is moving',
  // feelings & silly ideas
  'Brain freeze', 'Butterflies in your tummy', 'Raining cats and dogs', 'A smelly sock',
  'Monday morning', 'Lost your homework', 'Hair standing on end', 'Pins and needles',
  'A sneeze that blows the roof off', 'Hiccups that will not stop', 'The last slice of pizza', 'Too much homework',
  'A very long queue', 'Being chased by a bee', 'Falling asleep in class', 'A cat that ate the goldfish',
]

export function suggestions(n = 3, rnd = Math.random, avoid = []) {
  const pool = PROMPTS.filter((p) => !avoid.includes(p))
  const out = []
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0])
  return out
}
