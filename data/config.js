/*
 * ============================================================
 *  KONFIGURÁCIA EVENTU – tu upravuješ úlohy a teamy
 * ============================================================
 *
 *  ÚLOHY (tasks)
 *    id          – unikátny identifikátor (nemeň ho počas eventu, viaže sa naň uložený postup)
 *    title       – názov úlohy
 *    description – popis (nepovinné)
 *    points      – body za splnenie (pri opakovateľnej úlohe body za KAŽDÉ splnenie), záporné = trest
 *    type        – "once"   = jednorazová úloha (checkbox)
 *                  "repeat" = opakovateľná úloha (počítadlo +/-)
 *    max         – (len pre "repeat", nepovinné) maximálny počet opakovaní
 *    section     – sekcia, napr. "Team tasks" (sekcie sa v appke zobrazia v poradí ako v configu)
 *    bonus       – (nepovinné) extra body: { label: "it was Andrii", points: 1 }
 *                  max: 1 = jednorazový bonus (predvolené), číslo = limit, null = bez limitu
 *    dice        – (nepovinné) kocka v úlohe, napr. 27 = tlačidlo s hodom 1–27
 *  Záporné points = trest (sekcia Penalties), odpočíta sa od skóre.
 *
 *  TEAMY (teams)
 *    id           – unikátny identifikátor teamu
 *    name         – len interné označenie pre organizátorov (napr. "Team 1");
 *                   teamu sa zobrazuje názov, ktorý si sám vyberie po prvom prihlásení
 *    passwordHash – SHA-256 hash hesla (vygeneruj si ho v tools/hash.html),
 *                   heslo samotné tu NIKDY nepíš – súbor je verejný
 *    tasks        – (nepovinné) zoznam id úloh, ktoré team vidí;
 *                   ak chýba, team vidí všetky úlohy
 *    route        – poradie barov pre tento team (zoznam id z "bars");
 *                   ak chýba, team ide v poradí, v akom sú bary zapísané
 *
 *  BARY (bars)
 *    id       – unikátny identifikátor baru
 *    name     – názov, ktorý sa zobrazí
 *    address  – (nepovinné) adresa
 *    lat, lng – súradnice. Najľahšie ich zistíš v Google Maps: klikni pravým
 *               (na mobile podrž prst) na miesto → klikni na čísla, skopírujú sa.
 *    hours    – (nepovinné) otváracie hodiny v deň eventu, zobrazia sa v appke
 *    note     – (nepovinné) poznámka, napr. "zľava na pivo s náramkom"
 *
 */
