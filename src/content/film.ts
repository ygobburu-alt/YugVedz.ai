export type SceneId = 'ride' | 'under' | 'think' | 'shout' | 'home' | 'part' | 'listen'
export type Place = 'ride' | 'under' | 'river' | 'home'

export type Scene = {
  say: string
  hi: string
  /** Plain statement of what the characters feel; shown in Calm and predictable. */
  feel: string
  place: Place
  ask?: string
  next: { label: string; to: SceneId }[]
}

/** Retold in new words from pages 3 to 6 of Jataka Tales (1912), with two added choices. */
export const FILM: Record<SceneId, Scene> = {
  ride: {
    place: 'ride',
    say: 'Crocodile offers Monkey a ride to the island, where the fruit is ripe. Monkey jumps onto his back.',
    hi: 'मगरमच्छ बंदर को टापू तक ले जाने की बात करता है, जहाँ फल पके हैं। बंदर उसकी पीठ पर कूद जाता है।',
    feel: 'Monkey is excited about the fruit. Crocodile is hiding his real plan.',
    next: [{ label: 'Keep watching', to: 'under' }],
  },
  under: {
    place: 'under',
    say: 'Halfway across, Crocodile dives. “My mother wants your heart to eat,” he says. Monkey cannot swim.',
    hi: 'बीच नदी में मगरमच्छ गोता लगाता है। वह कहता है, “मेरी माँ तुम्हारा दिल खाना चाहती है।” बंदर को तैरना नहीं आता।',
    feel: 'Monkey is afraid. Crocodile has tricked him.',
    ask: 'What should Monkey do?',
    next: [{ label: 'Stay calm and think', to: 'think' }, { label: 'Shout at Crocodile', to: 'shout' }],
  },
  think: {
    place: 'river',
    say: 'Monkey takes one slow breath. “You should have told me! I left my heart in the tree. Take me back for it.”',
    hi: 'बंदर एक धीमी साँस लेता है। “पहले बताना था! मेरा दिल तो पेड़ पर रह गया। मुझे वापस ले चलो।”',
    feel: 'Monkey is still afraid, but he is thinking clearly. What he says is a trick, not the truth.',
    next: [{ label: 'Turn back', to: 'home' }],
  },
  shout: {
    place: 'under',
    say: 'Crocodile jumps, and cold water splashes over them both. Shouting did not help, so Monkey tries an idea. “I left my heart in the tree!”',
    hi: 'मगरमच्छ चौंकता है और ठंडा पानी दोनों पर गिरता है। चिल्लाने से काम नहीं बना, तो बंदर तरकीब सोचता है। “मेरा दिल तो पेड़ पर है!”',
    feel: 'Monkey is angry and afraid. Then he calms down. What he says is a trick, not the truth.',
    next: [{ label: 'Turn back', to: 'home' }],
  },
  home: {
    place: 'home',
    say: 'Crocodile swims back. Monkey leaps into his tree. “My heart is up here with me,” he calls down.',
    hi: 'मगरमच्छ वापस तैरता है। बंदर पेड़ पर कूद जाता है। वह कहता है, “मेरा दिल यहाँ मेरे पास है।”',
    feel: 'Monkey feels safe. Crocodile feels foolish.',
    ask: 'What should Monkey say now?',
    next: [{ label: '“Please stay away.”', to: 'part' }, { label: '“Why did you do it?”', to: 'listen' }],
  },
  part: {
    place: 'home',
    say: '“A friend does not trick you like that,” says Monkey. He moves to a tree farther down the river, and he is safe.',
    hi: '“दोस्त ऐसा धोखा नहीं देते,” बंदर कहता है। वह नदी के किनारे दूर एक पेड़ पर चला जाता है और सुरक्षित रहता है।',
    feel: 'Monkey feels sure of his choice. It is all right to stay away from someone who is not safe.',
    next: [],
  },
  listen: {
    place: 'home',
    say: '“My mother asked me, and I did not know how to say no,” says Crocodile. Monkey listens, and he stays on his branch.',
    hi: '“माँ ने कहा और मैं मना नहीं कर पाया,” मगरमच्छ कहता है। बंदर सुनता है, पर अपनी डाल पर ही रहता है।',
    feel: 'Crocodile feels sorry. Monkey feels careful. He listens, but he does not trust Crocodile yet.',
    next: [],
  },
}
