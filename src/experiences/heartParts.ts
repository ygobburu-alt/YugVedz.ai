export type Side = 'right' | 'left'
export type Part = { id: string; name: string; side: Side; text: string }

/** In the order blood travels. "Right" means the owner's right, which is on your left as you look at it. */
export const PARTS: Part[] = [
  { id: 'cava', name: 'Vena cava', side: 'right', text: 'Large veins bring blood back from the body. It has given away much of its oxygen.' },
  { id: 'ra', name: 'Right atrium', side: 'right', text: 'This upper chamber collects the blood and passes it down.' },
  { id: 'rv', name: 'Right ventricle', side: 'right', text: 'This lower chamber pushes the blood towards the lungs.' },
  { id: 'pa', name: 'Pulmonary artery', side: 'right', text: 'This vessel carries the blood to the lungs, where it collects oxygen.' },
  { id: 'pv', name: 'Pulmonary veins', side: 'left', text: 'These veins bring the blood back from the lungs, now rich in oxygen.' },
  { id: 'la', name: 'Left atrium', side: 'left', text: 'This upper chamber collects the oxygen-rich blood and passes it down.' },
  { id: 'lv', name: 'Left ventricle', side: 'left', text: 'The strongest chamber. It pushes blood out to the whole body.' },
  { id: 'aorta', name: 'Aorta', side: 'left', text: 'The largest artery. It carries oxygen-rich blood out to the body.' },
]

export type HeartViewProps = {
  selected: string | null
  onSelect: (id: string) => void
  colours: Record<Side, string>
}
