'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Card } from '@/components/Card';
import { Header } from '@/components/Header';
import { api } from '@/lib/api';
import { useStore } from '@/lib/store';
import { toast } from 'sonner';

export default function LoginPage() {
  const router = useRouter();
  const setUser = useStore((state) => state.setUser);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      console.log('🟢 Starting login...');
      const response = await api.login(formData.email, formData.password);

      console.log('🟢 Login response received:', response);

      // Store token in localStorage for API requests
      localStorage.setItem('access_token', response.access_token);

      // Store user data in Zustand store
      setUser(
        {
          user_id: response.user?.id || response.user_id || '',
          email: response.user?.email || response.email || '',
          full_name: response.user?.full_name,
          org_id: response.org_id || '',
        },
        response.access_token
      );

      console.log('🟢 User set in store, navigating to dashboard...');
      toast.success('Welcome back!');
      
      // Use setTimeout to ensure state is persisted before navigation
      setTimeout(() => {
        console.log('🟢 Navigating to /dashboard');
        router.push('/dashboard');
      }, 100);
    } catch (error: any) {
      console.error('❌ Login error:', error);
      toast.error(
        error.response?.data?.detail || 'Invalid email or password'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <Header />
      
      <div className="max-w-md mx-auto px-4 py-16">
        <Card>
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Welcome Back
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Sign in to continue analyzing your prompts
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              error={errors.email}
              placeholder="john@example.com"
              required
              disabled={isLoading}
              autoComplete="email"
            />

            <Input
              label="Password"
              type="password"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              error={errors.password}
              placeholder="••••••••"
              required
              disabled={isLoading}
              autoComplete="current-password"
            />

            <Button
              type="submit"
              className="w-full"
              isLoading={isLoading}
              disabled={isLoading}
            >
              Sign In
            </Button>
          </form>

          <div className="mt-6 text-center space-y-4">
            <Link
              href="/auth/reset-password"
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline block"
            >
              Forgot your password?
            </Link>
            
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Don't have an account?{' '}
              <Link
                href="/auth/signup"
                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                Sign up
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

