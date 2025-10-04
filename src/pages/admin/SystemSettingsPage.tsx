import React, { useState, useEffect } from 'react';
import {
  Shield,
  Key,
  Globe,
  Mail,
  Bell,
  Database,
  Server,
  Lock,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Settings,
  Users,
  Clock,
  FileText,
  Trash2,
  Download,
  Upload,
  HardDrive,
  Wifi,
  Monitor,
  Smartphone
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';

interface SystemSettings {
  // Security Settings
  security: {
    passwordPolicy: {
      minLength: number;
      requireUppercase: boolean;
      requireLowercase: boolean;
      requireNumbers: boolean;
      requireSpecialChars: boolean;
      passwordExpiry: number; // days
    };
    sessionTimeout: number; // minutes
    maxLoginAttempts: number;
    lockoutDuration: number; // minutes
    twoFactorRequired: boolean;
    ipWhitelist: string[];
    allowedDomains: string[];
  };
  
  // Email Settings
  email: {
    smtpHost: string;
    smtpPort: number;
    smtpUsername: string;
    smtpPassword: string;
    smtpSecure: boolean;
    fromEmail: string;
    fromName: string;
    replyToEmail: string;
  };
  
  // Notification Settings
  notifications: {
    emailNotifications: boolean;
    pushNotifications: boolean;
    slackIntegration: boolean;
    webhookUrl: string;
    notificationFrequency: 'immediate' | 'hourly' | 'daily';
  };
  
  // Storage Settings
  storage: {
    maxFileSize: number; // MB
    allowedFileTypes: string[];
    storageQuota: number; // GB
    autoDeleteAfter: number; // days
    compressionEnabled: boolean;
  };
  
  // System Settings
  system: {
    maintenanceMode: boolean;
    debugMode: boolean;
    logLevel: 'error' | 'warn' | 'info' | 'debug';
    backupFrequency: 'daily' | 'weekly' | 'monthly';
    timezone: string;
    dateFormat: string;
    timeFormat: '12h' | '24h';
  };
  
  // Integration Settings
  integrations: {
    googleCalendar: boolean;
    microsoftTeams: boolean;
    zoom: boolean;
    slack: boolean;
    apiRateLimit: number;
    webhookRetries: number;
  };
}

const SystemSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { organization } = useOrganization();
  
  const [settings, setSettings] = useState<SystemSettings>({
    security: {
      passwordPolicy: {
        minLength: 8,
        requireUppercase: true,
        requireLowercase: true,
        requireNumbers: true,
        requireSpecialChars: false,
        passwordExpiry: 90
      },
      sessionTimeout: 480, // 8 hours
      maxLoginAttempts: 5,
      lockoutDuration: 15,
      twoFactorRequired: false,
      ipWhitelist: [],
      allowedDomains: []
    },
    email: {
      smtpHost: '',
      smtpPort: 587,
      smtpUsername: '',
      smtpPassword: '',
      smtpSecure: true,
      fromEmail: '',
      fromName: organization?.name || '',
      replyToEmail: ''
    },
    notifications: {
      emailNotifications: true,
      pushNotifications: true,
      slackIntegration: false,
      webhookUrl: '',
      notificationFrequency: 'immediate'
    },
    storage: {
      maxFileSize: 100,
      allowedFileTypes: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'jpg', 'jpeg', 'png', 'gif', 'mp4', 'mp3'],
      storageQuota: 100,
      autoDeleteAfter: 365,
      compressionEnabled: true
    },
    system: {
      maintenanceMode: false,
      debugMode: false,
      logLevel: 'info',
      backupFrequency: 'daily',
      timezone: 'UTC',
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12h'
    },
    integrations: {
      googleCalendar: false,
      microsoftTeams: false,
      zoom: false,
      slack: false,
      apiRateLimit: 1000,
      webhookRetries: 3
    }
  });
  
  const [activeTab, setActiveTab] = useState('security');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const tabs = [
    { id: 'security', label: 'Security', icon: <Shield className="h-4 w-4" /> },
    { id: 'email', label: 'Email', icon: <Mail className="h-4 w-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
    { id: 'storage', label: 'Storage', icon: <Database className="h-4 w-4" /> },
    { id: 'system', label: 'System', icon: <Server className="h-4 w-4" /> },
    { id: 'integrations', label: 'Integrations', icon: <Globe className="h-4 w-4" /> }
  ];
  
  useEffect(() => {
    loadSettings();
  }, []);
  
  const loadSettings = async () => {
    setIsLoading(true);
    try {
      // In a real app, this would fetch from your API
      // const response = await fetch('/api/admin/settings');
      // const data = await response.json();
      // setSettings(data);
      
      // Simulate loading
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const saveSettings = async () => {
    setIsSaving(true);
    setErrors({});
    
    try {
      // Validate settings
      const validationErrors = validateSettings();
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }
      
      // In a real app, this would save to your API
      // await fetch('/api/admin/settings', {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(settings)
      // });
      
      // Simulate saving
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setSaveMessage('Settings saved successfully!');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSaveMessage('Failed to save settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };
  
  const validateSettings = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    
    // Validate email settings
    if (settings.email.smtpHost && !settings.email.smtpUsername) {
      errors.smtpUsername = 'SMTP username is required when SMTP host is set';
    }
    
    if (settings.email.fromEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email.fromEmail)) {
      errors.fromEmail = 'Please enter a valid email address';
    }
    
    // Validate security settings
    if (settings.security.passwordPolicy.minLength < 6) {
      errors.minLength = 'Minimum password length must be at least 6 characters';
    }
    
    // Validate storage settings
    if (settings.storage.maxFileSize < 1) {
      errors.maxFileSize = 'Maximum file size must be at least 1 MB';
    }
    
    return errors;
  };
  
  const updateSettings = (section: keyof SystemSettings, field: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };
  
  const updateNestedSettings = (section: keyof SystemSettings, subsection: string, field: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [subsection]: {
          ...(prev[section] as any)[subsection],
          [field]: value
        }
      }
    }));
  };
  
  const addToArray = (section: keyof SystemSettings, field: string, value: string) => {
    if (!value.trim()) return;
    
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: [...((prev[section] as any)[field] || []), value.trim()]
      }
    }));
  };
  
  const removeFromArray = (section: keyof SystemSettings, field: string, index: number) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: ((prev[section] as any)[field] || []).filter((_: any, i: number) => i !== index)
      }
    }));
  };
  
  const exportSettings = () => {
    const dataStr = JSON.stringify(settings, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `system-settings-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
  const importSettings = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedSettings = JSON.parse(e.target?.result as string);
        setSettings(importedSettings);
        setSaveMessage('Settings imported successfully!');
        setTimeout(() => setSaveMessage(''), 3000);
      } catch (error) {
        setSaveMessage('Failed to import settings. Invalid file format.');
      }
    };
    reader.readAsText(file);
  };
  
  const renderSecurityTab = () => (
    <div className="space-y-6">
      {/* Password Policy */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Password Policy</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Minimum Length
            </label>
            <input
              type="number"
              min="6"
              max="128"
              value={settings.security.passwordPolicy.minLength}
              onChange={(e) => updateNestedSettings('security', 'passwordPolicy', 'minLength', parseInt(e.target.value))}
              className={`input-field ${errors.minLength ? 'border-red-500' : ''}`}
            />
            {errors.minLength && (
              <p className="text-red-500 text-sm mt-1">{errors.minLength}</p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password Expiry (days)
            </label>
            <input
              type="number"
              min="0"
              value={settings.security.passwordPolicy.passwordExpiry}
              onChange={(e) => updateNestedSettings('security', 'passwordPolicy', 'passwordExpiry', parseInt(e.target.value))}
              className="input-field"
            />
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.security.passwordPolicy.requireUppercase}
              onChange={(e) => updateNestedSettings('security', 'passwordPolicy', 'requireUppercase', e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="ml-2 text-sm text-gray-700">Require uppercase letters</span>
          </label>
          
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.security.passwordPolicy.requireLowercase}
              onChange={(e) => updateNestedSettings('security', 'passwordPolicy', 'requireLowercase', e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="ml-2 text-sm text-gray-700">Require lowercase letters</span>
          </label>
          
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.security.passwordPolicy.requireNumbers}
              onChange={(e) => updateNestedSettings('security', 'passwordPolicy', 'requireNumbers', e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="ml-2 text-sm text-gray-700">Require numbers</span>
          </label>
          
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.security.passwordPolicy.requireSpecialChars}
              onChange={(e) => updateNestedSettings('security', 'passwordPolicy', 'requireSpecialChars', e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="ml-2 text-sm text-gray-700">Require special characters</span>
          </label>
        </div>
      </div>
      
      {/* Session & Login Security */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Session & Login Security</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Session Timeout (minutes)
            </label>
            <input
              type="number"
              min="5"
              value={settings.security.sessionTimeout}
              onChange={(e) => updateSettings('security', 'sessionTimeout', parseInt(e.target.value))}
              className="input-field"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Login Attempts
            </label>
            <input
              type="number"
              min="1"
              max="10"
              value={settings.security.maxLoginAttempts}
              onChange={(e) => updateSettings('security', 'maxLoginAttempts', parseInt(e.target.value))}
              className="input-field"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Lockout Duration (minutes)
            </label>
            <input
              type="number"
              min="1"
              value={settings.security.lockoutDuration}
              onChange={(e) => updateSettings('security', 'lockoutDuration', parseInt(e.target.value))}
              className="input-field"
            />
          </div>
          
          <div className="flex items-center">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={settings.security.twoFactorRequired}
                onChange={(e) => updateSettings('security', 'twoFactorRequired', e.target.checked)}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="ml-2 text-sm text-gray-700">Require Two-Factor Authentication</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
  
  const renderEmailTab = () => (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">SMTP Configuration</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              SMTP Host
            </label>
            <input
              type="text"
              value={settings.email.smtpHost}
              onChange={(e) => updateSettings('email', 'smtpHost', e.target.value)}
              className="input-field"
              placeholder="smtp.gmail.com"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              SMTP Port
            </label>
            <input
              type="number"
              value={settings.email.smtpPort}
              onChange={(e) => updateSettings('email', 'smtpPort', parseInt(e.target.value))}
              className="input-field"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              SMTP Username
            </label>
            <input
              type="text"
              value={settings.email.smtpUsername}
              onChange={(e) => updateSettings('email', 'smtpUsername', e.target.value)}
              className={`input-field ${errors.smtpUsername ? 'border-red-500' : ''}`}
            />
            {errors.smtpUsername && (
              <p className="text-red-500 text-sm mt-1">{errors.smtpUsername}</p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              SMTP Password
            </label>
            <div className="relative">
              <input
                type={showPasswords ? 'text' : 'password'}
                value={settings.email.smtpPassword}
                onChange={(e) => updateSettings('email', 'smtpPassword', e.target.value)}
                className="input-field pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center"
              >
                {showPasswords ? (
                  <EyeOff className="h-4 w-4 text-gray-400" />
                ) : (
                  <Eye className="h-4 w-4 text-gray-400" />
                )}
              </button>
            </div>
          </div>
        </div>
        
        <div className="mt-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.email.smtpSecure}
              onChange={(e) => updateSettings('email', 'smtpSecure', e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="ml-2 text-sm text-gray-700">Use secure connection (TLS/SSL)</span>
          </label>
        </div>
      </div>
      
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Email Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              From Email
            </label>
            <input
              type="email"
              value={settings.email.fromEmail}
              onChange={(e) => updateSettings('email', 'fromEmail', e.target.value)}
              className={`input-field ${errors.fromEmail ? 'border-red-500' : ''}`}
              placeholder="noreply@company.com"
            />
            {errors.fromEmail && (
              <p className="text-red-500 text-sm mt-1">{errors.fromEmail}</p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              From Name
            </label>
            <input
              type="text"
              value={settings.email.fromName}
              onChange={(e) => updateSettings('email', 'fromName', e.target.value)}
              className="input-field"
              placeholder="Company Name"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Reply-To Email
            </label>
            <input
              type="email"
              value={settings.email.replyToEmail}
              onChange={(e) => updateSettings('email', 'replyToEmail', e.target.value)}
              className="input-field"
              placeholder="support@company.com"
            />
          </div>
        </div>
      </div>
    </div>
  );
  
  const renderStorageTab = () => (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">File Upload Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max File Size (MB)
            </label>
            <input
              type="number"
              min="1"
              value={settings.storage.maxFileSize}
              onChange={(e) => updateSettings('storage', 'maxFileSize', parseInt(e.target.value))}
              className={`input-field ${errors.maxFileSize ? 'border-red-500' : ''}`}
            />
            {errors.maxFileSize && (
              <p className="text-red-500 text-sm mt-1">{errors.maxFileSize}</p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Storage Quota (GB)
            </label>
            <input
              type="number"
              min="1"
              value={settings.storage.storageQuota}
              onChange={(e) => updateSettings('storage', 'storageQuota', parseInt(e.target.value))}
              className="input-field"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Auto-delete files after (days)
            </label>
            <input
              type="number"
              min="0"
              value={settings.storage.autoDeleteAfter}
              onChange={(e) => updateSettings('storage', 'autoDeleteAfter', parseInt(e.target.value))}
              className="input-field"
            />
          </div>
          
          <div className="flex items-center">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={settings.storage.compressionEnabled}
                onChange={(e) => updateSettings('storage', 'compressionEnabled', e.target.checked)}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="ml-2 text-sm text-gray-700">Enable file compression</span>
            </label>
          </div>
        </div>
        
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Allowed File Types
          </label>
          <div className="flex flex-wrap gap-2">
            {settings.storage.allowedFileTypes.map((type, index) => (
              <span
                key={index}
                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800"
              >
                {type}
                <button
                  onClick={() => removeFromArray('storage', 'allowedFileTypes', index)}
                  className="ml-1 text-primary-600 hover:text-primary-800"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
  
  const renderSystemTab = () => (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">System Configuration</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Timezone
            </label>
            <select
              value={settings.system.timezone}
              onChange={(e) => updateSettings('system', 'timezone', e.target.value)}
              className="input-field"
            >
              <option value="UTC">UTC</option>
              <option value="America/New_York">Eastern Time</option>
              <option value="America/Chicago">Central Time</option>
              <option value="America/Denver">Mountain Time</option>
              <option value="America/Los_Angeles">Pacific Time</option>
              <option value="Europe/London">London</option>
              <option value="Europe/Paris">Paris</option>
              <option value="Asia/Tokyo">Tokyo</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Format
            </label>
            <select
              value={settings.system.dateFormat}
              onChange={(e) => updateSettings('system', 'dateFormat', e.target.value)}
              className="input-field"
            >
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Time Format
            </label>
            <select
              value={settings.system.timeFormat}
              onChange={(e) => updateSettings('system', 'timeFormat', e.target.value)}
              className="input-field"
            >
              <option value="12h">12-hour</option>
              <option value="24h">24-hour</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Log Level
            </label>
            <select
              value={settings.system.logLevel}
              onChange={(e) => updateSettings('system', 'logLevel', e.target.value)}
              className="input-field"
            >
              <option value="error">Error</option>
              <option value="warn">Warning</option>
              <option value="info">Info</option>
              <option value="debug">Debug</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Backup Frequency
            </label>
            <select
              value={settings.system.backupFrequency}
              onChange={(e) => updateSettings('system', 'backupFrequency', e.target.value)}
              className="input-field"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.system.maintenanceMode}
              onChange={(e) => updateSettings('system', 'maintenanceMode', e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="ml-2 text-sm text-gray-700">Maintenance Mode</span>
          </label>
          
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.system.debugMode}
              onChange={(e) => updateSettings('system', 'debugMode', e.target.checked)}
              className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span className="ml-2 text-sm text-gray-700">Debug Mode</span>
          </label>
        </div>
      </div>
    </div>
  );
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin text-primary-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading system settings...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
                <p className="text-gray-600">
                  Configure system-wide settings and security policies
                </p>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept=".json"
                  onChange={importSettings}
                  className="hidden"
                  id="import-settings"
                />
                <label
                  htmlFor="import-settings"
                  className="btn-secondary flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                  Import
                </label>
                <button
                  onClick={exportSettings}
                  className="btn-secondary flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export
                </button>
                <button
                  onClick={saveSettings}
                  disabled={isSaving}
                  className="btn-primary flex items-center gap-2"
                >
                  {isSaving ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {isSaving ? 'Saving...' : 'Save Settings'}
                </button>
              </div>
            </div>
            
            {saveMessage && (
              <div className={`mt-4 p-4 rounded-lg flex items-center gap-2 ${
                saveMessage.includes('success') 
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}>
                {saveMessage.includes('success') ? (
                  <CheckCircle className="h-5 w-5" />
                ) : (
                  <AlertTriangle className="h-5 w-5" />
                )}
                {saveMessage}
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar */}
          <div className="w-64 flex-shrink-0">
            <nav className="space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                    activeTab === tab.id
                      ? 'bg-primary-100 text-primary-700 border border-primary-200'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
          
          {/* Content */}
          <div className="flex-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6">
                {activeTab === 'security' && renderSecurityTab()}
                {activeTab === 'email' && renderEmailTab()}
                {activeTab === 'storage' && renderStorageTab()}
                {activeTab === 'system' && renderSystemTab()}
                {activeTab === 'notifications' && (
                  <div className="text-center py-12">
                    <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Notification settings coming soon...</p>
                  </div>
                )}
                {activeTab === 'integrations' && (
                  <div className="text-center py-12">
                    <Globe className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Integration settings coming soon...</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemSettingsPage;