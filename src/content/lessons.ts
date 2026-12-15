import { LENS_LESSONS } from './lens.ts'

export type LessonId = 'light' | 'swing' | 'heart' | 'loop' | 'croc' | 'lensrule' | 'lens1' | 'lens2' | 'lens3' | 'lens4' | 'lens5'
export type Side = 'l' | 'r'

export type Step = { title: string; say: string; hi: string; /** Stand the 3D model up from the page. */ model?: boolean }
export type QA = { q: string; a: string; cite: string; keys: string; hi: { q: string; a: string } }
export type QuizItem = { q: string; options: string[]; answer: number; why: string }

export type Book = {
  id: string
  title: string
  author: string
  year: number
  subject: string
  source: string
  colour: string
}

export type Lesson = {
  id: LessonId
  book: string
  title: string
  chapter: string
  /** File prefix in public/pages, and the printed page numbers. */
  spread: string
  pageNo: { l: number; r: number }
  side: Side
  /** Page height when the width is 1000. */
  height: number
  /** Printed figure: x, y, width, height, in the same units. */
  fig: [number, number, number, number]
  figName: string
  /** Printed figure number, when one page holds several lessons. */
  where?: string
  summary: string
  steps: Step[]
  qas: QA[]
  quiz: QuizItem[]
  recap: string[]
  /** Search words: English, Hindi, and Hindi in English letters. */
  words: string
}

export const BOOKS: Book[] = [
  { id: 'gorton', title: 'A High School Course in Physics', author: 'F. R. Gorton', year: 1910, subject: 'Physics', source: 'https://archive.org/details/highschoolcourse00gortrich', colour: '#23426b' },
  { id: 'gruenberg', title: 'Elementary Biology', author: 'B. C. Gruenberg', year: 1919, subject: 'Biology', source: 'https://archive.org/details/elementarybiolog00grueuoft', colour: '#2f5d46' },
  { id: 'babbitt', title: 'Jataka Tales', author: 'Ellen C. Babbitt', year: 1912, subject: 'Stories', source: 'https://archive.org/details/jatakatalesanima00babb', colour: '#8c3b2e' },
  { id: 'lens', title: 'Convex Lens Practice Sheets', author: 'YugVedz.ai', year: 2026, subject: 'Physics', source: '', colour: '#4a3d7c' },
]

