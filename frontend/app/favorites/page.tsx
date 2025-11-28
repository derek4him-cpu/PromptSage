'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/Header';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useStore } from '@/lib/store';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface Favorite {
  id: string;
  name: string | null;
  created_at: string;
  prompts: {
    id: string;
    content: string;
    total_score: number;
    created_at: string;
    score_breakdown: any;
  };
}

export default function FavoritesPage() {
  const router = useRouter();
  const { isAuthenticated, _hasHydrated, selectPrompt } = useStore();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [count, setCount] = useState(0);
  const [limit, setLimit] = useState<number | null>(null);

  useEffect(() => {
    // Wait for store to hydrate from localStorage
    if (!_hasHydrated) return;
    
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }

    loadFavorites();
  }, [isAuthenticated, _hasHydrated, router]);

  const loadFavorites = async () => {
    try {
      const result = await api.getFavorites();
      setFavorites(result.favorites);
      setCount(result.count);
      setLimit(result.limit);
    } catch (error) {
      console.error('Error loading favorites:', error);
      toast.error('Failed to load favorites');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveFavorite = async (promptId: string) => {
    try {
      await api.removeFavorite(promptId);
      toast.success('Removed from favorites');
      loadFavorites();
    } catch (error) {
      console.error('Error removing favorite:', error);
      toast.error('Failed to remove favorite');
    }
  };

  const handleViewPrompt = (favorite: Favorite) => {
    selectPrompt({
      id: favorite.prompts.id,
      content: favorite.prompts.content,
      total_score: favorite.prompts.total_score,
      scores: favorite.prompts.score_breakdown,
      suggestions: [],
      created_at: favorite.prompts.created_at,
    });
    router.push('/dashboard');
  };

  const getTotalScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  if (!isAuthenticated) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading favorites...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Saved Favorites
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {limit === null 
                ? `${count} saved prompts`
                : `${count} / ${limit} favorites saved`
              }
            </p>
          </div>
          {limit !== null && count >= limit && (
            <Button onClick={() => router.push('/pricing')} size="sm">
              Upgrade for More
            </Button>
          )}
        </div>

        {/* Empty State */}
        {favorites.length === 0 ? (
          <Card>
            <div className="text-center py-12">
              <svg
                className="w-16 h-16 text-gray-400 mx-auto mb-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                No favorites yet
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Save your best prompts by clicking the star icon on any analysis
              </p>
              <Button onClick={() => router.push('/dashboard')}>
                Go to Dashboard
              </Button>
            </div>
          </Card>
        ) : (
          /* Favorites Grid */
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {favorites.map((favorite) => (
              <Card key={favorite.id} className="flex flex-col">
                <div className="flex-1">
                  {/* Score Badge */}
                  <div className="flex justify-between items-start mb-3">
                    <div className={`text-3xl font-bold ${getTotalScoreColor(favorite.prompts.total_score * 10)}`}>
                      {(favorite.prompts.total_score * 10).toFixed(0)}
                    </div>
                    <button
                      onClick={() => handleRemoveFavorite(favorite.prompts.id)}
                      className="p-1 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      title="Remove from favorites"
                    >
                      <svg
                        className="w-5 h-5 text-red-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </div>

                  {/* Prompt Preview */}
                  <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-4 mb-4">
                    {favorite.prompts.content}
                  </p>

                  {/* Date */}
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                    Saved {new Date(favorite.created_at).toLocaleDateString()}
                  </p>
                </div>

                {/* Actions */}
                <Button
                  onClick={() => handleViewPrompt(favorite)}
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  View Details
                </Button>
              </Card>
            ))}
          </div>
        )}

        {/* Upgrade Prompt */}
        {limit !== null && count >= limit * 0.8 && count < limit && (
          <Card className="mt-6 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                  Running out of space?
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  You've used {count} of {limit} favorites. Upgrade to save more!
                </p>
              </div>
              <Button onClick={() => router.push('/pricing')} size="sm">
                Upgrade
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

