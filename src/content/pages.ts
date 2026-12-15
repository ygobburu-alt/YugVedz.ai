export type PageId = 'prism' | 'heart' | 'story'

export type QA = {
  q: string
  a: string
  /** The line on the page that supports the answer. */
  cite: string
  keywords: string[]
  hi: { q: string; a: string }
}

export type QuizItem = { q: string; options: string[]; answer: number; why: string }

export type Page = {
  id: PageId
  subject: string
  chapter: string
  title: string
  pageNo: number
  passage: string[]
  figure: string
  next: string
  tutor: { name: string; intro: string; qas: QA[] }
  quiz: QuizItem[]
  recap: string[]
  /** Put the file in public/media. See temp/06-content-and-media.md. */
  video?: { src: string; description: string }
}

export const PAGES: Page[] = [
  {
    id: 'prism',
    subject: 'Physics',
    chapter: 'Light',
    title: 'Light through a prism',
    pageNo: 112,
    passage: [
      'White light is a mixture of colours.',
      'When light passes from air into glass, it slows down and changes direction.',
      'This change of direction is called refraction.',
      'Glass bends violet light the most and red light the least.',
      'Because each colour bends by a different amount, a prism spreads white light into a band called a spectrum.',
      'If light meets the inside of the glass at too great a slant, it cannot leave and is reflected back inside.',
    ],
    figure: 'White light entering a glass prism',
    next: 'You will move a lamp and watch the light change.',
    tutor: {
      name: 'Tutor',
      intro: 'Ask me about this page.',
      qas: [
        {
          q: 'Why does light bend?',
          a: 'Light moves more slowly in glass than in air. When it enters at a slant, the change of speed turns it to a new direction.',
          cite: 'When light passes from air into glass, it slows down and changes direction.',
          keywords: ['bend', 'bends', 'refraction', 'direction', 'slow', 'slows', 'speed', 'refract'],
          hi: { q: 'प्रकाश मुड़ता क्यों है?', a: 'काँच में प्रकाश हवा की तुलना में धीमा चलता है। तिरछा प्रवेश करने पर चाल बदलने से उसकी दिशा बदल जाती है।' },
        },
        {
          q: 'Why do the colours separate?',
          a: 'Each colour bends by a different amount. Violet bends the most and red the least, so they leave the prism in different directions.',
          cite: 'Glass bends violet light the most and red light the least.',
          keywords: ['colour', 'colours', 'color', 'colors', 'separate', 'rainbow', 'spectrum', 'violet', 'red', 'split'],
          hi: { q: 'रंग अलग क्यों हो जाते हैं?', a: 'हर रंग अलग मात्रा में मुड़ता है। बैंगनी सबसे ज़्यादा और लाल सबसे कम मुड़ता है, इसलिए वे अलग-अलग दिशाओं में निकलते हैं।' },
        },
        {
          q: 'Why does light sometimes stay inside?',
          a: 'When light meets the inside surface at too great a slant, it cannot get out there. It bounces back into the glass. This is total internal reflection.',
          cite: 'If light meets the inside of the glass at too great a slant, it cannot leave and is reflected back inside.',
          keywords: ['inside', 'stay', 'trapped', 'reflect', 'reflected', 'reflection', 'bounce', 'bounces', 'diamond'],
          hi: { q: 'प्रकाश कभी-कभी अंदर ही क्यों रह जाता है?', a: 'जब प्रकाश अंदर की सतह से बहुत तिरछा टकराता है, तो वह वहाँ से बाहर नहीं निकल पाता और वापस काँच में लौट जाता है। इसे पूर्ण आंतरिक परावर्तन कहते हैं।' },
        },
      ],
    },
    quiz: [
      { q: 'Which colour bends the most in a prism?', options: ['Red', 'Green', 'Violet'], answer: 2, why: 'Violet bends the most. Red bends the least. The other colours lie between them.' },
      { q: 'You swap the glass for water. What happens to the bend?', options: ['It gets smaller', 'It gets bigger', 'It stays the same'], answer: 0, why: 'Water slows light less than glass does, so the light turns less.' },
      { q: 'What is refraction?', options: ['Light bouncing off a mirror', 'Light changing direction as it enters a new material', 'Light fading with distance'], answer: 1, why: 'Refraction is the change of direction when light moves from one material into another.' },
    ],
    recap: ['White light is a mixture of colours.', 'Light changes direction when it enters glass at a slant. This is refraction.', 'Violet bends most and red least, so the colours spread out.'],
  },
  {
    id: 'heart',
    subject: 'Biology',
    chapter: 'The body',
    title: 'The human heart',
    pageNo: 74,
    passage: [
      'The heart is a muscle that pumps blood around the body.',
      'It has four chambers: two atria at the top and two ventricles below.',
      'The right side receives blood from the body and sends it to the lungs to collect oxygen.',
      'The left side receives that oxygen-rich blood and pumps it to the whole body.',
      'The left ventricle has the thickest wall, because it pushes blood the furthest.',
      'During exercise the heart beats faster, so muscles get more oxygen.',
    ],
    figure: 'The heart, seen from the front',
    next: 'You will see a model of the heart and follow the path of the blood.',
    tutor: {
      name: 'Tutor',
      intro: 'Ask me about this page.',
      qas: [
        {
          q: 'Why are there two sides?',
          a: 'Each side has its own job. The right side sends blood to the lungs to collect oxygen. The left side sends that oxygen-rich blood to the whole body.',
          cite: 'The right side receives blood from the body and sends it to the lungs to collect oxygen.',
          keywords: ['two', 'sides', 'side', 'lungs', 'oxygen', 'right'],
          hi: { q: 'हृदय के दो भाग क्यों होते हैं?', a: 'दोनों भागों का काम अलग है। दायाँ भाग रक्त को ऑक्सीजन लेने के लिए फेफड़ों में भेजता है। बायाँ भाग ऑक्सीजन वाला रक्त पूरे शरीर में भेजता है।' },
        },
        {
          q: 'Why is the left ventricle thicker?',
          a: 'It pushes blood all the way around the body, which is the longest trip. That takes a stronger, thicker muscle.',
          cite: 'The left ventricle has the thickest wall, because it pushes blood the furthest.',
          keywords: ['thick', 'thicker', 'thickest', 'ventricle', 'wall', 'left', 'strong', 'stronger'],
          hi: { q: 'बायाँ निलय मोटा क्यों होता है?', a: 'वह रक्त को पूरे शरीर तक पहुँचाता है, जो सबसे लंबा रास्ता है। इसके लिए मज़बूत और मोटी मांसपेशी चाहिए।' },
        },
        {
          q: 'Why does my heart beat faster when I run?',
          a: 'Your leg muscles need more oxygen when you run. A faster heartbeat carries oxygen to them more quickly.',
          cite: 'During exercise the heart beats faster, so muscles get more oxygen.',
          keywords: ['run', 'running', 'fast', 'faster', 'exercise', 'beat', 'beats', 'sport', 'walk'],
          hi: { q: 'दौड़ने पर दिल तेज़ क्यों धड़कता है?', a: 'दौड़ते समय पैरों की मांसपेशियों को ज़्यादा ऑक्सीजन चाहिए। तेज़ धड़कन उन तक ऑक्सीजन जल्दी पहुँचाती है।' },
        },
      ],
    },
    quiz: [
      { q: 'How many chambers does the heart have?', options: ['Two', 'Three', 'Four'], answer: 2, why: 'There are four: two atria at the top and two ventricles below.' },
      { q: 'Where does the right side of the heart send blood?', options: ['To the lungs', 'To the legs', 'To the brain'], answer: 0, why: 'The right side sends blood to the lungs, where it collects oxygen.' },
      { q: 'Which chamber has the thickest wall?', options: ['Right atrium', 'Left ventricle', 'Right ventricle'], answer: 1, why: 'The left ventricle pushes blood around the whole body, so it needs the strongest muscle.' },
    ],
    recap: ['The heart has four chambers.', 'The right side sends blood to the lungs. The left side sends it to the body.', 'Exercise makes the heart beat faster, so muscles get more oxygen.'],
  },
  {
    id: 'story',
    subject: 'English',
    chapter: 'Old tales',
    title: 'The Monkey and the Crocodile',
    pageNo: 23,
    passage: [
      'A monkey lived in a jamun tree beside a wide river.',
      'Every day he shared the sweet fruit with his friend, a crocodile.',
      'One day the crocodile invited him home for dinner and offered him a ride across the water.',
      'The crocodile was hiding something, and it made him ashamed.',
    ],
    figure: 'The jamun tree by the river',
    next: 'You will read a story in short scenes and choose what Monkey does.',
    tutor: {
      name: 'Monkey',
      intro: 'I am Monkey, from the story. Ask me something.',
      qas: [
        {
          q: 'Why did you trust Crocodile?',
          a: 'We shared fruit every day. He had always been kind to me, so I had no reason to doubt him.',
          cite: 'Every day he shared the sweet fruit with his friend, a crocodile.',
          keywords: ['trust', 'trusted', 'friend', 'friends', 'believe', 'kind'],
          hi: { q: 'तुमने मगरमच्छ पर भरोसा क्यों किया?', a: 'हम रोज़ साथ में फल खाते थे। वह हमेशा मुझसे अच्छा व्यवहार करता था, इसलिए मुझे शक नहीं हुआ।' },
        },
        {
          q: 'How did Crocodile feel?',
          a: 'He felt ashamed. He knew he was hiding the truth from a friend.',
          cite: 'The crocodile was hiding something, and it made him ashamed.',
          keywords: ['feel', 'felt', 'ashamed', 'sad', 'sorry', 'hiding', 'guilty', 'shame'],
          hi: { q: 'मगरमच्छ को कैसा लगा?', a: 'उसे शर्म आ रही थी। वह जानता था कि वह अपने दोस्त से सच छिपा रहा है।' },
        },
        {
          q: 'What did you eat?',
          a: 'Jamun fruit from my tree. It is purple and sweet, and it stains your tongue.',
          cite: 'A monkey lived in a jamun tree beside a wide river.',
          keywords: ['eat', 'ate', 'fruit', 'jamun', 'food', 'tree'],
          hi: { q: 'तुम क्या खाते थे?', a: 'अपने पेड़ के जामुन। वे बैंगनी और मीठे होते हैं और जीभ को रंग देते हैं।' },
        },
      ],
    },
    quiz: [
      { q: 'What did Monkey share with Crocodile?', options: ['Fish', 'Jamun fruit', 'Rice'], answer: 1, why: 'Monkey shared sweet jamun fruit from his tree every day.' },
      { q: 'Why was Crocodile ashamed?', options: ['He was hiding the truth', 'He could not swim', 'He was late for dinner'], answer: 0, why: 'He had invited his friend to dinner without telling him the real reason.' },
      { q: 'How did Monkey get back to the tree?', options: ['He swam', 'A bird carried him', 'He used a clever idea'], answer: 2, why: 'He said that he had left his heart in the tree, so Crocodile turned back.' },
    ],
    recap: ['Monkey and Crocodile were friends until a secret came between them.', 'Monkey got home by thinking clearly while he was afraid.', 'The same story can end in different ways, depending on what we choose.'],
  },
]

export const getPage = (id: string) => PAGES.find((p) => p.id === id)

/** Keyword match standing in for a grounded model call. Null means the page does not cover it. */
export function findAnswer(page: Page, text: string): QA | null {
  const words: string[] = text.toLowerCase().match(/[a-z]+/g) ?? []
  let best: QA | null = null
  let top = 0
  for (const qa of page.tutor.qas) {
    const score = qa.keywords.filter((k) => words.includes(k)).length
    if (score > top) {
      top = score
      best = qa
    }
  }
  return best
}
