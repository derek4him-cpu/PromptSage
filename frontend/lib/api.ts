import axios, { AxiosInstance } from 'axios';
import { Prompt, Organization } from './store';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to include auth token
    this.client.interceptors.request.use((config) => {
      if (typeof window !== 'undefined') {
        const storage = localStorage.getItem('promptsage-storage');
        if (storage) {
          try {
            const { state } = JSON.parse(storage);
            if (state?.token) {
              config.headers.Authorization = `Bearer ${state.token}`;
            }
          } catch (e) {
            console.error('Error parsing storage:', e);
          }
        }
      }
      return config;
    });
  }

  // Auth endpoints
  async signup(email: string, password: string, full_name: string) {
    const response = await this.client.post<{
      access_token: string;
      token_type: string;
      user: {
        id: string;
        email: string;
        full_name?: string;
      };
      user_id?: string; // Backwards compatibility
      email?: string; // Backwards compatibility
      org_id?: string; // Backwards compatibility
    }>('/api/auth/signup', {
      email,
      password,
      full_name,
    });
    return response.data;
  }

  async login(email: string, password: string) {
    const response = await this.client.post<{
      access_token: string;
      token_type: string;
      user: {
        id: string;
        email: string;
        full_name?: string;
      };
      user_id?: string; // Backwards compatibility
      email?: string; // Backwards compatibility
      org_id?: string; // Backwards compatibility
    }>('/api/auth/login', {
      email,
      password,
    });
    return response.data;
  }

  async logout() {
    const response = await this.client.post('/api/auth/logout');
    return response.data;
  }

  // Prompt endpoints
  async scorePrompt(content: string) {
    const response = await this.client.post<Prompt>('/api/prompts/analyze', {
      content,
    });
    return response.data;
  }

  async getPrompts(skip = 0, limit = 20) {
    const response = await this.client.get<{ items: Prompt[]; total: number }>(
      '/api/prompts/history',
      {
        params: { skip, limit },
      }
    );
    return response.data;
  }

  async getPrompt(id: string) {
    const response = await this.client.get<Prompt>(`/api/prompts/${id}`);
    return response.data;
  }

  async deletePrompt(id: string) {
    const response = await this.client.delete(`/api/prompts/${id}`);
    return response.data;
  }

  async exportPromptsCSV() {
    const response = await this.client.get<{ csv: string }>('/api/prompts/export/csv');
    return response.data;
  }

  async exportPromptsJSON() {
    const response = await this.client.get<{ data: Prompt[] }>('/api/prompts/export/json');
    return response.data;
  }

  // Organization endpoints
  async getCurrentOrg() {
    const response = await this.client.get<Organization>('/api/orgs/current');
    return response.data;
  }

  async getMembers() {
    const response = await this.client.get<{
      members: Array<{ user_id: string; email: string; role: string }>;
    }>('/api/orgs/members');
    return response.data;
  }

  async addMember(email: string, role: string = 'member') {
    const response = await this.client.post('/api/orgs/members', {
      email,
      role,
    });
    return response.data;
  }

  async removeMember(memberId: string) {
    const response = await this.client.delete(`/api/orgs/members/${memberId}`);
    return response.data;
  }

  // Subscription endpoints
  async getCurrentSubscription() {
    const response = await this.client.get<{
      plan: string;
      monthly_limit: number;
      current_usage: number;
      price: number;
      status: string;
    }>('/api/subscriptions/current');
    return response.data;
  }

  async getPlans() {
    const response = await this.client.get<{
      plans: Array<{
        id: string;
        name: string;
        price: number;
        monthly_limit: number | null;
        features: string[];
      }>;
    }>('/api/subscriptions/plans');
    return response.data;
  }

  async upgradePlan(plan: string) {
    const response = await this.client.post<{ session_id: string; url: string }>(
      '/api/subscriptions/upgrade',
      { plan }
    );
    return response.data;
  }

  // Favorites endpoints
  async addFavorite(promptId: string, name?: string) {
    const response = await this.client.post<{
      message: string;
      count: number;
      limit: number | null;
    }>('/api/favorites/add', {
      prompt_id: promptId,
      name,
    });
    return response.data;
  }

  async removeFavorite(promptId: string) {
    const response = await this.client.delete(`/api/favorites/${promptId}`);
    return response.data;
  }

  async getFavorites() {
    const response = await this.client.get<{
      favorites: Array<{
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
      }>;
      count: number;
      limit: number | null;
    }>('/api/favorites/list');
    return response.data;
  }

  async checkFavorite(promptId: string) {
    const response = await this.client.get<{ is_favorite: boolean }>(
      `/api/favorites/check/${promptId}`
    );
    return response.data;
  }

  // Account endpoints
  async changePassword(currentPassword: string, newPassword: string) {
    const response = await this.client.post('/api/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
    return response.data;
  }

  async deleteAccount() {
    const response = await this.client.delete('/api/auth/delete-account');
    return response.data;
  }

  async createPortalSession() {
    const response = await this.client.post<{ url: string }>('/api/subscriptions/portal');
    return response.data;
  }
}

export const api = new ApiClient();

