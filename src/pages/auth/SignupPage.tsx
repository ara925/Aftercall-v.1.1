import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, AlertCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { SignupData } from '../../types';
import { supabase } from '../../lib/supabase';

interface Step {
  id: number;
  title: string;
  description: string;
}

const steps: Step[] = [
  {
    id: 1,
    title: 'Personal Information',
    description: 'Create your account'
  },
  {
    id: 2,
    title: 'Verification',
    description: 'Verify your email'
  }
];

const SignupPage: React.FC = () => {
  console.log('SignupPage component mounting/re-mounting');
  
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(() => {
    const stored = sessionStorage.getItem('signupSuccess') === 'true';
    console.log('SignupPage initializing signupSuccess from sessionStorage:', stored);
    return stored;
  });
  
  // Debug logging for currentStep changes
  React.useEffect(() => {
    console.log('SignupPage currentStep changed to:', currentStep);
  }, [currentStep]);
  
  // Debug logging for signupSuccess changes
  React.useEffect(() => {
    console.log('SignupPage signupSuccess changed to:', signupSuccess);
    sessionStorage.setItem('signupSuccess', signupSuccess.toString());
  }, [signupSuccess]);
  
  // Clear signup success when component unmounts or user navigates away
  React.useEffect(() => {
    return () => {
      sessionStorage.removeItem('signupSuccess');
    };
  }, []);
  
  const [formData, setFormData] = useState<SignupData>({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    jobTitle: '',
    department: ''
  });

  const { signUp } = useAuth();
  const navigate = useNavigate();

  const handleInputChange = (field: keyof SignupData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const validateStep1 = () => {
    if (!formData.email || !formData.password || !formData.confirmPassword || !formData.firstName || !formData.lastName) {
      setError('Please fill in all required fields');
      return false;
    }
    
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return false;
    }
    
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long');
      return false;
    }
    
    return true;
  };



  const handleNext = () => {
    // No multi-step anymore; we submit directly from step 1
    if (validateStep1()) {
      handleSubmit();
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(1, prev - 1));
    setError('');
  };

  const handleSubmit = async () => {
    console.log('🚀 handleSubmit called with formData:', formData);
    
    // Validate the form first
    if (!validateStep1()) {
      console.log('❌ Validation failed, not proceeding with signup');
      alert('Validation failed! Check the form fields.');
      return;
    }
    
    console.log('✅ Validation passed, proceeding with signup');
    setIsLoading(true);
    setError('');

    try {
      console.log('📞 Calling signUp with data:', formData);
      const result = await signUp(formData);
      console.log('📋 signUp result:', result);
      
      // Check if result is undefined or null
      if (!result) {
        console.error('❌ signUp returned null/undefined result');
        alert('SignUp returned no result!');
        setError('No response from signup service');
        return;
      }
      
      if (result.error) {
        console.error('❌ signUp error:', result.error);
        const errorMessage = typeof result.error === 'string' ? result.error : result.error.message || 'Failed to create account';
        alert(`Signup error: ${errorMessage}`);
        setError(errorMessage);
        return;
      }
      
      console.log('✅ signUp successful, checking session...');
      // Wait a moment for auth state to update
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Check if a session exists (email confirmation OFF)
      const { data: { session } } = await supabase.auth.getSession();
      console.log('🔐 Current session after signup:', session);
      
      if (session) {
        console.log('✅ Session exists, navigating to dashboard');
        alert('Session found! Redirecting to dashboard...');
        navigate('/dashboard', { replace: true });
        return;
      }
      
      // No session means email confirmation is required
      console.log('📧 No session found, showing verification step');
      console.log('🔄 Setting signupSuccess to true and currentStep to 2');
      
      alert('No session found - showing thank you page!');
      
      // Set both state and sessionStorage
      setSignupSuccess(true);
      setCurrentStep(2);
      sessionStorage.setItem('signupSuccess', 'true');
      
      console.log('✅ State updated - signupSuccess should now be true');
      
    } catch (err: any) {
      console.error('💥 handleSubmit error:', err);
      alert(`Caught error: ${err.message || err}`);
      setError(err.message || 'Failed to create account');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1">
            First Name *
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <User className="h-4 w-4 text-gray-400" />
            </div>
            <input
            id="firstName"
            name="firstName"
            type="text"
            required
            value={formData.firstName}
            onChange={(e) => handleInputChange('firstName', e.target.value)}
            className="input pl-10"
            placeholder="John"
          />
          </div>
        </div>
        
        <div>
          <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1">
            Last Name *
          </label>
          <input
            id="lastName"
            name="lastName"
            type="text"
            required
            value={formData.lastName}
            onChange={(e) => handleInputChange('lastName', e.target.value)}
            className="input"
            placeholder="Doe"
          />
        </div>
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
          Email Address *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Mail className="h-4 w-4 text-gray-400" />
          </div>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            className="input pl-10"
            placeholder="john@company.com"
          />
        </div>
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
          Password *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Lock className="h-4 w-4 text-gray-400" />
          </div>
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            required
            value={formData.password}
            onChange={(e) => handleInputChange('password', e.target.value)}
            className="input pl-10 pr-10"
            placeholder="At least 8 characters"
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 pr-3 flex items-center"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            ) : (
              <Eye className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            )}
          </button>
        </div>
      </div>

      <div>
        <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
          Confirm Password *
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Lock className="h-4 w-4 text-gray-400" />
          </div>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirmPassword ? 'text' : 'password'}
            required
            value={formData.confirmPassword}
            onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
            className="input pl-10 pr-10"
            placeholder="Confirm your password"
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 pr-3 flex items-center"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
          >
            {showConfirmPassword ? (
              <EyeOff className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            ) : (
              <Eye className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            )}
          </button>
        </div>
      </div>


    </div>
  );


  const renderStep3 = () => (
    <div className="text-center space-y-6">
      <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100">
        <CheckCircle className="h-6 w-6 text-green-600" />
      </div>
      
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Account Created Successfully!
        </h3>
        <p className="text-gray-600">
          We've sent a verification email to <strong>{formData.email}</strong>.
          Please check your inbox and click the verification link to activate your account.
        </p>
      </div>
      
      <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
        <p className="text-sm text-blue-700">
          <strong>Next steps:</strong>
          <br />1. Check your email for the verification link
          <br />2. Click the link to verify your account
          <br />3. Sign in to start using Aftercall
        </p>
      </div>
      
      <button
        onClick={() => navigate('/login')}
        className="btn-primary"
      >
        Go to Sign In
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Aftercall</h1>
          <h2 className="text-xl font-semibold text-gray-700 mb-2">Create your account</h2>
          <p className="text-gray-600">Join thousands of teams using Aftercall</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const isActive = signupSuccess ? step.id <= 2 : step.id <= 1;
            const isCompleted = signupSuccess ? step.id < 2 : false;
            
            return (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium ${
                  isActive
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-600'
                }`}>
                  {isCompleted ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    step.id
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-16 h-0.5 ml-2 ${
                    isCompleted ? 'bg-primary-600' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="text-center mb-8">
            <h3 className="text-lg font-medium text-gray-900">
              {signupSuccess ? steps[1]?.title : steps[0]?.title}
            </h3>
            <p className="text-sm text-gray-600">
              {signupSuccess ? steps[1]?.description : steps[0]?.description}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 text-red-700">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
            {(() => {
              console.log('🎨 Rendering form - signupSuccess:', signupSuccess, 'currentStep:', currentStep, 'isLoading:', isLoading);
              if (signupSuccess) {
                console.log('✅ Rendering step 3 (thank you page)');
                return renderStep3();
              } else {
                console.log('📝 Rendering step 1 (signup form)');
                return renderStep1();
              }
            })()}

            {!signupSuccess && (
              <div className="mt-8 flex justify-end">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn-primary flex items-center gap-2"
                >
                  {isLoading ? 'Creating account...' : 'Create Account'}
                </button>
              </div>
            )}
          </form>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-600">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-primary-600 hover:text-primary-500"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignupPage;