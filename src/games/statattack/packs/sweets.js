// ── 🍫 The Chocolate & Sweets pack (Stat Attack) ───────────
// One line per card:
//   Name | Flag | First made (year) | Picture | Calories (kcal per 100g) | Sugar (% = g per 100g) | Fat (% = g per 100g) | Weight of one bar / bag (g) | Fun fact
// Calories, sugar and fat are PER 100g (from the packet, rounded) so a tiny
// Freddo has a fair chance against a giant Toblerone. Weight is the normal
// single bar / tube / bag sold in a British shop. "First made" is a stat too —
// the OLDEST wins it. Keep the pack an even number of cards.

export const SWEETS = {
  id: 'sweets',
  name: 'Chocolate & Sweets',
  emoji: '🍫',
  stats: [
    { id: 'kcal', label: 'Calories', unit: 'kcal', better: 'high' },
    { id: 'sugar', label: 'Sugar', unit: '%', better: 'high' },
    { id: 'fat', label: 'Fat', unit: '%', better: 'high' },
    { id: 'weight', label: 'Weight', unit: 'g', better: 'high' },
    { id: 'year', label: 'First made', unit: '', better: 'low', plain: true }, // a year: no commas
  ],
  statNote: 'Calories, sugar and fat are per 100g',
  yearIsStat: true, // the Year column is also the 'year' stat
  lines: `
Mars|🇬🇧|1932|🍫|449|60|16.5|51|Forrest Mars made the very first Mars bars in Slough in 1932.
Snickers|🇺🇸|1930|🍫|507|48|25|48|Named after the Mars family's favourite horse. In Britain it was called Marathon until 1990!
Twix|🇬🇧|1967|🍫|495|49|24|50|Invented in Britain in 1967 — it didn't reach America until 1979.
KitKat|🇬🇧|1935|🍫|509|49|26|41.5|Invented in York. Japan has had over 300 flavours, including wasabi and sweet potato!
Cadbury Dairy Milk|🇬🇧|1905|🍫|534|56|30|45|"A glass and a half of milk" goes into every 227g bar.
Galaxy|🇬🇧|1960|🍫|546|55|32|42|In America and most of the world it's called Dove instead.
Maltesers|🇬🇧|1936|🍫|504|50|25|37|First sold in 1936 as "energy balls" — the light, crunchy middle is malted milk.
Crunchie|🇬🇧|1929|🍫|465|70|17.5|40|The golden honeycomb is made by making hot sugar fizz up with bicarbonate of soda.
Double Decker|🇬🇧|1976|🍫|461|55|19|54.5|When it first came out in 1976 it had raisins in it!
Wispa|🇬🇧|1983|🍫|550|52|34|36|Scrapped in 2003 — then brought back after thousands of fans begged for it on Facebook.
Flake|🇬🇧|1920|🍫|530|55|31|32|Made of thin ribbons of folded chocolate — and it's the stick in a 99 ice cream.
Milky Way|🇬🇧|1935|🍫|451|67|16|21.5|In Britain it's light and fluffy — but an American Milky Way is more like a Mars!
Bounty|🇬🇧|1951|🥥|487|49|26|57|Filled with real coconut, and you get two bars in one pack.
Toblerone|🇨🇭|1908|🏔️|535|59|31|100|Its triangle shape is said to be the Matterhorn mountain — and there's a bear hiding in the logo!
Ferrero Rocher|🇮🇹|1982|🌰|603|40|43|37.5|Every one has a whole hazelnut hiding in the middle.
Kinder Bueno|🇮🇹|1990|🍫|571|41|37|43|"Bueno" means "good" in Spanish. Two bars in every pack.
Reese's Peanut Butter Cups|🇺🇸|1928|🥜|500|50|29|42|Invented by H.B. Reese, who used to work on Milton Hershey's dairy farm.
Terry's Chocolate Orange|🇬🇧|1932|🍊|530|57|30|157|"Don't tap it, whack it!" Made in York until 2005.
Freddo|🇦🇺|1930|🐸|535|56|30|18|Brits measure how expensive things have got by how much a Freddo costs — it was 10p!
Fry's Chocolate Cream|🇬🇧|1866|🍫|423|69|12|49|On sale since 1866 — the oldest chocolate bar still made today.
Cadbury Creme Egg|🇬🇧|1963|🥚|443|66|15|40|Cadbury makes around 500 million every year — but only sells them from New Year to Easter.
Aero|🇬🇧|1935|🫧|537|56|30.5|36|Made in York by blowing tiny bubbles into the chocolate.
Haribo Goldbears|🇩🇪|1922|🐻|343|46|0.5|140|HA-RI-BO stands for HAns RIegel BOnn — the man and the town that made them.
Skittles|🇬🇧|1974|🌈|404|76|4.2|45|Skittles were first sold in Britain — America didn't get them until 1979.
Starburst|🇬🇧|1960|🍬|406|71|7.4|45|In Britain they were called Opal Fruits until 1998.
Rowntree's Fruit Pastilles|🇬🇧|1881|🍬|350|50|0|52.5|The famous challenge: eat a whole tube without chewing!
Jelly Babies|🇬🇧|1918|👶|342|66|0|165|Doctor Who's favourite sweet! In 1918 they were called "Peace Babies".
Polo|🇬🇧|1948|⭕|396|98|1|34|"The Mint with the Hole" — made in York. It's almost pure sugar!
Chupa Chups|🇪🇸|1958|🍭|392|95|1|12|Its daisy logo was drawn by the famous artist Salvador Dalí.
M&M's|🇺🇸|1941|🍬|479|68|19.5|45|Made for soldiers in WW2 — the sugar shell stops the chocolate melting in your hand.
Smarties|🇬🇧|1937|🍬|474|69|18|38|Blue Smarties disappeared in 2006, then came back in 2008 coloured with seaweed-like algae.
Rolo|🇬🇧|1937|🍬|474|65|21|52|"Do you love anyone enough to give them your last Rolo?"
`,
}
