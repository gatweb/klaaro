/** Le signe « deux volets » de GD-Solutions, dans sa version Klaaro. */
export function KlaaroMark({ className = 'h-7 w-7' }: { className?: string }) {
    return (
        <svg viewBox="0 0 16 16" className={`shrink-0 text-blue-700 ${className}`} aria-hidden="true">
            <rect x="1" y="1" width="10" height="6" fill="currentColor" />
            <rect x="6" y="10" width="8" height="4" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
    );
}
