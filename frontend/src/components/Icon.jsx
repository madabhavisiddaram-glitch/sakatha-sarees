const PATHS = {
  menu: 'M3 7h18M3 12h18M3 17h18',
  close: 'M5 5l14 14M19 5 5 19',
  bag: 'M5 8h14l1 13H4zM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8',
  share: 'M12 15V3.5M7.5 8 12 3.500 16.500 8M5 12v8.500h14V12',
  chat: 'M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5',
  up: 'M12 19V5M5.5 11.5 12 5l6.5 6.5',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
  people:
    'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-4 2.5-6 6-6s6 2 6 6M16 11a3 3 0 1 0 0-6M17 14c3 0 5 2 5 6',
  upload: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4',
  camera:
    'M3 8.5A2.5 2.5 0 0 1 5.5 6H8l1.5-2.5h5L16 6h2.5A2.5 2.5 0 0 1 21 8.5v9a2.5 2.5 0 0 1-2.500 2.500h-13A2.500 2.500 0 0 1 3 17.500zM15.800 13a3.800 3.800 0 1 1-7.600 0 3.800 3.800 0 0 1 7.600 0z',
};

export default function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
