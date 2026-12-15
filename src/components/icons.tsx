const PATHS = {
  back: 'M15 5l-7 7 7 7',
  play: 'M8 5l11 7-11 7z',
  pause: 'M8 5v14M16 5v14',
  next: 'M9 5l7 7-7 7',
  prev: 'M15 5l-7 7 7 7',
  ask: 'M4 5h16v11H9l-5 4z',
  mic: 'M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM6 11a6 6 0 0012 0M12 17v4',
  slider: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
  quiz: 'M5 12l5 5 9-10',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  page: 'M3 6c3-1.5 6-1.5 9 0v13c-3-1.5-6-1.5-9 0zM21 6c-3-1.5-6-1.5-9 0v13c3-1.5 6-1.5 9 0z',
  save: 'M6 4h12v16l-6-4-6 4z',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.2 3.2 0 100 6.4 3.2 3.2 0 000-6.4z',
  person: 'M12 4.2a1.6 1.6 0 100 .01M4.5 8.5c5 1.6 10 1.6 15 0M9.5 9.7V14l-2 6M14.5 9.7V14l2 6M9.5 14h5',
  search: 'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13zM15.5 15.5L20 20',
  close: 'M6 6l12 12M18 6L6 18',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  teach: 'M3 5h18v11H3zM8 20l4-4 4 4',
}
export type IconName = keyof typeof PATHS

export function Icon({ name, fill = false }: { name: IconName; fill?: boolean }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill={fill ? 'currentColor' : 'none'}>
      <path d={PATHS[name]} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