export const LESSONS: Lesson[] = [
  {
    id: 'light', book: 'gorton', title: 'Light through a prism', chapter: 'Light: color and spectra', spread: 'light', pageNo: { l: 320, r: 321 }, side: 'r', height: 1611,
    fig: [425, 575, 520, 285], figName: 'Fig. 258. The separation of white light',
    summary: 'See why a glass prism turns sunlight into a band of colours.',
    steps: [
      { title: 'Sunlight goes in', say: 'A narrow beam of sunlight travels straight until it meets the glass.', hi: 'सूरज की रोशनी की एक पतली किरण सीधी चलती है, जब तक वह काँच से नहीं मिलती।' },
      { title: 'It bends going in', say: 'Light goes slower in glass than in air, so the beam bends as it enters.', hi: 'काँच में प्रकाश हवा से धीमा चलता है, इसलिए अंदर जाते समय किरण मुड़ जाती है।' },
      { title: 'The colours spread', say: 'It bends again as it leaves. Each colour bends by its own amount, so the colours spread out.', hi: 'बाहर निकलते समय वह फिर मुड़ती है। हर रंग अलग मात्रा में मुड़ता है, इसलिए रंग फैल जाते हैं।' },
      { title: 'Red least, violet most', say: 'Red bends the least and violet bends the most. This band of colours is called a spectrum.', hi: 'लाल सबसे कम और बैंगनी सबसे ज़्यादा मुड़ता है। रंगों की इस पट्टी को वर्णक्रम कहते हैं।', model: true },
    ],
    qas: [
      { q: 'Why does light bend?', a: 'Light moves more slowly in glass than in air. When it enters at a slant, the change of speed turns it to a new direction.', cite: 'the beam will be refracted', keys: 'bend bends refraction refracted direction slow slows speed mudta mudti मुड़ता', hi: { q: 'प्रकाश मुड़ता क्यों है?', a: 'काँच में प्रकाश हवा की तुलना में धीमा चलता है। तिरछा प्रवेश करने पर चाल बदलने से उसकी दिशा बदल जाती है।' } },
      { q: 'Why do the colours separate?', a: 'Each colour bends by a different amount. Violet bends the most and red the least, so they leave in different directions.', cite: 'the light of different colors is refracted in varying degree', keys: 'colour colours color colors separate rainbow spectrum violet red split rang रंग', hi: { q: 'रंग अलग क्यों हो जाते हैं?', a: 'हर रंग अलग मात्रा में मुड़ता है। बैंगनी सबसे ज़्यादा और लाल सबसे कम मुड़ता है।' } },
      { q: 'Can the colours become white again?', a: 'Yes. The page shows a second prism, turned the other way, that brings the colours back together as white light.', cite: 'the colors may be turned together again to form white light', keys: 'white again together back second join safed सफ़ेद', hi: { q: 'क्या रंग फिर से सफ़ेद बन सकते हैं?', a: 'हाँ। उल्टा रखा दूसरा प्रिज़्म रंगों को फिर मिलाकर सफ़ेद प्रकाश बना देता है।' } },
    ],
    quiz: [
      { q: 'Which colour bends the most in a prism?', options: ['Red', 'Green', 'Violet'], answer: 2, why: 'Violet bends the most. Red bends the least. The other colours lie between them.' },
      { q: 'You swap the glass for water. What happens to the bend?', options: ['It gets smaller', 'It gets bigger', 'It stays the same'], answer: 0, why: 'Water slows light less than glass does, so the light turns less.' },
      { q: 'What is the band of colours called?', options: ['A spectrum', 'A shadow', 'A lens'], answer: 0, why: 'The band made by separating light is called a spectrum.' },
    ],
    recap: ['White light is a mixture of colours.', 'Light bends when it enters and leaves glass at a slant.', 'Violet bends most and red least, so the colours spread.'],
    words: 'light prism color colour rainbow spectrum refraction dispersion sunlight glass bend white violet red physics प्रकाश रोशनी प्रिज़्म रंग इंद्रधनुष काँच prakash roshni rang indradhanush kaanch mudna kiran suraj',
  },
  {
    id: 'swing', book: 'gorton', title: 'The simple pendulum', chapter: 'The pendulum', spread: 'swing', pageNo: { l: 74, r: 75 }, side: 'l', height: 1611,
    fig: [105, 735, 370, 490], figName: 'Fig. 40. The simple pendulum',
    summary: 'Swing the printed pendulum, then change its length or take it to the Moon.',
    steps: [
      { title: 'Lift the ball', say: 'A small ball hangs from a fixed point. Pull it to one side and it rises a little.', hi: 'एक छोटी गेंद एक स्थिर बिंदु से लटकी है। उसे एक ओर खींचो तो वह थोड़ी ऊपर उठती है।' },
      { title: 'Let it go', say: 'Gravity pulls it back. It moves fastest at the lowest point, then slows as it climbs the other side.', hi: 'गुरुत्वाकर्षण उसे वापस खींचता है। सबसे नीचे वह सबसे तेज़ होती है, फिर दूसरी ओर चढ़ते हुए धीमी हो जाती है।' },
      { title: 'A steady beat', say: 'Small swings all take the same time. That is why pendulums were used to keep clocks steady.', hi: 'छोटे झूले हमेशा बराबर समय लेते हैं। इसीलिए घड़ियों में लोलक लगाए जाते थे।' },
      { title: 'Length sets the time', say: 'A longer pendulum swings more slowly. The weight of the ball makes no difference.', hi: 'लंबा लोलक धीरे झूलता है। गेंद के वज़न से कोई फ़र्क नहीं पड़ता।', model: true },
    ],
    qas: [
      { q: 'Why does it come back?', a: 'Gravity pulls the raised ball down. It gains speed, passes the lowest point, and climbs the other side until it stops and returns.', cite: 'a weightless thread of constant length', keys: 'back return returns gravity pull fall wapas वापस', hi: { q: 'यह वापस क्यों आता है?', a: 'गुरुत्वाकर्षण उठी हुई गेंद को नीचे खींचता है। वह सबसे नीचे से गुज़रकर दूसरी ओर चढ़ती है और फिर लौटती है।' } },
      { q: 'What is the length of a pendulum?', a: 'It is the distance from the fixed point to the centre of the ball, shown as O to A on this page.', cite: 'the distance OA from the point of suspension to the center of the ball', keys: 'length long distance measure lambai लंबाई', hi: { q: 'लोलक की लंबाई क्या है?', a: 'स्थिर बिंदु से गेंद के केंद्र तक की दूरी। इस पन्ने पर यह O से A तक है।' } },
      { q: 'What is the amplitude?', a: 'It is how far the ball moves from its resting place to one side, shown as A to C.', cite: 'is the amplitude of vibration', keys: 'amplitude far side angle wide आयाम aayam', hi: { q: 'आयाम क्या है?', a: 'गेंद अपनी विश्राम स्थिति से एक ओर जितनी दूर जाती है, वह आयाम है। यहाँ यह A से C तक है।' } },
    ],
    quiz: [
      { q: 'Where does the ball move fastest?', options: ['At the top of the swing', 'At the lowest point', 'It never changes speed'], answer: 1, why: 'It speeds up on the way down, so it is fastest at the lowest point.' },
      { q: 'You make the thread longer. What happens?', options: ['Each swing takes more time', 'Each swing takes less time', 'Nothing changes'], answer: 0, why: 'A longer pendulum takes more time for each swing.' },
      { q: 'On the Moon, gravity is weaker. The pendulum swings…', options: ['Faster', 'Slower', 'At the same speed'], answer: 1, why: 'Weaker gravity pulls the ball back more gently, so each swing takes longer.' },
    ],
    recap: ['Gravity brings a pendulum back each time.', 'Small swings take equal time.', 'Longer thread or weaker gravity means slower swings.'],
    words: 'pendulum swing gravity clock time period length amplitude oscillation moon physics vibration लोलक झूला गुरुत्वाकर्षण घड़ी समय lolak jhula ghadi samay gurutvakarshan chand latakna',
  },
  {
    id: 'heart', book: 'gruenberg', title: 'Inside the human heart', chapter: 'The circulation of the blood', spread: 'heart', pageNo: { l: 186, r: 187 }, side: 'l', height: 1598,
    fig: [55, 420, 500, 465], figName: 'Fig. 69. Diagram of the human heart',
    summary: 'Watch the printed heart fill, squeeze and beat.',
    steps: [
      { title: 'Two halves', say: 'The heart has two separate halves. Blood cannot pass straight from one side to the other.', hi: 'हृदय के दो अलग भाग होते हैं। रक्त एक भाग से सीधे दूसरे में नहीं जा सकता।' },
      { title: 'The top chambers fill', say: 'Blood arrives through the veins and fills the receiving chambers at the top.', hi: 'रक्त शिराओं से आकर ऊपर के ग्राही कक्षों को भरता है।' },
      { title: 'The lower chambers pump', say: 'It flows down through a valve. Then the strong lower chambers squeeze and push it out.', hi: 'वह वाल्व से होकर नीचे आता है। फिर मज़बूत निचले कक्ष सिकुड़कर उसे बाहर धकेलते हैं।' },
      { title: 'Valves keep it one way', say: 'Valves close behind the blood so it cannot flow back. Their closing makes the sound of your heartbeat.', hi: 'वाल्व पीछे बंद हो जाते हैं ताकि रक्त वापस न लौटे। उनके बंद होने से धड़कन की आवाज़ आती है।', model: true },
    ],
    qas: [
      { q: 'Why are there two sides?', a: 'The right side sends blood to the lungs to collect oxygen. The left side sends that oxygen-rich blood to the whole body.', cite: 'the right and left halves being quite distinct from each other', keys: 'two sides side halves half right left do दो', hi: { q: 'हृदय के दो भाग क्यों होते हैं?', a: 'दायाँ भाग रक्त को ऑक्सीजन के लिए फेफड़ों में भेजता है। बायाँ भाग उसे पूरे शरीर में भेजता है।' } },
      { q: 'What do the valves do?', a: 'They let blood through one way only. When a chamber squeezes, its valve shuts so blood cannot go back.', cite: 'valves, preventing back-flow from arteries to ventricles', keys: 'valve valves flap flaps door वाल्व', hi: { q: 'वाल्व क्या करते हैं?', a: 'वे रक्त को केवल एक दिशा में जाने देते हैं और उसे वापस लौटने से रोकते हैं।' } },
      { q: 'Why is the left side stronger?', a: 'The left side pushes blood all the way around the body, which is the longer trip, so it needs more muscle.', cite: 'the left heart is somewhat larger and stronger', keys: 'strong stronger larger thick muscle bigger mazboot मज़बूत', hi: { q: 'बायाँ भाग ज़्यादा मज़बूत क्यों है?', a: 'वह रक्त को पूरे शरीर तक पहुँचाता है, इसलिए उसे ज़्यादा मांसपेशी चाहिए।' } },
    ],
    quiz: [
      { q: 'How many chambers are in the diagram?', options: ['Two', 'Three', 'Four'], answer: 2, why: 'There are four: two receiving chambers above and two pumping chambers below.' },
      { q: 'What stops blood flowing backwards?', options: ['Valves', 'Bones', 'Lungs'], answer: 0, why: 'Valves close behind the blood and keep it moving one way.' },
      { q: 'Which chambers push blood out of the heart?', options: ['The upper ones', 'The lower ones', 'None of them'], answer: 1, why: 'The lower chambers, the ventricles, are the pumps.' },
    ],
    recap: ['The heart is a double pump with four chambers.', 'The top chambers receive blood. The lower chambers push it out.', 'Valves keep blood moving one way.'],
    words: 'heart blood chamber auricle atrium ventricle valve pump beat biology body pulse हृदय दिल रक्त खून धड़कन शरीर dil hriday khoon rakt dhadkan dhadakta sharir',
  },
  {
    id: 'loop', book: 'gruenberg', title: 'The journey of the blood', chapter: 'The circulation of the blood', spread: 'heart', pageNo: { l: 186, r: 187 }, side: 'r', height: 1598,
    fig: [520, 235, 420, 730], figName: 'Fig. 70. The double circulation of the blood',
    summary: 'Follow blood from the body to the lungs and back again.',
    steps: [
      { title: 'Back from the body', say: 'Blood returns from the body to the right side of the heart. It has given away much of its oxygen.', hi: 'रक्त शरीर से हृदय के दाएँ भाग में लौटता है। वह अपनी काफ़ी ऑक्सीजन दे चुका है।' },
      { title: 'Up to the lungs', say: 'The right side pumps it up to the lungs, where it picks up fresh oxygen.', hi: 'दायाँ भाग उसे फेफड़ों तक भेजता है, जहाँ वह ताज़ी ऑक्सीजन लेता है।' },
      { title: 'Out to the body', say: 'It comes back to the left side, which pumps it out to every part of the body.', hi: 'वह बाएँ भाग में लौटता है, जो उसे शरीर के हर हिस्से तक भेजता है।' },
      { title: 'Two loops, one heart', say: 'So blood travels in two loops, and it passes through the heart twice on each full trip.', hi: 'इस तरह रक्त दो चक्करों में चलता है और हर पूरे चक्कर में हृदय से दो बार गुज़रता है।' },
    ],
    qas: [
      { q: 'What happens in the lungs?', a: 'The blood gives up carbon dioxide and takes in oxygen from the air you breathe.', cite: 'its carbon dioxide replaced by oxygen', keys: 'lungs lung oxygen breathe air carbon phephde fefde फेफड़े ऑक्सीजन', hi: { q: 'फेफड़ों में क्या होता है?', a: 'रक्त कार्बन डाइऑक्साइड छोड़ता है और साँस की हवा से ऑक्सीजन लेता है।' } },
      { q: 'Why is part of the picture shaded?', a: 'The shaded part shows blood that is low in oxygen.', cite: 'the shaded portion represents blood lacking in oxygen', keys: 'shaded dark grey gray blue colour color rang रंग', hi: { q: 'चित्र का कुछ भाग गहरा क्यों है?', a: 'गहरा भाग कम ऑक्सीजन वाले रक्त को दिखाता है।' } },
      { q: 'How long does one trip take?', a: 'The next page of this book says that blood passes round the body in about half a minute. When you exercise, it is faster.', cite: 'The double circulation of the blood', keys: 'long time fast trip seconds minute samay समय', hi: { q: 'एक चक्कर में कितना समय लगता है?', a: 'इस किताब के अगले पन्ने के अनुसार लगभग आधा मिनट। व्यायाम करते समय यह तेज़ होता है।' } },
    ],
    quiz: [
      { q: 'Where does blood pick up oxygen?', options: ['In the lungs', 'In the legs', 'In the heart'], answer: 0, why: 'Blood takes in oxygen as it passes through the lungs.' },
      { q: 'How many times does blood pass through the heart on one full trip?', options: ['Once', 'Twice', 'Four times'], answer: 1, why: 'Once on the way to the lungs and once on the way to the body.' },
      { q: 'Which side pumps blood to the body?', options: ['The left side', 'The right side', 'Neither side'], answer: 0, why: 'The left side sends oxygen-rich blood to the whole body.' },
    ],
    recap: ['Blood travels in two loops.', 'One loop goes to the lungs, and one goes to the body.', 'Blood picks up oxygen in the lungs.'],
    words: 'circulation blood lungs oxygen body artery vein loop heart breathing biology परिसंचरण रक्त खून फेफड़े ऑक्सीजन साँस khoon rakt phephde fefde saans oxygen dil parisancharan',
  },
  {
    id: 'croc', book: 'babbitt', title: 'The Monkey and the Crocodile', chapter: 'Jataka Tales, Part I', spread: 'croc', pageNo: { l: 4, r: 5 }, side: 'r', height: 1368,
    fig: [85, 385, 770, 300], figName: '“Why did you take me under water, Crocodile?”',
    summary: 'The picture becomes a film. You choose what Monkey does.',
    steps: [],
    qas: [
      { q: 'Why did you go with Crocodile?', a: 'He told me the fruit on the island was ripe. I wanted it so much that I did not stop to think.', cite: 'come with me over to the island where the fruit is so ripe', keys: 'go went trust ride why fruit island phal फल', hi: { q: 'तुम मगरमच्छ के साथ क्यों गए?', a: 'उसने कहा कि टापू पर फल पके हुए हैं। मुझे फल इतने चाहिए थे कि मैंने सोचा ही नहीं।' } },
      { q: 'Were you afraid?', a: 'Yes. I cannot swim, and I did not know what to do under the water.', cite: 'he did not know what to do under the water', keys: 'afraid scared fear feel felt dar डर', hi: { q: 'क्या तुम डर गए थे?', a: 'हाँ। मुझे तैरना नहीं आता और पानी के नीचे मुझे समझ नहीं आया कि क्या करूँ।' } },
      { q: 'Was your heart really in the tree?', a: 'No. It was with me all the time. I said that so he would take me home.', cite: 'left your heart back there in the tree', keys: 'heart really true lie trick dil दिल', hi: { q: 'क्या तुम्हारा दिल सच में पेड़ पर था?', a: 'नहीं। वह हमेशा मेरे पास था। मैंने ऐसा इसलिए कहा ताकि वह मुझे घर ले जाए।' } },
    ],
    quiz: [
      { q: 'Why did Monkey ride on Crocodile’s back?', options: ['To reach the ripe fruit', 'To learn to swim', 'To catch fish'], answer: 0, why: 'Crocodile offered to carry him to the island where the fruit was ripe.' },
      { q: 'What did Crocodile’s mother want?', options: ['A boat', 'A monkey’s heart', 'Some fruit'], answer: 1, why: 'She wanted a monkey’s heart to eat. That was the real reason for the ride.' },
      { q: 'How did Monkey get home?', options: ['He swam', 'He used a clever idea', 'A bird helped him'], answer: 1, why: 'He said that his heart was in the tree, so Crocodile turned back.' },
    ],
    recap: ['Monkey wanted the fruit so much that he did not stop to think.', 'He got home by thinking clearly while he was afraid.', 'The story can end in different ways, depending on what we choose.'],
    words: 'monkey crocodile story tale film jataka river heart fruit english friend बंदर मगरमच्छ कहानी नदी bandar magarmachh magarmach kahani nadi dost film',
  },
  ...LENS_LESSONS,
]

