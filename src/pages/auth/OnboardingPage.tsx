import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Building, Users, CheckCircle, ArrowRight, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useOrganization } from '../../contexts/OrganizationContext';
import { OrganizationService } from '../../services/organization';

interface OnboardingStep {
  id: number;
  title: string;
  description: string;
}

const steps: OnboardingStep[] = [
  {
    id: 1,
    title: 'Complete Your Profile',
    description: 'Add your profile information'
  },
  {
    id: 2,
    title: 'Organization Setup',
    description: 'Configure your organization'
  },
  {
    id: 3,
    title: 'Invite Team Members',
    description: 'Add your team to get started'
  }
];

const OnboardingPage: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(2);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    jobTitle: '',
    department: '',
    bio: '',
    avatar: null as File | null
  });
  
  const [orgData, setOrgData] = useState({
    name: '',
    slug: '',
    description: '',
    website: '',
    industry: '',
    size: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  });
  const [slugError, setSlugError] = useState<string>('');
  
  const [inviteEmails, setInviteEmails] = useState(['']);

  const { user, profile, updateProfile, reloadProfile } = useAuth();

  // If basic profile info already exists, skip to organization setup
  React.useEffect(() => {
    if (profile?.first_name && profile?.last_name) {
      setCurrentStep(2)
    }
  }, [profile?.first_name, profile?.last_name])
  const { organization, updateOrganization } = useOrganization();
  const navigate = useNavigate();

  const handleProfileSubmit = async () => {
    setError('');
    setIsLoading(true);
    
    try {
      const result = await updateProfile({
        first_name: profileData.firstName,
        last_name: profileData.lastName
      });
      
      if (result.error) {
        setError(result.error);
      } else {
        setCurrentStep(2);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOrgSubmit = async () => {
    setError('');
    setIsLoading(true);
    
    try {
      if (!organization) {
        // Creating a new organization for this user
        if (!orgData.name || !orgData.slug) {
          setError('Please provide organization name and URL');
          setIsLoading(false);
          return;
        }
        // Optional: validate slug availability
        const available = await OrganizationService.isSlugAvailable(orgData.slug)
        if (!available) {
          setSlugError('This URL is already taken. Please choose another.');
          setIsLoading(false);
          return;
        }
        console.log('Creating organization with data:', orgData)
        const res = await OrganizationService.createOrganization(user!.id, {
          name: orgData.name,
          slug: orgData.slug,
          description: orgData.description,
          website: orgData.website
        })
        console.log('Organization creation result:', res)
        
        if (res.error) {
          console.error('Organization creation failed:', res.error)
          setError(typeof res.error === 'string' ? res.error : 'Failed to create organization');
          setIsLoading(false);
          return;
        }
        
        console.log('Organization created successfully, reloading profile...')
        // Reload profile/org in auth context so guards stop redirecting
        await reloadProfile()
        console.log('Profile reloaded, proceeding to step 3...')
        // Proceed to step 3 (Invite Team Members)
        setCurrentStep(3)
      } else {
        // Updating existing organization
        await updateOrganization({
          description: orgData.description,
          website: orgData.website
        });
        // Organization updated; proceed to step 3
        setCurrentStep(3)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to update organization');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInviteSubmit = async () => {
    setError('');
    setIsLoading(true);
    
    try {
      // Filter out empty emails
      const validEmails = inviteEmails.filter(email => email.trim());
      
      if (validEmails.length > 0) {
        // TODO: Implement bulk invite functionality
        // await invitationService.bulkSend(validEmails, organization?.id);
      }
      
      // Complete onboarding
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to send invitations');
    } finally {
      setIsLoading(false);
    }
  };

  const addEmailField = () => {
    setInviteEmails([...inviteEmails, '']);
  };

  const removeEmailField = (index: number) => {
    setInviteEmails(inviteEmails.filter((_, i) => i !== index));
  };

  const updateEmail = (index: number, value: string) => {
    const updated = [...inviteEmails];
    updated[index] = value;
    setInviteEmails(updated);
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1">
            First Name *
          </label>
          <input
            id="firstName"
            type="text"
            required
            value={profileData.firstName}
            onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
            className="input"
            placeholder="John"
          />
        </div>
        
        <div>
          <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1">
            Last Name *
          </label>
          <input
            id="lastName"
            type="text"
            required
            value={profileData.lastName}
            onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
            className="input"
            placeholder="Doe"
          />
        </div>
      </div>

      <div>
        <label htmlFor="jobTitle" className="block text-sm font-medium text-gray-700 mb-1">
          Job Title
        </label>
        <input
          id="jobTitle"
          type="text"
          value={profileData.jobTitle}
          onChange={(e) => setProfileData(prev => ({ ...prev, jobTitle: e.target.value }))}
          className="input"
          placeholder="CEO, Manager, Developer, etc."
        />
      </div>

      <div>
        <label htmlFor="department" className="block text-sm font-medium text-gray-700 mb-1">
          Department
        </label>
        <input
          id="department"
          type="text"
          value={profileData.department}
          onChange={(e) => setProfileData(prev => ({ ...prev, department: e.target.value }))}
          className="input"
          placeholder="Engineering, Sales, Marketing, etc."
        />
      </div>

      <div>
        <label htmlFor="bio" className="block text-sm font-medium text-gray-700 mb-1">
          Bio
        </label>
        <textarea
          id="bio"
          rows={3}
          value={profileData.bio}
          onChange={(e) => setProfileData(prev => ({ ...prev, bio: e.target.value }))}
          className="input"
          placeholder="Tell us a bit about yourself..."
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Profile Picture
        </label>
        <div className="flex items-center space-x-4">
          <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center">
            {profileData.avatar ? (
              <img
                src={URL.createObjectURL(profileData.avatar)}
                alt="Profile"
                className="h-16 w-16 rounded-full object-cover"
              />
            ) : (
              <User className="h-8 w-8 text-gray-400" />
            )}
          </div>
          <label className="btn-secondary cursor-pointer">
            <Upload className="h-4 w-4 mr-2" />
            Upload Photo
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setProfileData(prev => ({ ...prev, avatar: file }));
                }
              }}
            />
          </label>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      {!organization && (
        <>
          <div>
            <label htmlFor="org_name" className="block text-sm font-medium text-gray-700 mb-1">
              Organization Name *
            </label>
            <input
              id="org_name"
              type="text"
              required
              value={orgData.name}
              onChange={(e) => setOrgData(prev => ({ ...prev, name: e.target.value }))}
              onBlur={() => {
                // auto-generate slug if empty
                if (!orgData.slug && orgData.name) {
                  const slug = OrganizationService.generateSlug(orgData.name)
                  setOrgData(prev => ({ ...prev, slug }))
                  setSlugError('')
                }
              }}
              className="input"
              placeholder="Acme Corporation"
            />
          </div>

          <div>
            <label htmlFor="org_slug" className="block text-sm font-medium text-gray-700 mb-1">
              Organization URL *
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm">
                aftercall.com/
              </span>
              <input
                id="org_slug"
                type="text"
                required
                value={orgData.slug}
                onChange={async (e) => {
                  const val = e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')
                  setOrgData(prev => ({ ...prev, slug: val }))
                  setSlugError('')
                }}
                onBlur={async () => {
                  if (orgData.slug) {
                    const available = await OrganizationService.isSlugAvailable(orgData.slug)
                    setSlugError(available ? '' : 'This URL is already taken. Please choose another.')
                  }
                }}
                className="input rounded-l-none"
                placeholder="acme-corp"
              />
            </div>
            {slugError && <p className="mt-1 text-xs text-red-600">{slugError}</p>}
          </div>
        </>
      )}

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
          Organization Description
        </label>
        <textarea
          id="description"
          rows={3}
          value={orgData.description}
          onChange={(e) => setOrgData(prev => ({ ...prev, description: e.target.value }))}
          className="input"
          placeholder="Describe what your organization does..."
        />
      </div>

      <div>
        <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-1">
          Website
        </label>
        <input
          id="website"
          type="url"
          value={orgData.website}
          onChange={(e) => setOrgData(prev => ({ ...prev, website: e.target.value }))}
          className="input"
          placeholder="https://yourcompany.com"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="industry" className="block text-sm font-medium text-gray-700 mb-1">
            Industry
          </label>
          <select
            id="industry"
            value={orgData.industry}
            onChange={(e) => setOrgData(prev => ({ ...prev, industry: e.target.value }))}
            className="input"
          >
            <option value="">Select industry</option>
            <option value="technology">Technology</option>
            <option value="finance">Finance</option>
            <option value="healthcare">Healthcare</option>
            <option value="education">Education</option>
            <option value="retail">Retail</option>
            <option value="manufacturing">Manufacturing</option>
            <option value="consulting">Consulting</option>
            <option value="other">Other</option>
          </select>
        </div>
        
        <div>
          <label htmlFor="size" className="block text-sm font-medium text-gray-700 mb-1">
            Company Size
          </label>
          <select
            id="size"
            value={orgData.size}
            onChange={(e) => setOrgData(prev => ({ ...prev, size: e.target.value }))}
            className="input"
          >
            <option value="">Select size</option>
            <option value="1-10">1-10 employees</option>
            <option value="11-50">11-50 employees</option>
            <option value="51-200">51-200 employees</option>
            <option value="201-500">201-500 employees</option>
            <option value="501-1000">501-1000 employees</option>
            <option value="1000+">1000+ employees</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="timezone" className="block text-sm font-medium text-gray-700 mb-1">
          Timezone
        </label>
        <select
          id="timezone"
          value={orgData.timezone}
          onChange={(e) => setOrgData(prev => ({ ...prev, timezone: e.target.value }))}
          className="input"
        >
          <option value="America/New_York">Eastern Time (ET)</option>
          <option value="America/Chicago">Central Time (CT)</option>
          <option value="America/Denver">Mountain Time (MT)</option>
          <option value="America/Los_Angeles">Pacific Time (PT)</option>
          <option value="Europe/London">London (GMT)</option>
          <option value="Europe/Paris">Paris (CET)</option>
          <option value="Asia/Tokyo">Tokyo (JST)</option>
          <option value="Asia/Shanghai">Shanghai (CST)</option>
          <option value="Australia/Sydney">Sydney (AEST)</option>
        </select>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center mb-6">
        <Users className="mx-auto h-12 w-12 text-primary-600 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Invite Your Team
        </h3>
        <p className="text-gray-600">
          Add team members to start collaborating. You can always invite more people later.
        </p>
      </div>

      <div className="space-y-3">
        {inviteEmails.map((email, index) => (
          <div key={index} className="flex gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => updateEmail(index, e.target.value)}
              className="input flex-1"
              placeholder="colleague@company.com"
            />
            {inviteEmails.length > 1 && (
              <button
                type="button"
                onClick={() => removeEmailField(index)}
                className="px-3 py-2 text-red-600 hover:text-red-800"
              >
                Remove
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addEmailField}
        className="btn-secondary w-full"
      >
        Add Another Email
      </button>

      <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
        <p className="text-sm text-blue-700">
          <strong>Note:</strong> Invited team members will receive an email invitation to join your organization.
          They'll need to create an account and will be added with standard member permissions.
        </p>
      </div>
    </div>
  );

  const getCurrentStepData = () => steps[currentStep - 1];
  const isLastStep = currentStep === steps.length;

  const handleNext = () => {
    if (currentStep === 1) {
      handleProfileSubmit();
    } else if (currentStep === 2) {
      handleOrgSubmit();
    } else if (currentStep === 3) {
      handleInviteSubmit();
    }
  };

  const canProceed = () => {
    if (currentStep === 1) {
      return profileData.firstName && profileData.lastName;
    }
    if (currentStep === 2) {
      return orgData.name && orgData.slug && !slugError;
    }
    return true;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl w-full space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome to Aftercall!</h1>
          <p className="text-gray-600">Let's get your account set up in just a few steps</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
                currentStep >= step.id
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}>
                {currentStep > step.id ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  step.id
                )}
              </div>
              {index < steps.length - 1 && (
                <div className={`w-24 h-0.5 ml-2 ${
                  currentStep > step.id ? 'bg-primary-600' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              {getCurrentStepData()?.title}
            </h2>
            <p className="text-gray-600">
              {getCurrentStepData()?.description}
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 text-red-700">
              <span className="text-sm">{error}</span>
            </div>
          )}

          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}

          <div className="mt-8 flex justify-between">
            <button
              type="button"
              onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
              disabled={currentStep === 1}
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                currentStep === 1
                  ? 'text-gray-400 cursor-not-allowed'
                  : 'text-gray-700 hover:text-gray-900'
              }`}
            >
              Back
            </button>
            
            <button
              type="button"
              onClick={handleNext}
              disabled={isLoading || !canProceed()}
              className="btn-primary flex items-center gap-2"
            >
              {isLoading ? (
                'Processing...'
              ) : isLastStep ? (
                'Complete Setup'
              ) : (
                <>
                  Next
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>


      </div>
    </div>
  );
};

export default OnboardingPage;