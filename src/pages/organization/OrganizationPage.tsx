import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  Settings,
  UserPlus,
  Edit,
  Shield,
  Calendar,
  BarChart3,
  Mail,
  Phone,
  Globe,
  MapPin,
  Crown,
  Star,
  MoreVertical,
  Plus
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { formatDate } from '../../utils/dateUtils';
import DepartmentModal from '../../components/modals/DepartmentModal';
import RoleModal from '../../components/modals/RoleModal';
import MemberModal from '../../components/modals/MemberModal';

const OrganizationPage: React.FC = () => {
  const { user } = useAuth();
  const {
    organization,
    members,
    departments,
    roles,
    stats,
    isLoading
  } = useOrganization();

  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'departments' | 'roles'>('overview');
  const [showMemberActions, setShowMemberActions] = useState<string | null>(null);
  
  // Modal states
  const [showDepartmentModal, setShowDepartmentModal] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [editingRole, setEditingRole] = useState(null);

  const canManageOrg = user?.role === 'owner' || user?.role === 'admin';

  // Modal handlers
  const handleCreateDepartment = () => {
    setEditingDepartment(null);
    setShowDepartmentModal(true);
  };

  const handleEditDepartment = (department: any) => {
    setEditingDepartment(department);
    setShowDepartmentModal(true);
  };

  const handleCreateRole = () => {
    setEditingRole(null);
    setShowRoleModal(true);
  };

  const handleEditRole = (role: any) => {
    setEditingRole(role);
    setShowRoleModal(true);
  };

  const handleInviteMember = () => {
    setShowMemberModal(true);
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner': return <Crown className="h-4 w-4 text-yellow-500" />;
      case 'admin': return <Shield className="h-4 w-4 text-blue-500" />;
      case 'manager': return <Star className="h-4 w-4 text-purple-500" />;
      default: return <Users className="h-4 w-4 text-gray-500" />;
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'owner': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'admin': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'manager': return 'bg-purple-100 text-purple-800 border-purple-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading organization...</p>
        </div>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">No Organization</h2>
          <p className="text-gray-600">You're not part of any organization yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center">
              <div className="h-12 w-12 bg-primary-100 rounded-lg flex items-center justify-center mr-4">
                <Building2 className="h-6 w-6 text-primary-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{organization.name}</h1>
                <p className="text-gray-600">{organization.description}</p>
              </div>
            </div>
            
            {canManageOrg && (
              <div className="flex items-center gap-3">
                <Link
                  to="/organization/invite"
                  className="btn-secondary flex items-center gap-2"
                >
                  <UserPlus className="h-4 w-4" />
                  Invite Members
                </Link>
                <Link
                  to="/organization/settings"
                  className="btn-primary flex items-center gap-2"
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Members</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.total_members || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <Calendar className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Meetings</p>
                <p className="text-2xl font-bold text-gray-900">{stats?.total_meetings || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <BarChart3 className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Departments</p>
                <p className="text-2xl font-bold text-gray-900">{departments.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Shield className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Roles</p>
                <p className="text-2xl font-bold text-gray-900">{roles.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8 px-6">
              {[
                { id: 'overview', label: 'Overview', icon: Building2 },
                { id: 'members', label: 'Members', icon: Users },
                { id: 'departments', label: 'Departments', icon: BarChart3 },
                { id: 'roles', label: 'Roles', icon: Shield }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                      activeTab === tab.id
                        ? 'border-primary-500 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Organization Details */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Organization Details</h3>
                    <div className="space-y-3">
                      <div className="flex items-center text-sm">
                        <Globe className="h-4 w-4 text-gray-400 mr-3" />
                        <span className="text-gray-600">Website:</span>
                        <span className="ml-2 text-gray-900">
                          {organization.website || 'Not provided'}
                        </span>
                      </div>
                      <div className="flex items-center text-sm">
                        <Mail className="h-4 w-4 text-gray-400 mr-3" />
                        <span className="text-gray-600">Contact Email:</span>
                        <span className="ml-2 text-gray-900">
                          {organization.contact_email || 'Not provided'}
                        </span>
                      </div>
                      <div className="flex items-center text-sm">
                        <Phone className="h-4 w-4 text-gray-400 mr-3" />
                        <span className="text-gray-600">Phone:</span>
                        <span className="ml-2 text-gray-900">
                          {organization.phone || 'Not provided'}
                        </span>
                      </div>
                      <div className="flex items-center text-sm">
                        <MapPin className="h-4 w-4 text-gray-400 mr-3" />
                        <span className="text-gray-600">Address:</span>
                        <span className="ml-2 text-gray-900">
                          {organization.address || 'Not provided'}
                        </span>
                      </div>
                      <div className="flex items-center text-sm">
                        <Calendar className="h-4 w-4 text-gray-400 mr-3" />
                        <span className="text-gray-600">Created:</span>
                        <span className="ml-2 text-gray-900">
                          {formatDate(organization.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Recent Activity */}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Activity</h3>
                    <div className="space-y-3">
                      <div className="text-center py-8">
                        <BarChart3 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">Activity tracking coming soon</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Members Tab */}
            {activeTab === 'members' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-medium text-gray-900">Team Members</h3>
                  {canManageOrg && (
                    <button
                      onClick={handleInviteMember}
                      className="btn-primary flex items-center gap-2"
                    >
                      <UserPlus className="h-4 w-4" />
                      Invite Member
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {members.map((member) => (
                    <div key={member.user_id} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center">
                          <div className="h-10 w-10 bg-primary-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-primary-600">
                              {(member.profile?.full_name || member.profile?.email || 'U')[0].toUpperCase()}
                            </span>
                          </div>
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-900">
                              {member.profile?.full_name || 'Unknown'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {member.profile?.email}
                            </p>
                          </div>
                        </div>
                        
                        {canManageOrg && member.user_id !== user?.id && (
                          <div className="relative">
                            <button
                              onClick={() => setShowMemberActions(
                                showMemberActions === member.user_id ? null : member.user_id
                              )}
                              className="p-1 text-gray-400 hover:text-gray-600"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                            
                            {showMemberActions === member.user_id && (
                              <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-300 rounded-md shadow-lg z-10">
                                <button className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">
                                  Edit Role
                                </button>
                                <button className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm">
                                  Change Department
                                </button>
                                <button className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-red-600">
                                  Remove Member
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      
                      <div className="mt-3 flex items-center justify-between">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${
                          getRoleBadgeColor(member.role)
                        }`}>
                          {getRoleIcon(member.role)}
                          <span className="ml-1 capitalize">{member.role}</span>
                        </span>
                        
                        {member.department && (
                          <span className="text-xs text-gray-500">
                            {member.department.name}
                          </span>
                        )}
                      </div>
                      
                      <div className="mt-2 text-xs text-gray-500">
                        Joined {formatDate(member.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Departments Tab */}
            {activeTab === 'departments' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-medium text-gray-900">Departments</h3>
                  {canManageOrg && (
                    <button onClick={handleCreateDepartment} className="btn-primary flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      Add Department
                    </button>
                  )}
                </div>

                {departments.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {departments.map((department) => {
                      const memberCount = members.filter(m => m.department_id === department.id).length;
                      return (
                        <div key={department.id} className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="text-sm font-medium text-gray-900">{department.name}</h4>
                              {department.description && (
                                <p className="text-xs text-gray-500 mt-1">{department.description}</p>
                              )}
                            </div>
                            {canManageOrg && (
                              <button 
                                onClick={() => handleEditDepartment(department)}
                                className="p-1 text-gray-400 hover:text-gray-600"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                          <div className="mt-3 flex items-center justify-between">
                            <span className="text-xs text-gray-500">
                              {memberCount} {memberCount === 1 ? 'member' : 'members'}
                            </span>
                            <span className="text-xs text-gray-500">
                              Created {formatDate(department.created_at)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Building2 className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No departments created yet</p>
                    {canManageOrg && (
                      <button onClick={handleCreateDepartment} className="mt-4 btn-primary">
                        Create First Department
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Roles Tab */}
            {activeTab === 'roles' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-medium text-gray-900">Roles & Permissions</h3>
                  {canManageOrg && (
                    <button onClick={handleCreateRole} className="btn-primary flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      Add Role
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  {roles.map((role) => {
                    const memberCount = members.filter(m => m.role === role.name).length;
                    return (
                      <div key={role.id} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center">
                            {getRoleIcon(role.name)}
                            <div className="ml-3">
                              <h4 className="text-sm font-medium text-gray-900 capitalize">{role.name}</h4>
                              {role.description && (
                                <p className="text-xs text-gray-500 mt-1">{role.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-500">
                              {memberCount} {memberCount === 1 ? 'member' : 'members'}
                            </span>
                            {canManageOrg && role.name !== 'owner' && (
                              <button 
                                onClick={() => handleEditRole(role)}
                                className="p-1 text-gray-400 hover:text-gray-600"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>
                        
                        {role.permissions && role.permissions.length > 0 && (
                          <div className="mt-3">
                            <p className="text-xs font-medium text-gray-700 mb-2">Permissions:</p>
                            <div className="flex flex-wrap gap-1">
                              {role.permissions.map((permission, index) => (
                                <span
                                  key={index}
                                  className="inline-block px-2 py-1 bg-white rounded text-xs text-gray-600 border"
                                >
                                  {permission}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Click outside handler for member actions */}
      {showMemberActions && (
        <div
          className="fixed inset-0 z-0"
          onClick={() => setShowMemberActions(null)}
        />
      )}

      {/* Modals */}
      {showDepartmentModal && (
        <DepartmentModal
          isOpen={showDepartmentModal}
          onClose={() => {
            setShowDepartmentModal(false);
            setEditingDepartment(null);
          }}
          department={editingDepartment}
        />
      )}

      {showRoleModal && (
        <RoleModal
          isOpen={showRoleModal}
          onClose={() => {
            setShowRoleModal(false);
            setEditingRole(null);
          }}
          role={editingRole}
        />
      )}

      {showMemberModal && (
        <MemberModal
          isOpen={showMemberModal}
          onClose={() => setShowMemberModal(false)}
        />
      )}
    </div>
   );
};

export default OrganizationPage;