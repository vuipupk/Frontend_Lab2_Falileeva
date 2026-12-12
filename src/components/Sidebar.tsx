import { useState } from 'react';

interface SidebarProps {
  chat: string[];
  matchHistory: string[];
  onAddChat: (message: string) => void;
  onRemoveChat: (index: number) => void;
}

export function Sidebar({ chat, matchHistory, onAddChat, onRemoveChat }: SidebarProps) {
  const [inputValue, setInputValue] = useState('');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputValue.trim() !== '') {
      onAddChat(inputValue.trim());
      setInputValue('');
    }
  };

  return (
    <div id="sidebar">
      <div className="panel">
        <h3>Журнал событий</h3>
        <input
          type="text"
          placeholder="Введите текст и нажмите Enter"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <ul>
          {chat.map((msg, index) => (
            <li key={index} onClick={() => onRemoveChat(index)} title="Нажмите, чтобы удалить">
              {msg}
            </li>
          ))}
        </ul>
      </div>

      <div className="panel">
        <h3>Найденные пары</h3>
        <ul>
          {matchHistory.map((pair, index) => (
            <li key={index} style={{ cursor: 'default' }}>
              {pair}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}