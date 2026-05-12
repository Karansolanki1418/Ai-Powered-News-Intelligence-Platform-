export default function DatastrawLogo({ size = 32, className = '', textColor = 'white', showText = false }) {
  const s = size;
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width={s} height={s} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Background rounded square */}
        <rect width="40" height="40" rx="10" fill="#4F46E5" />
        {/* Letter D */}
        <text x="7" y="30" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="900" fontSize="28" fill="white">D</text>
        {/* Diagonal slash */}
        <line x1="28" y1="6" x2="18" y2="36" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      {showText && (
        <span style={{ color: textColor }} className="font-black text-lg tracking-tight" >
          Datastraw
        </span>
      )}
    </span>
  );
}
