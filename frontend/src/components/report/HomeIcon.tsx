const paths = {
  sparkle: 'M10 3c1 6 2 8 8 9-6 1-7 3-8 9-1-6-2-8-8-9 6-1 7-3 8-9ZM19 2v6m-3-3h6m-3 11v5m-2.5-2.5h5',
  send: 'M12 20V4m-7 7 7-7 7 7',
  house: 'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  back: 'M20 12H4m7-7-7 7 7 7',
  bookmark: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z',
  pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  close: 'm6 6 12 12M6 18 18 6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  edit: 'm15 5 4 4M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  compare: 'M12 3v18M7 21h10M3 6h18M5 6l-4 9a5 5 0 0 0 8 0L5 6Zm14 0-4 9a5 5 0 0 0 8 0l-4-9Z',
  check: 'm5 12 4 4L19 6',
  plus: 'M12 5v14M5 12h14',
  down: 'm6 9 6 6 6-6',
  price: 'M3 4h10l9 9-9 9-10-10V4ZM8 8h.01',
  route: 'M7 6h10a3 3 0 1 1 0 6H7a3 3 0 0 0 0 6h10M7 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  amenities: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM17.5 14v7M14 17.5h7',
  air: 'M3 8h10a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M4 16h9a3 3 0 1 1-3 3',
  current: 'M3 12h4l3-8 4 16 3-8h4',
  flood: 'M2 8q2.5-3 5 0t5 0 5 0 5 0M2 13q2.5-3 5 0t5 0 5 0 5 0M2 18q2.5-3 5 0t5 0 5 0 5 0',
}

export default function HomeIcon({ name, className = 'size-4' }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor"
      strokeWidth={name === 'more' ? 3.5 : 1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
