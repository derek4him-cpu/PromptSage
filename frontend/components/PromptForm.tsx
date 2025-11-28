'use client';

import React, { useState } from 'react';
import { Button } from './Button';
import { Card } from './Card';

interface PromptFormProps {
  onSubmit: (content: string) => Promise<void>;
  isLoading?: boolean;
}

export const PromptForm: React.FC<PromptFormProps> = ({
  onSubmit,
  isLoading = false,
}) => {
  const [content, setContent] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (content.trim()) {
      await onSubmit(content);
      setContent('');
    }
  };

  return (
    <Card title="Analyze Your Prompt" subtitle="Enter your AI prompt to get quality scores and improvement suggestions">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write a Python function that calculates the factorial of a number with error handling..."
            rows={8}
            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 resize-none"
            disabled={isLoading}
            minLength={10}
            required
          />
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            Minimum 10 characters
          </p>
        </div>
        <Button
          type="submit"
          className="w-full"
          isLoading={isLoading}
          disabled={content.length < 10}
        >
          Analyze Prompt
        </Button>
      </form>
    </Card>
  );
};

