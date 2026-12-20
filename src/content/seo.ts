/**
 * Data for the service pages, niche pages and the service-by-niche query pages.
 * Every number on these pages is computed from plans.ts, so prices and credits never drift.
 */
import { CREDIT_RATES, FIXED_PLANS, STYLE_LABEL, deliveryHours, quoteCredits, ultraPrice, usd, type Mix, type StyleKey } from "@/lib/plans";

export interface Service {
  slug: string;
  name: string; // "Faceless YouTube video production"
  noun: string; // "faceless video"
  definition: string;
  what: string;
  bestFor: string;
  notFor: string;
  mix: Mix;
  steps: string[];
  title: (topic: string) => string;
  faqs: Array<{ q: string; a: string }>;
  related: string[];
}

export interface Niche {
  slug: string;
  name: string;
  channels: string; // "history channels"
  minutes: number; // example length used for the credit math
  topics: string[];
  styles: Record<StyleKey, string>;
  caution: string;
  faqs: Array<{ q: string; a: string }>;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const SERVICES: Service[] = [
  {
    slug: "faceless-youtube-videos",
    name: "Faceless YouTube video production",
    noun: "faceless video",
    definition: "A faceless YouTube video is a video where the creator never appears on camera. The picture comes from footage, stock clips, animation and on-screen graphics, and the sound comes from a voiceover.",
    what: "You send a voiceover. We build the whole edit: footage research, cuts, motion graphics, captions, sound design and music.",
    bestFor: "Channels that publish on a schedule and cannot spend 20 hours editing every video.",
    notFor: "Vlogs, face-to-camera talking heads and live streams.",
    mix: { clips: 50, stock: 40, anim2d: 10, anim3d: 0 },
    steps: ["Send your voiceover link in the order chat.", "We match every narrated line to footage, stock or animation.", "We edit, grade and add graphics, captions and sound.", "You download a 16:9 MP4 and request revisions if your plan includes them."],
    title: (t) => `${cap(t)}, explained`,
    faqs: [
      { q: "Do I need to show my face on a faceless channel?", a: "No. You never appear on camera. The voiceover carries the video, and we supply the footage and graphics." },
      { q: "Can I monetise a faceless channel?", a: "Eligibility depends on YouTube's Partner Program rules, not on whether you appear on camera. Read the current requirements in YouTube's Partner Program overview before you plan around income." },
    ],
    related: ["documentary-video-editing", "stock-footage-videos", "voiceover-to-video"],
  },
  {
    slug: "documentary-video-editing",
    name: "Documentary-style video editing",
    noun: "documentary video",
    definition: "A documentary-style video is a long-form video that tells a factual story over a narrated timeline, usually 8 to 30 minutes, built from archive footage, clips, maps and graphics.",
    what: "We cut a narrated story from footage, add maps and graphics where footage does not exist, and pace it for steady viewing from the first minute to the last.",
    bestFor: "Story-led channels with a researched story and a recorded narration.",
    notFor: "Short clips under 60 seconds and videos with no voiceover.",
    mix: { clips: 70, stock: 20, anim2d: 10, anim3d: 0 },
    steps: ["Share the finished narration.", "We source footage for each section and build the timeline.", "We add maps, titles and sound, then export in 16:9.", "You review, and we revise according to your plan."],
    title: (t) => `The full story of ${t}`,
    faqs: [
      { q: "How long can a documentary-style video be?", a: "You choose the length from 1 to 120 minutes in the order form. Credits scale with minutes, so a 20 minute video at the clip rate of 1 credit per minute uses 20 credits." },
      { q: "Do you find the footage for me?", a: "Yes. We source footage and stock for each section. You can attach reference videos to show the pacing and look you want." },
    ],
    related: ["video-essay-editing", "faceless-youtube-videos", "2d-animated-videos"],
  },
  {
    slug: "video-essay-editing",
    name: "Video essay editing",
    noun: "video essay",
    definition: "A video essay is an argument or analysis delivered by a narrator over clips, quotes and graphics. The narration carries the idea and the edit keeps the viewer oriented.",
    what: "We edit your narration over clips, quotes and on-screen text so each point lands on the right image. We handle pacing, captions and sound.",
    bestFor: "Commentary, analysis and critique channels that record their own narration.",
    notFor: "Reaction videos built on someone else's content without commentary.",
    mix: { clips: 60, stock: 30, anim2d: 10, anim3d: 0 },
    steps: ["Send the recorded narration.", "We map each argument to clips, quotes and graphics.", "We edit and add sound, captions and chapter-style titles.", "You download the MP4 and request changes within your plan."],
    title: (t) => `What nobody tells you about ${t}`,
    faqs: [
      { q: "Can you handle quotes and on-screen sources?", a: "Yes. Paste the quotes and sources in your notes and we place them on screen with clean typography." },
      { q: "Who is responsible for clip rights?", a: "You are. Tell us in the notes which clips you have rights to, and we will only use footage that you confirm is cleared or that comes from licensed stock." },
    ],
    related: ["documentary-video-editing", "listicle-top-10-videos", "faceless-youtube-videos"],
  },
  {
    slug: "explainer-videos",
    name: "Explainer video production",
    noun: "explainer video",
    definition: "An explainer video is a short, narrated video that makes one idea easy to understand, usually with animation, diagrams and simple on-screen text.",
    what: "We turn your explanation into a clear sequence of animated scenes and diagrams so each step appears as it is spoken.",
    bestFor: "Educational channels, product explainers and how-it-works videos.",
    notFor: "Cinematic storytelling that depends on real footage.",
    mix: { clips: 20, stock: 30, anim2d: 50, anim3d: 0 },
    steps: ["Send your voiceover.", "We storyboard each idea as a scene.", "We animate, add text and sound, and export.", "You review and request revisions."],
    title: (t) => `${cap(t)} in 8 minutes`,
    faqs: [
      { q: "Is 2D animation more expensive than clips?", a: "2D animation costs 1.5 credits per minute against 1 for clips. A mixed video is priced by the exact seconds of each style." },
      { q: "Can you match my brand colours?", a: "Yes. List your colours and fonts in the notes box and paste a link to any brand guide." },
    ],
    related: ["2d-animated-videos", "3d-animated-videos", "voiceover-to-video"],
  },
  {
    slug: "listicle-top-10-videos",
    name: "Top 10 and listicle video production",
    noun: "listicle video",
    definition: "A listicle video is a countdown or ranked list, such as Top 10, where each item gets its own short segment with a title card, footage and a payoff.",
    what: "We build a numbered structure with clear title cards, matched footage for every item and pacing that keeps the countdown moving.",
    bestFor: "Ranking, facts and best-of channels that publish often.",
    notFor: "Single-story videos with no list structure.",
    mix: { clips: 60, stock: 30, anim2d: 10, anim3d: 0 },
    steps: ["Send the ranked voiceover.", "We design a title card system for every number.", "We match footage to each item and edit the countdown.", "You download the MP4."],
    title: (t) => `10 things you did not know about ${t}`,
    faqs: [
      { q: "How long should a Top 10 video be?", a: "Most run 8 to 15 minutes. You set the length in the order form, and the credit estimate updates as you change it." },
      { q: "Can items have different visual styles?", a: "Yes. Use the style balance in the order form. Credits follow the exact seconds of each style." },
    ],
    related: ["video-essay-editing", "stock-footage-videos", "faceless-youtube-videos"],
  },
  {
    slug: "2d-animated-videos",
    name: "2D animated video production",
    noun: "2D animated video",
    definition: "A 2D animated video uses flat illustrated characters, shapes, maps and motion graphics in place of live footage.",
    what: "We animate your voiceover with illustrated scenes, kinetic text and diagrams, in your brand colours if you share them.",
    bestFor: "Stories, education and ideas that cannot be filmed.",
    notFor: "Photorealistic scenes or real-world footage.",
    mix: { clips: 0, stock: 0, anim2d: 100, anim3d: 0 },
    steps: ["Send your voiceover and any brand notes.", "We plan scenes and animate them.", "We add sound and export the final MP4.", "You review and request revisions."],
    title: (t) => `${cap(t)}, animated`,
    faqs: [
      { q: "How long does 2D animation take?", a: `A fully animated 2D video is delivered within ${deliveryHours({ anim2d: 100 })} hours. Videos that mix in clips or stock are faster.` },
      { q: "What does it cost?", a: "2D animation is 1.5 credits per finished minute. A 6 minute fully animated video uses 9 credits." },
    ],
    related: ["explainer-videos", "3d-animated-videos", "voiceover-to-video"],
  },
  {
    slug: "3d-animated-videos",
    name: "3D animated video production",
    noun: "3D animated video",
    definition: "A 3D animated video uses rendered three-dimensional models and camera moves to show objects, places and processes that cannot be filmed.",
    what: "We build or adapt 3D scenes for the parts of your voiceover that need them, such as machines, anatomy, places and products, and cut them into the rest of the video.",
    bestFor: "Technical, scientific and product topics where an object needs to be seen from inside or from every angle.",
    notFor: "Tight deadlines. 3D takes longer than clips or stock.",
    mix: { clips: 10, stock: 10, anim2d: 20, anim3d: 60 },
    steps: ["Send your voiceover and describe the 3D scenes in the notes.", "We model, light and render the scenes.", "We cut them with the rest of the video and add sound.", "You review and request revisions."],
    title: (t) => `A 3D look inside ${t}`,
    faqs: [
      { q: "Why does 3D take longer?", a: `Rendering is slower than editing. A video that is mostly 3D is promised within up to ${deliveryHours({ anim3d: 100 })} hours, and the exact window shows in your order before you submit.` },
      { q: "What does 3D cost?", a: "3D animation is 2 credits per finished minute, the highest rate. Use it only where the story needs it, and mix in clips or stock to control cost." },
    ],
    related: ["2d-animated-videos", "explainer-videos", "voiceover-to-video"],
  },
  {
    slug: "stock-footage-videos",
    name: "Stock footage video production",
    noun: "stock footage video",
    definition: "A stock footage video is built from licensed stock clips instead of archive or web footage. It is the lowest-cost style and the quickest to deliver.",
    what: "We pick licensed stock that fits each line of your voiceover, cut it to the timing and add titles, captions and music.",
    bestFor: "High-volume channels and topics with no specific footage to show.",
    notFor: "Stories that need real archive footage of named events.",
    mix: { clips: 0, stock: 100, anim2d: 0, anim3d: 0 },
    steps: ["Send your voiceover.", "We select licensed stock for every section.", "We edit to the narration and add sound.", "You download the MP4."],
    title: (t) => `${cap(t)}: a quick guide`,
    faqs: [
      { q: "How much does a stock-only video cost?", a: "Stock footage is 0.75 credits per finished minute, the lowest rate. The total rounds down to a whole credit with a minimum of 1." },
      { q: "Is the stock licensed for YouTube?", a: "We use licensed stock sources for stock sections. Tell us in the notes if you need a particular provider." },
    ],
    related: ["faceless-youtube-videos", "listicle-top-10-videos", "news-recap-videos"],
  },
  {
    slug: "news-recap-videos",
    name: "News and recap video production",
    noun: "recap video",
    definition: "A recap video summarises recent events or a topic's latest developments in a few minutes, using clips, headlines and graphics.",
    what: "We cut a narrated recap from clips and stock, add headline cards and lower thirds, and deliver in the 6 hour window so the video is still fresh when it goes out.",
    bestFor: "Channels that cover fast-moving topics and publish on a tight schedule.",
    notFor: "Evergreen stories where there is no hurry.",
    mix: { clips: 70, stock: 30, anim2d: 0, anim3d: 0 },
    steps: ["Send the recap voiceover.", "We pull clips and stock and cut to the narration.", "We add headline cards and sound.", "You download the MP4, usually within 6 hours."],
    title: (t) => `This week in ${t}`,
    faqs: [
      { q: "How fast can a recap be delivered?", a: "Clip and stock videos are delivered within 6 hours of your order. Your order page shows a live countdown." },
      { q: "Can I order several recaps a week?", a: "Yes. Standard plans run 1 video at a time. Creator Ultra runs 2 videos at once." },
    ],
    related: ["stock-footage-videos", "faceless-youtube-videos", "listicle-top-10-videos"],
  },
  {
    slug: "voiceover-to-video",
    name: "Voiceover to video production",
    noun: "voiceover-to-video project",
    definition: "Voiceover to video is a service where you provide the recorded voiceover and the producer builds the finished video from it: footage, animation, edit, sound and export.",
    what: "You keep control of the idea and the words. We handle everything after the voiceover: footage, animation, edit, sound and export.",
    bestFor: "Writers and channel owners who want to stay out of the editing software.",
    notFor: "People who need script writing or voice recording included.",
    mix: { clips: 50, stock: 25, anim2d: 15, anim3d: 10 },
    steps: ["Paste your voiceover link.", "Set the mix of clips, stock and animation.", "Watch the timer while we build the video.", "Download the finished MP4."],
    title: (t) => `${cap(t)}, from voiceover to screen`,
    faqs: [
      { q: "Do you write scripts?", a: "No. You send the voiceover. If you do not have one yet, make it with our partner KukuLabs at kukulabs.online and paste the link into the order form." },
      { q: "What if my voiceover changes after I order?", a: "Message us in the chat before delivery. Small changes are added to the order. Large changes can move your delivery time." },
    ],
    related: ["faceless-youtube-videos", "explainer-videos", "documentary-video-editing"],
  },
];

export const NICHES: Niche[] = [
  {
    slug: "history",
    name: "History",
    channels: "history channels",
    minutes: 14,
    topics: ["the fall of Constantinople", "the Silk Road", "the Roman Republic", "the Black Death", "the Viking Age", "the Industrial Revolution"],
    styles: {
      clips: "Archive footage, documentary clips and public domain film carry most history videos. We match each narrated line to period footage.",
      stock: "Stock footage covers the gaps where no archive exists: landscapes, ruins, hands on old documents and candle-lit interiors.",
      anim2d: "2D animated maps show borders moving, armies marching and trade routes opening, which footage cannot show.",
      anim3d: "3D reconstructions rebuild ancient cities, ships and fortresses so viewers see what a place looked like before it fell.",
    },
    caution: "Name your sources in the description and mark any dramatised scene as a reconstruction.",
    faqs: [{ q: "Can you use public domain archive footage?", a: "Yes. Tell us in the notes if you want public domain or archive sources only, and we will keep to them." }],
  },
  {
    slug: "finance",
    name: "Finance and investing",
    channels: "finance channels",
    minutes: 9,
    topics: ["compound interest", "index funds", "the 2008 housing crash", "inflation", "how central banks work", "credit scores"],
    styles: {
      clips: "News clips, archive interviews and market footage support recaps of events such as a crash or a rate decision.",
      stock: "Stock footage of trading floors, skylines and offices sets the scene without tying a real person to a claim.",
      anim2d: "Animated charts and 2D graphics make compound growth, interest rates and portfolios readable.",
      anim3d: "3D visuals turn abstract flows such as supply chains and capital movement into objects the viewer can follow.",
    },
    caution: "Add a clear line that the video is not financial advice and do not promise returns.",
    faqs: [{ q: "Can you animate charts from my numbers?", a: "Yes. Paste the figures or a link to a sheet in the notes and tell us which chart type you want." }],
  },
  {
    slug: "true-crime",
    name: "True crime",
    channels: "true crime channels",
    minutes: 16,
    topics: ["a cold case timeline", "the Zodiac letters", "a famous heist", "an unsolved disappearance", "a forensic breakthrough", "a con artist's rise and fall"],
    styles: {
      clips: "Public court footage, news clips and press conferences give a case its factual spine. We use only footage you confirm you can use.",
      stock: "Stock footage of streets, evidence boards, night roads and empty rooms builds tension without graphic content.",
      anim2d: "2D animation can rebuild a timeline, a map of events or a witness account without real imagery.",
      anim3d: "3D scene rebuilds show floor plans and locations so viewers follow where each event happened.",
    },
    caution: "Respect victims and families. Avoid graphic imagery and unproven claims about named people.",
    faqs: [{ q: "Do you avoid graphic content?", a: "Yes. We build tension with stock, maps and animation. Tell us in the notes about any content limits your channel follows." }],
  },
  {
    slug: "science",
    name: "Science",
    channels: "science channels",
    minutes: 10,
    topics: ["how vaccines train the immune system", "dark matter", "the origin of the moon", "how photosynthesis works", "CRISPR gene editing", "plate tectonics"],
    styles: {
      clips: "Lab footage, university releases and documentary clips support explanations of real research.",
      stock: "Stock footage of laboratories, microscopes and nature covers the picture while the narration explains the idea.",
      anim2d: "2D animation explains processes such as cell division, orbital motion and chemical reactions in seconds.",
      anim3d: "3D models show molecules, anatomy and machines from angles a camera cannot reach.",
    },
    caution: "Cite papers and name uncertainty. Separate established findings from open questions.",
    faqs: [{ q: "Can you show a paper's figures on screen?", a: "Yes, if you provide them and have the right to show them. Put the figure links and citations in the notes." }],
  },
  {
    slug: "technology",
    name: "Technology and gadgets",
    channels: "technology channels",
    minutes: 8,
    topics: ["how large language models work", "the history of the smartphone", "how GPS works", "quantum computing", "solid state batteries", "how the internet routes data"],
    styles: {
      clips: "Product launch clips, keynote footage and demo videos anchor reviews and news explainers.",
      stock: "Stock footage of circuit boards, data centres and people at devices fills the picture for trend pieces.",
      anim2d: "2D animation breaks down how software, networks and protocols work.",
      anim3d: "3D product renders and exploded views show how hardware is built.",
    },
    caution: "Check product claims and disclose sponsorships or affiliate links in the video.",
    faqs: [{ q: "Can you show my screen recordings?", a: "Yes. Paste links to your screen recordings in the notes and tell us where each one belongs." }],
  },
  {
    slug: "health-fitness",
    name: "Health and fitness",
    channels: "health and fitness channels",
    minutes: 9,
    topics: ["the gut microbiome", "strength training basics", "how the heart works", "intermittent fasting research", "stress and the nervous system", "how sleep affects memory"],
    styles: {
      clips: "Public health briefings and documentary clips support topics that have a public record.",
      stock: "Stock footage of clinics, kitchens, runners and sleep scenes fits most wellness subjects.",
      anim2d: "2D animation explains the body's systems in a way viewers can follow without anatomy training.",
      anim3d: "3D anatomy shows muscles, joints and organs from any angle.",
    },
    caution: "Do not make medical claims you cannot support, and point viewers to a qualified professional for personal advice.",
    faqs: [{ q: "Can you add a medical disclaimer?", a: "Yes. Write the disclaimer in your notes and we place it on screen at the start and in the end card." }],
  },
  {
    slug: "business",
    name: "Business and entrepreneurship",
    channels: "business channels",
    minutes: 10,
    topics: ["the rise of a famous startup", "how franchises work", "the story of a failed retailer", "pricing psychology", "how supply chains work", "the history of a famous brand"],
    styles: {
      clips: "Interview clips, press coverage and archive footage tell the story of a company's rise and fall.",
      stock: "Stock footage of offices, warehouses and city streets sets context for business stories.",
      anim2d: "2D animation shows how a business model, a supply chain or a pricing strategy works.",
      anim3d: "3D visuals show factories, logistics and product design in motion.",
    },
    caution: "Stick to public facts about companies and people and keep opinion clearly labelled.",
    faqs: [{ q: "Can you add company logos?", a: "Only if you confirm you have the right to show them. Mention logos in the notes and we will follow your guidance." }],
  },
  {
    slug: "self-improvement",
    name: "Self improvement",
    channels: "self improvement channels",
    minutes: 8,
    topics: ["habit stacking", "deep work", "the Stoic view of control", "how to build a morning routine", "overcoming procrastination", "the 80/20 rule"],
    styles: {
      clips: "Short film clips and interview excerpts can illustrate an idea when you hold the rights.",
      stock: "Stock footage of mornings, routines, desks and quiet streets matches the calm tone of this niche.",
      anim2d: "2D animation turns a habit loop or a framework into a simple diagram people remember.",
      anim3d: "3D visuals are used sparingly for metaphors, for example a mind drawn as a building.",
    },
    caution: "Avoid promises of guaranteed results and present methods as ideas to test.",
    faqs: [{ q: "Can you match a calm, minimal look?", a: "Yes. Say so in the notes and paste a reference video. We will match the pacing and type style." }],
  },
  {
    slug: "travel",
    name: "Travel and geography",
    channels: "travel channels",
    minutes: 10,
    topics: ["Japan on a budget", "the Camino de Santiago", "Iceland's ring road", "the Amalfi Coast", "Patagonia", "Istanbul in three days"],
    styles: {
      clips: "Documentary clips and tourism footage you are cleared to use carry destination stories.",
      stock: "Stock footage of cities, coasts and trails is the main picture source for travel guides.",
      anim2d: "2D animated maps show routes, distances and the order of a trip.",
      anim3d: "3D flyovers and terrain models show mountains, islands and city layouts.",
    },
    caution: "Check that entry rules, prices and dates in the voiceover are current on the day you publish.",
    faqs: [{ q: "Can you add route maps?", a: "Yes. Describe the route in the notes or paste a link to a map and we animate it." }],
  },
  {
    slug: "automotive",
    name: "Cars and automotive",
    channels: "automotive channels",
    minutes: 9,
    topics: ["how a rotary engine works", "the history of the sports car", "solid state batteries in cars", "why manual gearboxes are fading", "a famous racing rivalry", "how hybrids switch power sources"],
    styles: {
      clips: "Manufacturer launch clips, race footage and archive adverts support car history and reviews.",
      stock: "Stock footage of roads, garages and engines covers general automotive topics.",
      anim2d: "2D animation explains how an engine cycle, a gearbox or a hybrid system works.",
      anim3d: "3D cutaways show engines, chassis and battery packs from the inside.",
    },
    caution: "Credit footage owners and check specifications against the manufacturer's published data.",
    faqs: [{ q: "Can you show spec tables on screen?", a: "Yes. Paste the specs in the notes and we place them as clean on-screen tables." }],
  },
  {
    slug: "sports",
    name: "Sports",
    channels: "sports channels",
    minutes: 10,
    topics: ["the history of the World Cup", "how the offside rule works", "a famous comeback", "the evolution of basketball tactics", "how a marathon is won", "the rise of a legendary team"],
    styles: {
      clips: "Press conference and interview footage are common sources. Match footage is heavily licensed, so we only use clips you confirm you can use.",
      stock: "Stock footage of stadiums, training and crowds fills the gaps when rights-cleared match footage is limited.",
      anim2d: "2D animated tactics boards show formations, plays and movement.",
      anim3d: "3D pitch models show positioning from angles a broadcast camera misses.",
    },
    caution: "Sports footage is heavily licensed. Confirm you hold the right to use each clip.",
    faqs: [{ q: "Do you supply match footage?", a: "We do not supply licensed match footage. We use stock, press and clips that you confirm you may use." }],
  },
  {
    slug: "space",
    name: "Space and astronomy",
    channels: "space channels",
    minutes: 11,
    topics: ["black holes", "the Apollo program", "the search for exoplanets", "how rockets reach orbit", "the life of a star", "the James Webb Space Telescope"],
    styles: {
      clips: "Space agency footage and mission archives support launches, missions and discoveries.",
      stock: "Stock footage of night skies, telescopes and observatories gives atmosphere.",
      anim2d: "2D animation shows orbits, scale comparisons and mission timelines.",
      anim3d: "3D renders show planets, spacecraft and telescopes in motion.",
    },
    caution: "Check the usage terms of each agency's media library before you publish.",
    faqs: [{ q: "Can you animate scale comparisons?", a: "Yes. 2D scale comparisons, for example planet sizes, are a common request. List the objects in the notes." }],
  },
];

export const serviceBySlug = (s: string) => SERVICES.find((x) => x.slug === s);
export const nicheBySlug = (s: string) => NICHES.find((x) => x.slug === s);

export const comboSlug = (service: string, niche: string) => `${service}-for-${niche}-channels`;

export function parseComboSlug(slug: string): { service: Service; niche: Niche } | null {
  const m = slug.match(/^(.*)-for-(.*)-channels$/);
  if (!m) return null;
  const service = serviceBySlug(m[1]);
  const niche = nicheBySlug(m[2]);
  return service && niche ? { service, niche } : null;
}

export function allComboSlugs(): string[] {
  return SERVICES.flatMap((s) => NICHES.map((n) => comboSlug(s.slug, n.slug)));
}

/* ------------------------------ Computed facts ------------------------------ */

export function activeStyles(mix: Mix): StyleKey[] {
  return (["clips", "stock", "anim2d", "anim3d"] as StyleKey[]).filter((k) => mix[k] > 0);
}

export function mixSentence(mix: Mix): string {
  return activeStyles(mix)
    .map((k) => `${mix[k]}% ${STYLE_LABEL[k].toLowerCase()}`)
    .join(", ");
}

export interface PlanFit {
  videos: number;
  credits: number;
  planName: string;
  priceUsd: number;
  credits_in_plan: number;
}

/** Cheapest option that covers N videos of this credit cost. */
export function planFor(videos: number, creditsPerVideo: number): PlanFit {
  const need = videos * creditsPerVideo;
  const fixed = FIXED_PLANS.filter((p) => (p.credits as number) >= need).sort((a, b) => (a.priceUsd as number) - (b.priceUsd as number))[0];
  if (fixed) return { videos, credits: need, planName: fixed.name, priceUsd: fixed.priceUsd as number, credits_in_plan: fixed.credits as number };
  const ultra = Math.min(4000, Math.max(100, Math.ceil(need / 100) * 100));
  return { videos, credits: need, planName: "Creator Ultra", priceUsd: ultraPrice(ultra), credits_in_plan: ultra };
}

export function comboFacts(service: Service, niche: Niche) {
  const quote = quoteCredits(niche.minutes, service.mix);
  const hours = deliveryHours(service.mix);
  const monthly = [4, 12].map((v) => planFor(v, quote.charged));
  return { quote, hours, monthly, perCredit: monthly[0].priceUsd / monthly[0].credits_in_plan };
}

export const RATE_TABLE = (Object.keys(CREDIT_RATES) as StyleKey[]).map((k) => ({ key: k, label: STYLE_LABEL[k], rate: CREDIT_RATES[k] }));

export { usd };
