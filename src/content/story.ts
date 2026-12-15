export type SceneId = 'tree' | 'river' | 'calm' | 'shout' | 'return' | 'part' | 'listen'

export type Scene = {
  text: string[]
  /** Plain statement of what the characters feel; shown in Calm and predictable. */
  feelings: string
  place: 'tree' | 'river' | 'bank'
  ask?: string
  choices: { label: string; to: SceneId }[]
}

export const STORY: Record<SceneId, Scene> = {
  tree: {
    place: 'tree',
    text: ['Monkey dropped ripe jamuns down to Crocodile, as he did each morning.', '"Come home with me today," said Crocodile. "My wife has asked you to dinner." Monkey agreed.'],
    feelings: 'Monkey feels happy. Crocodile feels ashamed, because he is hiding something.',
    choices: [{ label: 'Cross the river', to: 'river' }],
  },
  river: {
    place: 'river',
    text: ['Monkey rode on Crocodile\'s back. In the middle of the river, Crocodile slowed down.', '"I must tell you the truth," he said. "My wife wants to eat your heart." There was water on every side, and Monkey could not swim.'],
    feelings: 'Monkey feels afraid. Crocodile feels guilty, because he has tricked his friend.',
    ask: 'What should Monkey do?',
    choices: [
      { label: 'Stay still and think', to: 'calm' },
      { label: 'Shout at Crocodile', to: 'shout' },
    ],
  },
  calm: {
    place: 'river',
    text: ['Monkey took one slow breath. Then he had an idea.', '"You should have said so! I left my heart in the tree. Take me back and I will get it."'],
    feelings: 'Monkey is still afraid, but he is thinking clearly. What he says about his heart is a trick, not the truth.',
    choices: [{ label: 'Turn back to the tree', to: 'return' }],
  },
  shout: {
    place: 'river',
    text: ['"How could you!" shouted Monkey. Crocodile jumped, and cold water washed over them both.', 'Monkey held on. Shouting had not helped, so he tried an idea. "I left my heart in the tree. Take me back and I will get it."'],
    feelings: 'Monkey feels angry and afraid. Then he calms down. What he says about his heart is a trick, not the truth.',
    choices: [{ label: 'Turn back to the tree', to: 'return' }],
  },
  return: {
    place: 'bank',
    text: ['Crocodile swam back. Monkey leapt up into the branches.', '"My heart was with me all along," he called down. Crocodile lowered his head.'],
    feelings: 'Monkey feels safe, and hurt by his friend. Crocodile feels sorry.',
    ask: 'What should Monkey say now?',
    choices: [
      { label: '"We cannot be friends."', to: 'part' },
      { label: '"Tell me why you did it."', to: 'listen' },
    ],
  },
  part: {
    place: 'bank',
    text: ['"A friend does not hide a thing like that," said Monkey. "Please go."', 'Crocodile swam away. Monkey was sad for a while, and he was safe. This is close to how the old tale ends.'],
    feelings: 'Monkey feels sad, and sure of his choice. It is all right to end a friendship that is not safe.',
    choices: [],
  },
  listen: {
    place: 'bank',
    text: ['"I was afraid to say no at home," said Crocodile. "I was wrong, and I am sorry."', 'Monkey stayed on his branch. "I hear you," he said. "Trust will take time." He dropped one jamun into the water.'],
    feelings: 'Crocodile feels sorry. Monkey feels careful. He listens to the apology, but does not trust Crocodile fully yet.',
    choices: [],
  },
}
