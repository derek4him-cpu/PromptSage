'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Header } from '@/components/Header';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useStore } from '@/lib/store';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface Plan {
  id: string;
  name: string;
  price: number;
  monthly_limit: number | null;
  features: string[];
}

export default function PricingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, _hasHydrated } = useStore();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<string>('free');
  const [isLoading, setIsLoading] = useState(true);
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null);

  // Check for canceled payment
  useEffect(() => {
    const canceled = searchParams.get('canceled');
    if (canceled === 'true') {
      toast.info('Payment canceled. You can upgrade anytime!');
      // Clean up URL
      window.history.replaceState({}, '', '/pricing');
    }
  }, [searchParams]);

  useEffect(() => {
    // Wait for store to hydrate from localStorage
    if (!_hasHydrated) return;
    
    loadPlans();
    if (isAuthenticated) {
      loadCurrentPlan();
    }
  }, [isAuthenticated, _hasHydrated]);

  const loadPlans = async () => {
    try {
      const response = await api.getPlans();
      setPlans(response.plans);
    } catch (error) {
      console.error('Error loading plans:', error);
      toast.error('Failed to load pricing plans');
    } finally {
      setIsLoading(false);
    }
  };

  const loadCurrentPlan = async () => {
    try {
      const subscription = await api.getCurrentSubscription();
      setCurrentPlan(subscription.plan);
    } catch (error) {
      console.error('Error loading current plan:', error);
    }
  };

  const handleUpgrade = async (planId: string) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to upgrade');
      router.push('/auth/login');
      return;
    }

    if (planId === 'free') {
      toast.info('You are already on the free plan');
      return;
    }

    setUpgradingPlan(planId);

    try {
      const response = await api.upgradePlan(planId);
      // Redirect to Stripe Checkout
      window.location.href = response.url;
    } catch (error: any) {
      console.error('Upgrade error:', error);
      toast.error(error.response?.data?.detail || 'Failed to start upgrade');
      setUpgradingPlan(null);
    }
  };

  const getPlanButtonText = (planId: string) => {
    if (currentPlan === planId) return 'Current Plan';
    if (planId === 'free') return 'Free Forever';
    if (upgradingPlan === planId) return 'Redirecting...';
    return 'Upgrade Now';
  };

  const getPlanButtonVariant = (planId: string) => {
    if (currentPlan === planId) return 'outline' as const;
    return 'primary' as const;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-400">Loading pricing...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400">
            Start free, upgrade as you grow
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan) => {
            const isCurrentPlan = currentPlan === plan.id;
            const isPopular = plan.id === 'pro';

            return (
              <div
                key={plan.id}
                className={`relative ${isPopular ? 'md:-mt-4 md:mb-4' : ''}`}
              >
                {isPopular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
                    Most Popular
                  </div>
                )}
                
                <Card
                  className={`h-full flex flex-col ${
                    isPopular
                      ? 'border-2 border-blue-600 shadow-xl'
                      : isCurrentPlan
                      ? 'border-2 border-green-500'
                      : ''
                  }`}
                >
                  <div className="p-6 flex-1 flex flex-col">
                    {/* Plan Header */}
                    <div className="mb-6">
                      <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                        {plan.name}
                      </h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-bold text-gray-900 dark:text-white">
                          ${plan.price}
                        </span>
                        <span className="text-gray-600 dark:text-gray-400">/month</span>
                      </div>
                    </div>

                    {/* Limit */}
                    <div className="mb-6 text-gray-600 dark:text-gray-400">
                      {plan.monthly_limit === null ? (
                        <span className="font-semibold">Unlimited prompts</span>
                      ) : (
                        <span>
                          <span className="font-semibold">{plan.monthly_limit}</span> prompts/month
                        </span>
                      )}
                    </div>

                    {/* Features */}
                    <ul className="space-y-3 mb-8 flex-1">
                      {plan.features.map((feature, index) => (
                        <li key={index} className="flex items-start gap-3">
                          <svg
                            className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span className="text-gray-700 dark:text-gray-300 text-sm">
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {/* CTA Button */}
                    <Button
                      onClick={() => handleUpgrade(plan.id)}
                      disabled={isCurrentPlan || upgradingPlan === plan.id}
                      variant={getPlanButtonVariant(plan.id)}
                      className="w-full"
                    >
                      {getPlanButtonText(plan.id)}
                    </Button>

                    {isCurrentPlan && (
                      <p className="text-center text-sm text-green-600 dark:text-green-400 mt-2">
                        ✓ Active
                      </p>
                    )}
                  </div>
                </Card>
              </div>
            );
          })}
        </div>

        {/* FAQ Section */}
        <div className="mt-16 max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white text-center mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            <Card>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                Can I cancel anytime?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Yes! You can cancel your subscription at any time. You'll continue to have access until the end of your billing period.
              </p>
            </Card>
            <Card>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                What happens if I hit my limit?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                You won't be able to analyze more prompts until the next billing cycle or you can upgrade to a higher tier plan.
              </p>
            </Card>
            <Card>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                Do you offer refunds?
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                Yes, we offer a 30-day money-back guarantee. Contact support if you're not satisfied.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

