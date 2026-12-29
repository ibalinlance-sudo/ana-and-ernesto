/** The fine gold flourish that divides the lines of the printed invitation. */
export default function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg className={`orn ${className}`} viewBox="0 0 220 20" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden>
      <path d="M4 10 H84 M136 10 H216" strokeWidth=".9" opacity=".75" />
      <path d="M84 10 c 8 -9 17 -6 13 0 c -3 4 -9 1 -5 -2 M136 10 c -8 -9 -17 -6 -13 0 c 3 4 9 1 5 -2" strokeWidth="1" />
      <path d="M110 2 C 114 6 114 8 110 10 C 106 8 106 6 110 2 Z M110 18 C 114 14 114 12 110 10 C 106 12 106 14 110 18 Z M102 10 C 105 7 108 7 110 10 C 108 13 105 13 102 10 Z M118 10 C 115 7 112 7 110 10 C 112 13 115 13 118 10 Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