export const getLesson = (id: string) => LESSONS.find((l) => l.id === id)
export const getBook = (id: string) => BOOKS.find((b) => b.id === id)!
/** Where to look in the printed book, in words. */
export const placeOf = (l: Lesson) => l.where ?? `Page ${l.pageNo[l.side]}`
export const pageFile = (l: Lesson, side: Side = l.side) => `pages/${l.spread}-${side}.jpg`

const tokens = (s: string) => s.toLowerCase().normalize('NFC').match(/[\p{L}\p{M}\p{N}]+/gu) ?? []

/** True when words match, share a long start, or differ by one letter. */
export function near(a: string, b: string) {
  if (a === b) return true
  if (a.length < 4 || b.length < 4) return false
  if (a.startsWith(b) || b.startsWith(a)) return true
  if (Math.abs(a.length - b.length) > 1 || a.length < 5) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const rest = (n: number, m: number) => a.slice(i + n) === b.slice(i + m)
  return rest(1, 1) || rest(1, 0) || rest(0, 1)
}

const COMMON = new Set('a an the is it of to in on at how why what does do did kaise kya kyon hai ka ki ke se mein aur का की के है से में क्या क्यों कैसे and or for my me i you'.split(' '))

export function search(text: string): Lesson[] {
  const q = tokens(text).filter((w) => !COMMON.has(w))
  if (!q.length) return []
  return LESSONS.map((l) => {
    const title = tokens(l.title)
    const words = tokens(`${l.words} ${l.chapter}`)
    const points = q.reduce((n, w) => n + (title.some((t) => near(w, t)) ? 3 : words.some((t) => near(w, t)) ? 2 : 0), 0)
    return { l, points }
  })
    .filter((x) => x.points > 0)
    .sort((a, b) => b.points - a.points)
    .map((x) => x.l)
}

/** Keyword match standing in for a grounded model call. Null means the page does not cover it. */
export function findAnswer(l: Lesson, text: string): QA | null {
  const q = tokens(text).filter((w) => !COMMON.has(w))
  let best: QA | null = null
  let top = 0
  for (const qa of l.qas) {
    const keys = tokens(qa.keys)
    const points = q.filter((w) => keys.some((k) => near(w, k))).length
    if (points > top) {
      top = points
      best = qa
    }
  }
  return best
}
