// ── 🏎️ The Cars pack (Stat Attack) ─────────────────────────
// One line per card:
//   Name | Flag | Year | Picture | Top speed (mph) | 0–60 mph (seconds, or "never") | Power (bhp) | Weight (kg) | Price new (£) | Fun fact
// Numbers are the maker's / road-test figures, rounded. Price = what it cost
// NEW in Britain (so the 1959 Mini really was £497!). Want to add a car? Add a
// line — keep the pack an even number so 2 or 4 players get the same amount.

export const CARS = {
  id: 'cars',
  name: 'Cars',
  emoji: '🏎️',
  stats: [
    { id: 'speed', label: 'Top speed', unit: 'mph', better: 'high' },
    { id: 'zero60', label: '0–60 mph', unit: 'secs', better: 'low', never: 'Never!' },
    { id: 'power', label: 'Power', unit: 'bhp', better: 'high' },
    { id: 'weight', label: 'Weight', unit: 'kg', better: 'low' },
    { id: 'price', label: 'Price new', unit: '£', better: 'high' },
  ],
  lines: `
Bugatti Chiron|🇫🇷|2016|🏎️|261|2.4|1479|1995|2500000|Its speedometer goes all the way up to 310 mph!
Koenigsegg Agera RS|🇸🇪|2017|🏎️|278|2.8|1341|1395|1800000|Hit 277.9 mph on a closed road in Nevada in 2017 — a world record.
McLaren F1|🇬🇧|1992|🏎️|240|3.2|618|1138|634500|The driver sits in the MIDDLE, with a passenger seat on each side.
McLaren P1|🇬🇧|2013|🏎️|217|2.8|903|1490|866000|A hybrid hypercar — it can creep along on electricity alone for about 6 miles.
Ferrari LaFerrari|🇮🇹|2013|🏎️|217|2.4|950|1585|1000000|Only 499 were made, and Ferrari picked who was allowed to buy one.
Ferrari F40|🇮🇹|1987|🏎️|201|3.8|471|1100|193000|The last new Ferrari that Enzo Ferrari himself approved.
Lamborghini Aventador SVJ|🇮🇹|2018|🏎️|217|2.8|759|1525|356000|Set a Nürburgring lap record for road cars in 2018: 6 minutes 44.97 seconds.
Lamborghini Countach|🇮🇹|1974|🏎️|179|5.6|370|1065|17000|Made "scissor doors" famous — they swing straight UP instead of out.
Porsche 911 Turbo S|🇩🇪|2020|🏎️|205|2.6|641|1640|155000|The 911 has kept the same basic frog-eyed shape since 1963.
Pagani Huayra|🇮🇹|2012|🏎️|238|2.8|720|1350|850000|Named after an ancient wind god of the Andes mountains.
Aston Martin DB5|🇬🇧|1963|🚘|142|8.0|282|1470|4175|James Bond's car in Goldfinger — complete with an ejector seat!
Aston Martin Valkyrie|🇬🇧|2021|🏎️|220|2.5|1139|1355|2500000|Designed with Adrian Newey, who designs Formula 1 cars.
Tesla Model S Plaid|🇺🇸|2021|🚘|200|2.1|1006|2162|110000|No petrol at all — three electric motors and a giant battery.
Rimac Nevera|🇭🇷|2021|🏎️|258|1.8|1877|2300|2000000|An electric hypercar from Croatia with a motor for every wheel.
Ford Fiesta|🇺🇸|2017|🚗|113|10.5|99|1069|15000|Over 4 million have been sold in Britain — for years it was the UK's favourite car.
Mini|🇬🇧|1959|🚗|72|27.1|34|617|497|Its wheels are only 10 inches across — about the size of a dinner plate.
Reliant Robin|🇬🇧|1973|🛺|85|16.1|40|436|801|Only THREE wheels — so you could drive one on a motorbike licence.
Peel P50|🇮🇲|1962|🚗|38|never|4.2|59|199|The smallest car ever made. No reverse gear — there's a handle on the back to drag it round!
Land Rover Defender|🇬🇧|2020|🚙|129|5.7|395|2350|70000|Can drive through water 90 cm deep — higher than a kitchen table!
Formula 1 car|🏁|2023|🏎️|220|2.6|1000|798|12000000|At a pit stop, all four tyres get changed in about 2 seconds.
Nissan GT-R|🇯🇵|2017|🏎️|196|2.8|562|1752|82000|Car fans call it "Godzilla".
Toyota Prius|🇯🇵|2016|🚗|112|10.2|121|1375|24000|The first hybrid car to sell in millions. It first went on sale in Japan in 1997.
Mercedes-AMG G63|🇩🇪|2018|🚙|137|4.5|577|2560|150000|The G-Class started out in 1979 as a tough off-roader for armies.
Rolls-Royce Phantom|🇬🇧|2017|🚘|155|5.1|563|2560|360000|You can order a roof lined with over 1,000 tiny lights that twinkle like stars.
Ford Mustang GT|🇺🇸|2018|🚘|155|4.3|444|1750|40000|The badge on the front is a wild mustang horse, galloping.
Ferrari SF90 Stradale|🇮🇹|2019|🏎️|211|2.5|986|1570|376000|Ferrari's first plug-in hybrid: a V8 engine AND three electric motors.
Jaguar E-Type|🇬🇧|1961|🚘|150|6.9|265|1234|2098|Enzo Ferrari is said to have called it "the most beautiful car ever made".
Fiat 500|🇮🇹|2007|🚗|99|12.9|68|865|9000|Made to look like the tiny 1957 Fiat 500 — Italy's most famous little car.
Bentley Continental GT|🇬🇧|2018|🚘|207|3.6|626|2244|160000|Built in Crewe, Cheshire, where Bentleys have been made since 1946.
Lotus Elise|🇬🇧|1996|🏎️|124|5.8|118|725|20000|Its frame is made of aluminium GLUED together, to keep it super light.
Mazda MX-5|🇯🇵|2015|🚗|133|6.8|158|1050|23000|The best-selling two-seater sports car ever — over a million made.
Smart ForTwo|🇩🇪|2015|🚗|94|14.4|70|880|11000|So short you can park it nose-first into the kerb.
`,
}
