// ── ✈️ The Planes pack (Stat Attack) ───────────────────────
// One line per card:
//   Name | Flag | First flew (year) | Picture | Top speed (mph) | Range (miles) | Wingspan (m) | Max take-off weight (tonnes) | Flies up to (feet) | Fun fact
// Numbers are published figures for the best-known version, rounded.
// "First flew" is a stat too — the OLDEST plane wins it, so the old-timers
// have a trump card. Keep the pack an even number of cards.

export const PLANES = {
  id: 'planes',
  name: 'Planes',
  emoji: '✈️',
  stats: [
    { id: 'speed', label: 'Top speed', unit: 'mph', better: 'high' },
    { id: 'range', label: 'Range', unit: 'miles', better: 'high' },
    { id: 'wingspan', label: 'Wingspan', unit: 'm', better: 'high' },
    { id: 'weight', label: 'Max weight', unit: 'tonnes', better: 'high' },
    { id: 'ceiling', label: 'Flies up to', unit: 'ft', better: 'high' },
    { id: 'year', label: 'First flew', unit: '', better: 'low', plain: true }, // a year: no commas
  ],
  yearIsStat: true, // the Year column is also the 'year' stat
  lines: `
Concorde|🇬🇧🇫🇷|1969|✈️|1354|4488|25.6|185|60000|So fast that flying west, you could land in New York at an earlier time than you left London!
SR-71 Blackbird|🇺🇸|1964|✈️|2193|3250|16.9|78|85000|Still the fastest jet plane ever. If a missile was fired at it, it just sped up.
Supermarine Spitfire|🇬🇧|1936|🛩️|408|434|11.2|3.4|43000|Its curvy oval wings made it the most famous British fighter of WW2.
Avro Lancaster|🇬🇧|1941|🛩️|282|2530|31.1|30.8|21400|The Dambusters flew Lancasters with bouncing bombs in 1943.
Avro Vulcan|🇬🇧|1952|✈️|645|2607|33.8|92.5|55000|A giant triangle-shaped bomber — one did a barrel roll at an air show!
Airbus A380|🇪🇺|2005|✈️|587|9200|79.8|575|43000|The biggest passenger plane ever: two full decks and room for 853 people.
Boeing 747|🇺🇸|1969|✈️|607|8355|64.4|397|45100|The original "Jumbo Jet". The cockpit is up in its famous hump.
Boeing 787 Dreamliner|🇺🇸|2009|✈️|594|8786|60.1|254|43000|About half of it is carbon fibre, and the windows dim at the touch of a button.
Airbus A320|🇪🇺|1987|✈️|541|3800|35.8|78|39000|The first airliner flown by computer, with a little joystick instead of a big steering wheel.
Antonov An-225 Mriya|🇺🇦|1988|✈️|528|9570|88.4|640|36000|The heaviest plane ever built. It was made to carry a space shuttle on its back!
Stratolaunch Roc|🇺🇸|2019|✈️|529|1200|117|590|35000|The widest wings of any plane ever — longer than a football pitch. It has two bodies!
Hughes H-4 Hercules|🇺🇸|1947|✈️|250|3000|97.5|136|20900|Nicknamed the "Spruce Goose". Made of wood, and only ever flew once — for 26 seconds.
Wright Flyer|🇺🇸|1903|🛩️|30|0.16|12.3|0.34|10|The very first powered plane! Its first flight lasted 12 seconds.
Sopwith Camel|🇬🇧|1916|🛩️|113|300|8.5|0.66|21000|A WW1 biplane that shot down more enemy planes than any other Allied fighter.
Fokker Dr.I|🇩🇪|1917|🛩️|115|186|7.2|0.59|20000|The Red Baron's bright red triplane — THREE wings stacked on top of each other.
de Havilland Tiger Moth|🇬🇧|1931|🛩️|109|302|8.9|0.83|13600|Thousands of WW2 pilots learned to fly in one.
Cessna 172|🇺🇸|1955|🛩️|140|800|11|1.1|13500|The most-built plane in history — over 44,000 made.
Harrier Jump Jet|🇬🇧|1967|✈️|730|2129|7.7|11.4|51200|Can take off straight up like a helicopter — and even fly backwards!
Eurofighter Typhoon|🇪🇺|1994|✈️|1550|1800|11|23.5|65000|Can fly faster than sound without even using its afterburners.
F-35B Lightning II|🇺🇸|2008|✈️|1200|1035|10.7|27.2|50000|Can land straight down onto a ship, just like the Harrier.
F-22 Raptor|🇺🇸|1997|✈️|1500|1840|13.6|38|65000|A "stealth" jet — its sloping shape makes it super hard to spot on radar.
BAE Hawk (Red Arrows)|🇬🇧|1974|✈️|645|1565|9.4|7.75|48000|The Red Arrows fly 9 of these in tight formation, just metres apart.
Boeing B-52 Stratofortress|🇺🇸|1952|✈️|650|8800|56.4|220|50000|Still flying 70 years later — some pilots have flown the same plane as their grandad!
Lockheed C-130 Hercules|🇺🇸|1954|🛩️|366|2360|40.4|70.3|33000|Lands on rough dirt runways — one even landed on an aircraft carrier!
North American X-15|🇺🇸|1959|🚀|4520|280|6.8|15.4|354200|A rocket plane that flew so high its pilots earned astronaut wings.
Lockheed U-2|🇺🇸|1955|✈️|500|6400|31.4|18.1|73000|A spy plane that flies so high the pilots wear space suits.
MiG-25 Foxbat|🇷🇺|1964|✈️|1860|1156|14|36.7|67900|So fast that flying flat out for too long could wreck its own engines.
Solar Impulse 2|🇨🇭|2014|🛩️|87|4480|71.9|2.3|30000|Flew all the way round the world on sunshine alone — no fuel at all!
P-51 Mustang|🇺🇸|1940|🛩️|437|1650|11.3|5.5|41900|Could fly far enough to guard bombers all the way to Berlin and back.
Airbus Beluga XL|🇪🇺|2018|✈️|460|2485|60.3|227|35000|Shaped like a beluga whale — and painted with eyes and a big smile!
Gulfstream G650|🇺🇸|2009|✈️|610|8050|30.4|45.2|51000|A private jet that can fly from London to Singapore without stopping.
de Havilland Mosquito|🇬🇧|1940|🛩️|415|1300|16.5|10.1|37000|Nicknamed the "Wooden Wonder" — it was built mostly out of wood!
`,
}
