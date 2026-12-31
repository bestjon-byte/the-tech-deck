// ── 🐟 The Fish pack (Stat Attack) ─────────────────────────
// One line per card:
//   Name | Home | - | Picture | Size (cm) | Weight (kg) | Top speed (mph) | Lives up to (years) | Swims down to (metres) | Fun fact
// Home: 🌊 open sea · 🌑 deep sea · 🪸 coral reef · 🏞️ rivers & lakes.
// The year column is "-" (fish don't have one, so the card doesn't show it).
// Numbers are the biggest / oldest / deepest ever measured, rounded. Nobody
// has clocked a piranha with a speed gun, so some speeds (and a few
// lifespans) are scientists' best guesses. Only REAL fish — no whales or
// dolphins (they're mammals). Keep the pack an even number of cards.

export const FISH = {
  id: 'fish',
  name: 'Fish',
  emoji: '🐟',
  stats: [
    { id: 'size', label: 'Size', unit: 'cm', better: 'high' },
    { id: 'weight', label: 'Weight', unit: 'kg', better: 'high' },
    { id: 'speed', label: 'Top speed', unit: 'mph', better: 'high' },
    { id: 'life', label: 'Lives up to', unit: 'years', better: 'high' },
    { id: 'depth', label: 'Swims down to', unit: 'm', better: 'high' },
  ],
  lines: `
Whale shark|🌊|-|🦈|1800|21500|3|130|1928|The biggest fish in the world — longer than a bus — but it only eats tiny plankton.
Great white shark|🌊|-|🦈|640|2000|25|73|1200|Has up to 300 teeth in rows, and grows new ones all its life.
Basking shark|🌊|-|🦈|1000|5200|3|50|1264|You can spot them off Cornwall and Scotland in summer, mouths wide open, sieving up plankton.
Greenland shark|🌊|-|🦈|640|1000|1.7|400|2200|Might live 400 years — longer than any other animal with a backbone. Also the slowest shark!
Great hammerhead|🌊|-|🦈|610|580|20|44|300|With eyes on the ends of its "hammer" it can see above AND below at the same time.
Shortfin mako|🌊|-|🦈|400|570|45|32|880|The fastest shark — and it can leap out of the water higher than a double-decker bus.
Sailfish|🌊|-|🐟|340|100|68|13|200|Often called the fastest fish in the sea. Its giant sail fin folds flat when it speeds up.
Swordfish|🌊|-|🐟|455|650|60|15|1000|Has a built-in heater that warms its eyes and brain, so it can hunt in the cold, dark deep.
Atlantic bluefin tuna|🌊|-|🐟|400|680|45|40|1000|Unlike most fish, it keeps its body warmer than the sea around it — a torpedo with a heater!
Ocean sunfish|🌊|-|🐟|330|2300|2|10|600|The heaviest bony fish — and a mum can lay 300 million eggs at once!
Giant oarfish|🌊|-|🐟|800|270|2|20|1000|The longest bony fish in the world. Old sailors' "sea serpent" stories were probably oarfish.
Giant manta ray|🌊|-|🪁|700|2000|15|45|1000|Has one of the biggest brains of any fish, and may even recognise itself in a mirror.
Coelacanth|🌑|-|🐟|200|90|2|100|700|Scientists thought it died out with the dinosaurs — until a fisherman caught one in 1938!
Anglerfish (monkfish)|🌊|-|🎣|200|58|1|24|1000|Has its own fishing rod growing out of its head, with a wiggly "bait" on the end.
Deep-sea snailfish|🌑|-|🐟|30|0.2|1|10|8336|The deepest fish ever filmed — over 8 km down, where the water would squash a car flat.
Atlantic salmon|🏞️|-|🐟|150|45|14|13|1000|Swims thousands of miles out to sea, then finds its way home to the river where it hatched.
Atlantic cod|🌊|-|🐟|200|96|5|25|600|Fish and chips' favourite! A big female can lay 9 million eggs in one go.
Atlantic mackerel|🌊|-|🐟|60|3.4|12|17|250|It has no swim bladder to float with, so it has to keep swimming its whole life.
Northern pike|🏞️|-|🐟|150|28|10|30|30|A sneaky ambush hunter that can swallow prey half its own size — even ducklings!
Common carp|🏞️|-|🐟|120|45|5|40|30|Koi are fancy carp — a Japanese koi called Hanako was said to be 226 years old!
Goldfish|🏞️|-|🐠|47|2|4|43|20|Tish the goldfish from Doncaster lived to 43! And no, they DON'T have a 3-second memory.
Clownfish|🪸|-|🐠|11|0.03|1|20|15|They all start out as boys — the boss of the group turns into a girl!
Blue tang|🪸|-|🐟|31|0.6|3|30|40|Dory from Finding Nemo! Near its tail is a hidden spine as sharp as a scalpel.
Pufferfish (fugu)|🌊|-|🐡|80|3|2|10|200|Puffs up into a spiky ball — and it's so poisonous that Japanese chefs train for years to cook it.
Seahorse|🪸|-|🐴|35|0.1|0.01|5|100|The DAD gives birth — up to 2,000 babies at once! One of the slowest fish there is.
Electric eel|🏞️|-|⚡|250|20|2|15|10|Not really an eel! It can zap 860 volts — almost 4 times what comes out of a plug socket.
Flying fish|🌊|-|🐟|45|0.4|37|5|20|Glides through the air to escape hunters — one was filmed staying up for 45 seconds!
Beluga sturgeon|🏞️|-|🐟|720|1571|3|118|180|Its eggs are caviar — one of the most expensive foods in the world.
Wels catfish|🏞️|-|🐟|280|130|5|50|30|In France they've been filmed lunging out of the river to grab pigeons!
Stonefish|🪸|-|🪨|40|2.4|1|10|40|The most venomous fish in the world — and it looks exactly like a lumpy rock.
Red-bellied piranha|🏞️|-|🐟|33|3.9|10|25|10|Its teeth are so sharp that people in the Amazon have used them as scissors.
Giant moray eel|🪸|-|🐍|300|30|3|36|50|Has a second set of jaws in its throat that shoot forward to grab its food!
`,
}
