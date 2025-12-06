import React from 'react';
import clsx from 'clsx';
import { ChatMessage } from '../types';

interface Props extends ChatMessage {}

export default function MessageBubble({ role, content }: Props) {
  const isUser = role === 'user';
  return (
    <div className={clsx('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={clsx(
          'max-w-xl whitespace-pre-wrap px-4 py-2 rounded-2xl text-sm shadow-sm',
          isUser ? 'bg-blue-600 text-white rounded-br-sm' : 'bg-gray-100 text-gray-800 rounded-bl-sm',
        )}
      >
        {content}
      </div>
    </div>
  );
}
