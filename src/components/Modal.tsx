import type { GameStatus } from '../types';

interface ModalProps {
  status: GameStatus;
  onRestart: () => void;
}

export function Modal({ status, onRestart }: ModalProps) {
  if (status !== 'won' && status !== 'lost') return null;

  const isWin = status === 'won';

  return (
    <div className="modal">
      <div className="modal-content">
        <h2>{isWin ? 'Вы победили!' : 'Вы проиграли'}</h2>
        <p>{isWin ? 'Вы нашли все пары!' : 'Закончились ходы.'}</p>
        <button onClick={onRestart}>Играть снова</button>
      </div>
    </div>
  );
}
