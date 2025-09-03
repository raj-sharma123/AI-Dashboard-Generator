import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../types';
import { SendIcon, UserIcon, SparklesIcon } from './icons';

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  isLoading: boolean;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ messages, onSendMessage, isLoading }) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  return (
    <div className="border-t border-border-color pt-6 flex-grow flex flex-col min-h-0">
      <h3 className="text-xl font-bold text-text-primary mb-4 flex-shrink-0">Ask About Your Data</h3>
      <div className="bg-panel rounded-lg p-4 flex flex-col flex-grow min-h-0 border border-border-color">
        <div className="flex-grow overflow-y-auto space-y-4 pr-2 -mr-2">
          {messages.map((msg, index) => (
            <div key={index} className={`flex items-start gap-3 w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'model' && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-white">
                  <SparklesIcon className="w-5 h-5" />
                </div>
              )}
              <div
                className={`max-w-[85%] px-4 py-2.5 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-primary text-white rounded-br-lg'
                    : 'bg-surface text-text-primary border border-border-color rounded-bl-lg'
                }`}
              >
                <p className="text-sm leading-relaxed">{msg.text}</p>
              </div>
              {msg.role === 'user' && (
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                  <UserIcon className="w-5 h-5 text-gray-600" />
                </div>
              )}
            </div>
          ))}
           {isLoading && messages[messages.length-1]?.role === 'user' && (
            <div className="flex items-start gap-3">
               <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-white">
                  <SparklesIcon className="w-5 h-5" />
                </div>
              <div className="px-4 py-3 bg-surface border border-border-color rounded-2xl rounded-bl-lg">
                <div className="flex items-center justify-center space-x-1">
                    <div className="w-2 h-2 bg-secondary rounded-full animate-pulse-fast [animation-delay:-0.3s]"></div>
                    <div className="w-2 h-2 bg-secondary rounded-full animate-pulse-fast [animation-delay:-0.15s]"></div>
                    <div className="w-2 h-2 bg-secondary rounded-full animate-pulse-fast"></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <form onSubmit={handleSubmit} className="mt-4 flex gap-2 flex-shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question..."
            className="flex-grow p-2.5 border border-border-color rounded-lg focus:ring-2 focus:ring-primary focus:outline-none transition-shadow"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-hover disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
            aria-label="Send message"
          >
            <SendIcon className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};