'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { PromptForm } from '@/components/PromptForm';
import { PromptScoreDisplay } from '@/components/PromptScoreDisplay';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useStore } from '@/lib/store';
import { api } from '@/lib/api';
import { toast } from 'sonner';

export default function DashboardPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    _hasHydrated,
    selectedPrompt,
    prompts,
    addPrompt,
    setPrompts,
    selectPrompt,
    currentOrg,
    setOrg,
  } = useStore();

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [subscription, setSubscription] = useState<any>(null);

  useEffect(() => {
    // Wait for store to hydrate from localStorage
    if (!_hasHydrated) return;
    
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    loadData();
  }, [isAuthenticated, _hasHydrated, router]);

  const loadData = async () => {
    try {
      // Load prompt history
      const historyResponse = await api.getPrompts();
      setPrompts(historyResponse.items);

      // Load organization
      if (!currentOrg) {
        const org = await api.getCurrentOrg();
        setOrg(org);
      }

      // Load subscription data
      const subData = await api.getCurrentSubscription();
      setSubscription(subData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const refreshSubscription = async () => {
    try {
      const subData = await api.getCurrentSubscription();
      setSubscription(subData);
    } catch (error) {
      console.error('Error refreshing subscription:', error);
    }
  };

  const handleAnalyzePrompt = async (content: string) => {
    setIsAnalyzing(true);

    try {
      const result = await api.scorePrompt(content);
      addPrompt(result);
      toast.success('Prompt analyzed successfully!');
      
      // Refresh usage stats to show updated count
      await refreshSubscription();
    } catch (error: any) {
      console.error('Analysis error:', error);
      if (error.response?.status === 429) {
        toast.error('Usage limit reached for this month. Please upgrade your plan.');
      } else if (error.response?.status === 422) {
        // Handle validation errors from FastAPI
        const detail = error.response?.data?.detail;
        if (Array.isArray(detail) && detail.length > 0) {
          // Extract the first validation error message
          toast.error(detail[0].msg || 'Validation error');
        } else if (typeof detail === 'string') {
          toast.error(detail);
        } else {
          toast.error('Invalid prompt format. Please check your input.');
        }
      } else {
        // Handle other errors
        const detail = error.response?.data?.detail;
        toast.error(
          typeof detail === 'string' ? detail : 'Failed to analyze prompt'
        );
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDeletePrompt = async (id: string) => {
    try {
      await api.deletePrompt(id);
      setPrompts(prompts.filter((p) => p.id !== id));
      if (selectedPrompt?.id === id) {
        selectPrompt(null);
      }
      toast.success('Prompt deleted');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete prompt');
    }
  };

  const handleExportCSV = async () => {
    try {
      const result = await api.exportPromptsCSV();
      const blob = new Blob([result.csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `promptsage-export-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      toast.success('Export downloaded');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export prompts');
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Usage Stats */}
        {subscription && (
          <div className="mb-6">
            <Card>
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {subscription.plan.charAt(0).toUpperCase() + subscription.plan.slice(1)} Plan
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    {subscription.monthly_limit === null 
                      ? `${subscription.current_usage} prompts this month (Unlimited)`
                      : `${subscription.current_usage} / ${subscription.monthly_limit} prompts this month`
                    }
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  {subscription.monthly_limit !== null && (
                    <div className="text-right">
                      <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {Math.round((subscription.current_usage / subscription.monthly_limit) * 100)}%
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">used</p>
                    </div>
                  )}
                  {subscription.plan === 'free' && (
                    <Button
                      onClick={() => router.push('/pricing')}
                      size="sm"
                    >
                      Upgrade
                    </Button>
                  )}
                </div>
              </div>
              {subscription.monthly_limit !== null && (
                <div className="mt-4">
                  <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min((subscription.current_usage / subscription.monthly_limit) * 100, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          {/* Left: Prompt Form */}
          <div>
            <PromptForm
              onSubmit={handleAnalyzePrompt}
              isLoading={isAnalyzing}
            />
          </div>

          {/* Right: Score Display */}
          <div>
            <PromptScoreDisplay prompt={selectedPrompt} />
          </div>
        </div>

        {/* Recent Prompts */}
        <Card
          title="Recent Prompts"
          subtitle="View and manage your analyzed prompts"
        >
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {prompts.length} total prompts
            </p>
            {prompts.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportCSV}
              >
                Export CSV
              </Button>
            )}
          </div>

          {isLoadingHistory ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                Loading prompts...
              </p>
            </div>
          ) : prompts.length === 0 ? (
            <div className="text-center py-12">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                No prompts yet. Analyze your first prompt to get started!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {prompts.map((prompt) => (
                <div
                  key={prompt.id}
                  className={`p-4 rounded-lg border transition-all cursor-pointer ${
                    selectedPrompt?.id === prompt.id
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700'
                  }`}
                  onClick={() => selectPrompt(prompt)}
                >
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2">
                        {prompt.content}
                      </p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(prompt.created_at).toLocaleDateString()}
                        </span>
                        <span
                          className={`text-sm font-bold ${
                            prompt.total_score >= 8
                              ? 'text-green-600 dark:text-green-400'
                              : prompt.total_score >= 6
                              ? 'text-yellow-600 dark:text-yellow-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {(prompt.total_score * 10).toFixed(1)}/100
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePrompt(prompt.id);
                      }}
                      className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

