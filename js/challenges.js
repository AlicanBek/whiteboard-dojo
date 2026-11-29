// All Dojo challenges, shared by the home page and the Dojo page.
//
// Each one reads as a sentence: Design <design> for <for>, to help <toHelp>.
// Keep them concrete and drawable in about 20 minutes: a real product, a real person,
// one clear moment. Beginner is one screen or artifact, intermediate a flow with a
// tension, advanced two sides or a hard constraint.
const challenges = {
    "product-ux-design": {
        beginner: [
            {
                design: "a sign-up screen",
                for: "a running app",
                toHelp: "first-time runners get to their first run in under a minute"
            },
            {
                design: "a fridge-to-dinner screen",
                for: "a recipe app",
                toHelp: "tired parents plan dinner from what is already in the fridge"
            },
            {
                design: "a profile page",
                for: "a book swap app",
                toHelp: "neighbors see which books they can borrow from each other"
            },
            {
                design: "a search results screen",
                for: "a plant shop app",
                toHelp: "new plant owners find plants that survive in a dark apartment"
            },
            {
                design: "a notification settings screen",
                for: "a meditation app",
                toHelp: "stressed workers get reminders that do not feel like nagging"
            },
            {
                design: "a wishlist",
                for: "a secondhand furniture app",
                toHelp: "bargain hunters hear when a saved item drops in price"
            },
            {
                design: "a first-day welcome screen",
                for: "a habit tracker",
                toHelp: "new users pick one small habit instead of ten"
            },
            {
                design: "a daily mood check-in",
                for: "a journaling app",
                toHelp: "teenagers log how they feel without typing a word"
            },
            {
                design: "a home screen",
                for: "a smart home app",
                toHelp: "grandparents turn on the lights and heating with one tap"
            },
            {
                design: "a streak celebration screen",
                for: "a language learning app",
                toHelp: "learners feel proud after 30 days in a row"
            }
        ],
        intermediate: [
            {
                design: "a checkout flow",
                for: "a grocery delivery app",
                toHelp: "older shoppers with weak eyesight order without help"
            },
            {
                design: "a shared playlist feature",
                for: "a music app",
                toHelp: "friends on a road trip take turns picking songs"
            },
            {
                design: "a weekly dashboard",
                for: "a time tracker for freelancers",
                toHelp: "freelancers see which clients are worth keeping"
            },
            {
                design: "a meal planner",
                for: "a family nutrition app",
                toHelp: "a family with one vegan, one picky eater and one allergy plan a week of dinners"
            },
            {
                design: "a booking flow",
                for: "a dog walking app",
                toHelp: "busy owners find a trusted walker for tomorrow morning"
            },
            {
                design: "a reviews and ratings section",
                for: "a holiday rental site",
                toHelp: "travelers trust a place they have never seen"
            },
            {
                design: "a group trip planner",
                for: "a travel app",
                toHelp: "five friends agree on dates, budget and a destination"
            },
            {
                design: "a gift finder",
                for: "a shopping app",
                toHelp: "people who are bad at gifts find something thoughtful in five minutes"
            },
            {
                design: "a volunteer matching screen",
                for: "a volunteering app",
                toHelp: "people offer real skills, like design or cooking, to local charities"
            },
            {
                design: "a 5-minute lesson player",
                for: "a learning app",
                toHelp: "commuters finish a lesson between two metro stops"
            }
        ],
        advanced: [
            {
                design: "a shift handover board",
                for: "a hospital ward app",
                toHelp: "day and night nurses pass on patient updates without missing anything"
            },
            {
                design: "a content moderation queue",
                for: "a social platform",
                toHelp: "moderators decide hard cases fast without burning out"
            },
            {
                design: "a shared money dashboard",
                for: "a banking app",
                toHelp: "couples split some costs and keep others private"
            },
            {
                design: "a role-based admin panel",
                for: "a school management tool",
                toHelp: "teachers, parents and principals each see only what they need"
            },
            {
                design: "an emergency coordination map",
                for: "a city emergency service",
                toHelp: "fire, police and ambulance teams share one picture during a flood"
            },
            {
                design: "an offline-first field app",
                for: "a vaccination program",
                toHelp: "health workers in villages with no signal record visits and sync later"
            },
            {
                design: "a recommendations screen",
                for: "a video streaming app",
                toHelp: "viewers see why something was recommended and change it"
            },
            {
                design: "a consent center",
                for: "a health records app",
                toHelp: "patients choose which doctors and researchers can see their data"
            },
            {
                design: "a self-checkout kiosk",
                for: "a supermarket chain",
                toHelp: "first-time users finish their shopping without calling staff"
            },
            {
                design: "an accessibility mode",
                for: "a ride hailing app",
                toHelp: "blind riders request, find and get into the right car"
            }
        ]
    },
    "marketing-growth": {
        beginner: [
            {
                design: "an Instagram post series",
                for: "a neighborhood bakery",
                toHelp: "regulars find out what comes out of the oven each morning"
            },
            {
                design: "a monthly newsletter",
                for: "a book club",
                toHelp: "members remember the next meeting and actually finish the book"
            },
            {
                design: "a referral card",
                for: "a coffee bean subscription",
                toHelp: "happy customers invite one friend this month"
            },
            {
                design: "a content calendar",
                for: "a small yoga studio",
                toHelp: "the owner post three times a week without stress"
            },
            {
                design: "a testimonial section",
                for: "a local plumber's website",
                toHelp: "first-time visitors trust them enough to call"
            },
            {
                design: "a slow-morning promotion",
                for: "a coffee shop loyalty app",
                toHelp: "the owner fill empty tables between 9 and 11 am"
            },
            {
                design: "a photo sharing campaign",
                for: "a pet food brand",
                toHelp: "owners share photos of their pets with the product"
            },
            {
                design: "a welcome email series",
                for: "an online guitar course",
                toHelp: "new students play their first song in week one"
            },
            {
                design: "a birthday reward",
                for: "a skincare subscription box",
                toHelp: "customers feel remembered and stay another year"
            },
            {
                design: "a TikTok video series",
                for: "a secondhand clothing shop",
                toHelp: "Gen Z shoppers discover the shop through outfit videos"
            }
        ],
        intermediate: [
            {
                design: "a launch landing page",
                for: "a new budgeting app",
                toHelp: "visitors understand it in five seconds and start a free trial"
            },
            {
                design: "a fundraising campaign",
                for: "an animal shelter",
                toHelp: "adopters, donors and volunteers each find their way to help"
            },
            {
                design: "an invite loop",
                for: "a group chat app",
                toHelp: "each new user bring their whole friend group along"
            },
            {
                design: "a search content plan",
                for: "an accounting tool for small businesses",
                toHelp: "shop owners find it when they search for tax help"
            },
            {
                design: "an influencer program",
                for: "a protein snack startup",
                toHelp: "skeptical gym-goers give the product a try"
            },
            {
                design: "a win-back campaign",
                for: "a mobile puzzle game",
                toHelp: "players who left 30 days ago come back for one more level"
            },
            {
                design: "a podcast ad",
                for: "a boutique travel agency",
                toHelp: "listeners book a trip they would never plan alone"
            },
            {
                design: "a contributor program",
                for: "an open source project",
                toHelp: "casual users make their first contribution"
            },
            {
                design: "a neighborhood launch plan",
                for: "a grocery delivery app",
                toHelp: "the first 1,000 households in a new area place an order"
            },
            {
                design: "a customer journey map",
                for: "a credit card for students",
                toHelp: "first-time cardholders build good habits and stay"
            }
        ],
        advanced: [
            {
                design: "a cart recovery flow",
                for: "an online furniture store",
                toHelp: "shoppers who left a sofa in their cart come back and buy it"
            },
            {
                design: "a growth experiment board",
                for: "a fintech startup",
                toHelp: "the team pick which 5 of 40 ideas to test first"
            },
            {
                design: "an ambassador program",
                for: "a developer tools company",
                toHelp: "developers who love the product spread it inside their companies"
            },
            {
                design: "a zero-budget campaign",
                for: "a climate startup",
                toHelp: "a team of two reach 100,000 people without paying for ads"
            },
            {
                design: "a measurement plan",
                for: "a consumer app with no tracking cookies",
                toHelp: "marketers know which campaigns work while respecting privacy"
            },
            {
                design: "a rebrand rollout",
                for: "a 50-year-old family hardware store",
                toHelp: "loyal older customers stay while younger ones start coming in"
            },
            {
                design: "a city expansion playbook",
                for: "a food delivery startup",
                toHelp: "the team launch in 10 new cities on a small budget"
            },
            {
                design: "a thought leadership plan",
                for: "a B2B AI startup",
                toHelp: "the founder become a voice people quote and invite to speak"
            },
            {
                design: "a friends challenge campaign",
                for: "a fitness app with a smartwatch",
                toHelp: "friends push each other across the watch, the app and social media"
            },
            {
                design: "a trend response playbook",
                for: "a snack brand for Gen Z",
                toHelp: "the social team join viral moments within hours without looking forced"
            }
        ]
    },
    "sales-pitching": {
        beginner: [
            {
                design: "a 60-second pitch",
                for: "a babysitting app for busy parents",
                toHelp: "a founder explain the idea to a stranger at a meetup"
            },
            {
                design: "a demo flow",
                for: "a to-do list app",
                toHelp: "a salesperson show the three features people love most"
            },
            {
                design: "a cold email",
                for: "a website builder for restaurants",
                toHelp: "restaurant owners agree to a 15-minute call"
            },
            {
                design: "a discovery call plan",
                for: "a small branding studio",
                toHelp: "the studio learn what a new client really needs"
            },
            {
                design: "a follow-up email sequence",
                for: "a freelance web designer",
                toHelp: "potential clients still remember them a week after the first chat"
            },
            {
                design: "a price conversation",
                for: "a wedding photographer",
                toHelp: "the photographer state their price without apologizing"
            },
            {
                design: "a LinkedIn message",
                for: "a tech recruiter",
                toHelp: "engineers reply instead of ignoring it"
            },
            {
                design: "a demo booking page",
                for: "a scheduling tool",
                toHelp: "visitors book a demo in two clicks"
            },
            {
                design: "a referral ask",
                for: "a real estate agent",
                toHelp: "happy buyers introduce friends who are about to move"
            },
            {
                design: "a market stall pitch",
                for: "a homemade candle brand",
                toHelp: "people walking by stop, smell and buy within a minute"
            }
        ],
        intermediate: [
            {
                design: "a sales deck",
                for: "an HR software",
                toHelp: "a CFO see how it pays for itself within a year"
            },
            {
                design: "an objection map",
                for: "a premium online coaching program",
                toHelp: "prospects who say \"too expensive\" see the real value"
            },
            {
                design: "a battle card",
                for: "a CRM sales team",
                toHelp: "reps answer \"why not the cheaper competitor?\" with confidence"
            },
            {
                design: "a value pitch",
                for: "a custom software agency",
                toHelp: "clients compare the price with the cost of doing nothing"
            },
            {
                design: "a negotiation plan",
                for: "an office space broker",
                toHelp: "the broker close a lease between a landlord and a growing startup"
            },
            {
                design: "a champion kit",
                for: "an enterprise sales rep",
                toHelp: "an internal fan convince their own boss"
            },
            {
                design: "a donor pitch",
                for: "a school meals charity",
                toHelp: "donors feel the story and trust the numbers"
            },
            {
                design: "a pilot proposal",
                for: "a data consulting firm",
                toHelp: "a cautious client say yes to a small 6-week trial"
            },
            {
                design: "a hospital pitch",
                for: "a patient scheduling tool",
                toHelp: "doctors, nurses and administrators each see what is in it for them"
            },
            {
                design: "a renewal conversation",
                for: "a software customer success team",
                toHelp: "customers who barely use the product renew and grow"
            }
        ],
        advanced: [
            {
                design: "an account map",
                for: "a software vendor selling to a large bank",
                toHelp: "the team win over 12 decision makers one by one"
            },
            {
                design: "a seed investor pitch",
                for: "an early startup raising €2M",
                toHelp: "investors believe in the story within 10 slides"
            },
            {
                design: "a partnership proposal",
                for: "a booking platform and a hotel chain",
                toHelp: "both sides see how they earn more together"
            },
            {
                design: "a board pitch",
                for: "a consulting firm",
                toHelp: "skeptical board members approve a big reorganization"
            },
            {
                design: "a market entry playbook",
                for: "a software company entering Japan",
                toHelp: "sales reps adapt their pitch to a different business culture"
            },
            {
                design: "a new category pitch",
                for: "a startup selling a kind of product nobody has seen",
                toHelp: "prospects realize they have a problem worth solving"
            },
            {
                design: "a crisis call script",
                for: "a cybersecurity firm",
                toHelp: "a panicked company hire them in the middle of an attack"
            },
            {
                design: "a public tender plan",
                for: "a smart traffic light company",
                toHelp: "three city departments agree on one joint purchase"
            },
            {
                design: "a marketplace pitch",
                for: "a wholesale platform for restaurants",
                toHelp: "owners change how they have bought supplies for 20 years"
            },
            {
                design: "a price increase announcement",
                for: "a popular design tool",
                toHelp: "loyal customers accept a higher price without leaving"
            }
        ]
    },
    "strategy-operations": {
        beginner: [
            {
                design: "a project timeline",
                for: "a website redesign",
                toHelp: "designers, developers and the client stay on the same page"
            },
            {
                design: "a support playbook",
                for: "a five-person support team",
                toHelp: "every customer get the same quality answer"
            },
            {
                design: "a weekly workload board",
                for: "a small marketing agency",
                toHelp: "the team share client work fairly"
            },
            {
                design: "a meeting format",
                for: "a remote startup",
                toHelp: "the team finish weekly meetings in 30 minutes with clear next steps"
            },
            {
                design: "an inventory system",
                for: "a small bookstore",
                toHelp: "the owner never run out of bestsellers"
            },
            {
                design: "a client onboarding checklist",
                for: "a freelance consultant",
                toHelp: "every new project start smoothly"
            },
            {
                design: "a capacity plan",
                for: "a 10-person design studio",
                toHelp: "the studio get through busy months without burnout"
            },
            {
                design: "a prioritization matrix",
                for: "a product team with 50 feature requests",
                toHelp: "the team choose what to build next"
            },
            {
                design: "an opening routine",
                for: "a small restaurant",
                toHelp: "every shift start the same way, whoever opens"
            },
            {
                design: "a supplier scorecard",
                for: "a small furniture workshop",
                toHelp: "the owner pick reliable wood suppliers"
            }
        ],
        intermediate: [
            {
                design: "a quarterly goals board",
                for: "a fast-growing startup",
                toHelp: "five teams pull in the same direction"
            },
            {
                design: "a tool comparison",
                for: "an operations team choosing a CRM",
                toHelp: "the team decide without endless debate"
            },
            {
                design: "a city launch checklist",
                for: "a scooter rental company",
                toHelp: "the team open in a new city within 30 days"
            },
            {
                design: "a peak season plan",
                for: "an online toy shop",
                toHelp: "the team get through Black Friday without losing orders"
            },
            {
                design: "a delivery network sketch",
                for: "a coffee brand that sells online",
                toHelp: "customers get fresh beans while shipping costs drop"
            },
            {
                design: "a hybrid work policy",
                for: "an office-first company",
                toHelp: "people keep the culture and gain flexibility"
            },
            {
                design: "a launch day plan",
                for: "a software company with five departments",
                toHelp: "engineering, marketing, sales and support ship on the same day"
            },
            {
                design: "a customer health score",
                for: "a B2B subscription company",
                toHelp: "account managers spot at-risk customers early"
            },
            {
                design: "a responsibility chart",
                for: "a company where people have two managers",
                toHelp: "everyone know who decides what"
            },
            {
                design: "a post-incident review",
                for: "a payments app after an outage",
                toHelp: "the team learn from the outage without blaming anyone"
            }
        ],
        advanced: [
            {
                design: "a digital shift plan",
                for: "a print newspaper",
                toHelp: "the newsroom grow online subscribers while print revenue falls"
            },
            {
                design: "a merger plan",
                for: "two software companies joining",
                toHelp: "teams combine tools, processes and cultures in 100 days"
            },
            {
                design: "a three-year roadmap",
                for: "a startup preparing to go public",
                toHelp: "leaders balance growth with profitability"
            },
            {
                design: "a seller rules system",
                for: "a marketplace with a million sellers",
                toHelp: "the platform keep quality high without scaring off small sellers"
            },
            {
                design: "a cost reset plan",
                for: "a public company under investor pressure",
                toHelp: "leaders cut costs while still funding new bets"
            },
            {
                design: "an operating model",
                for: "a company with offices in 30 countries",
                toHelp: "teams work the same way despite different labor laws"
            },
            {
                design: "a net zero plan",
                for: "a group of factories",
                toHelp: "the company cut emissions without stopping production"
            },
            {
                design: "a response strategy",
                for: "an old bank facing a mobile-only rival",
                toHelp: "the bank fight back with what it already does well"
            },
            {
                design: "a compliance map",
                for: "a fintech becoming a bank",
                toHelp: "the team meet the rules in five countries at once"
            },
            {
                design: "an innovation lab model",
                for: "a large tech company",
                toHelp: "small teams take wild bets while staying accountable"
            }
        ]
    },
    "data-analytics": {
        beginner: [
            {
                design: "a growth dashboard",
                for: "a YouTube creator",
                toHelp: "the creator see which videos bring new subscribers"
            },
            {
                design: "a daily sales report",
                for: "a corner shop",
                toHelp: "the owner spot best sellers and slow days"
            },
            {
                design: "an app review summary",
                for: "a weather app with 2,000 reviews",
                toHelp: "the team find the top three complaints"
            },
            {
                design: "a website traffic report",
                for: "a personal portfolio site",
                toHelp: "the owner see which projects visitors look at"
            },
            {
                design: "an expense tracker",
                for: "a freelancer's business",
                toHelp: "the freelancer see where the money goes each month"
            },
            {
                design: "a post performance report",
                for: "a local restaurant's Instagram",
                toHelp: "the owner learn which posts bring people in"
            },
            {
                design: "a sign-up funnel",
                for: "a free ebook landing page",
                toHelp: "the marketer see where visitors give up"
            },
            {
                design: "a satisfaction scorecard",
                for: "a hair salon",
                toHelp: "the owner spot unhappy customers before they leave"
            },
            {
                design: "a sprint summary",
                for: "a small product team",
                toHelp: "the manager see what is blocked and why"
            },
            {
                design: "a newsletter report",
                for: "a growing newsletter",
                toHelp: "the writer learn which topics readers open and click"
            }
        ],
        intermediate: [
            {
                design: "a retention chart",
                for: "a meal kit subscription",
                toHelp: "the team see when and why customers cancel"
            },
            {
                design: "an A/B test plan",
                for: "an online shoe store's product page",
                toHelp: "the team know which version really sells more"
            },
            {
                design: "customer segments",
                for: "a project management tool",
                toHelp: "marketers send the right message to each group"
            },
            {
                design: "a funnel breakdown",
                for: "a car insurance quote site",
                toHelp: "the team find the step where most people quit"
            },
            {
                design: "a revenue forecast",
                for: "a growing software company",
                toHelp: "the founders plan next year's hiring"
            },
            {
                design: "a customer value calculator",
                for: "a razor subscription",
                toHelp: "marketers know how much they can spend to win a customer"
            },
            {
                design: "a feature usage map",
                for: "a note-taking app",
                toHelp: "product managers see which features nobody uses"
            },
            {
                design: "a seasonality dashboard",
                for: "a fashion retailer",
                toHelp: "buyers order the right stock before each season"
            },
            {
                design: "a channel contribution report",
                for: "a marketing team",
                toHelp: "the team see which channels really bring customers"
            },
            {
                design: "an onboarding drop-off analysis",
                for: "a banking app",
                toHelp: "the team fix the step where new users give up"
            }
        ],
        advanced: [
            {
                design: "a churn early warning system",
                for: "a streaming service",
                toHelp: "the retention team reach unhappy subscribers before they cancel"
            },
            {
                design: "a delivery time predictor",
                for: "a food delivery app",
                toHelp: "customers get honest arrival times, even in the rain"
            },
            {
                design: "an anomaly alert dashboard",
                for: "a busy online store",
                toHelp: "the on-call team catch problems before customers notice"
            },
            {
                design: "an experiment readout",
                for: "a product team that shipped a redesign in December",
                toHelp: "leaders tell whether growth came from the redesign or the holidays"
            },
            {
                design: "a surge pricing model",
                for: "a ride hailing app",
                toHelp: "riders and drivers both find the price fair at rush hour"
            },
            {
                design: "a fraud review queue",
                for: "a payments company",
                toHelp: "analysts stop fraud without blocking honest customers"
            },
            {
                design: "a recommendation quality report",
                for: "a music streaming app",
                toHelp: "the team see if recommendations help people discover new artists"
            },
            {
                design: "a supply and demand dashboard",
                for: "a freelancer marketplace",
                toHelp: "the team balance client demand and freelancer supply"
            },
            {
                design: "a personalized homepage plan",
                for: "a news site",
                toHelp: "readers get relevant stories without missing the big news of the day"
            },
            {
                design: "a data quality checklist",
                for: "a company with 200 data sources",
                toHelp: "analysts trust the numbers in every report"
            }
        ]
    }
};
