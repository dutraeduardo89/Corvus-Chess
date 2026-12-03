import type { PieceSymbol } from 'chess.js';

interface VintagePieceSvgProps {
  type: PieceSymbol | string;
  color: 'w' | 'b';
  className?: string;
}

export default function VintagePieceSvg({
  type,
  color,
  className = 'h-8 w-8 sm:h-10 sm:w-10',
}: VintagePieceSvgProps) {
  const fill = color === 'w' ? '#f5ebd2' : '#231a14';
  const stroke = color === 'w' ? '#1a1410' : '#140f0b';
  const detail = color === 'w' ? '#473626' : '#d8c59e';
  const baseAccent = color === 'w' ? '#dfd0ad' : '#3a2b1e';

  return (
    <svg
      viewBox="0 0 45 45"
      aria-hidden="true"
      className={`${className} drop-shadow-[0_2px_1px_rgba(20,15,11,0.45)]`}
    >
      {type === 'p' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="12" r="5" />
          <path d="M17.5 18.5c0-1.5 2.2-2.5 5-2.5s5 1 5 2.5c0 1.2-1.2 2.2-2 2.7 1.8 2 3.2 5.3 3.5 9.3H16c.3-4 1.7-7.3 3.5-9.3-.8-.5-2-1.5-2-2.7Z" />
          <path fill={baseAccent} d="M12.5 34.5c0-2.2 4.5-4 10-4s10 1.8 10 4v2.5h-20v-2.5Z" />
          <line x1="12.5" y1="37" x2="32.5" y2="37" stroke={detail} strokeWidth="1.2" />
        </g>
      )}

      {type === 'r' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 10h4v3h3.5v-3h6v3H29v-3h4v6.5l-3 2.5v11.5H15V19l-3-2.5V10Z" />
          <path fill={baseAccent} d="M12.5 30.5h20l1.5 3.5v3h-23v-3l1.5-3.5Z" />
          <line x1="15.5" y1="19" x2="29.5" y2="19" stroke={detail} strokeWidth="1.3" />
          <line x1="14" y1="34" x2="31" y2="34" stroke={detail} strokeWidth="1.2" />
        </g>
      )}

      {type === 'n' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 31c.5-5.5 2-9 4.5-11.5-2.2-.8-4.5.3-5.8 1.5l-2.7-2c1.2-3.5 3.8-6.8 6.8-8.8L17 7.5l3.5 1.5c1.5-.6 3.3-.6 4.8.2 4.5 2.3 6.8 8 6.2 15.8l-.5 6H15Z" />
          <path fill={baseAccent} d="M11.5 31h22l1 3.5v2.5h-24v-2.5l1-3.5Z" />
          <circle cx="19" cy="14" r="1.1" fill={detail} stroke="none" />
          <path d="M25.5 13.5c2 2.2 3 5.5 2.7 10.5" fill="none" stroke={detail} strokeWidth="1.3" />
        </g>
      )}

      {type === 'b' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="22.5" cy="7.5" r="2.2" />
          <path d="M16 25c-1.5-4.5.8-10.5 6.5-14.5 5.7 4 8 10 6.5 14.5l-2 5.5H18L16 25Z" />
          <path fill={baseAccent} d="M12.5 30.5h20l1.5 3.5v3h-23v-3l1.5-3.5Z" />
          <path d="M19.5 18.5l6 6M25.5 18.5l-6 6" fill="none" stroke={detail} strokeWidth="1.3" />
          <line x1="17.5" y1="27.5" x2="27.5" y2="27.5" stroke={detail} strokeWidth="1.2" />
        </g>
      )}

      {type === 'q' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="9.5" cy="13.5" r="1.8" />
          <circle cx="15.5" cy="10" r="1.8" />
          <circle cx="22.5" cy="8.5" r="2" />
          <circle cx="29.5" cy="10" r="1.8" />
          <circle cx="35.5" cy="13.5" r="1.8" />
          <path d="M10.5 15.5l4.5 10.5 1-14 6.5 13 6.5-13 1 14 4.5-10.5-3.5 15H14l-3.5-15Z" />
          <path fill={baseAccent} d="M12.5 30.5h20l1.5 3.5v3h-23v-3l1.5-3.5Z" />
          <line x1="14.5" y1="28" x2="30.5" y2="28" stroke={detail} strokeWidth="1.2" />
        </g>
      )}

      {type === 'k' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 6v6M19.5 8.5h6" fill="none" stroke={detail} strokeWidth="1.9" />
          <path d="M15 30.5c-2.8-3.8-4.5-8.5-2.5-12.5 1.8-3.5 6-3.8 10-1 4-2.8 8.2-2.5 10 1 2 4 .3 8.7-2.5 12.5H15Z" />
          <path fill={baseAccent} d="M12.5 30.5h20l1.5 3.5v3h-23v-3l1.5-3.5Z" />
          <path d="M22.5 17v11" fill="none" stroke={detail} strokeWidth="1.3" />
          <line x1="15" y1="27.5" x2="30" y2="27.5" stroke={detail} strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
