// Screen readers get the whole word; the per-letter spans are decoration.
export default function SplitName({ text, effect }: { text: string; effect: "letter-rise" | "letter-wave" }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {[...text].map((letter, i) => (
          <span key={i} className={effect} style={{ animationDelay: `${(effect === "letter-wave" ? 750 : 150) + i * 45}ms` }}>
            {letter}
          </span>
        ))}
      </span>
    </>
  );
}
