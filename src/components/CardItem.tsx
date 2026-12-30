import { memo } from 'react';
import type { CardData } from '../types';

interface CardItemProps {
  card: CardData;
  index: number;
  isFlipped: boolean;
  isMatched: boolean;
  onClick: (index: number) => void;
}

export const CardItem = memo(function CardItem({
  card,
  index,
  isFlipped,
  isMatched,
  onClick,
}: CardItemProps) {
  let className = 'card';
  if (isFlipped || isMatched) className += ' flipped';
  if (isMatched) className += ' matched';

  return (
    <div
      className={className}
      onClick={() => onClick(index)}
      title={card.title}
      role="button"
      aria-label={card.title}
    >
      <div className="card-front">?</div>
      <div className="card-back">
        <img src={card.image} alt={card.title} className="card-image" />
      </div>
    </div>
  );
});