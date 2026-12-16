interface HeaderProps {
  moves: number;
  maxMoves: number;
  elapsedTime: number;
}

export function Header({ moves, maxMoves, elapsedTime }: HeaderProps) {
  const seconds = Math.floor(elapsedTime / 1000);
  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div id="info-panel">
      <h1>Игра Мемори</h1>
      <p>
        Ходы: <span>{moves}</span> / {maxMoves}
      </p>
      <p>
        Время:{' '}
        <span>
          {mins}:{secs}
        </span>
      </p>
    </div>
  );
}