window.PUBCRAWL = {
  eventId: "best-pubcrawl-2026", // zmena = všetkým sa vynuluje uložený postup
  eventName: "BEST Winter Pubcrawl 2026",

  // Pravidlá – zobrazia sa nad mapou (jeden riadok = jedno pravidlo)
  rules: [
    "Only the bravest can win! Good luck!",
    "You have the right to refuse a task.",
    "With the non-alco version, use Sprite/Cola instead of beer.",
    "Highest point count wins.",
    "Visit at least 3 pubs.",
    "You don't have to complete all the tasks.",
    "Listen to your team leader.",
    "The tasksheet and task evaluation are the team leader's responsibility.",
    "Take a photo or video of as many tasks as you can and send it to the Telegram group.",
    "Collosseum is the last pub.",
    "We are adults, don't cheat.",
    "Have fun!",
  ],


  // Bary v Košiciach. Na mape sa zobrazia len tie, ktoré sú v "route" daného teamu.
  bars: [
    // --- potvrdené ---
    { id: "jekyll",     name: "Jekyll & Hyde",          address: "Hlavná 97",                lat: 48.724787, lng: 21.256331, hours: "do 01:00" },
    { id: "rednose",    name: "Red Nose Pub",           address: "Zbrojničná 2–4 (vchod aj z dvora)", lat: 48.725097, lng: 21.255039, hours: "16:00 – 24:00", note: "Poloha na mape nemusí sedieť – ak pub nenájdete, opýtajte sa v Telegrame." },
    { id: "guinness",   name: "Karaoke Club Guinness",  address: "Moyzesova 36 (vo dvore)",  lat: 48.721409, lng: 21.252409, hours: "19:00 – 04:00" },
    { id: "golem",      name: "Pivovar Golem",          address: "Dominikánske námestie 15", lat: 48.720450, lng: 21.254810, hours: "11:00 – 23:00" },
    { id: "bernard",    name: "Bernard",                address: "Alžbetina 4",              lat: 48.719882, lng: 21.256801, hours: "17:00 – 02:00" },
    { id: "trhy",       name: "Vianočné trhy",          address: "Hlavná ulica",             lat: 48.723720, lng: 21.256381, hours: "9:00 – 21:00" },
    { id: "beerhouse",  name: "The Beerhouse",          address: "Hlavná 54",                lat: 48.721431, lng: 21.256669, hours: "do 02:00" },
    { id: "collosseum", name: "Collosseum Club",        address: "Dominikánske námestie 35", lat: 48.720307, lng: 21.253553, hours: "17:00 – 04:00", note: "Cieľ – tu končia všetky teamy" },

    // --- nepotvrdené (nie je v žiadnej trase, na mape sa nezobrazí) ---
    { id: "hostinec",   name: "Pivovar Hostinec",       address: "Hlavná 65",                lat: 48.722047, lng: 21.257682, hours: "14:00 – 24:00" },
  ],

  tasks: [
    // ---------- Team tasks ----------
    { id: "team-name-leader", section: "Team tasks", title: "Choose your team name and team leader", points: 2, type: "once" },
    { id: "slap-circle", section: "Team tasks", title: "Slap circle", description: "Stand in a circle. Before drinking your shot, slap the player on your right. Go around the whole team.", points: 2, type: "once" },
    { id: "pants-down", section: "Team tasks", title: "Pull down a teammate's pants when they least expect it", points: 2, type: "once" },
    { id: "lipstick", section: "Team tasks", title: "Lipstick stamp", description: "A person puts on lipstick and leaves a lip print on a team member.", points: 2, type: "once" },
    { id: "maslo", section: "Team tasks", title: "Maslo", points: 2, type: "once" },
    { id: "embarrassing-story", section: "Team tasks", title: "Share your most embarrassing story", points: 2, type: "once" },
    { id: "bra-swap", section: "Team tasks", title: "Bra swap", description: "Take off your bra and have a teammate wear it for the whole time in that pub.", points: 5, type: "once" },
    { id: "tied-shoes", section: "Team tasks", title: "Tied shoes", description: "Tie a teammate's shoelaces together. They walk like that to the next stop.", points: 5, type: "once" },
    { id: "bite", section: "Team tasks", title: "Bite someone from the other team when meeting in the city", points: 5, type: "once" },
    { id: "piggyback", section: "Team tasks", title: "Piggyback ride", description: "Carry a teammate on your back all the way from one pub to the next.", points: 10, type: "once" },
    { id: "steal-member", section: "Team tasks", title: "\"Steal\" a member from another team", description: "They must join willingly, not by force.", points: 10, type: "once" },
    { id: "leader-wasted", section: "Team tasks", title: "Get your team leader WASTED", points: 20, type: "once" },
    // ---------- Pub tasks ----------
    { id: "inside-out", section: "Pub tasks", title: "Clothes inside out", description: "Wear all your clothes (except underwear) inside out for the whole stay in one bar. Points for each person.", points: 1, type: "repeat" },
    { id: "wrong-bathroom", section: "Pub tasks", title: "Use the wrong bathroom in a pub", points: 2, type: "once" },
    { id: "kiss-toilet", section: "Pub tasks", title: "Kiss a toilet seat", points: 2, type: "once" },
    { id: "bomba", section: "Pub tasks", title: "BOMBA!", description: "Scream \"BOMBA!!!\" at a random moment in a bar – the whole team takes cover under the table.", points: 2, type: "once" },
    { id: "beer-coaster", section: "Pub tasks", title: "Fundraise a beer coaster", points: 2, type: "once" },
    { id: "table-soccer", section: "Pub tasks", title: "Play table soccer", points: 2, type: "once" },
    { id: "dishes", section: "Pub tasks", title: "Offer to do the dishes instead of paying", description: "It doesn't have to work, you just have to really try.", points: 5, type: "once" },
    { id: "monkey", section: "Pub tasks", title: "Act like a monkey for 5 minutes in a bar", points: 5, type: "once" },
    { id: "clothes-swap", section: "Pub tasks", title: "Clothes swap", description: "Swap one piece of clothing (T-shirt, socks or pants) with someone until the end of the pub crawl.", points: 5, type: "once" },
    { id: "strange-souvenir", section: "Pub tasks", title: "Take something strange from the pub", points: 5, type: "once" },
    { id: "waiter", section: "Pub tasks", title: "Be the waiter", description: "Take an order from another table, then go back to your own table and leave them confused.", points: 5, type: "once" },
    { id: "dog-water", section: "Pub tasks", title: "Water for my dog", description: "Ask the bartender: \"Can I have some water for my dog?\" Then call a teammate like a dog, let them drink it, say thank you and leave.", points: 5, type: "once" },
    { id: "breakup", section: "Pub tasks", title: "Fake break-up", description: "Act out a realistic break-up and make a big scene about it while leaving the bar.", points: 5, type: "once" },
    { id: "bartender-number", section: "Pub tasks", title: "Get the bartender's or waitress's phone number", points: 10, type: "once" },
    // ---------- Drinking tasks ----------
    { id: "borovicka-milk", section: "Drinking tasks", title: "Borovička with milk", description: "Drink a shot of borovička with milk. Points for each person, only the first round counts.", points: 1, type: "repeat" },
    { id: "gg-colosseum", section: "Drinking tasks", title: "GG Colosseum", description: "Points for each person, only one round counts.", points: 1, type: "repeat" },
    { id: "same-drink", section: "Drinking tasks", title: "Whole team orders the same drink", description: "Points for each bar.", points: 1, type: "repeat", max: 8 },
    { id: "order-each-bar", section: "Drinking tasks", title: "Order something in every bar", description: "The whole team orders at least one drink. Points for each bar.", points: 2, type: "repeat", max: 8 },
    { id: "bevillo", section: "Drinking tasks", title: "Bevillo a beer", description: "Points for each beer.", points: 2, type: "repeat" },
    { id: "straw-beer", section: "Drinking tasks", title: "Drink a beer through a straw", points: 2, type: "once" },
    { id: "buffalo", section: "Drinking tasks", title: "Buffalo someone", description: "Explain the rule if they don't know it. Chugging is mandatory.", points: 2, type: "once" },
    { id: "no-hands", section: "Drinking tasks", title: "The whole team drinks without using hands", points: 2, type: "once" },
    { id: "bruderschaft", section: "Drinking tasks", title: "Brüderschaft", description: "Drink a shot while locking arms with someone.", points: 2, type: "once", bonus: { label: "with a stranger", points: 2 } },
    { id: "silent-order", section: "Drinking tasks", title: "Silent borovička", description: "Order, pay for and drink a borovička without talking or writing to the bartender – and nobody can order it for you.", points: 5, type: "once" },
    { id: "body-shot", section: "Drinking tasks", title: "Take a body shot", description: "Drink it from someone's belly button.", points: 5, type: "once" },
    { id: "mongolka", section: "Drinking tasks", title: "Make a mongolka inside a bar and make team member drink it with silent ritual (if no mongolians on team, you have Rici's blessing this time)", points: 5, type: "once" },
    { id: "jedno-leto", section: "Drinking tasks", title: "Jednoletosomdostalaslinunatequiluazobudilasomsanahanaplazi", points: 5, type: "once" },
    { id: "free-drink", section: "Drinking tasks", title: "Get a free drink from the bartender", points: 5, type: "once" },
    { id: "thunder", section: "Drinking tasks", title: "Play Thunder", points: 5, type: "once" },
    { id: "jekyll-roulette", section: "Drinking tasks", title: "Jekyll & Hyde roulette", description: "In Jekyll & Hyde, every team member rolls the dice and drinks the drink with that number from the menu (27 drinks).", points: 5, type: "repeat", dice: 27 },
    { id: "vrazda", section: "Drinking tasks", title: "Order \"Vražda\" at least 3 times in Jekyll", description: "Counts for the whole team – you can split them between teammates, one person doesn't have to order all three.", points: 10, type: "once" },
    // ---------- Stranger tasks ----------
    { id: "pickup-lines", section: "Stranger tasks", title: "Pick-up lines", description: "Try a pick-up line on a stranger and have them rate it. Points for each stranger.", points: 1, type: "repeat", max: 5 },
    { id: "lost-tourist", section: "Stranger tasks", title: "Lost tourist", description: "Pretend to be a tourist (speak English), ask a stranger for directions, then walk the opposite way.", points: 2, type: "once" },
    { id: "meow", section: "Stranger tasks", title: "Meow ambush", description: "Stand completely still when someone walks towards you and start meowing as they pass.", points: 2, type: "once" },
    { id: "bald-kiss", section: "Stranger tasks", title: "Kiss someone's bald head", points: 2, type: "once", bonus: { label: "it was Andrii", points: 1 } },
    { id: "endless-trick", section: "Stranger tasks", title: "The endless magic trick", description: "Show a stranger a magic trick that never ends – keep their attention as long as you can, but never finish it.", points: 2, type: "once" },
    { id: "condom", section: "Stranger tasks", title: "Get a condom from a stranger", points: 5, type: "once" },
    { id: "stranger-task", section: "Stranger tasks", title: "Do a pub crawl task together with a stranger", description: "Ask a random person to join you in any task from this list.", points: 5, type: "once" },
    { id: "forehead", section: "Stranger tasks", title: "Ask a stranger to draw a penis on your forehead", points: 5, type: "once" },
    { id: "bet", section: "Stranger tasks", title: "Make a bet with a stranger and win", points: 5, type: "once" },
    { id: "chug-contest", section: "Stranger tasks", title: "Talk a stranger into a chugging contest with you", points: 5, type: "once" },
    { id: "table-soccer-strangers", section: "Stranger tasks", title: "Play table soccer against strangers", points: 5, type: "once" },
    // ---------- Dancing ----------
    { id: "car-dance", section: "Dancing", title: "Try to teach random people to dance THE Košický Car Dance", description: "Points for each stranger.", points: 1, type: "repeat", max: 5 },
    { id: "pole-dance", section: "Dancing", title: "Sensual pole dance on a street lamp", points: 5, type: "once" },
    { id: "car-dance-team", section: "Dancing", title: "Dance THE Košický Car Dance with another team", description: "Both teams get the points.", points: 5, type: "once" },
    { id: "limousin", section: "Dancing", title: "Danse du Limousin", description: "Only one person required.", points: 20, type: "once" },
    // ---------- Photos ----------
    { id: "secret-selfie", section: "Photos", title: "Secret selfie with a bartender", description: "Without them noticing. Points for each bartender.", points: 1, type: "repeat" },
    { id: "leader-chair", section: "Photos", title: "Hand chair", description: "Make a chair out of your hands for the team leader to sit on.", points: 2, type: "once" },
    { id: "drunk-selfie", section: "Photos", title: "Selfie with drunk people", description: "They can't be pub crawl participants.", points: 2, type: "once" },
    { id: "reflection", section: "Photos", title: "Team reflection", description: "Photo of the whole team's reflection in something other than a mirror or a window.", points: 2, type: "once" },
    { id: "three-strangers", section: "Photos", title: "Group photo with 3 strangers", points: 2, type: "once" },
    { id: "two-teams", section: "Photos", title: "Group photo with at least one other team", points: 2, type: "once" },
    { id: "final-photo", section: "Photos", title: "Final photo of everybody left in Collosseum", points: 2, type: "once" },
    { id: "sexy-photo", section: "Photos", title: "Sexy photo with someone from the group", points: 2, type: "once" },
    { id: "pyramid", section: "Photos", title: "Human pyramid", points: 5, type: "once" },
    { id: "cheek-kisses", section: "Photos", title: "Two strangers kissing you on the cheeks at the same time", points: 5, type: "once" },
    { id: "midget-photo", section: "Photos", title: "Photo with a midget", points: 10, type: "once" },
    { id: "prostitute-photo", section: "Photos", title: "Photo with a prostitute", points: 10, type: "once" },
    // ---------- Other tasks ----------
    { id: "everywhere", section: "Other tasks", title: "Everywhere we gooo", points: 2, type: "once" },
    { id: "food", section: "Other tasks", title: "Get some food", points: 2, type: "once" },
    { id: "burping", section: "Other tasks", title: "Burping contest", points: 2, type: "once" },
    { id: "pants-on", section: "Other tasks", title: "Why do you have your pants on", points: 2, type: "once" },
    { id: "cartwheel", section: "Other tasks", title: "Do a cartwheel", points: 2, type: "once" },
    { id: "condom-hat", section: "Other tasks", title: "Condom hat", description: "Blow up a condom and put it on your head.", points: 2, type: "once" },
    { id: "tongue-out", section: "Other tasks", title: "Walk for a minute with your tongue out", points: 5, type: "once" },
    { id: "no-jacket", section: "Other tasks", title: "No jacket", description: "Walk from one bar to the next without a jacket – just a T-shirt on top.", points: 5, type: "once" },
    { id: "same-sex-kiss", section: "Other tasks", title: "Kiss someone of the same sex", points: 5, type: "once" },
    { id: "ice-cube", section: "Other tasks", title: "Put an ice cube in your underwear and don't take it out", points: 5, type: "once" },
    { id: "nobody-else", section: "Other tasks", title: "Do something nobody else would do", points: 20, type: "once" },
    { id: "blowjob", section: "Other tasks", title: "Ask someone for a blowjob or a head", description: "Only counts if you actually get it. Couples not allowed.", points: 50, type: "once" },
    // ---------- Penalties ----------
    { id: "vomit", section: "Penalties", title: "Vomit", points: -10, type: "repeat" },
    { id: "lost-teammate", section: "Penalties", title: "Lose a teammate", points: -10, type: "repeat" },
    { id: "skip-pub", section: "Penalties", title: "Skip a pub", points: -20, type: "repeat" },
    { id: "shit-pants", section: "Penalties", title: "Shit your pants", points: -50, type: "repeat" },
    { id: "arrested", section: "Penalties", title: "Get arrested", points: -100, type: "repeat" },
  ],

  // Trasy (vypočítané na najkratšiu chôdzu, ~1,8–2,9 km na team), tempo ~1 h na zastávku
  // (1. zastávka 17–18 h … 7. zastávka 23–24 h):
  //  - na rovnakej pozícii nie je u dvoch teamov ten istý bar
  //  - každý podnik má po odchode teamu otvorené ešte aspoň 1 h (koniec trasy = podniky do 01–04 h)
  //  - Karaoke Guinness otvára o 19:00 → až od 4. zastávky
  //  - Vianočné trhy zatvárajú o 21:00 → najneskôr 4. zastávka
  //  - cieľ je pre všetkých Collosseum
  teams: [
    {
      id: "team-1",
      name: "Team 1",
      passwordHash: "0357dd06a7cb1a10e452d912b467b0296d6624ff8d870017106652fd8afe1cb2",
      route: ["golem", "bernard", "beerhouse", "trhy", "jekyll", "rednose", "guinness", "collosseum"],
    },
    {
      id: "team-2",
      name: "Team 2",
      passwordHash: "ec12f7ec73f2594f5e2ea5bef0e100eb1a31c14f55c13272274b69f4b8ccf528",
      route: ["trhy", "jekyll", "rednose", "guinness", "golem", "bernard", "beerhouse", "collosseum"],
    },
    {
      id: "team-3",
      name: "Team 3",
      passwordHash: "249e96b4a67d6879b3e1679012431b837df97bfd60a15772baa4e0357e9fcd2b",
      route: ["jekyll", "rednose", "trhy", "golem", "guinness", "beerhouse", "bernard", "collosseum"],
    },
    {
      id: "team-4",
      name: "Team 4",
      passwordHash: "6fcead0116badec16ce0b9f4b8fb391fa43e61f2fe5da2028eeb48a378e743c8",
      route: ["rednose", "trhy", "golem", "bernard", "beerhouse", "guinness", "jekyll", "collosseum"],
    },
  ],
};
