import React, { useState, useEffect } from 'react';
import {
  X,
  Shield,
  Save,
  AlertCircle
} from 'lucide-react';
import { useOrganization } from '../../contexts/OrganizationContext';
import type { Role } from '../../types';

interface RoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  role?: Role;
  mode: 'create' | 'edit';
}

interface RoleFormData {
  name: string;
  description: string;
  permissions: {
    organization: string[];
    users: string[];
    meetings: string[];
    departments: string[];
    roles: string[];
    settings: string[];
  };
}

const PERMISSION_CATEGORIES = {
  organization: {
    label: 'Organization',
    description: 'Manage organization settings and information',
    actions: ['read', 'write']
  },
  users: {
    label: 'Users',
    description: 'Manage team members and user accounts',
    actions: ['read', 'write', 'invite', 'delete']
  },
  meetings: {
    label: 'Meetings',
    description: 'Manage meetings and recordings',
    actions: ['read', 'write', 'delete']
  },
  departments: {
    label: 'Departments',
    description: 'Manage organizational departments',
    actions: ['read', 'write', 'delete']
  },
  roles: {
    label: 'Roles',
    description: 'Manage user roles and permissions',
    actions: ['read', 'write', 'delete']
  },
  settings: {
    label: 'Settings',
    description: 'Access and modify system settings',
    actions: ['read', 'write']
  }
};

const RoleModal: React.FC<RoleModalProps> = ({
  isOpen,
  onClose,
  role,
  mode
}) => {
  const { createRole, updateRole } = useOrganization();
  
  const [formData, setFormData] = useState<RoleFormData>({
    name: '',
    description: '',
    permissions: {
      organization: [],
      users: [],
      meetings: [],
      departments: [],
      roles: [],
      settings: []
    }
  });
  
  const [errors, setErrors] = useState<{ name?: string; description?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && role) {
        setFormData({
          name: role.name,
          description: role.description || '',
          permissions: role.permissions || {
            organization: [],
            users: [],
            meetings: [],
            departments: [],
            roles: [],
            settings: []
          }
        });
      } else {
        setFormData({
          name: '',
          description: '',
          permissions: {
            organization: [],
            users: [],
            meetings: [],
            departments: [],
            roles: [],
            settings: []
          }
        });
      }
      setErrors({});
    }
  }, [isOpen, mode, role]);

  const validateForm = (): boolean => {
    const newErrors: { name?: string; description?: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Role name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Role name must be at least 2 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name as keyof typeof errors]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handlePermissionChange = (category: string, action: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        [category]: checked
          ? [...prev.permissions[category as keyof typeof prev.permissions], action]
          : prev.permissions[category as keyof typeof prev.permissions].filter(a => a !== action)
      }
    }));
  };

  const isPermissionChecked = (category: string, action: string): boolean => {
    return formData.permissions[category as keyof typeof formData.permissions]?.includes(action) || false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      // Convert permissions to array format for the API
      const permissionsArray = Object.entries(formData.permissions)
        .filter(([, actions]) => actions.length > 0)
        .map(([category, actions]) => `${category}:${actions.join(',')}`);

      let result;
      if (mode === 'create') {
        result = await createRole(
          formData.name.trim(),
          formData.description.trim() || undefined,
          permissionsArray
        );
      } else if (role) {
        result = await updateRole(role.id, {
          name: formData.name.trim(),
          description: formData.description.trim() || undefined,
          permissions: formData.permissions
        });
      }

      if (result?.error) {
        setErrors({ name: result.error });
      } else {
        onClose();
      }
    } catch (error) {
      console.error('Failed to save role:', error);
      setErrors({ name: 'Failed to save role. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <Shield className="h-5 w-5 text-primary-600 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">
              {mode === 'create' ? 'Create Role' : 'Edit Role'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto p-6">
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-gray-900">Basic Information</h3>
                
                {/* Role Name */}
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    Role Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 ${
                      errors.name ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="Enter role name"
                    disabled={isLoading}
                  />
                  {errors.name && (
                    <div className="mt-1 flex items-center text-sm text-red-600">
                      <AlertCircle className="h-4 w-4 mr-1" />
                      {errors.name}
                    </div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    className={`w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500 ${
                      errors.description ? 'border-red-300' : 'border-gray-300'
                    }`}
                    placeholder="Enter role description (optional)"
                    disabled={isLoading}
                  />
                </div>
              </div>

              {/* Permissions */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium text-gray-900">Permissions</h3>
                
                <div className="space-y-4">
                  {Object.entries(PERMISSION_CATEGORIES).map(([category, config]) => (
                    <div key={category} className="border border-gray-200 rounded-lg p-4">
                      <div className="mb-3">
                        <h4 className="text-sm font-medium text-gray-900">{config.label}</h4>
                        <p className="text-xs text-gray-500">{config.description}</p>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {config.actions.map((action) => (
                          <label key={action} className="flex items-center">
                            <input
                              type="checkbox"
                              checked={isPermissionChecked(category, action)}
                              onChange={(e) => handlePermissionChange(category, action, e.target.checked)}
                              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                              disabled={isLoading}
                            />
                            <span className="ml-2 text-sm text-gray-700 capitalize">{action}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-md hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {mode === 'create' ? 'Create Role' : 'Save Changes'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RoleModal;