// ── 🎯 Dial It In: the scale cards ─────────────────────────
//
// Every line is   'Left end|Right end'   — two opposites. The clue-giver
// names something that belongs at the secret spot between them ("a cup of
// tea" for 80% of the way from Cold to Hot).
//
// Good cards: anyone can picture loads of things along the scale, and people
// will ARGUE about where things go ("is a hamster a good pet?!").
// Family-friendly only. Add more lines any time!

const RAW = `
Cold|Hot
Boring|Exciting
Easy|Hard
Smells bad|Smells good
Useless|Useful
Tiny|Huge
Scary|Cuddly
Healthy food|Unhealthy food
Quiet|Loud
Cheap|Expensive
Bad pet|Good pet
Rubbish superpower|Amazing superpower
For little kids|For grown-ups
Soft|Hard
Slow|Fast
Ugly animal|Beautiful animal
Terrible film|Brilliant film
Easy to draw|Hard to draw
Rubbish present|Brilliant present
Gross food|Delicious food
Old-fashioned|Modern
Normal|Weird
Not scary at all|Terrifying
Not Christmassy|Very Christmassy
Lasts a second|Lasts forever
Wet|Dry
Safe|Dangerous
Rare|Common
Light|Heavy
Boring to watch|Great to watch
Indoors thing|Outdoors thing
Worst school subject|Best school subject
Nobody's heard of it|Everybody knows it
Nightmare holiday|Dream holiday
Sweet|Savoury
Calm|Chaotic
Silly|Serious
Pointless invention|Life-changing invention
Overrated|Underrated
Anyone can do it|Needs loads of skill
Smooth|Spiky
Messy to eat|Tidy to eat
Ordinary|Magical
Kids love it|Grown-ups love it
Rubbish villain|Brilliant villain
Hard to find|Easy to find
Best hot|Best cold
Breakfast food|Dinner food
Summer thing|Winter thing
Sad|Happy
Useless in a zombie attack|Essential in a zombie attack
Terrible dog name|Brilliant dog name
Awful on pizza|Amazing on pizza
Lazy hobby|Sporty hobby
Daytime thing|Night-time thing
Easy to lose|Impossible to lose
Fragile|Unbreakable
Quiet animal|Noisy animal
Horrible to touch|Lovely to touch
Do it once in your life|Do it every day
Rubbish game|Brilliant game
Mild|Spicy
Close to home|Far, far away
Short|Tall
Annoying|Lovely
Bad for your teeth|Good for your teeth
Easy to cook|Hard to cook
Worst job|Best job
Terrible sandwich filling|Perfect sandwich filling
Clumsy animal|Graceful animal
Cheap meal|Fancy meal
Not very British|Extremely British
Not cool|Super cool
Embarrassing|Impressive
Bad smell to wake up to|Best smell to wake up to
Bad at hide and seek|Champion at hide and seek
Unlucky|Lucky
Would survive a day|Would survive forever
Easy to say|Hard to say
Quick to make|Takes ages to make
`

export const DIAL_CARDS = RAW.trim().split('\n').map((line) => {
  const [left, right] = line.split('|')
  return { left: left.trim(), right: right.trim() }
})
