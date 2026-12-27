const SHAPE = 'M12 2.4l2.9 6.2 6.7.9-4.9 4.7 1.2 6.8L12 17.7 6.1 21l1.2-6.8-4.9-4.7 6.7-.9z';

export function Star({ filled, size }: { filled: boolean; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={SHAPE} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

export function StarRow({ label, rating }: { label: string; rating: number }) {
  return (
    <span>
      {label}
      <span className="stars" role="img" aria-label={`${rating} of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star key={n} filled={n <= rating} size={17} />
        ))}
      </span>
    </span>
  );
}
