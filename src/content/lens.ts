import type { Lesson, QA, QuizItem } from './lessons'

const K = 1000 / 614
/** Figure boxes are measured on the scanned spread and stored in page units. */
const box = (off: number, x0: number, y0: number, x1: number, y1: number): Lesson['fig'] => [(x0 - off) * K, y0 * K, (x1 - x0) * K, (y1 - y0) * K].map(Math.round) as Lesson['fig']

const RULES: QA[] = [
  { q: 'Why do we draw only two rays?', a: 'Every point sends out many rays, but two are enough to find where they meet. These two are chosen because their paths are easy to predict.', cite: 'Two rays are enough to find the image.', keys: 'two only rays why draw many do kirne', hi: { q: 'केवल दो किरणें क्यों बनाते हैं?', a: 'हर बिंदु से बहुत-सी किरणें निकलती हैं, पर वे कहाँ मिलती हैं यह जानने के लिए दो काफ़ी हैं। इन दोनों का रास्ता आसानी से पता चल जाता है।' } },
  { q: 'What is the focus?', a: 'It is the point where rays that arrive parallel to the axis meet after the lens. A lens has one on each side.', cite: 'Parallel rays meet at the focus.', keys: 'focus focal point f parallel meet fokas फोकस', hi: { q: 'फोकस क्या है?', a: 'अक्ष के समांतर आने वाली किरणें लेंस के बाद जिस बिंदु पर मिलती हैं, वह फोकस है। लेंस के दोनों ओर एक-एक फोकस होता है।' } },
  { q: 'What does a real image mean?', a: 'Light really meets there, so the image can be caught on a screen. A virtual image only seems to be there, so a screen stays blank.', cite: 'A real image can be caught on a screen.', keys: 'real virtual screen image difference vastavik abhasi वास्तविक आभासी', hi: { q: 'वास्तविक प्रतिबिंब क्या होता है?', a: 'वहाँ प्रकाश सच में मिलता है, इसलिए वह पर्दे पर दिखता है। आभासी प्रतिबिंब केवल वहाँ होता हुआ लगता है, पर्दे पर नहीं आता।' } },
]
const LAST: QuizItem = { q: 'A ray goes through the centre of a thin lens. What does it do?', options: ['Goes straight on', 'Turns back', 'Stops'], answer: 0, why: 'At the centre, a thin lens does not change the direction of the ray.' }
const WORDS = 'convex lens image ray diagram focus object optics refraction magnifying physics उत्तल लेंस प्रतिबिंब किरण फोकस uttal lens pratibimb'

const RAY1 = (dir: string) => ({ title: 'First ray', say: `One ray leaves the tip parallel to the axis. The lens bends it ${dir}.`, hi: 'एक किरण सिरे से अक्ष के समांतर चलती है। लेंस उसे मोड़कर फोकस से होकर भेजता है।' })
const RAY2 = { title: 'Second ray', say: 'Another ray goes through the centre of the lens. It carries straight on.', hi: 'दूसरी किरण लेंस के केंद्र से होकर जाती है। वह सीधी चलती रहती है।' }

