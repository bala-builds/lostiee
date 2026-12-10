export default function Steps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <div className="steps" aria-label={`Step ${current} of 3`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className="step" data-on={n <= current} />
      ))}
    </div>
  );
}
