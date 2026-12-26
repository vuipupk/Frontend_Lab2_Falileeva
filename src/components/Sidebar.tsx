import { memo, useState, type KeyboardEvent } from 'react';
import type { ChatMessage } from '../types';
import { SettingsPanel } from './SettingsPanel';

interface SidebarProps {
  chat: ChatMessage[];
  matchHistory: string[];
  onAddChat: (message: string) => void;
  onRemoveChat: (id: string) => void;
}

export const Sidebar = memo(function Sidebar({
  chat,
  matchHistory,
  onAddChat,
  onRemoveChat,
}: SidebarProps) {
  const [inputValue, setInputValue] = useState('');

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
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
          {chat.map((msg) => (
            <li
              key={msg.id}
              onClick={() => onRemoveChat(msg.id)}
              title="Нажмите, чтобы удалить"
            >
              {msg.text}
            </li>
          ))}
        </ul>
      </div>

      <div className="panel">
        <h3>Найденные пары</h3>
        <ul>
          {matchHistory.map((pair, index) => (
            <li key={`${pair}-${index}`} style={{ cursor: 'default' }}>
              {pair}
            </li>
          ))}
        </ul>
      </div>

      <SettingsPanel />
    </div>
  );
});