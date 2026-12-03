// ロゴ(課題のプリント+吹き出し)。design/logo.svg と同じ図
export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
      <rect width="512" height="512" rx="112" fill="#2c5d9e" />
      <path d="M160 92H300L368 160V372a28 28 0 0 1-28 28H160a28 28 0 0 1-28-28V120a28 28 0 0 1 28-28Z" fill="#fff" />
      <path d="M300 92V160H368Z" fill="#bcd1ea" />
      <rect x="176" y="206" width="148" height="24" rx="12" fill="#2c5d9e" />
      <rect x="176" y="256" width="148" height="24" rx="12" fill="#2c5d9e" />
      <rect x="176" y="306" width="92" height="24" rx="12" fill="#2c5d9e" />
      <path d="M322 308h92a34 34 0 0 1 34 34v36a34 34 0 0 1-34 34h-38l-34 30v-30h-20a34 34 0 0 1-34-34v-36a34 34 0 0 1 34-34Z" fill="#162f52" stroke="#2c5d9e" strokeWidth="14" strokeLinejoin="round" />
      <circle cx="338" cy="360" r="9" fill="#fff" /><circle cx="368" cy="360" r="9" fill="#fff" /><circle cx="398" cy="360" r="9" fill="#fff" />
    </svg>
  );
}
