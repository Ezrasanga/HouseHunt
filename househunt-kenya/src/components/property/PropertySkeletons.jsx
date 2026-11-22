export default function PropertySkeletons({ count = 3 }) {
  return (
    <div className="pgrid" aria-label="Loading properties" aria-busy="true">
      {Array.from({ length: count }, (_, i) => i + 1).map(item => (
        <div className="pcard skeleton-card" key={item}>
          <div className="skeleton-block skeleton-thumb" />
          <div className="skeleton-copy">
            <div className="skeleton-line wide" />
            <div className="skeleton-line" />
            <div className="skeleton-line short" />
          </div>
        </div>
      ))}
    </div>
  );
}

