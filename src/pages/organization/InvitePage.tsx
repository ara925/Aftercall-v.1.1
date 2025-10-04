import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  ArrowLeft,
  Mail,
  Send,
  X,
  Plus,
  Users,
  Building2,
  Shield,
  Check,
  AlertCircle,
  Copy,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { InvitationService } from '../../services/invitation';

interface InviteFormData {
  email: string;
  role: string;
  department_id: string;
  message: string;
}

interface BulkInvite {
  id: string;
  email: string;
  role: string;
  department_id: string;
  status: 'pending' | 'sent' | 'error';
  error?: string;
}

const InvitePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { organization, departments, roles, refreshMembers } = useOrganization();

  const [inviteMode, setInviteMode] = useState<'single' | 'bulk'>('single');
  const [formData, setFormData] = useState<InviteFormData>({
    email: '',
    role: 'member',
    department_id: '',
    message: ''
  });

  const [bulkInvites, setBulkInvites] = useState<BulkInvite[]>([]);
  const [errors, setErrors] = useState<Partial<InviteFormData>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [inviteLink, setInviteLink] = useState('');
  const [showInviteLink, setShowInviteLink] = useState(false);

  const canInvite = user?.role === 'owner' || user?.role === 'admin' || user?.role === 'manager';

  useEffect(() => {
    if (departments.length > 0) {
      setFormData(prev => ({ ...prev, department_id: departments[0].id }));
    }
  }, [departments]);

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<InviteFormData> = {};

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.role) {
      newErrors.role = 'Role is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name as keyof InviteFormData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const addBulkInvite = () => {
    if (!formData.email.trim() || !validateEmail(formData.email)) {
      setErrors({ email: 'Please enter a valid email address' });
      return;
    }

    // Check for duplicate emails
    if (bulkInvites.some(invite => invite.email === formData.email)) {
      setErrors({ email: 'This email is already in the list' });
      return;
    }

    const newInvite: BulkInvite = {
      id: Date.now().toString(),
      email: formData.email,
      role: formData.role,
      department_id: formData.department_id,
      status: 'pending'
    };

    setBulkInvites(prev => [...prev, newInvite]);
    setFormData(prev => ({ ...prev, email: '' }));
    setErrors({});
  };

  const removeBulkInvite = (id: string) => {
    setBulkInvites(prev => prev.filter(invite => invite.id !== id));
  };

  const handleSingleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!canInvite || !validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      await InvitationService.sendInvitation({
        email: formData.email,
        role: formData.role,
        department_id: formData.department_id || undefined,
        message: formData.message || undefined
      });

      setSuccessMessage(`Invitation sent to ${formData.email}`);
      setFormData({
        email: '',
        role: 'member',
        department_id: departments[0]?.id || '',
        message: ''
      });
      
      // Refresh members list
      await refreshMembers();
    } catch (error) {
      console.error('Failed to send invitation:', error);
      setErrors({ email: 'Failed to send invitation. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkInvite = async () => {
    if (!canInvite || bulkInvites.length === 0) {
      return;
    }

    setIsLoading(true);
    
    // Update all invites to 'pending' status
    setBulkInvites(prev => prev.map(invite => ({ ...invite, status: 'pending' as const })));

    try {
      const inviteData = bulkInvites.map(invite => ({
        email: invite.email,
        role: invite.role,
        department_id: invite.department_id || undefined,
        message: formData.message || undefined
      }));

      const results = await InvitationService.sendBulkInvitations(inviteData);
      
      // Update status based on results
      setBulkInvites(prev => prev.map((invite, index) => ({
        ...invite,
        status: results[index].success ? 'sent' : 'error',
        error: results[index].success ? undefined : results[index].error
      })));

      const successCount = results.filter(r => r.success).length;
      setSuccessMessage(`${successCount} of ${bulkInvites.length} invitations sent successfully`);
      
      // Refresh members list
      await refreshMembers();
    } catch (error) {
      console.error('Failed to send bulk invitations:', error);
      setBulkInvites(prev => prev.map(invite => ({
        ...invite,
        status: 'error',
        error: 'Failed to send invitation'
      })));
    } finally {
      setIsLoading(false);
    }
  };

  const generateInviteLink = async () => {
    try {
      setIsLoading(true);
      // TODO: Generate actual invite link
      const link = `${window.location.origin}/invite/${organization?.id}?token=sample-token`;
      setInviteLink(link);
      setShowInviteLink(true);
    } catch (error) {
      console.error('Failed to generate invite link:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setSuccessMessage('Invite link copied to clipboard');
    } catch (error) {
      console.error('Failed to copy link:', error);
    }
  };

  if (!canInvite) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Shield className="h-12 w-12 text-red-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600 mb-4">You don't have permission to invite members.</p>
          <button
            onClick={() => navigate('/organization')}
            className="btn-primary"
          >
            Back to Organization
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/organization')}
                className="mr-4 p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex items-center">
                <div className="h-8 w-8 bg-primary-100 rounded-lg flex items-center justify-center mr-3">
                  <UserPlus className="h-4 w-4 text-primary-600" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Invite Members</h1>
                  <p className="text-gray-600">Add new team members to {organization?.name}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center">
            <Check className="h-5 w-5 text-green-600 mr-3" />
            <span className="text-green-800">{successMessage}</span>
            <button
              onClick={() => setSuccessMessage('')}
              className="ml-auto text-green-600 hover:text-green-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Invite Mode Selector */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Invitation Method</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => setInviteMode('single')}
              className={`p-4 border-2 rounded-lg text-left transition-colors ${
                inviteMode === 'single'
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Mail className="h-6 w-6 text-primary-600 mb-2" />
              <h3 className="font-medium text-gray-900">Single Invite</h3>
              <p className="text-sm text-gray-600">Send invitation to one person</p>
            </button>

            <button
              onClick={() => setInviteMode('bulk')}
              className={`p-4 border-2 rounded-lg text-left transition-colors ${
                inviteMode === 'bulk'
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Users className="h-6 w-6 text-primary-600 mb-2" />
              <h3 className="font-medium text-gray-900">Bulk Invite</h3>
              <p className="text-sm text-gray-600">Send invitations to multiple people</p>
            </button>

            <button
              onClick={generateInviteLink}
              disabled={isLoading}
              className="p-4 border-2 border-gray-200 hover:border-gray-300 rounded-lg text-left transition-colors"
            >
              <ExternalLink className="h-6 w-6 text-primary-600 mb-2" />
              <h3 className="font-medium text-gray-900">Invite Link</h3>
              <p className="text-sm text-gray-600">Generate shareable link</p>
            </button>
          </div>
        </div>

        {/* Invite Link Modal */}
        {showInviteLink && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Invite Link</h3>
                <button
                  onClick={() => setShowInviteLink(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              <p className="text-gray-600 mb-4">
                Share this link with people you want to invite to your organization:
              </p>
              
              <div className="flex items-center gap-2 mb-4">
                <input
                  type="text"
                  value={inviteLink}
                  readOnly
                  className="input-field flex-1 text-sm"
                />
                <button
                  onClick={copyInviteLink}
                  className="btn-secondary flex items-center gap-1"
                >
                  <Copy className="h-4 w-4" />
                  Copy
                </button>
              </div>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start">
                  <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 mr-2" />
                  <div className="text-sm text-yellow-800">
                    <p className="font-medium">Note:</p>
                    <p>People using this link will join as members. You can change their role later.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Invitation Form */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-6">
            {inviteMode === 'single' ? 'Send Invitation' : 'Add People to Invite'}
          </h2>

          <form onSubmit={inviteMode === 'single' ? handleSingleInvite : (e) => { e.preventDefault(); addBulkInvite(); }}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className={`input-field ${errors.email ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                  placeholder="colleague@example.com"
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
                  Role *
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="input-field"
                >
                  {roles.map((role) => (
                    <option key={role.id} value={role.name}>
                      {role.name.charAt(0).toUpperCase() + role.name.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {departments.length > 0 && (
                <div>
                  <label htmlFor="department_id" className="block text-sm font-medium text-gray-700 mb-2">
                    Department
                  </label>
                  <select
                    id="department_id"
                    name="department_id"
                    value={formData.department_id}
                    onChange={handleInputChange}
                    className="input-field"
                  >
                    <option value="">No department</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {inviteMode === 'single' && (
              <div className="mb-6">
                <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
                  Personal Message (Optional)
                </label>
                <textarea
                  id="message"
                  name="message"
                  rows={3}
                  value={formData.message}
                  onChange={handleInputChange}
                  className="input-field"
                  placeholder="Add a personal message to the invitation..."
                />
              </div>
            )}

            <div className="flex items-center justify-between">
              {inviteMode === 'bulk' ? (
                <button
                  type="submit"
                  className="btn-secondary flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add to List
                </button>
              ) : (
                <div></div>
              )}
              
              {inviteMode === 'single' && (
                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn-primary flex items-center gap-2"
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {isLoading ? 'Sending...' : 'Send Invitation'}
                </button>
              )}
            </div>
          </form>

          {/* Bulk Invite List */}
          {inviteMode === 'bulk' && bulkInvites.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  People to Invite ({bulkInvites.length})
                </h3>
                <button
                  onClick={handleBulkInvite}
                  disabled={isLoading || bulkInvites.length === 0}
                  className="btn-primary flex items-center gap-2"
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {isLoading ? 'Sending...' : 'Send All Invitations'}
                </button>
              </div>

              <div className="space-y-2">
                {bulkInvites.map((invite) => {
                  const department = departments.find(d => d.id === invite.department_id);
                  return (
                    <div
                      key={invite.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center">
                        <div className="mr-3">
                          {invite.status === 'pending' && (
                            <div className="h-2 w-2 bg-gray-400 rounded-full"></div>
                          )}
                          {invite.status === 'sent' && (
                            <Check className="h-4 w-4 text-green-600" />
                          )}
                          {invite.status === 'error' && (
                            <AlertCircle className="h-4 w-4 text-red-600" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{invite.email}</p>
                          <p className="text-xs text-gray-500">
                            {invite.role.charAt(0).toUpperCase() + invite.role.slice(1)}
                            {department && ` • ${department.name}`}
                          </p>
                          {invite.error && (
                            <p className="text-xs text-red-600">{invite.error}</p>
                          )}
                        </div>
                      </div>
                      
                      {invite.status === 'pending' && (
                        <button
                          onClick={() => removeBulkInvite(invite.id)}
                          className="text-gray-400 hover:text-red-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {inviteMode === 'bulk' && (
                <div className="mt-4">
                  <label htmlFor="bulk-message" className="block text-sm font-medium text-gray-700 mb-2">
                    Personal Message (Optional)
                  </label>
                  <textarea
                    id="bulk-message"
                    name="message"
                    rows={3}
                    value={formData.message}
                    onChange={handleInputChange}
                    className="input-field"
                    placeholder="Add a personal message to all invitations..."
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InvitePage;