type Case = Pick<Lesson, 'id' | 'title' | 'side' | 'fig' | 'figName' | 'summary' | 'recap' | 'words'> & { where: string; place: [string, string]; result: [string, string, string]; ray?: string; quiz: QuizItem[] }
const CASES: Case[] = [
  {
    id: 'lens1', title: 'Lens: object inside F', side: 'l', fig: box(0, 364.7, 445, 574, 548), figName: 'Fig. 5.15. Object between the lens and F', where: 'Fig. 5.15',
    summary: 'Hold an object very close and the lens becomes a magnifying glass.',
    place: ['The object is between the lens and its focus, F. It is very close to the lens.', 'वस्तु लेंस और फोकस F के बीच है। वह लेंस के बहुत पास है।'],
    ray: 'through the focus on the far side',
    result: ['A magnifying glass', 'After the lens the rays spread apart. Traced back, they seem to come from a bigger, upright image. It is virtual.', 'लेंस के बाद किरणें फैल जाती हैं। पीछे बढ़ाने पर वे एक बड़े और सीधे प्रतिबिंब से आती लगती हैं। यह आभासी है।'],
    quiz: [{ q: 'Where do you hold an object to use the lens as a magnifying glass?', options: ['Inside F', 'At 2F', 'Far beyond 2F'], answer: 0, why: 'Only inside F does a convex lens give an upright, bigger, virtual image.' }, { q: 'Can this image be caught on a screen?', options: ['Yes', 'No'], answer: 1, why: 'The rays never really meet, so the image is virtual.' }],
    recap: ['Object inside F: the image is virtual, upright and bigger.', 'The rays only seem to meet, on the same side as the object.', 'This is how a magnifying glass works.'], words: 'magnifying glass virtual upright bigger case 1 inside aavardhak आवर्धक',
  },
  {
    id: 'lens2', title: 'Lens: object at F', side: 'l', fig: box(0, 364.7, 564, 574, 670), figName: 'Fig. 5.16. Object at F', where: 'Fig. 5.16',
    summary: 'Put an object exactly at the focus and the rays leave side by side.',
    place: ['Now the object stands exactly at the focus, F.', 'अब वस्तु ठीक फोकस F पर है।'], ray: 'through the focus on the far side',
    result: ['The rays never meet', 'The two rays leave parallel, so they never meet. We say the image is at infinity.', 'दोनों किरणें समांतर निकलती हैं, इसलिए कभी नहीं मिलतीं। हम कहते हैं कि प्रतिबिंब अनंत पर है।'],
    quiz: [{ q: 'The object is at F. How do the rays leave the lens?', options: ['Parallel', 'Crossing at F', 'Back towards the object'], answer: 0, why: 'Light from the focus leaves a convex lens as parallel rays.' }, { q: 'Which of these uses a lamp at the focus?', options: ['A mirror', 'A searchlight', 'A window'], answer: 1, why: 'A lamp at the focus sends out a straight, parallel beam.' }],
    recap: ['Object at F: the rays leave parallel.', 'The image is said to be at infinity.', 'A searchlight uses this to send a beam a long way.'], words: 'infinity parallel searchlight case 2 at f anant अनंत',
  },
  {
    id: 'lens3', title: 'Lens: object between F and 2F', side: 'r', fig: box(614, 727, 101.5, 1117.5, 215.5), figName: 'Fig. 5.17. Object between F and 2F', where: 'Fig. 5.17',
    summary: 'See how a projector makes a bigger picture.',
    place: ['The object is between F and 2F. 2F is twice as far from the lens as F.', 'वस्तु F और 2F के बीच है। 2F की दूरी F से दोगुनी है।'], ray: 'down through the focus on the far side',
    result: ['Bigger and upside down', 'The rays meet beyond 2F on the other side. The image is real, upside down and bigger, as in a projector.', 'किरणें दूसरी ओर 2F से आगे मिलती हैं। प्रतिबिंब वास्तविक, उल्टा और बड़ा है, जैसे प्रोजेक्टर में।'],
    quiz: [{ q: 'The object is between F and 2F. What is the image like?', options: ['Smaller', 'The same size', 'Bigger'], answer: 2, why: 'The rays meet beyond 2F, where the image is bigger than the object.' }, { q: 'Which device works this way?', options: ['A projector', 'A magnifying glass', 'A flat mirror'], answer: 0, why: 'A projector throws a bigger, real image onto a screen.' }],
    recap: ['Object between F and 2F: the image forms beyond 2F.', 'It is real, upside down and bigger.', 'A projector works this way.'], words: 'projector bigger enlarged real inverted case 3 between ulta उल्टा बड़ा',
  },
  {
    id: 'lens4', title: 'Lens: object at 2F', side: 'r', fig: box(614, 727, 322.5, 1117.5, 434), figName: 'Fig. 5.18. Object at 2F', where: 'Fig. 5.18',
    summary: 'Find the one place where the image is exactly the same size.',
    place: ['The object stands exactly at 2F.', 'वस्तु ठीक 2F पर है।'], ray: 'down through the focus on the far side',
    result: ['Exactly the same size', 'The rays meet at 2F on the other side. The image is real, upside down and the same size.', 'किरणें दूसरी ओर ठीक 2F पर मिलती हैं। प्रतिबिंब वास्तविक, उल्टा और बराबर आकार का है।'],
    quiz: [{ q: 'The object is at 2F. Where is the image?', options: ['At F', 'At 2F on the other side', 'At infinity'], answer: 1, why: 'Both distances are equal, so the picture is balanced around the lens.' }, { q: 'How big is the image?', options: ['The same size', 'Half the size', 'Twice the size'], answer: 0, why: 'Equal distances give equal sizes.' }],
    recap: ['Object at 2F: the image is at 2F on the other side.', 'It is real, upside down and the same size.', 'A copying machine can use this.'], words: 'same size equal copier case 4 at 2f barabar बराबर',
  },
  {
    id: 'lens5', title: 'Lens: object beyond 2F', side: 'r', fig: box(614, 727, 538.5, 1117.5, 650), figName: 'Fig. 5.19. Object beyond 2F', where: 'Fig. 5.19',
    summary: 'See how a camera and your eye make a small picture.',
    place: ['The object is farther away than 2F.', 'वस्तु 2F से भी दूर है।'], ray: 'down through the focus on the far side',
    result: ['Smaller and upside down', 'The rays meet between F and 2F. The image is real, upside down and smaller, as in a camera or your eye.', 'किरणें F और 2F के बीच मिलती हैं। प्रतिबिंब वास्तविक, उल्टा और छोटा है, जैसे कैमरे या आँख में।'],
    quiz: [{ q: 'The object is beyond 2F. Where do the rays meet?', options: ['Between F and 2F', 'Beyond 2F', 'Nowhere'], answer: 0, why: 'The farther the object, the closer its image comes to F.' }, { q: 'Which of these works this way?', options: ['A camera', 'A magnifying glass', 'A searchlight'], answer: 0, why: 'A camera makes a small, real image of something far away.' }],
    recap: ['Object beyond 2F: the image is between F and 2F.', 'It is real, upside down and smaller.', 'Cameras and eyes work this way.'], words: 'camera eye smaller diminished case 5 beyond far aankh कैमरा आँख छोटा',
  },
]

