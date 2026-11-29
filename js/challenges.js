// All Dojo challenges, shared by the home page and the Dojo page.
//
// Each one reads as a sentence: Design <design> for <for>, to help <toHelp>.
// Every challenge should end in a picture, not a paragraph: a screen, a poster, a map,
// a floor plan, a storyboard, a chart. Keep them playful and drawable in about
// 20 minutes. Beginner is one simple thing, intermediate has a few parts, advanced is
// a whole system or two sides to balance.
const challenges = {
    "product-ux-design": {
        beginner: [
            {
                design: "a smartwatch screen",
                for: "a dog walking app",
                toHelp: "owners see how happy their dog is after a walk"
            },
            {
                design: "a home screen",
                for: "a plant care app",
                toHelp: "forgetful owners see which plant is thirsty today"
            },
            {
                design: "a pizza builder",
                for: "a pizza delivery app",
                toHelp: "hungry friends build one pizza together"
            },
            {
                design: "a lock screen widget",
                for: "a weather app",
                toHelp: "cyclists decide if they need a raincoat"
            },
            {
                design: "an alarm screen",
                for: "a sleep app",
                toHelp: "heavy sleepers actually get out of bed"
            },
            {
                design: "a boarding pass",
                for: "an airline app",
                toHelp: "first-time flyers find their gate without stress"
            },
            {
                design: "a recipe step screen",
                for: "a cooking app",
                toHelp: "cooks with messy hands follow along"
            },
            {
                design: "a game picker",
                for: "a board game night app",
                toHelp: "friends choose a game in under a minute"
            },
            {
                design: "a ticket machine screen",
                for: "a train station",
                toHelp: "tourists buy a ticket without speaking the language"
            },
            {
                design: "a profile picker",
                for: "a family streaming app",
                toHelp: "small kids find their own shows without reading"
            }
        ],
        intermediate: [
            {
                design: "a car dashboard",
                for: "an electric car",
                toHelp: "drivers find a charger before the battery runs out"
            },
            {
                design: "a fridge door screen",
                for: "a smart family kitchen",
                toHelp: "everyone see what is missing before shopping"
            },
            {
                design: "a festival map",
                for: "a music festival app",
                toHelp: "friends find each other in a crowd of 50,000"
            },
            {
                design: "an elevator panel",
                for: "a 60-floor hotel",
                toHelp: "guests reach the rooftop bar without getting lost"
            },
            {
                design: "a self-order kiosk",
                for: "a burger restaurant",
                toHelp: "a group of six order together on one screen"
            },
            {
                design: "a feeding schedule",
                for: "a smart cat feeder app",
                toHelp: "owners on holiday know their cat ate"
            },
            {
                design: "a workout screen",
                for: "a smart rowing machine",
                toHelp: "beginners learn good form"
            },
            {
                design: "a treasure hunt mode",
                for: "an art museum app",
                toHelp: "kids explore paintings like explorers"
            },
            {
                design: "a slope finder",
                for: "a ski resort app",
                toHelp: "skiers pick slopes that match their level"
            },
            {
                design: "a parking finder",
                for: "a city parking app",
                toHelp: "drivers find a free spot before they arrive"
            }
        ],
        advanced: [
            {
                design: "a pilot station",
                for: "a drone delivery company",
                toHelp: "one pilot watch 10 drones at once"
            },
            {
                design: "a cabin control panel",
                for: "a space tourism company",
                toHelp: "tourists with no training stay safe in orbit"
            },
            {
                design: "a passenger screen",
                for: "a self-driving taxi",
                toHelp: "nervous riders trust the car"
            },
            {
                design: "a check-in screen",
                for: "a family care app for grandparents",
                toHelp: "family members check in without being intrusive"
            },
            {
                design: "a bedside screen",
                for: "a children's hospital",
                toHelp: "kids understand what happens next"
            },
            {
                design: "a virtual showroom",
                for: "a furniture brand",
                toHelp: "people try a sofa in their own living room"
            },
            {
                design: "a storm mode",
                for: "an air traffic control screen",
                toHelp: "controllers handle a sudden storm at a small airport"
            },
            {
                design: "a voice-only shopping flow",
                for: "a smart speaker",
                toHelp: "blind users order groceries without a screen"
            },
            {
                design: "a game master screen",
                for: "a tabletop role-playing app",
                toHelp: "the host run a session for six players"
            },
            {
                design: "a control room display",
                for: "a metro line",
                toHelp: "operators handle a delay before platforms get crowded"
            }
        ]
    },
    "marketing-growth": {
        beginner: [
            {
                design: "a shop window display",
                for: "a neighborhood bakery",
                toHelp: "people walking by come in for a croissant"
            },
            {
                design: "a poster",
                for: "a community garden",
                toHelp: "neighbors join the first planting day"
            },
            {
                design: "a coffee cup design",
                for: "a new coffee chain",
                toHelp: "customers post a photo of their cup"
            },
            {
                design: "a mascot",
                for: "a recycling app",
                toHelp: "kids get excited about sorting trash"
            },
            {
                design: "a race T-shirt",
                for: "a city marathon",
                toHelp: "runners keep wearing it long after race day"
            },
            {
                design: "a bottle label",
                for: "a hot sauce brand",
                toHelp: "shoppers spot it on a crowded shelf"
            },
            {
                design: "a food truck paint job",
                for: "a taco truck",
                toHelp: "hungry people spot it from across the street"
            },
            {
                design: "an app icon",
                for: "a meditation app",
                toHelp: "stressed people feel calm before the app even opens"
            },
            {
                design: "a sticker pack",
                for: "a messaging app",
                toHelp: "friends share feelings without words"
            },
            {
                design: "a menu board",
                for: "an ice cream shop",
                toHelp: "kids pick a flavor without a meltdown"
            }
        ],
        intermediate: [
            {
                design: "a billboard",
                for: "a sunscreen brand",
                toHelp: "drivers get the message in three seconds"
            },
            {
                design: "a launch stage",
                for: "a new phone",
                toHelp: "the audience remember one big feature"
            },
            {
                design: "a pop-up store",
                for: "a sneaker brand",
                toHelp: "visitors line up and post about it"
            },
            {
                design: "a festival booth",
                for: "an energy drink",
                toHelp: "festival goers stop by and try one"
            },
            {
                design: "a 5-frame Instagram story",
                for: "a travel agency",
                toHelp: "followers dream about a trip and tap to book"
            },
            {
                design: "a loyalty card",
                for: "a small bookshop",
                toHelp: "readers come back every month"
            },
            {
                design: "an adoption campaign",
                for: "an animal shelter",
                toHelp: "people fall in love with one dog and adopt"
            },
            {
                design: "a bus wrap",
                for: "a new streaming show",
                toHelp: "commuters search for the show that night"
            },
            {
                design: "an unboxing experience",
                for: "a snack subscription box",
                toHelp: "customers film the moment they open it"
            },
            {
                design: "a late-night event poster",
                for: "a science museum",
                toHelp: "teenagers spend a Friday night at the museum"
            }
        ],
        advanced: [
            {
                design: "a city-wide treasure hunt",
                for: "a sneaker launch",
                toHelp: "fans race across the city to find hidden pairs"
            },
            {
                design: "a theme park ride",
                for: "a candy brand",
                toHelp: "visitors remember the brand all day"
            },
            {
                design: "a rebrand",
                for: "a 50-year-old hardware store",
                toHelp: "young people walk in for the first time"
            },
            {
                design: "a street stunt",
                for: "a tiny climate startup",
                toHelp: "the whole city talk about them with zero ad budget"
            },
            {
                design: "a halftime show",
                for: "a soda brand",
                toHelp: "viewers still talk about it the next morning"
            },
            {
                design: "a street campaign",
                for: "a bike-sharing service",
                toHelp: "car drivers try a bike for one week"
            },
            {
                design: "a try-on filter",
                for: "a fashion brand",
                toHelp: "shoppers try outfits on their phone and share them"
            },
            {
                design: "a store of the future",
                for: "a supermarket chain",
                toHelp: "families enjoy the weekly shop"
            },
            {
                design: "a tour merch line",
                for: "a touring band",
                toHelp: "fans in every city get something unique to their city"
            },
            {
                design: "a character universe",
                for: "a kids' savings app",
                toHelp: "kids keep saving for years"
            }
        ]
    },
    "sales-pitching": {
        beginner: [
            {
                design: "a napkin sketch pitch",
                for: "a dog walking startup",
                toHelp: "an investor get the idea over one coffee"
            },
            {
                design: "a 3-panel comic",
                for: "a reusable water bottle",
                toHelp: "buyers see the problem it solves"
            },
            {
                design: "a business card",
                for: "a tattoo artist",
                toHelp: "people remember them after one meeting"
            },
            {
                design: "a demo storyboard",
                for: "a robot vacuum",
                toHelp: "shoppers see it dodge socks and cables"
            },
            {
                design: "a market stall setup",
                for: "a homemade candle brand",
                toHelp: "people walking by stop, smell and buy"
            },
            {
                design: "a before-and-after picture",
                for: "a home cleaning service",
                toHelp: "customers see the difference at a glance"
            },
            {
                design: "a price board",
                for: "a car wash",
                toHelp: "drivers choose the premium wash"
            },
            {
                design: "a flyer",
                for: "a mobile dog grooming van",
                toHelp: "owners book a visit right away"
            },
            {
                design: "a tasting tray",
                for: "a cheese shop",
                toHelp: "shoppers taste and buy their favorite"
            },
            {
                design: "a one-page poster pitch",
                for: "a school bake sale",
                toHelp: "parents buy a box for the whole class"
            }
        ],
        intermediate: [
            {
                design: "a trade show booth",
                for: "a drone startup",
                toHelp: "visitors stop and watch a live demo"
            },
            {
                design: "a 30-second ad storyboard",
                for: "an electric scooter",
                toHelp: "commuters picture themselves skipping traffic"
            },
            {
                design: "a showroom layout",
                for: "an e-bike shop",
                toHelp: "first-time buyers take a test ride"
            },
            {
                design: "a pitch in 5 sketches",
                for: "a vertical farm startup",
                toHelp: "restaurant owners order fresh greens every week"
            },
            {
                design: "a demo day stage",
                for: "a language learning robot",
                toHelp: "parents see their kid learning"
            },
            {
                design: "a comparison graphic",
                for: "a smart bike helmet",
                toHelp: "cyclists see why it is worth the price"
            },
            {
                design: "a sample kit",
                for: "a new office chair",
                toHelp: "office managers test it with their team"
            },
            {
                design: "a crowdfunding page",
                for: "a foldable kayak",
                toHelp: "backers trust it will really float"
            },
            {
                design: "a test drive route map",
                for: "an electric car dealer",
                toHelp: "drivers feel the speed and the silence"
            },
            {
                design: "a sample box",
                for: "a small tea brand",
                toHelp: "cafes put it on their menu"
            }
        ],
        advanced: [
            {
                design: "an investor pitch in 10 sketches",
                for: "a startup building floating houses",
                toHelp: "investors believe it can really work"
            },
            {
                design: "a hotel pitch",
                for: "a robot room service startup",
                toHelp: "a hotel chain try it in one hotel"
            },
            {
                design: "a city council pitch",
                for: "a rooftop garden company",
                toHelp: "councillors approve gardens on top of bus stops"
            },
            {
                design: "a stadium pitch",
                for: "a seat delivery food app",
                toHelp: "a football club let fans order food to their seat"
            },
            {
                design: "an airline pitch",
                for: "a new airplane seat design",
                toHelp: "the airline try it on one route"
            },
            {
                design: "a school pitch",
                for: "a playground design studio",
                toHelp: "principals choose a playground every kid can use"
            },
            {
                design: "a supermarket pitch",
                for: "a plant-based cheese brand",
                toHelp: "the buyer give it shelf space in 100 stores"
            },
            {
                design: "a film studio pitch",
                for: "a new movie monster",
                toHelp: "producers fund the movie"
            },
            {
                design: "a theme park pitch",
                for: "a new roller coaster",
                toHelp: "the park choose it over a cheaper ride"
            },
            {
                design: "a museum pitch",
                for: "an interactive dinosaur exhibit",
                toHelp: "the director book it for the summer"
            }
        ]
    },
    "strategy-operations": {
        beginner: [
            {
                design: "a kitchen layout",
                for: "a food truck",
                toHelp: "two cooks serve 100 tacos an hour"
            },
            {
                design: "a morning routine chart",
                for: "a family with three kids",
                toHelp: "everyone leave the house on time"
            },
            {
                design: "a seating plan",
                for: "a wedding",
                toHelp: "guests who do not know each other have fun"
            },
            {
                design: "a picnic plan",
                for: "a company picnic for 50 people",
                toHelp: "nobody forget the drinks"
            },
            {
                design: "a shelf layout",
                for: "a corner shop",
                toHelp: "customers find the milk in five seconds"
            },
            {
                design: "a packing map",
                for: "a weekend camping trip",
                toHelp: "four friends pack without arguing"
            },
            {
                design: "a chore wheel",
                for: "a shared flat",
                toHelp: "flatmates share the cleaning fairly"
            },
            {
                design: "a field trip route",
                for: "a primary school",
                toHelp: "teachers keep 30 kids together at the zoo"
            },
            {
                design: "a party plan",
                for: "a 7-year-old's birthday",
                toHelp: "parents survive two hours with 15 kids"
            },
            {
                design: "a garden plan",
                for: "a small balcony",
                toHelp: "a beginner grow tomatoes and herbs"
            }
        ],
        intermediate: [
            {
                design: "a site map",
                for: "a 3-day music festival",
                toHelp: "20,000 people move between stages without crushes"
            },
            {
                design: "a floor plan",
                for: "a busy brunch restaurant",
                toHelp: "waiters serve faster on Sunday mornings"
            },
            {
                design: "a warehouse layout",
                for: "an online toy shop",
                toHelp: "packers ship every Black Friday order on time"
            },
            {
                design: "a queue design",
                for: "a theme park ride",
                toHelp: "visitors wait less and enjoy the wait"
            },
            {
                design: "a delivery route",
                for: "a bakery with three vans",
                toHelp: "bread arrives warm before 8 am"
            },
            {
                design: "a patient flow",
                for: "a small hospital emergency room",
                toHelp: "the sickest patients are seen first"
            },
            {
                design: "a match day plan",
                for: "a football stadium",
                toHelp: "40,000 fans get in before kickoff"
            },
            {
                design: "a moving day plan",
                for: "a family moving across the country",
                toHelp: "the family and the cat arrive on the same day"
            },
            {
                design: "an office layout",
                for: "a 30-person startup",
                toHelp: "quiet workers and loud teams both feel at home"
            },
            {
                design: "a security checkpoint layout",
                for: "a holiday airport",
                toHelp: "families with kids get through calmly"
            }
        ],
        advanced: [
            {
                design: "a bike station network",
                for: "a hilly city",
                toHelp: "commuters never find their station full"
            },
            {
                design: "a base layout",
                for: "the first Mars crew",
                toHelp: "six people live and work there for a year"
            },
            {
                design: "a relief camp",
                for: "an earthquake zone",
                toHelp: "5,000 people get water, food and shelter"
            },
            {
                design: "a shooting schedule",
                for: "a one-week indie film",
                toHelp: "the crew finish on time and on budget"
            },
            {
                design: "a village plan",
                for: "an Olympic host city",
                toHelp: "athletes, fans and locals all get around"
            },
            {
                design: "a lift network",
                for: "a growing ski resort",
                toHelp: "skiers spend more time skiing than waiting"
            },
            {
                design: "a kitchen system",
                for: "a zero-waste restaurant",
                toHelp: "the kitchen throw away almost nothing"
            },
            {
                design: "a timetable",
                for: "a school with 1,000 students",
                toHelp: "students and teachers have fewer clashes"
            },
            {
                design: "a snow day plan",
                for: "a city hit by a blizzard",
                toHelp: "buses keep running the next morning"
            },
            {
                design: "a mission timeline",
                for: "a moon landing",
                toHelp: "the crew land, explore and come home safely"
            }
        ]
    },
    "data-analytics": {
        beginner: [
            {
                design: "an infographic",
                for: "a cat's typical day",
                toHelp: "cat owners laugh and share it"
            },
            {
                design: "a coffee chart",
                for: "an office's week of coffee",
                toHelp: "the team crown the biggest coffee drinker"
            },
            {
                design: "a scoreboard",
                for: "a family chore competition",
                toHelp: "kids see who is winning this week"
            },
            {
                design: "a progress chart",
                for: "a 30-day reading challenge",
                toHelp: "readers see how far they have come"
            },
            {
                design: "a weather poster",
                for: "a seaside holiday town",
                toHelp: "tourists pick the best month to visit"
            },
            {
                design: "a survey chart",
                for: "a class pizza party",
                toHelp: "the teacher order the right pizzas"
            },
            {
                design: "a step graphic",
                for: "a walking club",
                toHelp: "members compare their weekly steps"
            },
            {
                design: "a sleep chart",
                for: "a newborn baby",
                toHelp: "tired parents see when the baby actually sleeps"
            },
            {
                design: "a spending chart",
                for: "a teenager's pocket money",
                toHelp: "teens see where their money goes"
            },
            {
                design: "a year-in-music poster",
                for: "a music app",
                toHelp: "listeners discover their top artists of the year"
            }
        ],
        intermediate: [
            {
                design: "a dashboard",
                for: "a pizza restaurant",
                toHelp: "the owner know when to make more dough"
            },
            {
                design: "a bike map",
                for: "a city bike service",
                toHelp: "the team see where bikes pile up"
            },
            {
                design: "a training dashboard",
                for: "a marathon runner",
                toHelp: "runners see if they are ready for race day"
            },
            {
                design: "a match graphic",
                for: "a TV football show",
                toHelp: "viewers understand why the team lost"
            },
            {
                design: "an infographic",
                for: "a zoo's food bill",
                toHelp: "visitors see how much an elephant eats in a year"
            },
            {
                design: "an election night board",
                for: "a school student election",
                toHelp: "students follow the count live"
            },
            {
                design: "a heat map",
                for: "a supermarket",
                toHelp: "managers see where shoppers spend time"
            },
            {
                design: "a trip tracker",
                for: "a family road trip",
                toHelp: "kids see how far it is to the beach"
            },
            {
                design: "a mood chart",
                for: "a team's week",
                toHelp: "the team see how the week really felt"
            },
            {
                design: "a garden dashboard",
                for: "a smart greenhouse",
                toHelp: "gardeners know when to water and harvest"
            }
        ],
        advanced: [
            {
                design: "a live race map",
                for: "a city marathon",
                toHelp: "organizers spot problems along the route"
            },
            {
                design: "a data story",
                for: "a city's air quality over a year",
                toHelp: "residents see when and where the air is worst"
            },
            {
                design: "a control room screen",
                for: "a music festival",
                toHelp: "the team see crowds, queues and weather at once"
            },
            {
                design: "an interactive tour map",
                for: "a band's ten years of concerts",
                toHelp: "fans explore every city and setlist"
            },
            {
                design: "a pit wall dashboard",
                for: "a Formula 1 team",
                toHelp: "engineers decide when to pit"
            },
            {
                design: "a delay map",
                for: "a busy airport",
                toHelp: "travelers understand why their flight is late"
            },
            {
                design: "a level funnel",
                for: "a mobile puzzle game",
                toHelp: "designers see which level makes players quit"
            },
            {
                design: "a wildlife tracker",
                for: "a national park",
                toHelp: "rangers follow a wolf pack without disturbing it"
            },
            {
                design: "a neighborhood dashboard",
                for: "a city's recycling program",
                toHelp: "residents see if their street is improving"
            },
            {
                design: "a voyage map",
                for: "a sailing ship crossing the Atlantic",
                toHelp: "viewers follow the trip day by day"
            }
        ]
    }
};
