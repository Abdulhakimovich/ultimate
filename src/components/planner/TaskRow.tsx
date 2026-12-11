'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { Trash2 } from 'lucide-react';
import Checkbox from '@/components/ui/Checkbox';
import { useLanguageStore } from '@/store/languageStore';
import { t } from '@/lib/i18n';

interface TaskRowProps {
  id: string;
  text: string;
  completed: boolean;
  onToggle: () => void;
  onUpdate: (text: string) => void;
  onDelete: () => void;
}

/**
 * Sharp-edged task row with electric completion highlight, strikethrough text, inline editing,
 * and danger-colored delete trigger.
 */
export default function TaskRow({
  text,
  completed,
  onToggle,
  onUpdate,
  onDelete,
}: TaskRowProps) {
  const language = useLanguageStore((s) => s.language);
  const tr = t(language);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(text);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = useCallback(() => {
    const trimmed = editText.trim();
    if (trimmed && trimmed !== text) {
      onUpdate(trimmed);
    } else {
      setEditText(text);
    }
    setIsEditing(false);
  }, [editText, text, onUpdate]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleSave();
      } else if (e.key === 'Escape') {
        setEditText(text);
        setIsEditing(false);
      }
    },
    [handleSave, text],
  );

  return (
    <div
      className="group flex items-center gap-2.5 px-2.5 py-2 rounded-none border transition-colors"
      style={
        completed
          ? {
              background: 'var(--glow-soft)',
              borderColor: 'var(--line-strong)',
            }
          : {
              background: 'var(--raised)',
              borderColor: 'var(--line)',
            }
      }
    >
      <Checkbox
        checked={completed}
        onChange={onToggle}
        size="sm"
        ariaLabel={text}
      />

      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={editText}
          onChange={(e) => setEditText(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="flex-1 min-w-0 bg-transparent border-b border-[var(--electric)] text-xs text-[var(--text)] outline-none py-0.5"
          aria-label={tr.ui.edit}
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setEditText(text);
            setIsEditing(true);
          }}
          className="flex-1 min-w-0 text-left text-xs leading-snug break-words cursor-text"
          style={
            completed
              ? {
                  textDecoration: 'line-through',
                  color: 'var(--muted)',
                }
              : { color: 'var(--text)' }
          }
        >
          {text}
        </button>
      )}

      <button
        type="button"
        onClick={onDelete}
        className="shrink-0 p-1 text-[var(--muted)] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 hover:text-[var(--danger)] transition-all cursor-pointer"
        aria-label={tr.ui.delete}
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
}