const BASE = { book: 'lens', chapter: 'Image formation by a convex lens', spread: 'lens', pageNo: { l: 1, r: 2 }, height: 1137 }

export const LENS_LESSONS: Lesson[] = [
  ...CASES.map(({ place, result, ray, quiz, words, ...c }): Lesson => ({
    ...BASE, ...c,
    steps: [
      { title: 'Place the object', say: place[0], hi: place[1] },
      RAY1(ray!), RAY2,
      { title: result[0], say: result[1], hi: result[2], model: true },
    ],
    qas: RULES, quiz: [...quiz, LAST], words: `${words} ${WORDS}`,
  })),
  {
    ...BASE, id: 'lensrule', title: 'Lens: rays through the focus', side: 'l', fig: box(0, 45.4, 102.7, 574.6, 254), figName: 'Fig. 5.14. Rays that leave parallel to the axis', where: 'Fig. 5.14',
    summary: 'Two ways to make a ray leave a lens parallel to the axis.',
    steps: [
      { title: 'Through the first focus', say: 'This ray passes through the first focus of a convex lens on its way in.', hi: 'यह किरण उत्तल लेंस के पहले फोकस से होकर आती है।' },
      { title: 'Out it goes, parallel', say: 'The convex lens bends it inwards, so it leaves parallel to the axis.', hi: 'उत्तल लेंस उसे अंदर की ओर मोड़ता है, इसलिए वह अक्ष के समांतर निकलती है।' },
      { title: 'Towards the second focus', say: 'A concave lens is thin in the middle. This ray is aimed at the focus on its far side.', hi: 'अवतल लेंस बीच में पतला होता है। यह किरण उसके दूसरी ओर के फोकस की तरफ़ जा रही है।' },
      { title: 'Parallel again', say: 'The concave lens bends it outwards, so this ray also leaves parallel to the axis.', hi: 'अवतल लेंस उसे बाहर की ओर मोड़ता है, इसलिए यह भी अक्ष के समांतर निकलती है।' },
    ],
    qas: RULES,
    quiz: [
      { q: 'A ray goes through the first focus of a convex lens. How does it leave?', options: ['Parallel to the axis', 'Through the second focus', 'Straight on'], answer: 0, why: 'Light from the focus always leaves parallel to the axis.' },
      { q: 'Which lens is thinner in the middle?', options: ['Convex', 'Concave'], answer: 1, why: 'A concave lens is thin in the middle and spreads light out.' }, LAST,
    ],
    recap: ['Convex: a ray through the first focus leaves parallel.', 'Concave: a ray aimed at the second focus leaves parallel.', 'These paths can also be followed backwards.'],
    words: `concave rule parallel avtal अवतल ${WORDS}`,
  },
]
