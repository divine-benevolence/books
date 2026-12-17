/* ==========================================================================
   The Almanack of Naval Ravikant — Eric Jorgenson (2020)

   The index, the gist of each chapter and my take. The book is given away
   free by its author (navalmanack.com). Everything here is a summary in
   plain words; the few lines in quotation marks are short and are the ones
   the book itself sets apart. Page numbers follow the free PDF edition.

   Shape of this file (copy it for the next book):
     index   lede, format, stopped { page, after: chapter slug, label, short }
     author  title, lede
     parts   [{ id, label, title, gist, sections: [{ title, page, chapters: [
               { slug, title, pages: [first, last], status: read|skimmed|unread,
                 line (one line for the index), gist, keys: [html],
                 emphasis: [{ text, quote: true|false, page }],
                 highlights: [{ text, colour: yellow|green|blue|pink, note, page }],
                 notes: [text], bookmarks: [page] } ] }] }]
     extras  [{ slug, title, page, status, line, gist, list }]
     ideas   [{ term, refs: [{ slug, page, note }] }]
     take    headline, lede, oneLine, verdicts, body, pull, pullAfter,
             stuck { text, why, slug }, forWhom, written, placeholder
   ========================================================================== */

export default {
  index: {
    lede: 'Naval Ravikant’s ideas on wealth and happiness, gathered by Eric Jorgenson from a decade of tweets, podcasts and essays. Two parts, five sections, thirty-six short chapters. I read the wealth half closely and set the book aside early in the happiness half.',
    format: 'free edition, 242 pp.',
    stopped: { page: 133, after: 'happiness-is-a-choice', label: 'Set aside here · p. 133 — the second half stopped helping', short: 'set aside at p. 133' },
  },

  author: {
    title: 'The gist, chapter by chapter',
    lede: 'What each chapter is for, in plain words, with the lines the book sets apart in the margin. Chapters I haven’t read are summarised too, so the index still works as a map of the whole book.',
  },

  parts: [
    /* ------------------------------------------------------------ front */
    {
      id: 'front', label: 'Front matter', title: 'Before Naval speaks',
      gist: 'How the book was made, and who it is about.',
      sections: [{
        title: 'Opening pages', page: 13, chapters: [
          {
            slug: 'foreword', title: 'Foreword (Tim Ferriss)', pages: [13, 16], status: 'skimmed',
            line: 'Why Naval’s short sentences carry so much weight.',
            gist: 'Tim Ferriss introduces Naval as the rare investor-philosopher whose advice survives being compressed into a tweet — and argues that its density is the point: each line is meant to be unpacked slowly.',
          },
          {
            slug: 'erics-note', title: 'Eric’s Note (About This Book)', pages: [17, 20], status: 'skimmed',
            line: 'A curated collection, not a book Naval wrote.',
            gist: 'Eric Jorgenson explains the method: he collected Naval’s words from tweets, talks and interviews and arranged them by theme, with sources at the back. Read it in any order; dip in where you need it.',
            keys: ['Everything is in Naval’s own words, lightly edited and arranged.', 'Bracketed numbers point to the original source at the back of the book.'],
          },
          {
            slug: 'timeline', title: 'Timeline of Naval Ravikant', pages: [21, 22], status: 'skimmed',
            line: 'From a poor kid in India to founder and angel investor.',
            gist: 'A one-page life: immigrant childhood in New York, Dartmouth, early start-ups (Epinions, Vast), co-founding AngelList, and early investments in companies such as Twitter and Uber.',
          },
          {
            slug: 'in-his-own-words', title: 'Now, here is Naval in his own words', pages: [23, 28], status: 'read',
            line: 'The two themes, and why they belong together.',
            gist: 'A short bridge into the book: wealth and happiness are both skills, both can be learned, and getting the first without the second is a poor trade.',
          },
        ],
      }],
    },

    /* ----------------------------------------------------------- wealth */
    {
      id: 'wealth', label: 'Part I', title: 'Wealth',
      gist: 'How wealth is created — and the judgment that decides what to do with it. Not how to get lucky; how to get rich without needing luck.',
      sections: [
        {
          title: 'Building Wealth', page: 29, chapters: [
            {
              slug: 'understand-how-wealth-is-created', title: 'Understand How Wealth Is Created', pages: [30, 39], status: 'read',
              line: 'Wealth earns while you sleep; money and status are different games.',
              gist: 'The core of the book, built around Naval’s “How to Get Rich (without getting lucky)” thread. <em>Wealth</em> is assets that keep earning while you sleep — businesses, code, media, property. <em>Money</em> is just how wealth moves. <em>Status</em> is your rank in a hierarchy, and status games are zero-sum. Wealth creation is positive-sum, so it can be pursued ethically, and it rewards giving society what it wants but doesn’t yet know how to get, at scale.',
              keys: [
                'Seek wealth, not money or status.',
                'You won’t get rich renting out your time — you need ownership.',
                'The tools are <b>specific knowledge</b>, <b>accountability</b> and <b>leverage</b>; the later chapters take them one at a time.',
                'Learn to sell and learn to build; someone who can do both is very hard to stop.',
              ],
              emphasis: [
                { text: 'Seek wealth, not money or status.', quote: true, page: 31 },
                { text: 'Learn to sell. Learn to build.', quote: true, page: 32 },
                { text: 'Turn yourself into a product: find what only you do well, then scale it with leverage.', quote: false, page: 37 },
              ],
            },
            {
              slug: 'find-and-build-specific-knowledge', title: 'Find and Build Specific Knowledge', pages: [40, 45], status: 'read',
              line: 'Knowledge that can’t be taught in a course — found by following curiosity.',
              gist: 'Specific knowledge is the kind no school can train into you, because if it could be taught, someone cheaper could be taught it too. It comes from following your genuine curiosity, often feels like play to you while looking like work to others, and is usually learned by apprenticeship or on the frontier of a field. It is very personal: a blend of talents nobody else has in quite the same mix.',
              keys: [
                'If society can train you, it can train someone else to replace you.',
                'Follow curiosity, not what is fashionable — the combination you end up with is your edge.',
                'Become the best in the world at what you do; keep redefining what you do until that is true.',
              ],
              emphasis: [
                { text: 'No one can compete with you on being you.', quote: true, page: 41 },
                { text: 'Being able to learn whatever you set your mind to matters more than any one skill you already have.', quote: false, page: 45 },
              ],
            },
            {
              slug: 'play-long-term-games', title: 'Play Long-Term Games with Long-Term People', pages: [46, 49], status: 'read',
              line: 'All the big returns compound — so pick people you can keep working with.',
              gist: 'Every large return in life — money, relationships, knowledge — comes from compounding, and compounding needs time. That makes your choice of partners decisive: people who are intelligent, energetic and, above all, have integrity. A reputation for keeping your word is itself an asset that compounds.',
              keys: [
                'Choose partners for intelligence, energy and integrity — and if integrity is missing, the other two will hurt you.',
                'Trust lets deals happen quickly; distrust adds friction to everything.',
                'Avoid cynics and short-term thinkers, however clever.',
              ],
              emphasis: [
                { text: 'Play long-term games with long-term people.', quote: true, page: 46 },
              ],
            },
            {
              slug: 'take-on-accountability', title: 'Take on Accountability', pages: [50, 52], status: 'read',
              line: 'Put your name on the risk; society pays for it.',
              gist: 'Taking a risk under your own name means you can fail publicly — which is exactly why the reward follows. Accountability earns credibility, and credibility earns leverage: people give capital and responsibility to those who are visibly answerable for the outcome.',
              keys: ['Embrace risk under your own name; the upside comes with it.', 'Being answerable for an outcome is what lets people trust you with leverage.'],
              emphasis: [{ text: 'The more you are on the hook for, the more the world is willing to put in your hands.', quote: false, page: 51 }],
            },
            {
              slug: 'build-or-buy-equity', title: 'Build or Buy Equity in a Business', pages: [53, 54], status: 'read',
              line: 'Without ownership there is no upside.',
              gist: 'If you are paid for your inputs — hours — your income is capped. Ownership (equity in a business, whether built or bought) is what lets income detach from time. Financial freedom comes through owning a piece of something that grows.',
              keys: ['Employees are paid for inputs; owners are paid for outputs.', 'Equity is how you get paid while you sleep.'],
              emphasis: [{ text: 'Paid by the hour, you stop earning when you stop working; ownership keeps earning while you are on holiday.', quote: false, page: 53 }],
            },
            {
              slug: 'find-a-position-of-leverage', title: 'Find a Position of Leverage', pages: [55, 66], status: 'read',
              line: 'Labour, capital — and code and media, which need no one’s permission.',
              gist: 'Fortunes need leverage. The old forms are labour (people working for you — messy to manage) and capital (other people’s money — needs a track record). The new form is products with almost no cost to copy: software and media. These need nobody’s permission, which is why they have created so many new fortunes. Judgment applied through leverage is what multiplies outcomes.',
              keys: [
                'Three kinds of leverage: <b>labour</b>, <b>capital</b>, and <b>products with no marginal cost</b> (code and media).',
                'Code and media are permissionless — you don’t need anyone to say yes.',
                'Fewer, better decisions applied through leverage beat more hours.',
              ],
              emphasis: [
                { text: 'Code and media are permissionless leverage.', quote: true, page: 59 },
                { text: 'Leverage multiplies judgment — the good decisions and the bad ones alike.', quote: false, page: 35 },
              ],
            },
            {
              slug: 'get-paid-for-your-judgment', title: 'Get Paid for Your Judgment', pages: [67, 68], status: 'read',
              line: 'At the top, you are paid for being right, not for hours.',
              gist: 'With enough leverage behind a decision, a small edge in judgment is worth an enormous amount — which is why the people with the best track records are paid out of all proportion to their time. Demonstrated judgment (credibility) is what earns the leverage in the first place.',
              keys: ['A little better judgment, multiplied by a lot of leverage, is a lot of money.', 'Track record is how judgment becomes visible.'],
            },
            {
              slug: 'prioritize-and-focus', title: 'Prioritize and Focus', pages: [69, 75], status: 'read',
              line: 'Price your hour high and refuse what falls below it.',
              gist: 'Set an aspirational hourly rate — far above what you earn now — and outsource or drop anything worth less. Say no often. Work hard, but in intense sprints on the right things rather than at a steady grind; what you work on and who you work with matter more than effort.',
              keys: ['Pick an aspirational hourly rate and act like it.', 'A busy calendar is not a sign of importance.', 'Who and what you work on outweigh how hard you work.'],
              emphasis: [{ text: 'Value your time like you are already worth far more than you are paid.', quote: false, page: 70 }],
            },
            {
              slug: 'find-work-that-feels-like-play', title: 'Find Work That Feels Like Play', pages: [76, 81], status: 'read',
              line: 'Authenticity escapes competition; what feels like play compounds.',
              gist: 'If the work feels like play to you, you will outlast everyone for whom it is work — and nobody can out-compete you at being yourself. Follow the things you would do anyway. Retirement, on this view, isn’t an age: it is the day you stop sacrificing today for an imagined tomorrow.',
              keys: ['Escape competition through authenticity.', 'Retirement is when you stop trading the present for an imagined future.'],
              emphasis: [{ text: 'Look for the work other people see as effort and you experience as play.', quote: false, page: 80 }],
            },
            {
              slug: 'how-to-get-lucky', title: 'How to Get Lucky', pages: [82, 86], status: 'read',
              line: 'Four kinds of luck — build the kind that finds you.',
              gist: 'Luck comes in four kinds: blind luck; luck from motion (hustle that stirs up chances); luck from preparation (being ready to notice); and luck from character — becoming so distinctly good at something that opportunities seek you out. The last is the one worth building, because it is the one you control.',
              keys: ['Blind luck · hustle · preparation · character.', 'Be the obvious person to call for one specific thing.'],
              emphasis: [{ text: 'The best luck is the kind that finds you because of who you have become.', quote: false, page: 83 }],
            },
            {
              slug: 'be-patient', title: 'Be Patient', pages: [87, 92], status: 'read',
              line: 'Great people get great outcomes — eventually.',
              gist: 'Wealth takes far longer than anyone wants. Naval notes that nearly every capable, dedicated person he met early in his career ended up very successful — just never on the timescale they hoped. Apply specific knowledge with leverage, keep going, and the result arrives.',
              keys: ['Be impatient with actions and patient with results.', 'Compounding needs years, not quarters.'],
              emphasis: [{ text: 'Apply specific knowledge with leverage and eventually, you will get what you deserve.', quote: true, page: 88 }],
            },
          ],
        },
        {
          title: 'Building Judgment', page: 93, chapters: [
            {
              slug: 'judgment', title: 'Judgment', pages: [94, 94], status: 'read',
              line: 'Wisdom is knowing the long-term consequences of what you do.',
              gist: 'A one-page frame for the section: wisdom is understanding the long-term consequences of your actions, and judgment is wisdom applied to outside problems. In a leveraged world it is the most valuable skill — and the hardest to measure.',
            },
            {
              slug: 'how-to-think-clearly', title: 'How to Think Clearly', pages: [95, 100], status: 'read',
              line: 'Understand the basics deeply; notice when you want something to be true.',
              gist: 'Clear thinkers understand the fundamentals so well they can explain them simply, and they trust their own reasoning rather than credentials. The main enemy of clarity is desire: wanting an answer bends what you see. Ego and emotion cloud judgment, so make room for quiet and time alone to think.',
              keys: ['Know the basics at a first-principles level.', 'Simple words are a sign of understanding, not its absence.', 'Be suspicious of conclusions you badly want.'],
              emphasis: [{ text: 'Clear thinkers appeal to their own authority.', quote: true, page: 96 }],
            },
            {
              slug: 'shed-your-identity', title: 'Shed Your Identity to See Reality', pages: [101, 102], status: 'read',
              line: 'Every label you adopt is a belief you can no longer examine.',
              gist: 'The more you identify with a group, a politics or a creed, the more conclusions arrive pre-packaged and the less clearly you can see. Hold beliefs loosely, keep your identity small, and you can change your mind when the facts change.',
            },
            {
              slug: 'decision-making', title: 'Learn the Skills of Decision-Making', pages: [103, 105], status: 'read',
              line: 'Decision-making is the skill underneath all the others.',
              gist: 'Life is a long series of decisions, so getting a little better at deciding pays off everywhere. Use simple models, learn from your mistakes without the emotion, and remember that the more you genuinely know about something, the less you need to hedge.',
              emphasis: [{ text: 'Spreading your bets is for what you don’t understand; deep knowledge earns the right to concentrate.', quote: false, page: 106 }],
            },
            {
              slug: 'collect-mental-models', title: 'Collect Mental Models', pages: [106, 113], status: 'read',
              line: 'A small toolkit of models that explain most of what happens.',
              gist: 'Naval’s working set: <b>evolution</b>, <b>inversion</b> (avoid stupidity before chasing brilliance), <b>complexity theory</b> (the limits of prediction), <b>economics</b> including the principal–agent problem, <b>compound interest</b>, <b>basic maths and probability</b>, <b>black swans</b>, <b>calculus</b> (rates of change), and Popper’s <b>falsifiability</b>. Two personal rules close it: if you can’t decide, the answer is no; and when choosing between paths, take the one that is harder now.',
              keys: [
                'Inversion: work out what would guarantee failure, then avoid it.',
                'Principal–agent: people act for themselves, not for whoever employs them — align incentives with ownership.',
                'If you can’t decide, the answer is no.',
                'Run uphill: prefer the choice that is more painful in the short term.',
              ],
              emphasis: [
                { text: 'If you can’t decide, the answer is no.', quote: true, page: 111 },
                { text: 'When two paths look equal, take the one that is harder now; it is usually the better one later.', quote: false, page: 112 },
              ],
            },
            {
              slug: 'learn-to-love-to-read', title: 'Learn to Love to Read', pages: [114, 126], status: 'read',
              line: 'Read what you love; skim, skip and drop what bores you.',
              gist: 'Reading is the meta-skill behind everything else, and the means of learning are now abundant — it is the desire that is scarce. Naval’s method is loose on purpose: start at the beginning, move fast, skim and jump ahead when it drags, and leave books unfinished without guilt. Build the foundation from originals — science, maths, philosophy, microeconomics — rather than from commentary on them.',
              keys: [
                'Read what you love until you love to read.',
                'Skip ahead or stop when a book stops earning your attention.',
                'Read the foundations and the originals; they make everything else easier to judge.',
              ],
              emphasis: [
                { text: 'Read what you love until you love to read.', quote: true, page: 115 },
                { text: 'Finishing a book is not the goal. Leaving dull books unfinished is part of reading well.', quote: false, page: 117 },
              ],
            },
          ],
        },
      ],
    },

    /* -------------------------------------------------------- happiness */
    {
      id: 'happiness', label: 'Part II', title: 'Happiness',
      gist: 'Happiness treated as a skill: learned, chosen, practised through habits — followed by health, changing yourself, freedom, and Naval’s own philosophy.',
      sections: [
        {
          title: 'Learning Happiness', page: 127, chapters: [
            {
              slug: 'happiness-is-learned', title: 'Happiness Is Learned', pages: [128, 132], status: 'read',
              line: 'A skill like fitness — and mostly the absence of desire.',
              gist: 'Naval says he went from a 2 or 3 out of 10 to a 9 by deciding happiness mattered and working at it. Happiness, here, is not joy but the state left over when nothing feels missing — the absence of desire, especially for external things. The fundamental delusion is that something out there will fix you for good.',
              keys: ['Happiness can be practised like a fitness routine.', 'It is what remains when you stop feeling that something is missing.', 'The fewer desires you hold, the more of it there is.'],
              emphasis: [{ text: 'Happiness is neither inherited nor simply chosen; it is a personal skill you train, the way you train fitness.', quote: false, page: 128 }],
            },
            {
              slug: 'happiness-is-a-choice', title: 'Happiness Is a Choice', pages: [133, 133], status: 'skimmed',
              line: 'A decision you make, and keep making.',
              gist: 'A short chapter: deciding to be happy is the first step, and the choice has to be renewed each day rather than earned once.',
            },
            {
              slug: 'happiness-requires-presence', title: 'Happiness Requires Presence', pages: [134, 134], status: 'unread',
              line: 'Most of the mind is in the past or the future.',
              gist: 'Walking down the street, only a sliver of attention is on the present; the rest is planning or regretting. That habit costs the experience of the moment, and comparing now with the past is a large source of unhappiness.',
            },
            {
              slug: 'happiness-requires-peace', title: 'Happiness Requires Peace', pages: [135, 136], status: 'unread',
              line: 'Happiness as peace rather than joy.',
              gist: 'For Naval, happiness has come to mean peace more than excitement. Purposes imposed from outside (family expectations, debts, society’s idea of success) rarely make anyone happy; a low hum of anxiety is the mind chattering, and noticing it is the start of quieting it.',
            },
            {
              slug: 'every-desire', title: 'Every Desire Is a Chosen Unhappiness', pages: [137, 138], status: 'unread',
              line: 'Desire is a contract to be unhappy until you get the thing.',
              gist: 'Each desire is an agreement with yourself to be dissatisfied until it is met. So choose desires carefully — ideally one big one at a time — and leave the rest alone. It is more important to perfect your desires than your methods.',
              emphasis: [{ text: 'Desire is a contract you make with yourself to be unhappy until you get what you want.', quote: true, page: 138 }],
            },
            {
              slug: 'success-does-not-earn-happiness', title: 'Success Does Not Earn Happiness', pages: [139, 142], status: 'unread',
              line: 'Winning the race doesn’t end the race.',
              gist: 'Achievements give a brief lift and then the baseline returns. The successful are not reliably happier, and the pursuit of success keeps the mind in the future. Peace is the steadier target.',
              emphasis: [{ text: 'Aim for peace: it is the steady state that happiness grows out of.', quote: false, page: 142 }],
            },
            {
              slug: 'envy', title: 'Envy Is the Enemy of Happiness', pages: [143, 144], status: 'unread',
              line: 'You can’t swap one part of someone’s life — only the whole of it.',
              gist: 'Envy assumes you could take one piece of another person’s life. You can’t: you would have to take all of it — their habits, worries and past. Once you see that, most envy dissolves.',
            },
            {
              slug: 'happiness-habits', title: 'Happiness Is Built by Habits', pages: [145, 150], status: 'unread',
              line: 'Small daily practices that tilt the baseline.',
              gist: 'A practical list: less alcohol and caffeine, daily exercise, time in the sun and in nature, meditation, gratitude, less screen time, time with happy people, and catching unhappy thoughts as they arise. None is dramatic; together they move the baseline.',
            },
            {
              slug: 'acceptance', title: 'Find Happiness in Acceptance', pages: [151, 156], status: 'unread',
              line: 'Change it, accept it, or leave it.',
              gist: 'In any situation there are three honest options: change it, accept it, or walk away. The unhappy fourth option is to stay, wish it were different and do nothing. Acceptance is not resignation; it is choosing to stop fighting what is.',
            },
          ],
        },
        {
          title: 'Saving Yourself', page: 157, chapters: [
            {
              slug: 'be-yourself', title: 'Choosing to Be Yourself', pages: [158, 160], status: 'unread',
              line: 'Nobody else can live your life, or save you.',
              gist: 'Imitation is a losing game; you will only ever be the best at being yourself. No one is coming to rescue you, which is also a kind of freedom.',
            },
            {
              slug: 'care-for-yourself', title: 'Choosing to Care for Yourself', pages: [161, 167], status: 'unread',
              line: 'Health first: diet, exercise, sleep.',
              gist: 'Peace of mind starts with the body. Naval’s own rules: eat simpler and less (watch sugar), exercise every morning before the day can intervene, and treat sleep as non-negotiable.',
            },
            {
              slug: 'meditation', title: 'Meditation + Mental Strength', pages: [168, 177], status: 'unread',
              line: 'Meditation as intermittent fasting for the mind.',
              gist: 'Naval describes sitting for an hour each morning and letting thoughts run until they slow — the mind clearing its own backlog. Over time you notice a layer of awareness beneath the chatter, and with it more control over how you react.',
            },
            {
              slug: 'build-yourself', title: 'Choosing to Build Yourself', pages: [178, 182], status: 'unread',
              line: 'The ability to change yourself is the greatest power.',
              gist: 'Most of life is interpretation. Look back at how you would advise your younger selves; the lesson is usually the same — do the same things with less emotion. Habits and self-image can be rebuilt deliberately.',
              emphasis: [{ text: 'The greatest superpower is the ability to change yourself.', quote: true, page: 178 }],
            },
            {
              slug: 'grow-yourself', title: 'Choosing to Grow Yourself', pages: [183, 186], status: 'unread',
              line: 'Systems, not goals; design the environment.',
              gist: 'Instead of specific goals, choose environments where you are statistically likely to thrive. The aim is to be the most successful version of yourself while working as little as necessary — to succeed in most of the lives you could have lived.',
              emphasis: [{ text: 'Choose systems over goals: put yourself where success is statistically likely.', quote: false, page: 183 }],
            },
            {
              slug: 'free-yourself', title: 'Choosing to Free Yourself', pages: [187, 192], status: 'unread',
              line: 'From “freedom to” towards “freedom from”.',
              gist: 'Naval’s idea of freedom moved from freedom <em>to</em> do anything, to freedom <em>from</em> anger, reaction, expectations, employment and uncontrolled thinking. Nobody is a real “adult”; everyone is improvising, so find your own path.',
            },
          ],
        },
        {
          title: 'Philosophy', page: 193, chapters: [
            {
              slug: 'meanings-of-life', title: 'The Meanings of Life', pages: [194, 195], status: 'unread',
              line: 'Three answers: it’s personal, there is none, or it is what you make.',
              gist: 'One big question, three answers: meaning is personal and must be found for yourself; on a cosmic scale there is none; and so whatever meaning there is, you create.',
            },
            {
              slug: 'live-by-your-values', title: 'Live by Your Values', pages: [196, 197], status: 'unread',
              line: 'Honesty, long-term dealing, and no one you must hide from.',
              gist: 'Naval’s values, by example: radical honesty (never be somewhere you have to watch what you say), no short-term dealing, and choosing peers you can respect.',
              emphasis: [{ text: 'Before you can lie to another, you must first lie to yourself.', quote: true, page: 197 }],
            },
            {
              slug: 'rational-buddhism', title: 'Rational Buddhism', pages: [198, 201], status: 'unread',
              line: 'Keep the practices you can verify; drop what you can’t.',
              gist: 'Naval’s working philosophy: take the parts of Buddhist practice he can test for himself — meditation, a quiet mind, awareness beneath thought — and set aside claims he cannot verify, such as past lives.',
            },
            {
              slug: 'the-present', title: 'The Present Is All We Have', pages: [202, 205], status: 'unread',
              line: 'Nothing exists but this moment.',
              gist: 'The past is a memory and the future a guess; only the present is real, and each moment is unrepeatable. The book closes on that.',
            },
          ],
        },
      ],
    },
  ],

  extras: [
    {
      slug: 'recommended-reading', title: 'Naval’s Recommended Reading', page: 207, status: 'unread',
      line: 'The books behind the ideas.',
      gist: 'A long annotated list of books and a shorter list of other sources Naval recommends — science, philosophy, economics and a few novels.',
      list: ['Science and philosophy: <em>The Beginning of Infinity</em>, <em>Sapiens</em>, <em>The Selfish Gene</em>', 'Thinking and economics: <em>Poor Charlie’s Almanack</em>, <em>The Lessons of History</em>', 'Spirit: works by Krishnamurti, Osho and Alan Watts'],
    },
    { slug: 'navals-writing', title: 'Naval’s Writing', page: 223, status: 'unread', line: 'Selected essays and threads.', gist: 'Pointers to Naval’s own essays and tweetstorms, which most of the book is drawn from.' },
    { slug: 'next-on-naval', title: 'Next on Naval', page: 227, status: 'unread', line: 'Where to go after the book.', gist: 'The podcast, the site and the archive of talks.' },
  ],

  ideas: [
    { term: 'Acceptance', refs: [{ slug: 'acceptance', page: 151 }] },
    { term: 'Accountability', refs: [{ slug: 'take-on-accountability', page: 50 }, { slug: 'understand-how-wealth-is-created', page: 33 }] },
    { term: 'Authenticity', refs: [{ slug: 'find-work-that-feels-like-play', page: 76 }, { slug: 'find-and-build-specific-knowledge', page: 41 }] },
    { term: 'Black swans', refs: [{ slug: 'collect-mental-models', page: 110 }] },
    { term: 'Calculus', refs: [{ slug: 'collect-mental-models', page: 110 }] },
    { term: 'Code and media', refs: [{ slug: 'find-a-position-of-leverage', page: 59 }, { slug: 'understand-how-wealth-is-created', page: 35 }] },
    { term: 'Compound interest', refs: [{ slug: 'play-long-term-games', page: 46 }, { slug: 'collect-mental-models', page: 109 }] },
    { term: 'Decisions', refs: [{ slug: 'decision-making', page: 103 }, { slug: 'collect-mental-models', page: 111, note: 'if unsure, no' }] },
    { term: 'Desire', refs: [{ slug: 'happiness-is-learned', page: 129 }, { slug: 'every-desire', page: 138 }] },
    { term: 'Envy', refs: [{ slug: 'envy', page: 143 }] },
    { term: 'Equity', refs: [{ slug: 'build-or-buy-equity', page: 53 }, { slug: 'understand-how-wealth-is-created', page: 31 }] },
    { term: 'Evolution', refs: [{ slug: 'collect-mental-models', page: 106 }] },
    { term: 'Exercise and diet', refs: [{ slug: 'care-for-yourself', page: 161 }, { slug: 'happiness-habits', page: 145 }] },
    { term: 'Falsifiability', refs: [{ slug: 'collect-mental-models', page: 111 }] },
    { term: 'Freedom from, freedom to', refs: [{ slug: 'free-yourself', page: 188 }] },
    { term: 'Habits', refs: [{ slug: 'happiness-habits', page: 145 }, { slug: 'build-yourself', page: 178 }] },
    { term: 'Honesty', refs: [{ slug: 'live-by-your-values', page: 196 }] },
    { term: 'Hourly rate, aspirational', refs: [{ slug: 'prioritize-and-focus', page: 70 }] },
    { term: 'Identity, keeping it small', refs: [{ slug: 'shed-your-identity', page: 101 }] },
    { term: 'Integrity', refs: [{ slug: 'play-long-term-games', page: 47 }, { slug: 'understand-how-wealth-is-created', page: 32 }] },
    { term: 'Inversion', refs: [{ slug: 'collect-mental-models', page: 107 }] },
    { term: 'Judgment', refs: [{ slug: 'judgment', page: 94 }, { slug: 'get-paid-for-your-judgment', page: 67 }] },
    { term: 'Leverage', refs: [{ slug: 'find-a-position-of-leverage', page: 55, note: 'labour, capital, product' }, { slug: 'get-paid-for-your-judgment', page: 67 }] },
    { term: 'Luck, four kinds', refs: [{ slug: 'how-to-get-lucky', page: 82 }] },
    { term: 'Meaning of life', refs: [{ slug: 'meanings-of-life', page: 194 }] },
    { term: 'Meditation', refs: [{ slug: 'meditation', page: 168 }, { slug: 'rational-buddhism', page: 199 }] },
    { term: 'Money, wealth and status', refs: [{ slug: 'understand-how-wealth-is-created', page: 31 }] },
    { term: 'Patience', refs: [{ slug: 'be-patient', page: 87 }, { slug: 'build-yourself', page: 182 }] },
    { term: 'Peace', refs: [{ slug: 'happiness-requires-peace', page: 135 }, { slug: 'success-does-not-earn-happiness', page: 142 }] },
    { term: 'Presence', refs: [{ slug: 'happiness-requires-presence', page: 134 }, { slug: 'the-present', page: 202 }] },
    { term: 'Principal–agent problem', refs: [{ slug: 'collect-mental-models', page: 108 }] },
    { term: 'Productize yourself', refs: [{ slug: 'understand-how-wealth-is-created', page: 37 }] },
    { term: 'Rational Buddhism', refs: [{ slug: 'rational-buddhism', page: 198 }] },
    { term: 'Reading', refs: [{ slug: 'learn-to-love-to-read', page: 114 }, { slug: 'learn-to-love-to-read', page: 117, note: 'skim, drop' }] },
    { term: 'Retirement', refs: [{ slug: 'find-work-that-feels-like-play', page: 78 }] },
    { term: 'Run uphill', refs: [{ slug: 'collect-mental-models', page: 112 }] },
    { term: 'Selling and building', refs: [{ slug: 'understand-how-wealth-is-created', page: 32 }] },
    { term: 'Specific knowledge', refs: [{ slug: 'find-and-build-specific-knowledge', page: 40 }, { slug: 'understand-how-wealth-is-created', page: 32 }] },
    { term: 'Status games', refs: [{ slug: 'understand-how-wealth-is-created', page: 31 }, { slug: 'prioritize-and-focus', page: 73 }] },
    { term: 'Systems, not goals', refs: [{ slug: 'grow-yourself', page: 183 }] },
    { term: 'Thinking clearly', refs: [{ slug: 'how-to-think-clearly', page: 95 }] },
    { term: 'Trust and reputation', refs: [{ slug: 'play-long-term-games', page: 47 }, { slug: 'how-to-get-lucky', page: 84 }] },
    { term: 'Values', refs: [{ slug: 'live-by-your-values', page: 196 }] },
    { term: 'Wisdom', refs: [{ slug: 'judgment', page: 94 }] },
  ],

  take: {
    headline: 'Keep the first half. Live the second.',
    lede: 'The Almanack is really two books. One is about building wealth, and it reads like a manual. The other is about building happiness, and it reads like someone else’s diary.',
    oneLine: 'A good manual for wealth; the happiness half is advice you only learn with skin in the game.',
    verdicts: [
      { label: 'Part I · Wealth', score: 4, word: 'A good read', note: 'Specific knowledge, agency, trust, then leverage — and it clears away the usual nonsense a beginner gets tangled in.', slug: 'understand-how-wealth-is-created' },
      { label: 'Part II · Happiness', score: 2, word: 'A bit sus', note: 'Self-help with sprinkles of Buddhist wisdom. Hard to absorb from someone else’s experience.', slug: 'happiness-is-learned' },
      { label: 'For someone starting out', score: 4, word: 'A fair map', note: 'If you are starting a new life, both halves work as a guide to what is coming.', slug: 'find-and-build-specific-knowledge' },
    ],
    body: [
      'The book revolves around two things: building wealth and building happiness. The wealth part was good. It asks for a certain level of intellect, then lays the pieces out in order — specific knowledge, high agency, building trust — and only then shows how to leverage them. What I liked most is what it removes: the usual nonsense a starter gets entangled in simply isn’t there.',
      'The happiness part was a bit sus. It reads as self-help with sprinkles of Buddhist wisdom, and that kind of wisdom is close to meaningless when you hear or read it from someone else’s experience. It has to be experienced to be learned, and hardened into memory.',
      'It is like investing. You can paper-trade, or listen to other people describe their trades, and learn the mechanics. But when it is your own money and the stock tanks, that is what dictates your emotions — and that part can’t be learned from a paper account or from anecdotes. The second half is the anecdote: someone’s experiences, offered without the experiencing. It is hard to relate to, and hard to merge with your own mind.',
      'One idea did merge: that the desire for happiness is the cause of sorrow, the way the desire for pleasure is the cause of pain. It stuck because I had dealt with something like it myself — which rather proves the point.',
      'The rest felt like general knowledge, the kind a newcomer picks up arriving in a big city for the first time. For somebody starting a new life it can be a guide. For me the second part turned boring, so I left it — taking Naval’s own advice from the first half: when a book stops being interesting and stops helping, stop reading it.',
    ],
    pull: 'Advice about happiness is a paper account. You only learn it when your own money is in.',
    pullAfter: 2,
    stuck: {
      text: 'The desire for happiness is the cause of sorrow; the desire for pleasure, the cause of pain.',
      why: 'The one idea from the second half that merged with my own experience — because I had lived something like it. In the book it begins in “Happiness Is Learned” and gets its own chapter a few pages later.',
      slug: 'happiness-is-learned',
    },
    forWhom: 'Anyone at a beginning — a first job, a new city, a new life. Read Part I closely and keep it on the desk; skim Part II and keep only what you have already lived.',
    written: 'December 2026',
    placeholder: 'first draft from my notes; to be revised',
  },
};
