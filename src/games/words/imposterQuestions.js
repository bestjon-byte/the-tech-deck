// ── ❓ Imposter Questions: the question bank ────────────────
//
// Every line is   'Real question|Imposter question'
// Everyone answers the real question — except the Imposter, who secretly gets
// the other one (and doesn't know it). Then the REAL question is shown next to
// everyone's answers… whose answer doesn't fit?
//
// What makes a good pair:
//   • Both have the SAME KIND of answer (a number, a name, a food, a colour…)
//     so the Imposter's answer doesn't stick out straight away.
//   • But the answers usually come out a bit DIFFERENT ("hours of sleep you
//     need" → 8, "hours you could watch TV" → 5), so they can be caught.
//   • "Who in this room…" questions are brilliant — everyone answers with a name.
// Family-friendly only. Add more lines any time!

const RAW = `
How many hours of sleep do you need?|How many hours of TV could you watch in a row?
How many slices of pizza could you eat?|How many pancakes could you eat?
How many brothers and sisters would you like?|How many pets would you like?
How many presents do you want for Christmas?|How many biscuits could you eat in one go?
How many days could you go without chocolate?|How many days could you go without washing your hair?
How many people are in your class (or at work with you)?|How many people would you invite to your birthday party?
What time should bedtime be?|What time do you wake up at the weekend?
What time is the perfect time for lunch?|What time should a party start?
How many scoops of ice cream is perfect?|How many sugars should go in a cup of tea?
How many hours a day should kids play video games?|How many hours a day do you spend outside?
How many languages would you like to speak?|How many instruments would you like to play?
How many times have you been on a plane?|How many times have you been to the cinema this year?
How many times a day do you laugh?|How many snacks do you eat in a day?
How many cuddly toys do you own (or did you)?|How many pairs of shoes do you own?
How many chips could you eat in one minute?|How many press-ups can you do?
How many hours is a good film?|How many hours would you happily sit in a car to go on holiday?
How many countries have you visited?|How many times have you been to the hospital?
How many people live in your house?|How many rooms are in your house?
How many seconds could you hold your breath?|How many seconds does it take you to tie your shoes?
How many sweets in one go is too many?|How many times have you been told off this week?
How old should you be to stay home alone?|How old should you be to have your own phone?
How many times a week should you have pizza?|How many times a week do you have a bath or shower?
How many minutes is the perfect walk?|How many minutes can you sit completely still?
How many marshmallows could you fit in your mouth?|How many grapes could you catch in your mouth in a row?
How many hours could you go without talking?|How many hours could you go without a screen?
How many days a week should there be school?|How many days could you survive on a desert island?
How many slices of bread make the perfect sandwich?|How many layers should a birthday cake have?
What's the perfect number of children in a family?|How many players should be in a team?
How many wishes would you ask a genie for?|How many best friends should you have?
How many fingers would be the perfect number on one hand?|How many legs would you want if you could choose?
How many minutes should a shower take?|How many minutes does it take you to eat dinner?
How many hours would you queue for the best ride in the world?|How many hours would you wait to meet your hero?
At what age should you be allowed to drive?|At what age should you be allowed to stay up as late as you like?
What age is the best age to be?|What age do you feel inside?
How much pocket money should you get a week (£)?|How much should a cinema ticket cost (£)?
How many goals would you score in a penalty shootout of 10?|How many times out of 10 could you catch a ball?
How many stars out of 5 would you give your last holiday?|How many stars out of 5 would you give school dinners?
Out of 10, how much do you like broccoli?|Out of 10, how scary are spiders?
Out of 10, how good are you at singing?|Out of 10, how good are you at swimming?
Out of 10, how much do you like school (or work)?|Out of 10, how much do you like going to the dentist?
Out of 10, how good is your cooking?|Out of 10, how good is your handwriting?
Out of 10, how much do you like rainy days?|Out of 10, how much do you like Monday mornings?
Out of 10, how brave are you?|Out of 10, how good are you at hide and seek?
Out of 10, how much do you love chocolate?|Out of 10, how much do you love vegetables?
Out of 10, how good would you be on a game show?|Out of 10, how good are you at maths?
Out of 10, how messy is your bedroom?|Out of 10, how much do you like tidying up?
Out of 10, how good are you at keeping secrets?|Out of 10, how good are you at telling jokes?
Out of 10, how fun is a theme park?|Out of 10, how fun is a museum?
Out of 10, how loud are you?|Out of 10, how sleepy are you right now?
Out of 10, how much do you like snow?|Out of 10, how much do you like the beach?
What colour would you paint your bedroom?|What colour should a superhero's cape be?
What's the best pizza topping?|What's the worst thing to find in a sandwich?
What animal would you most like as a pet?|What animal would you least like to meet in the dark?
What's the best thing to eat for breakfast?|What's the best thing to eat at a party?
Where would you go on a dream holiday?|Where would you hide if you were in trouble?
What's the best sport to watch?|What's the hardest sport to play?
What superpower would you want?|What would you most like to be better at?
What's the best present you've ever had?|What's the most useless thing in your house?
What job would you be best at?|What job would you hate to do?
Which animal are you most like?|Which animal would make the worst teacher?
What's the best thing about summer?|What's the best thing to do on a rainy day?
What food could you eat every single day?|What food do you hate the smell of?
What's the best song to dance to?|What song always gets stuck in your head?
What would you buy with a million pounds?|What would you take to a desert island?
What's the most annoying sound?|What's the loudest sound you've ever heard?
What's the best name for a dog?|What's the best name for a pirate?
What would you do if you were invisible for a day?|What would you do if school was cancelled tomorrow?
Which room in your house is the best?|Which room in your house is the messiest?
What's the funniest film or show?|What's the scariest film or show?
What's the best smell in the world?|What's the best flavour of crisps?
What's the best day of the week?|What day of the week is best for a party?
What's the best month of the year?|What month is your birthday in?
What would you name a pet goldfish?|What would you name a robot?
What's your favourite vegetable?|What vegetable should be banned?
What's the best biscuit?|What's the best thing to dunk in hot chocolate?
What's the best board game?|What's the most boring game?
What's the best thing to take on a long car journey?|What's the most important thing to pack for camping?
What's the best fruit?|What fruit is the hardest to eat?
What's a good name for a baby?|What's a good name for a cat?
What's the coolest car?|What car would a villain drive?
Which country would you most like to visit?|Which country has the best food?
What's the best ice cream flavour?|What's the strangest ice cream flavour you can think of?
What do you want to be when you grow up?|What did you want to be when you were little?
What's the best thing about Christmas?|What's the best thing about your birthday?
Which cartoon character would you like to be?|Which cartoon character would make the best parent?
What's the scariest animal?|What's the cutest baby animal?
What's the best way to travel?|What's the worst way to travel?
What's the hardest school subject?|What's the most useful school subject?
What's the best dessert?|What should your next birthday cake be?
What should we have for dinner tonight?|What's the worst school dinner?
Which instrument would you like to play?|Which instrument is the most annoying?
Where's the best place to hide in hide and seek?|Where would you hide a secret diary?
What's the best toy ever?|What toy would be the most dangerous?
What's the best thing to put on toast?|What's the best thing to put on chips?
What's the best sweet?|What's the stickiest sweet?
What's the best smell at Christmas?|What do you think a reindeer smells like?
What would you wish for if you found a genie?|What would you ask Santa for this year?
Where's the best place for a picnic?|Where's the worst place to fall asleep?
What would you do with a day off school (or work)?|What would you do if you were the boss for a day?
What's the best thing to do at the beach?|What's the best thing to do in the snow?
What's the best colour?|What colour is the most annoying?
What's the best drink?|What's the best thing to drink when you're ill?
What's the best thing to build out of Lego?|What would you build if you had a whole forest?
What's the best game to play in the car?|What's the best game to play at a party?
What sound does the happiest animal make?|What noise would a dinosaur make?
What would be the best thing to find in your garden?|What would be the worst thing to find under your bed?
Who in this room is the funniest?|Who in this room would survive longest on a desert island?
Who in this room is the messiest?|Who in this room is the best cook?
Who in this room would win a running race?|Who in this room is best at keeping secrets?
Who in this room is most likely to become famous?|Who in this room is most likely to fall asleep during a film?
Who in this room tells the worst jokes?|Who in this room is the best dancer?
Who in this room would make the best teacher?|Who in this room is the loudest?
Who in this room is the best at games?|Who in this room is the worst loser?
Who in this room would be best in a zombie film?|Who in this room would be first to scream on a ghost train?
Who in this room eats the most?|Who in this room spends the longest in the bathroom?
Who in this room is the kindest?|Who in this room gives the best hugs?
Who in this room would make the best spy?|Who in this room is the worst at hiding?
Who in this room is most likely to become a millionaire?|Who in this room is most likely to lose their keys?
Who in this room has the best laugh?|Who in this room is the best singer?
Who in this room would be the best Prime Minister?|Who in this room would be the best pirate captain?
`

export const QUESTIONS = RAW.trim().split('\n').map((line) => {
  const [question, twin] = line.split('|')
  return { word: question.trim(), twin: twin.trim(), hint: '' }
})

export const QUESTION_CATEGORY = { id: 'questions', name: 'Questions', emoji: '❓' }
