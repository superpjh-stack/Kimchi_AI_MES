'use client';

import { useState, useRef, useEffect } from 'react';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { Send, Bot } from 'lucide-react';
import { useSendChatMessage } from '@/features/ai-agent/api';
import { Button } from '@/components/ui/button';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  content: '안녕하세요! 꽃순이김치 AI Assistant입니다. 생산, 품질, 출하에 관한 질문을 해주세요.',
  createdAt: new Date().toISOString(),
};

const QUICK_QUESTIONS = [
  '오늘 생산 현황?',
  '이상감지 현황?',
  '발효 완료 예정?',
];

function getMockResponse(content: string): string {
  if (content.includes('생산')) {
    return '오늘 포기김치 500kg 생산 예정, 현재 달성률 78%입니다.';
  }
  if (content.includes('이상')) {
    return '현재 발효탱크-01에서 온도 이상(12.5°C) 감지 중입니다. 즉시 확인이 필요합니다.';
  }
  if (content.includes('발효')) {
    return '현재 발효 중인 LOT는 6건이며, FERM-20260425-002가 내일 완료 예정입니다.';
  }
  return '해당 정보를 데이터베이스에서 검색 중입니다. 잠시 후 답변드리겠습니다.';
}

export default function AiAgentChatPage() {
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { mutateAsync: sendMessage } = useSendChatMessage();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = async () => {
    const content = input.trim();
    if (!content || isTyping) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      const result = await sendMessage({ content });
      setIsTyping(false);
      const assistantMessage: Message = {
        id: result.id,
        role: 'assistant',
        content: result.content,
        createdAt: result.createdAt,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch {
      // Mock fallback
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setIsTyping(false);
      const mockReply: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: getMockResponse(content),
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, mockReply]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleQuickQuestion = (question: string) => {
    setInput(question);
    textareaRef.current?.focus();
  };

  return (
    <div className="flex flex-col h-[calc(100vh-9rem)] overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">AI 통합 질의</h1>
        <p className="text-sm text-gray-500 mt-1">
          자연어로 생산, 품질, 출하 정보를 조회하세요
        </p>
      </div>

      {/* Chat area */}
      <div className="flex-1 overflow-y-auto bg-white rounded-xl border border-gray-200 p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            {msg.role === 'assistant' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-brand flex items-center justify-center">
                <Bot className="h-4 w-4 text-white" />
              </div>
            )}
            <div
              className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                msg.role === 'user'
                  ? 'bg-brand text-white rounded-tr-sm'
                  : 'bg-gray-100 text-gray-800 rounded-tl-sm'
              }`}
            >
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              <p
                className={`text-xs mt-1 ${
                  msg.role === 'user' ? 'text-brand-100 text-right' : 'text-gray-400'
                }`}
              >
                {format(new Date(msg.createdAt), 'HH:mm', { locale: ko })}
              </p>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-brand flex items-center justify-center">
              <Bot className="h-4 w-4 text-white" />
            </div>
            <div className="bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1 items-center h-4">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 pt-3 space-y-2">
        {/* Quick questions */}
        <div className="flex gap-2 flex-wrap">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => handleQuickQuestion(q)}
              className="inline-flex items-center rounded-full border border-gray-300 bg-white px-3 py-1 text-xs text-gray-600 hover:bg-gray-50 hover:border-brand transition-colors"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Text input */}
        <div className="flex gap-2 items-end bg-white rounded-xl border border-gray-200 p-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="질문을 입력하세요... (Enter로 전송, Shift+Enter 줄바꿈)"
            rows={1}
            className="flex-1 resize-none rounded-lg px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none bg-transparent"
            style={{ maxHeight: '120px', overflowY: 'auto' }}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className="h-9 w-9 p-0 rounded-lg flex-shrink-0"
            aria-label="전송"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
