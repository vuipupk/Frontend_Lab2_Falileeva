import { memo } from 'react';
import type { CardData } from '../types';
import { CardItem } from './CardItem';

interface BoardProps {
  cards: CardData[];
  flipped: number[];
  matched: number[];
  onCardClick: (index: number) => void;
}

export const Board = memo(function Board({
  cards,
  flipped,
  matched,
  onCardClick,
}: BoardProps) {
  return (
    <div id="board">
      {cards.map((card, index) => (
        <CardItem
          key={card.id}
          card={card}
          index={index}
          isFlipped={flipped.includes(index)}
          isMatched={matched.includes(index)}
          onClick={onCardClick}
        />
      ))}
    </div>
  );
});