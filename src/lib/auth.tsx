import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiRequest } from './api';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  email_verified: boolean;
  created_at: string;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  role: 'owner' | 'admin' | 'editor' | 'viewer';
}

export interface ActiveOrganization extends OrganizationSummary {
  primary_color: string;
  accent_color: string;
  support_email: string | null;
  website: string | null;
  has_logo: boolean;
  public_privacy_settings: Record<string, boolean>;
  plan_tier: string;
  credits_balance: number;
  total_credits_purchased: number;
  admin_access_unlocked: boolean;
  seat_limit: number;
}

export interface AuthMeResponse {
  user: AuthUser;
  active_organization: ActiveOrganization;
  organizations: OrganizationSummary[];
  email_provider_configured: boolean;
  session_token?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  org: ActiveOrganization | null;
  organizations: OrganizationSummary[];
  emailConfigured: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (payload: {
    full_name: string;
    email: string;
    password: string;
    organization_name: string;
  }) => Promise<AuthMeResponse>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  switchOrganization: (orgId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [org, setOrg] = useState<ActiveOrganization | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const applyMe = (data: AuthMeResponse) => {
    setUser(data.user);
    setOrg(data.active_organization);
    setOrganizations(data.organizations);
    setEmailConfigured(data.email_provider_configured);
    if (data.session_token) {
      window.localStorage.setItem('owliflow_token', data.session_token);
    }
  };

  const refresh = useCallback(async () => {
    try {
      const data = await apiRequest<AuthMeResponse>('/api/auth/me');
      applyMe(data);
    } catch {
      setUser(null);
      setOrg(null);
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<AuthMeResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    applyMe(data);
  };

  const signup = async (payload: {
    full_name: string;
    email: string;
    password: string;
    organization_name: string;
  }) => {
    const data = await apiRequest<AuthMeResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    applyMe(data);
    return data;
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      /* clear local state regardless */
    }
    window.localStorage.removeItem('owliflow_token');
    setUser(null);
    setOrg(null);
    setOrganizations([]);
  };

  const switchOrganization = async (orgId: string) => {
    const data = await apiRequest<AuthMeResponse>('/api/auth/switch-organization', {
      method: 'POST',
      body: JSON.stringify({ organization_id: orgId }),
    });
    applyMe(data);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        org,
        organizations,
        emailConfigured,
        loading,
        login,
        signup,
        logout,
        refresh,
        switchOrganization,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
