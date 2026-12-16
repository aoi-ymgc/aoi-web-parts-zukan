export function BrandMark() {
  return (
    <span className="zukan-brandmark">
      <svg viewBox="0 0 48 42" width="43" height="38" aria-hidden="true" fill="currentColor">
        <path d="M1 6h15q5 0 8 4 3-4 8-4h15v32H33q-6 0-9 3-3-3-9-3H1Z" />
        <g stroke="currentColor" strokeWidth="2.5">
          <path fill="var(--z-lime, #e0f454)" d="M4 3h11q5 0 8 3v29q-3-2-8-2H4Z" />
          <path fill="var(--z-lavender, #c3b6f8)" d="M44 3H33q-5 0-8 3v29q3-2 8-2h11Z" />
        </g>
        <path d="M8 10h10v4H8Zm0 7h10v10H8Zm21-7 13 10-6 1 3 6-3 1.5-3-6-4 4Z" />
      </svg>
      <span>Webパーツ図鑑</span>
    </span>
  );
}
