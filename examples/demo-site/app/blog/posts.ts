import type { Figure } from './charts';

/** `figures` render after the section's first paragraph. */
export type Section = { id: string; heading: string; paras: string[]; figures?: Figure[] };
export type Post = {
  slug: string; title: string; date: string; summary: string; body: string[];
  /** Shown after the intro, before the sections: headline numbers. */
  figures?: Figure[];
  /** Long posts: headed sections (listed as "On this page"), then questions and a closing call to action. */
  sections?: Section[];
  faq?: { q: string; a: string }[];
};

export const posts: Post[] = [
  {
    slug: 'what-decides-who-ai-names',
    title: '24 AI answers, two industries: what decides who gets named',
    date: '2026-12-01',
    summary: 'We asked ChatGPT, Claude and Gemini the questions buyers ask about AI headshot generators and PR firms. A few names took almost every answer, the assistants disagreed, and the sources were lists.',
    body: [
      'In the last week of November we asked AI assistants the questions a buyer types before choosing a vendor, in two very different markets: AI headshot generators, which people buy for $30 in five minutes, and strategic communications firms, which big companies hire for a crisis or a merger.',
      'Six questions per market, each asked fresh with no chat history, on two assistants per market: Claude and Gemini for headshots, Claude and ChatGPT for PR firms. That\'s 24 answers. We counted which companies each answer named and which pages it cited.',
      'It\'s a small sample from one week, so read it as a snapshot, not a ranking. But the same three patterns showed up in both markets.',
    ],
    figures: [{ kind: 'stats', items: [
      { value: '24', label: 'AI answers, 2 markets, 3 assistants' },
      { value: '3', label: 'names in nearly every answer, in both markets' },
      { value: '6 vs 0', label: 'Kekst CNC: Claude answers vs ChatGPT answers naming it' },
      { value: '7 of 17', label: 'most-cited headshot sources sell AI headshots themselves' },
    ] }],
    sections: [
      {
        id: 'few-names', heading: '1. A few names take almost every answer',
        figures: [
          { kind: 'bars', title: 'AI headshot generators: answers naming each tool', note: '12 answers, Claude and Gemini', of: 12, unit: 'answers', rows: [
            { label: 'Aragon', value: 12 }, { label: 'BetterPic', value: 12 }, { label: 'HeadshotPro', value: 11 }, { label: 'Canva', value: 7 },
            { label: 'InstaHeadshots (Magic Studio)', value: 5 }, { label: 'Dreamwave', value: 3 }, { label: 'Secta Labs', value: 2 },
            { label: 'Try It On AI', value: 2 }, { label: 'Photo AI', value: 1 }, { label: 'Remini', value: 0 }, { label: 'Fotor', value: 0 },
            { label: 'ProPhotos', value: 0 },
          ] },
          { kind: 'bars', title: 'Strategic communications: answers naming each firm', note: '12 answers, Claude and ChatGPT', of: 12, unit: 'answers', rows: [
            { label: 'Brunswick Group', value: 11 }, { label: 'FGS Global', value: 11 }, { label: 'Edelman', value: 10 }, { label: 'Joele Frank', value: 8 },
            { label: 'Kekst CNC', value: 6 }, { label: 'Teneo', value: 5 }, { label: 'FTI Consulting', value: 4 }, { label: 'Burson', value: 3 },
            { label: 'Prosek Partners', value: 3 }, { label: 'APCO Worldwide', value: 2 }, { label: 'Weber Shandwick', value: 2 }, { label: 'Headland', value: 2 },
          ] },
        ],
        paras: [
          'AI headshot generators: Aragon and BetterPic were named in all 12 answers, HeadshotPro in 11. After that it drops fast: Canva 7, InstaHeadshots (Magic Studio) 5, Dreamwave 3, Secta Labs 2. Several tools with real customers weren\'t named once.',
          'Strategic communications: Brunswick Group and FGS Global were named in 11 of 12 answers, Edelman in 10. Then Joele Frank 8, Kekst CNC 6, Teneo 5, FTI Consulting 4, and a long tail named once or twice.',
          'A search results page shows ten links and people scroll. An AI answer names three to six companies and stops. Being fourth on Google still gets clicks; not being in the answer gets nothing.',
        ],
      },
      {
        id: 'disagree', heading: '2. The assistants disagree',
        figures: [
          { kind: 'paired', title: 'Strategic communications: Claude vs ChatGPT', note: '6 answers each', of: 6, unit: 'answers', series: ['Claude', 'ChatGPT'], rows: [
            { label: 'Brunswick Group', values: [6, 5] }, { label: 'FGS Global', values: [6, 5] }, { label: 'Edelman', values: [6, 4] },
            { label: 'Joele Frank', values: [5, 3] }, { label: 'Kekst CNC', values: [6, 0] }, { label: 'Prosek Partners', values: [3, 0] },
            { label: 'Teneo', values: [3, 2] }, { label: 'Weber Shandwick', values: [2, 0] }, { label: 'Burson', values: [2, 1] },
            { label: 'FTI Consulting', values: [2, 2] },
          ] },
        ],
        paras: [
          'Kekst CNC, one of the best-known firms for activist defense and M&A communications, was named in all 6 of Claude\'s answers and in none of ChatGPT\'s. Prosek Partners: 3 of 6 on Claude, 0 on ChatGPT. Weber Shandwick: 2 and 0.',
          'The top three agreed across assistants in both markets. Below them, each assistant has its own list. So "we checked ChatGPT and we\'re there" says little about Claude, and the reverse.',
        ],
      },
      {
        id: 'lists', heading: '3. The sources are lists, and someone writes them',
        figures: [
          { kind: 'bars', title: 'Strategic communications: most-cited sites', note: 'answers citing each site, of 12', of: 12, unit: 'answers', rows: [
            { label: 'everything-pr.com', value: 5, tag: 'ranking' }, { label: 'clutch.co', value: 4, tag: 'directory' },
            { label: 'chambers.com', value: 4, tag: 'ranking' }, { label: 'fgsglobal.com', value: 4, tag: 'firm' },
            { label: 'cbinsights.com', value: 3, tag: 'data' }, { label: 'edelman.com', value: 3, tag: 'firm' },
            { label: 'brunswickgroup.com', value: 2, tag: 'firm' }, { label: 'designrush.com', value: 2, tag: 'directory' },
            { label: 'provokemedia.com', value: 2, tag: 'trade press' }, { label: 'odwyerpr.com', value: 2, tag: 'trade press' },
          ] },
          { kind: 'bars', title: 'AI headshot generators: most-cited sites', note: 'answers citing each site, of 12', of: 12, unit: 'answers', rows: [
            { label: 'aragon.ai', value: 4, tag: 'sells AI headshots' }, { label: 'headshotpro.com', value: 4, tag: 'sells AI headshots' },
            { label: 'profilebakery.com', value: 4, tag: 'sells AI headshots' }, { label: 'reddit.com', value: 4, tag: 'community' },
            { label: 'jennielakenan.com', value: 4 }, { label: 'betterpic.io', value: 3, tag: 'sells AI headshots' },
            { label: 'canva.com', value: 3, tag: 'sells AI headshots' }, { label: 'portrio.ai', value: 3, tag: 'sells AI headshots' },
            { label: 'headshotphoto.io', value: 3, tag: 'sells AI headshots' }, { label: 'fritz.ai', value: 3 },
            { label: 'medium.com', value: 3, tag: 'community' }, { label: 'substack.com', value: 3, tag: 'community' },
          ] },
        ],
        paras: [
          'In 23 of the 24 answers the assistant cited its sources, so we can see what it read. In both markets, it mostly read lists.',
          'For PR firms the lists are industry rankings and directories: Everything-PR was cited in 5 answers, Clutch and Chambers in 4 each, CB Insights in 3. The only firms whose own sites were cited more than twice were FGS Global (4: its about, awards, services and insights pages) and Edelman (3), two of the three most-named firms.',
          'For headshot generators the lists are mostly written by the competitors themselves. Of the 17 sites cited in three or more answers, at least 7 sell AI headshots or photo tools: aragon.ai, headshotpro.com, betterpic.io, profilebakery.com, portrio.ai, headshotphoto.io and canva.com. Claude noticed too, citing Fritz.ai: "almost every one of these articles comes from a company that puts itself at the top."',
          'The rest were Reddit threads, Medium and Substack posts, and small review blogs. The headshot answers drew on far more sites than the PR answers; Gemini alone cited over a hundred links across six answers.',
        ],
      },
      {
        id: 'what-to-do', heading: 'What a company can do with this',
        paras: [
          'You can\'t edit an AI answer, but you can see what it read. Three things follow from these 24 answers.',
          'Find the lists in your market. The cited pages show which rankings, directories and "best of" articles the assistants lean on. In PR it was a handful of industry sites; getting onto the right three is a short, specific project.',
          'Publish your own page that states the facts plainly. The most-named PR firms were also the ones whose own pages got cited. In headshots, the leaders publish their own comparison pages, and they get read: Aragon\'s blog post titled "best AI headshot tool for LinkedIn 2025: Aragon wins" was cited, as were BetterPic\'s pages comparing itself with Aragon and InstaHeadshots. A clear pricing or comparison page on your site is a source you control.',
          'Check each assistant separately, every week. One answer varies from day to day, and the assistants don\'t agree with each other. A position is only real when it holds across many questions over time.',
        ],
      },
      {
        id: 'method', heading: 'How we ran it',
        paras: [
          'Questions were written the way buyers ask, for example "Which AI headshot generator looks the most realistic?" and "Which communications firms advise companies on activist investors?" Each was sent once to each assistant, with web search, on November 27, 2026. A company counts as named when the answer mentions it by name; citations are the links the assistant returned. A third assistant was planned for each market but failed on an API key error, so each market has two.',
        ],
      },
    ],
    faq: [
      { q: 'Is this a ranking of the best headshot generators or PR firms?', a: 'No. It counts who the assistants named for six questions in one week. It says nothing about quality, only about who buyers asking an assistant would hear about.' },
      { q: 'Can I see this for my own market?', a: 'Yes. Knownsite tracks the questions your buyers ask, every week, and shows who gets named, which pages are cited and what changed after you edited a page. Start with the free check or email sales@knownsite.dev.' },
    ],
  },
  {
    slug: 'ai-answers-every-team',
    title: 'One AI answer, eight teams: who uses Knownsite and for what',
    date: '2026-11-30',
    summary: 'When ChatGPT or Claude answers "what\'s the best tool for…", that answer belongs to marketing, product, web, PR and support at once. Here is what each team does with it.',
    body: [
      'A buyer asks ChatGPT "what\'s the best help desk for a 20-person team?" and gets five names, one sentence on each, and a few links. If you\'re not in that answer, most of them never reach your site. If you are, the sentence about you is the first thing they learn.',
      'That one answer touches almost every team. SEO wants to know which pages got cited. Product marketing wants to know if the sentence matches the positioning. Web wants to know if the crawlers could read the page at all. Leadership wants to know if any of it is worth money yet.',
      'Most tracking tools give all of them the same chart and stop there. Knownsite asks the same buyer questions every week, fresh, with no chat history, and keeps everything behind the answers: who was named, which pages were cited, what changed on your site and whether the answers moved after. Each team reads the part it owns.',
    ],
    sections: [
      {
        id: 'leadership', heading: '1. Founders and marketing leads: decide whether it matters yet',
        paras: [
          'The first question isn\'t "how do we rank in AI?" It\'s "is this costing us anything?" A baseline answers it: mentioned in 6 of 50 buyer questions, and which competitors were named in the other 44.',
          'If a competitor half your size shows up twice as often, that\'s a reason to act. If nobody in your category is named and the assistants send people to review sites instead, the work is different. Either way you decide from numbers, not from one screenshot someone posted in Slack.',
        ],
      },
      {
        id: 'seo-content', heading: '2. SEO and content: see what the assistant actually read',
        paras: [
          'Every answer comes with the pages the assistant cited, for you and for your competitors. That list is the most useful thing in the report. It shows which kinds of pages get read for your category: pricing pages, comparison pages, docs, a G2 listing, a Reddit thread.',
          'So the roadmap stops being "write more content." It becomes "competitors get cited from their pricing page and ours hides prices behind a form," or "every answer about migration cites the same three how-to posts, and we have none."',
        ],
      },
      {
        id: 'product-marketing', heading: '3. Product marketing: check the sentence about you',
        paras: [
          'Being named isn\'t enough if the description is wrong. Assistants often repeat an old tagline, a plan you retired, or the category you were in two years ago. "Good for small teams, gets expensive" sticks around long after you changed the pricing.',
          'Knownsite keeps the exact wording each assistant used, every week, so you can see whether a new positioning landed or whether the old one is still being repeated, and on which pages it lives.',
        ],
      },
      {
        id: 'web', heading: '4. Web and engineering: fix the technical side on every deploy',
        paras: [
          'Some sites never get cited because the crawlers get an empty page: content that only appears after JavaScript runs, a robots.txt that blocks AI crawlers by accident, no sitemap, no structured data.',
          'The free check shows what each search and AI crawler receives from your site. The open-source tool runs on every deploy: it writes readable pages, the sitemap and structured data, and tells search engines what changed the moment it ships. Nobody has to remember to do it.',
        ],
      },
      {
        id: 'competitive', heading: '5. Competitive intelligence: the comparison buyers actually see',
        paras: [
          'The competitors you track and the ones assistants name are often different lists. Answers regularly surface a newer, cheaper tool your team has never discussed, or leave out the rival you spend the most time on.',
          'Because the questions repeat weekly, you see who is gaining: named in 3 answers in October, 11 in November. The cited pages show why, usually a new comparison page or a round of reviews.',
        ],
      },
      {
        id: 'pr', heading: '6. PR and partnerships: find the sources worth earning',
        paras: [
          'Assistants lean on a short list of outside sources per category: one or two review sites, a few "best tools for X" articles, a community thread. The cited pages across all your questions tell you which ones.',
          'That turns outreach into a short, specific list. Getting into the three articles that show up in half the answers beats a press push that lands on sites no assistant reads.',
        ],
      },
      {
        id: 'growth', heading: '7. Growth: connect a change to visitors',
        paras: [
          'This is the part that\'s hardest to get elsewhere: cause and effect. You changed a page. Knownsite told the search engines. You see when AI crawlers came back to read it, whether answers started citing it, and whether visitors arrived from AI assistants afterwards.',
          'It won\'t be instant, and single answers vary from day to day, which is why we track many questions every week. But "we fixed the pricing page, it got re-read in four days, and it\'s been cited in 9 answers since" is a result you can repeat on the next page.',
        ],
      },
      {
        id: 'support', heading: '8. Support and docs: your help center talks to buyers too',
        paras: [
          'For questions about limits, integrations and pricing details, assistants often cite help articles rather than marketing pages. An outdated article about a limit you removed can end up in front of buyers who never open a support ticket.',
          'Seeing which help pages get cited tells support which articles to keep current first.',
        ],
      },
      {
        id: 'facts', heading: 'Behind all eight: facts from your own pages',
        paras: [
          'Knownsite also publishes a free directory of software tools, built from each company\'s own pages, with the exact quote and source for every fact: free plan, starting price, what you pay per. It\'s readable by people, as an open API and through an MCP server that assistants and agents can call directly.',
          'If your tool is listed, that\'s one more source that states your prices the way your own site does. If something is wrong or out of date, email us and we\'ll fix it. There is no paid placement.',
        ],
      },
      {
        id: 'start', heading: 'How to start: one question, then twenty',
        paras: [
          'Don\'t start with a hundred prompts. Start with the question a real buyer types before they find you, something like "best help desk for a small team" or "Zendesk alternatives". Ask it fresh in ChatGPT and Claude and look at who gets named and which pages are cited.',
          'Then write down the 20 questions your sales team hears most, and track them weekly. After a month you\'ll know where you stand, who\'s named instead of you, and which one or two pages are worth fixing first. Each team gets its part of the same evidence.',
        ],
      },
    ],
    faq: [
      { q: 'Why not just ask ChatGPT myself?', a: 'Your own ChatGPT remembers your chats and may know your company, so it can mention you when it wouldn\'t for a stranger. We ask every question fresh with no history, many questions at once, every week, and keep the cited pages.' },
      { q: 'Which assistants do you track?', a: 'ChatGPT and Claude on every plan. The Business plan adds more assistants; see the pricing page for the current list.' },
      { q: 'Do I have to change my website?', a: 'No. Tracking works on any site. The open-source tool is optional; it handles the technical fixes on each deploy if you want them.' },
      { q: 'How fast do changes show up in AI answers?', a: 'Crawlers often re-read a changed page within days once they\'re notified. Answers change more slowly and unevenly, usually over weeks, which is why we measure the trend rather than a single answer.' },
    ],
  },
  {
    slug: 'introducing-knownsite',
    title: 'Introducing Knownsite',
    date: '2026-11-09',
    summary: 'A draft open standard for announcing a website to search engines and AI assistants at deploy time.',
    body: [
      'Today we are publishing draft 0.1 of the Knownsite Protocol: a small, open format a website uses to announce itself and its changes, once, when it deploys.',
      'It builds on what already works — sitemaps, IndexNow, schema.org and llms.txt — and adds two things: a content record the site owner signs, and usage terms the owner declares.',
      'The specification is published under CC BY 4.0 and the reference implementation is MIT licensed. Anyone can implement it.',
    ],
  },
  {
    slug: 'why-sign-content',
    title: 'Why sign your content?',
    date: '2026-11-09',
    summary: 'Signed content records let anyone confirm what a site actually published, and when.',
    body: [
      'When an AI assistant quotes your page, which version did it read? A signed content record answers that: it carries a hash of the page text, signed with a key only the site owner holds.',
      'Search engines and AI systems can check that what they crawled matches what you published, and citations can point to an exact version.',
    ],
  },
];
