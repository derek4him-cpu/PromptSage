import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface User {
  user_id: string;
  email: string;
  full_name?: string;
  org_id: string;
}

export interface Organization {
  id: string;
  name: string;
  plan: 'free' | 'pro' | 'enterprise';
  owner_id: string;
}

export interface ScoreBreakdown {
  clarity: number;
  objective: number;
  specificity: number;
  structure: number;
  context: number;
  constraints: number;
  task_breakdown: number;
  completeness: number;
}

export interface Prompt {
  id: string;
  content: string;
  scores: ScoreBreakdown;
  total_score: number;
  suggestions: string[];
  created_at: string;
}

interface AppState {
  // Auth state
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  _hasHydrated: boolean;
  
  // Organization state
  currentOrg: Organization | null;
  organizations: Organization[];
  
  // Prompts state
  prompts: Prompt[];
  selectedPrompt: Prompt | null;
  
  // Actions
  setUser: (user: User, token: string) => void;
  setOrg: (org: Organization) => void;
  setOrganizations: (orgs: Organization[]) => void;
  addPrompt: (prompt: Prompt) => void;
  setPrompts: (prompts: Prompt[]) => void;
  updatePrompt: (id: string, prompt: Partial<Prompt>) => void;
  selectPrompt: (prompt: Prompt | null) => void;
  logout: () => void;
  setHasHydrated: (hasHydrated: boolean) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      // Initial state
      user: null,
      token: null,
      isAuthenticated: false,
      _hasHydrated: false,
      currentOrg: null,
      organizations: [],
      prompts: [],
      selectedPrompt: null,
      
      // Actions
      setUser: (user, token) => set({
        user,
        token,
        isAuthenticated: true,
      }),
      
      setOrg: (org) => set({
        currentOrg: org,
      }),
      
      setOrganizations: (orgs) => set({
        organizations: orgs,
      }),
      
      addPrompt: (prompt) => set((state) => ({
        prompts: [prompt, ...state.prompts],
        selectedPrompt: prompt,
      })),
      
      setPrompts: (prompts) => set({
        prompts,
      }),
      
      updatePrompt: (id, updatedPrompt) => set((state) => ({
        prompts: state.prompts.map((p) =>
          p.id === id ? { ...p, ...updatedPrompt } : p
        ),
      })),
      
      selectPrompt: (prompt) => set({
        selectedPrompt: prompt,
      }),
      
      logout: () => {
        // Clear token from localStorage
        if (typeof window !== 'undefined') {
          localStorage.removeItem('access_token');
        }
        return set({
          user: null,
          token: null,
          isAuthenticated: false,
          currentOrg: null,
          organizations: [],
          prompts: [],
          selectedPrompt: null,
        });
      },
      
      setHasHydrated: (hasHydrated) => set({ _hasHydrated: hasHydrated }),
    }),
    {
      name: 'promptsage-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        currentOrg: state.currentOrg,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

