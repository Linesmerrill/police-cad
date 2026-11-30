'use client';

import { useState, useEffect, useRef } from 'react';
import { tryR2Upload } from '@/lib/storageUpload';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { UserIcon, EnvelopeIcon, CalendarIcon, CurrencyDollarIcon, LockClosedIcon, SpeakerWaveIcon, BellIcon, TrashIcon, EyeIcon, EyeSlashIcon, IdentificationIcon, CameraIcon } from '@heroicons/react/24/solid';
import { ArrowPathIcon, ArrowRightIcon, ArrowLeftIcon, VideoCameraIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid, CheckCircleIcon as CheckCircleIconSolid } from '@heroicons/react/24/solid';
import Link from 'next/link';
import { DISCORD_COMMUNITY } from '@/constants/discord';

export default function Profile() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editingUsername, setEditingUsername] = useState(false);
  const [editingCallSign, setEditingCallSign] = useState(false);
  const [usernameValue, setUsernameValue] = useState('');
  const [callSignValue, setCallSignValue] = useState('');
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [emailVisible, setEmailVisible] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [deactivating, setDeactivating] = useState<'processing' | 'success' | null>(null);
  const [showChangeEmailModal, setShowChangeEmailModal] = useState(false);
  const [emailModalStep, setEmailModalStep] = useState<'request' | 'confirm'>('request');
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [emailVerificationCode, setEmailVerificationCode] = useState('');
  const [emailModalError, setEmailModalError] = useState<string | null>(null);
  const [emailResendCooldown, setEmailResendCooldown] = useState(0);
  const [emailResendNotice, setEmailResendNotice] = useState<string | null>(null);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [passwordModalStep, setPasswordModalStep] = useState<'request' | 'confirm'>('request');
  const [pwdCurrentPassword, setPwdCurrentPassword] = useState('');
  const [pwdCurrentPasswordVisible, setPwdCurrentPasswordVisible] = useState(false);
  const [pwdNewPassword, setPwdNewPassword] = useState('');
  const [pwdNewPasswordVisible, setPwdNewPasswordVisible] = useState(false);
  const [pwdConfirmNewPassword, setPwdConfirmNewPassword] = useState('');
  const [pwdVerificationCode, setPwdVerificationCode] = useState('');
  const [passwordModalError, setPasswordModalError] = useState<string | null>(null);
  const [pwdResendCooldown, setPwdResendCooldown] = useState(0);
  const [pwdResendNotice, setPwdResendNotice] = useState<string | null>(null);
  const [creatorStatus, setCreatorStatus] = useState<{ hasCreatorProfile: boolean; hasApplication: boolean; status?: string } | null>(null);
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [cloudinaryConfig, setCloudinaryConfig] = useState<{ cloudName: string; apiKey: string; uploadPreset: string } | null>(null);

  const emailCodeInputRef = useRef<HTMLInputElement>(null);
  const pwdCodeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await fetch('/api/user/current', {
          credentials: 'include'
        });
        if (response.ok) {
          const userData = await response.json();
          if (userData.user) {
            setUser(userData.user);
            setUsernameValue(userData.user.username || '');
            setCallSignValue(userData.user.callSign || '');

            // Check if user is a creator or has an application
            try {
              const creatorResponse = await fetch('/api/v1/content-creator-applications/me', {
                credentials: 'include'
              });
              if (creatorResponse.ok) {
                const creatorData = await creatorResponse.json();
                if (creatorData.success) {
                  setCreatorStatus({
                    hasCreatorProfile: !!creatorData.creator,
                    hasApplication: !!creatorData.application,
                    status: creatorData.creator?.status || creatorData.application?.status
                  });
                }
              }
            } catch (creatorError) {
              console.error('Error fetching creator status:', creatorError);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();

    // Fetch Cloudinary config for profile picture uploads
    const fetchCloudinaryConfig = async () => {
      try {
        const response = await fetch('/api/v1/cloudinary-config', { credentials: 'include' });
        if (response.ok) {
          const data = await response.json();
          setCloudinaryConfig(data);
        }
      } catch (error) {
        console.error('Error fetching Cloudinary config:', error);
      }
    };
    fetchCloudinaryConfig();
  }, []);

  const formatDate = (dateString: string | Date) => {
    if (!dateString) return 'N/A';
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Convert MongoDB ObjectId to date
  const getDateFromObjectId = (objectId: string) => {
    if (!objectId || typeof objectId !== 'string' || objectId.length !== 24) return null;
    try {
      // MongoDB ObjectId contains timestamp in first 4 bytes (8 hex characters)
      // The timestamp is in SECONDS since Unix epoch, so multiply by 1000 to get milliseconds
      const timestampSeconds = parseInt(objectId.substring(0, 8), 16);
      if (isNaN(timestampSeconds)) return null;
      const timestamp = timestampSeconds * 1000;
      const date = new Date(timestamp);
      // Validate the date
      if (isNaN(date.getTime())) return null;
      return date;
    } catch (e) {
      console.error('Error converting ObjectId to date:', e);
      return null;
    }
  };

  const maskEmail = (email: string) => {
    if (!email) return 'N/A';
    const [localPart, domain] = email.split('@');
    if (!domain) return '***@***';
    const maskedLocal = localPart.length > 2 
      ? localPart.substring(0, 1) + '***' + localPart.substring(localPart.length - 1)
      : '***';
    const maskedDomain = domain.length > 2
      ? domain.substring(0, 1) + '***' + domain.substring(domain.length - 1)
      : '***';
    return `${maskedLocal}@${maskedDomain}`;
  };

  useEffect(() => {
    if (emailResendCooldown <= 0) return;
    const t = setTimeout(() => setEmailResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [emailResendCooldown]);

  useEffect(() => {
    if (pwdResendCooldown <= 0) return;
    const t = setTimeout(() => setPwdResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [pwdResendCooldown]);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const updateUsername = async () => {
    if (!user || !usernameValue.trim()) {
      showMessage('error', 'Username cannot be empty');
      return;
    }
    if (usernameValue.length > 20) {
      showMessage('error', 'Username must be 20 characters or less');
      return;
    }

    setSaving('username');
    try {
      // Use URLSearchParams to match the format used by communities page (application/x-www-form-urlencoded)
      const params = new URLSearchParams();
      params.append('action', 'updateUsername');
      params.append('userID', user.id);
      params.append('accountEmail', user.email || '');
      params.append('accountUsername', usernameValue.trim());
      params.append('accountCallSign', user.callSign || '');
      params.append('page', '/profile');
      params.append('discordToken', '');

      const response = await fetch('/manageAccount', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
        credentials: 'include'
      });

      if (response.ok) {
        setUser({ ...user, username: usernameValue.trim() });
        setEditingUsername(false);
        showMessage('success', 'Username updated successfully');
      } else {
        showMessage('error', 'Failed to update username');
      }
    } catch (error) {
      console.error('Error updating username:', error);
      showMessage('error', 'An error occurred while updating username');
    } finally {
      setSaving(null);
    }
  };

  const updateCallSign = async () => {
    if (!user) return;
    if (callSignValue.length > 10) {
      showMessage('error', 'Call sign must be 10 characters or less');
      return;
    }

    setSaving('callsign');
    try {
      // Use URLSearchParams to match the format used by communities page (application/x-www-form-urlencoded)
      const params = new URLSearchParams();
      params.append('action', 'updateCallSign');
      params.append('userID', user.id);
      params.append('accountEmail', user.email || '');
      params.append('accountUsername', user.username || '');
      params.append('accountCallSign', callSignValue.trim());
      params.append('page', '/profile');
      params.append('discordToken', '');

      const response = await fetch('/manageAccount', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
        credentials: 'include'
      });

      if (response.ok) {
        setUser({ ...user, callSign: callSignValue.trim() });
        setEditingCallSign(false);
        showMessage('success', 'Call sign updated successfully');
      } else {
        showMessage('error', 'Failed to update call sign');
      }
    } catch (error) {
      console.error('Error updating call sign:', error);
      showMessage('error', 'An error occurred while updating call sign');
    } finally {
      setSaving(null);
    }
  };

  const disconnectDiscord = async () => {
    if (!user) return;
    if (!window.confirm('Are you sure you want to disconnect Discord?')) return;

    setSaving('discord');
    try {
      // Use URLSearchParams to match the format used by communities page (application/x-www-form-urlencoded)
      const params = new URLSearchParams();
      params.append('action', 'disconnectDiscord');
      params.append('userID', user.id);
      params.append('page', '/profile');

      const response = await fetch('/manageAccount', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
        credentials: 'include'
      });

      if (response.ok) {
        setUser({ ...user, discordConnected: false });
        showMessage('success', 'Discord disconnected successfully');
      } else {
        showMessage('error', 'Failed to disconnect Discord');
      }
    } catch (error) {
      console.error('Error disconnecting Discord:', error);
      showMessage('error', 'An error occurred while disconnecting Discord');
    } finally {
      setSaving(null);
    }
  };

  const resetEmailModal = () => {
    setShowChangeEmailModal(false);
    setEmailModalStep('request');
    setNewEmail('');
    setCurrentPassword('');
    setPasswordVisible(false);
    setEmailVerificationCode('');
    setEmailModalError(null);
    setEmailResendCooldown(0);
    setEmailResendNotice(null);
  };

  const handleResendEmailCode = async () => {
    if (!user || emailResendCooldown > 0 || saving === 'email') return;
    setEmailModalError(null);
    setEmailResendNotice(null);
    setSaving('email');
    try {
      const res = await fetch(`/api/v2/user/${user.id}/email/request-change`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newEmail: newEmail.trim(), currentPassword }),
        credentials: 'include',
      });
      if (res.ok) {
        setEmailVerificationCode('');
        setEmailResendCooldown(60);
        setEmailResendNotice(`A new code was sent to ${user.email}`);
        setTimeout(() => setEmailResendNotice(null), 5000);
        setTimeout(() => emailCodeInputRef.current?.focus(), 0);
      } else {
        const data = await res.json().catch(() => ({}));
        if (res.status === 429) {
          setEmailResendCooldown(60);
        }
        setEmailModalError(data.error || 'Failed to resend code. Please try again.');
      }
    } catch (err) {
      console.error('Error resending email change code:', err);
      setEmailModalError('An error occurred. Please try again.');
    } finally {
      setSaving(null);
    }
  };

  const requestEmailChangeCode = async () => {
    setEmailModalError(null);
    if (!user || !newEmail.trim() || !currentPassword.trim()) {
      setEmailModalError('Please fill in all fields');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail.trim())) {
      setEmailModalError('Please enter a valid email address');
      return;
    }
    if (newEmail.trim().toLowerCase() === user.email?.toLowerCase()) {
      setEmailModalError('New email must be different from your current email');
      return;
    }

    setSaving('email');
    try {
      const res = await fetch(`/api/v2/user/${user.id}/email/request-change`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newEmail: newEmail.trim(), currentPassword }),
        credentials: 'include',
      });
      if (res.ok) {
        setEmailModalStep('confirm');
      } else {
        const data = await res.json().catch(() => ({}));
        setEmailModalError(data.error || 'Failed to send verification code. Please try again.');
      }
    } catch (err) {
      console.error('Error requesting email change:', err);
      setEmailModalError('An error occurred. Please try again.');
    } finally {
      setSaving(null);
    }
  };

  const confirmEmailChange = async () => {
    setEmailModalError(null);
    if (!user || !emailVerificationCode.trim()) {
      setEmailModalError('Enter the code we sent to your current email');
      return;
    }
    setSaving('email');
    try {
      const res = await fetch(`/api/v2/user/${user.id}/email`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: emailVerificationCode.trim() }),
        credentials: 'include',
      });
      if (res.ok) {
        const userResp = await fetch('/api/user/current', { credentials: 'include' });
        if (userResp.ok) {
          const data = await userResp.json();
          if (data.user) setUser(data.user);
        }
        resetEmailModal();
        showMessage('success', 'Email address updated successfully');
      } else {
        const data = await res.json().catch(() => ({}));
        setEmailModalError(data.error || 'Failed to verify code. Please try again.');
      }
    } catch (err) {
      console.error('Error confirming email change:', err);
      setEmailModalError('An error occurred. Please try again.');
    } finally {
      setSaving(null);
    }
  };

  const resetPasswordModal = () => {
    setShowChangePasswordModal(false);
    setPasswordModalStep('request');
    setPwdCurrentPassword('');
    setPwdCurrentPasswordVisible(false);
    setPwdNewPassword('');
    setPwdNewPasswordVisible(false);
    setPwdConfirmNewPassword('');
    setPwdVerificationCode('');
    setPasswordModalError(null);
    setPwdResendCooldown(0);
    setPwdResendNotice(null);
  };

  const handleResendPasswordCode = async () => {
    if (!user || pwdResendCooldown > 0 || saving === 'password') return;
    setPasswordModalError(null);
    setPwdResendNotice(null);
    setSaving('password');
    try {
      const res = await fetch(`/api/v2/user/${user.id}/password/request-change`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: pwdCurrentPassword }),
        credentials: 'include',
      });
      if (res.ok) {
        setPwdVerificationCode('');
        setPwdResendCooldown(60);
        setPwdResendNotice(`A new code was sent to ${user.email}`);
        setTimeout(() => setPwdResendNotice(null), 5000);
        setTimeout(() => pwdCodeInputRef.current?.focus(), 0);
      } else {
        const data = await res.json().catch(() => ({}));
        if (res.status === 429) {
          setPwdResendCooldown(60);
        }
        setPasswordModalError(data.error || 'Failed to resend code. Please try again.');
      }
    } catch (err) {
      console.error('Error resending password change code:', err);
      setPasswordModalError('An error occurred. Please try again.');
    } finally {
      setSaving(null);
    }
  };

  const requestPasswordChangeCode = async () => {
    setPasswordModalError(null);
    if (!user || !pwdCurrentPassword.trim()) {
      setPasswordModalError('Enter your current password');
      return;
    }
    setSaving('password');
    try {
      const res = await fetch(`/api/v2/user/${user.id}/password/request-change`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: pwdCurrentPassword }),
        credentials: 'include',
      });
      if (res.ok) {
        setPasswordModalStep('confirm');
      } else {
        const data = await res.json().catch(() => ({}));
        setPasswordModalError(data.error || 'Failed to send verification code. Please try again.');
      }
    } catch (err) {
      console.error('Error requesting password change:', err);
      setPasswordModalError('An error occurred. Please try again.');
    } finally {
      setSaving(null);
    }
  };

  const confirmPasswordChange = async () => {
    setPasswordModalError(null);
    if (!user || !pwdVerificationCode.trim() || !pwdNewPassword) {
      setPasswordModalError('Complete all fields to continue');
      return;
    }
    if (pwdNewPassword.length < 6) {
      setPasswordModalError('New password must be at least 6 characters');
      return;
    }
    if (pwdNewPassword !== pwdConfirmNewPassword) {
      setPasswordModalError('Passwords do not match');
      return;
    }
    setSaving('password');
    try {
      const res = await fetch(`/api/v2/user/${user.id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: pwdVerificationCode.trim(), newPassword: pwdNewPassword }),
        credentials: 'include',
      });
      if (res.ok) {
        resetPasswordModal();
        showMessage('success', 'Password updated successfully');
      } else {
        const data = await res.json().catch(() => ({}));
        setPasswordModalError(data.error || 'Failed to update password. Please try again.');
      }
    } catch (err) {
      console.error('Error confirming password change:', err);
      setPasswordModalError('An error occurred. Please try again.');
    } finally {
      setSaving(null);
    }
  };

  const deactivateAccount = async () => {
    if (!user) return;

    setSaving('deactivate');
    setDeactivating('processing');
    setShowDeactivateModal(false);
    try {
      const response = await fetch(`/api/v1/user/${user.id}/deactivate`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      });

      if (response.ok) {
        setDeactivating('success');
        setTimeout(() => {
          window.location.href = '/logout';
        }, 2000);
      } else {
        const data = await response.json().catch(() => ({}));
        setDeactivating(null);
        setSaving(null);
        showMessage('error', data.message || 'There was an error deactivating your account. Please try again later.');
      }
    } catch (error) {
      console.error('Error deactivating account:', error);
      setDeactivating(null);
      setSaving(null);
      showMessage('error', 'An error occurred while deactivating your account');
    }
  };

  const uploadProfilePicture = async (file: File) => {
    if (!user || !cloudinaryConfig) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showMessage('error', 'Image must be less than 5MB');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showMessage('error', 'Please select an image file');
      return;
    }

    setUploadingPicture(true);
    try {
      // R2 when the API says so; otherwise the Cloudinary upload below, unchanged.
      let imageUrl: string = (await tryR2Upload(file, 'profile-pictures')) ?? '';
      if (!imageUrl) {
        // Step 1: Get signature from server
        const signatureResponse = await fetch('/api/v1/generate-signature', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
          credentials: 'include'
        });

        if (!signatureResponse.ok) {
          throw new Error('Failed to get upload signature');
        }

        const { timestamp, signature } = await signatureResponse.json();

        // Step 2: Upload to Cloudinary
        const formData = new FormData();
        formData.append('file', file);
        formData.append('api_key', cloudinaryConfig.apiKey);
        formData.append('timestamp', timestamp);
        formData.append('signature', signature);
        formData.append('upload_preset', cloudinaryConfig.uploadPreset);

        const cloudinaryResponse = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`,
          { method: 'POST', body: formData }
        );

        const result = await cloudinaryResponse.json();

        if (result.error) {
          throw new Error(result.error.message || 'Upload failed');
        }

        imageUrl = result.secure_url;
      }

      // Step 3: Save to user profile
      const params = new URLSearchParams();
      params.append('action', 'updateProfilePicture');
      params.append('userID', user.id);
      params.append('profilePicture', imageUrl);

      const saveResponse = await fetch('/manageAccount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
        credentials: 'include'
      });

      if (saveResponse.ok) {
        setUser({ ...user, profilePicture: imageUrl });
        showMessage('success', 'Profile picture updated successfully');
      } else {
        showMessage('error', 'Failed to save profile picture');
      }
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      showMessage('error', 'Failed to upload profile picture. Please try again.');
    } finally {
      setUploadingPicture(false);
    }
  };

  const deleteProfilePicture = async () => {
    if (!user) return;
    setUploadingPicture(true);
    try {
      const params = new URLSearchParams();
      params.append('action', 'updateProfilePicture');
      params.append('userID', user.id);
      params.append('profilePicture', '');

      const saveResponse = await fetch('/manageAccount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
        credentials: 'include'
      });

      if (saveResponse.ok) {
        setUser({ ...user, profilePicture: '' });
        showMessage('success', 'Profile picture removed');
      } else {
        showMessage('error', 'Failed to remove profile picture');
      }
    } catch (error) {
      console.error('Error removing profile picture:', error);
      showMessage('error', 'Failed to remove profile picture');
    } finally {
      setUploadingPicture(false);
    }
  };

  const getSubscriptionBadge = () => {
    const subscription = user?.subscription;
    const isActive = subscription?.active === true;
    const plan = subscription?.plan?.toLowerCase() || 'free';

    if (!isActive) {
      return { label: 'Free', color: '#718096', bgColor: 'rgba(113, 128, 150, 0.2)', borderColor: 'rgba(113, 128, 150, 0.4)', icon: 'user' };
    }

    switch (plan) {
      case 'premium_plus':
        return { label: 'Premium+', color: '#fbbf24', bgColor: 'rgba(251, 191, 36, 0.2)', borderColor: 'rgba(251, 191, 36, 0.4)', icon: 'star' };
      case 'premium':
        return { label: 'Premium', color: '#667eea', bgColor: 'rgba(102, 126, 234, 0.2)', borderColor: 'rgba(102, 126, 234, 0.4)', icon: 'star' };
      case 'basic':
        return { label: 'Basic', color: '#48bb78', bgColor: 'rgba(72, 187, 120, 0.2)', borderColor: 'rgba(72, 187, 120, 0.4)', icon: 'check' };
      default:
        return { label: 'Free', color: '#718096', bgColor: 'rgba(113, 128, 150, 0.2)', borderColor: 'rgba(113, 128, 150, 0.4)', icon: 'user' };
    }
  };

  // Upgrade button with border animation
  const UpgradeButton = () => {
    const [isAnimating, setIsAnimating] = useState(true);

    useEffect(() => {
      // Initial animation plays for 1.5s then stops
      const initialTimeout = setTimeout(() => setIsAnimating(false), 1500);

      // Set up interval to play animation every 25 seconds
      const interval = setInterval(() => {
        setIsAnimating(true);
        setTimeout(() => setIsAnimating(false), 1500);
      }, 25000);

      return () => {
        clearTimeout(initialTimeout);
        clearInterval(interval);
      };
    }, []);

    return (
      <div
        className={`upgrade-btn-wrapper ${isAnimating ? 'animating' : ''}`}
        onMouseEnter={() => setIsAnimating(true)}
      >
        <Link
          href="/pricing"
          style={{
            display: 'block',
            padding: '0.5rem 1rem',
            borderRadius: '0.3rem',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: '#fff',
            fontSize: '0.875rem',
            fontWeight: '600',
            textDecoration: 'none',
            textAlign: 'center',
            whiteSpace: 'nowrap'
          }}
        >
          Upgrade
        </Link>
      </div>
    );
  };

  if (loading) {
    return (
      <main style={{ 
        minHeight: '100vh', 
        backgroundColor: '#0a0a0f',
        position: 'relative',
        width: '100%',
        maxWidth: '100vw',
        overflowX: 'hidden'
      }}>
        {/* Background Image */}
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundImage: 'url(/static/static/images/landing-bg.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          zIndex: 0
        }} />
        
        {/* Dark Overlay */}
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(10, 10, 15, 0.85) 0%, rgba(26, 26, 46, 0.8) 50%, rgba(22, 33, 62, 0.85) 100%)',
          zIndex: 1
        }} />
        
        <div style={{ position: 'relative', zIndex: 2 }}>
          <Navbar />
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            minHeight: 'calc(100vh - 200px)',
            color: 'rgba(255, 255, 255, 0.8)'
          }}>
            Loading...
          </div>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main style={{ 
        minHeight: '100vh', 
        backgroundColor: '#0a0a0f',
        position: 'relative',
        width: '100%',
        maxWidth: '100vw',
        overflowX: 'hidden'
      }}>
        {/* Background Image */}
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundImage: 'url(/static/static/images/landing-bg.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
          zIndex: 0
        }} />
        
        {/* Dark Overlay */}
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(10, 10, 15, 0.85) 0%, rgba(26, 26, 46, 0.8) 50%, rgba(22, 33, 62, 0.85) 100%)',
          zIndex: 1
        }} />
        
        <div style={{ position: 'relative', zIndex: 2 }}>
          <Navbar />
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            minHeight: 'calc(100vh - 200px)',
            color: 'rgba(255, 255, 255, 0.8)'
          }}>
            Please log in to view your profile.
          </div>
        </div>
      </main>
    );
  }

  // Calculate player since date (using ObjectId timestamp or createdAt)
  // The user.id should already be a string from the API, but handle edge cases
  const userIdString = typeof user.id === 'string' ? user.id : (user.id?.toString ? user.id.toString() : String(user.id || ''));
  const objectIdDate = getDateFromObjectId(userIdString);
  const playerSince = objectIdDate || (user.createdAt ? new Date(user.createdAt) : new Date());

  return (
    <main style={{ 
      minHeight: '100vh', 
      backgroundColor: '#0a0a0f',
      position: 'relative',
      width: '100%',
      maxWidth: '100vw',
      overflowX: 'hidden'
    }}>
      {/* Background Image */}
      <div style={{
        position: 'fixed',
        inset: 0,
        backgroundImage: 'url(/static/static/images/landing-bg.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        zIndex: 0
      }} />
      
      {/* Dark Overlay */}
      <div style={{
        position: 'fixed',
        inset: 0,
        background: 'linear-gradient(180deg, rgba(10, 10, 15, 0.85) 0%, rgba(26, 26, 46, 0.8) 50%, rgba(22, 33, 62, 0.85) 100%)',
        zIndex: 1
      }} />
      
      <div style={{ position: 'relative', zIndex: 2 }}>
        <Navbar />
      
      {/* Message Banner */}
      {message && (
        <div style={{
          position: 'fixed',
          top: '100px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10000,
          padding: '1rem 2rem',
          borderRadius: '0.5rem',
          backgroundColor: message.type === 'success' ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)',
          color: '#ffffff',
          fontSize: '0.875rem',
          fontWeight: '600',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
        }}>
          {message.text}
        </div>
      )}
      
      {/* Account Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2) 0%, rgba(99, 102, 241, 0.15) 100%)',
        borderBottom: '1px solid rgba(139, 92, 246, 0.3)',
        padding: '3rem clamp(1rem, 4vw, 2rem)',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.1) 0%, transparent 70%)',
          zIndex: 0
        }} />

        {/* Back Button */}
        <button
          onClick={() => window.history.back()}
          style={{
            position: 'absolute',
            top: '1rem',
            left: 'clamp(1rem, 4vw, 2rem)',
            zIndex: 2,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'rgba(255, 255, 255, 0.1)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '8px',
            padding: '0.5rem 1rem',
            color: 'rgba(255, 255, 255, 0.7)',
            cursor: 'pointer',
            fontSize: '0.875rem',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
            e.currentTarget.style.color = '#ffffff';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
            e.currentTarget.style.color = 'rgba(255, 255, 255, 0.7)';
          }}
        >
          <ArrowLeftIcon style={{ width: '16px', height: '16px' }} />
          Back
        </button>

        {/* Profile Picture */}
        <div style={{ position: 'relative', zIndex: 1, marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: '120px', height: '120px' }}>
          <div
            onClick={() => {
              if (!uploadingPicture) {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/*';
                input.onchange = (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) uploadProfilePicture(file);
                };
                input.click();
              }
            }}
            style={{
              width: '120px',
              height: '120px',
              borderRadius: '50%',
              background: user.profilePicture
                ? `url(${user.profilePicture}) center/cover no-repeat`
                : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '3px solid rgba(139, 92, 246, 0.5)',
              cursor: uploadingPicture ? 'wait' : 'pointer',
              position: 'relative',
              transition: 'border-color 0.2s, box-shadow 0.2s',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.3)'
            }}
            onMouseEnter={(e) => {
              if (!uploadingPicture) {
                e.currentTarget.style.borderColor = 'rgba(251, 191, 36, 0.8)';
                e.currentTarget.style.boxShadow = '0 4px 20px rgba(139, 92, 246, 0.4)';
                const overlay = e.currentTarget.querySelector('[data-overlay]') as HTMLElement;
                if (overlay) overlay.style.opacity = '1';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.5)';
              e.currentTarget.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.3)';
              const overlay = e.currentTarget.querySelector('[data-overlay]') as HTMLElement;
              if (overlay) overlay.style.opacity = '0';
            }}
          >
            {!user.profilePicture && !uploadingPicture && (
              <UserIcon style={{ width: '48px', height: '48px', color: '#ffffff' }} />
            )}
            {uploadingPicture && (
              <ArrowPathIcon style={{ width: '32px', height: '32px', color: '#ffffff', animation: 'spin 1s linear infinite' }} />
            )}
            {/* Hover overlay */}
            <div
              data-overlay
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                backgroundColor: 'rgba(0, 0, 0, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 0,
                transition: 'opacity 0.2s',
                pointerEvents: 'none'
              }}
            >
              <CameraIcon style={{ width: '28px', height: '28px', color: '#ffffff' }} />
            </div>
          </div>
          {/* Delete photo button */}
          {user.profilePicture && !uploadingPicture && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                deleteProfilePicture();
              }}
              title="Remove photo"
              style={{
                position: 'absolute',
                bottom: '2px',
                right: '-4px',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: 'rgba(239, 68, 68, 0.9)',
                border: '2px solid rgba(15, 15, 20, 0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'background-color 0.2s, transform 0.2s',
                zIndex: 2
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 1)';
                e.currentTarget.style.transform = 'scale(1.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.9)';
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              <TrashIcon style={{ width: '14px', height: '14px', color: '#ffffff' }} />
            </button>
          )}
          </div>
          <p style={{
            color: 'rgba(255, 255, 255, 0.5)',
            fontSize: '0.75rem',
            marginTop: '0.5rem',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            Click to change photo
          </p>
        </div>

        <h1 style={{
          fontSize: 'clamp(2.5rem, 8vw, 4rem)',
          fontWeight: '700',
          background: 'linear-gradient(135deg, #fbbf24 0%, #ffffff 50%, #fbbf24 100%)',
          backgroundSize: '200% 100%',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          position: 'relative',
          zIndex: 1,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
          letterSpacing: '0.05em',
          textTransform: 'uppercase'
        }}>
          Account
        </h1>
      </div>

      {/* Main Content */}
      <div style={{
        maxWidth: 'min(100%, 80rem)',
        margin: '0 auto',
        padding: '2rem clamp(1rem, 4vw, 2rem)',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        {/* Account Overview Card */}
        <div style={{
          backgroundColor: 'rgba(15, 15, 20, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '1rem',
          padding: '2rem',
          marginBottom: '2rem',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: '700',
            color: '#ffffff',
            marginBottom: '1.5rem',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            Account Overview
          </h2>
          
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1.5rem'
          }}>
            {/* Username */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              padding: '1rem',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '0.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: 'rgba(251, 191, 36, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <UserIcon style={{ width: '20px', height: '20px', color: '#fbbf24' }} />
              </div>
                <div style={{ flex: '1 1 auto', minWidth: '200px', maxWidth: '100%' }}>
                  <div style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    marginBottom: '0.25rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Username
                  </div>
                <div style={{
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: '#ffffff',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  wordBreak: 'break-word'
                }}>
                  {user.username || 'N/A'}
                </div>
              </div>
            </div>

            {/* Player Since */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              padding: '1rem',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '0.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: 'rgba(251, 191, 36, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <CalendarIcon style={{ width: '20px', height: '20px', color: '#fbbf24' }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: '0.875rem',
                  color: 'rgba(255, 255, 255, 0.6)',
                  marginBottom: '0.25rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  Player Since
                </div>
                <div style={{
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: '#ffffff',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  {formatDate(playerSince)}
                </div>
              </div>
            </div>

            {/* Call Sign */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
              padding: '1rem',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              borderRadius: '0.5rem',
              border: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: 'rgba(251, 191, 36, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <IdentificationIcon style={{ width: '20px', height: '20px', color: '#fbbf24' }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: '0.875rem',
                  color: 'rgba(255, 255, 255, 0.6)',
                  marginBottom: '0.25rem',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  Call Sign
                </div>
                <div style={{
                  fontSize: '1.125rem',
                  fontWeight: '600',
                  color: '#ffffff',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  {user.callSign || 'Not set'}
                </div>
              </div>
            </div>

            {/* Subscription Tier */}
            {(() => {
              const badge = getSubscriptionBadge();
              const isActive = user?.subscription?.active === true;
              return (
                <>
                  <style>{`
                    @keyframes borderRotate {
                      0% { --angle: 0deg; }
                      100% { --angle: 360deg; }
                    }
                    @property --angle {
                      syntax: '<angle>';
                      initial-value: 0deg;
                      inherits: false;
                    }
                    .upgrade-btn-wrapper {
                      position: relative;
                      border-radius: 0.375rem;
                      padding: 2px;
                      background: rgba(102, 126, 234, 0.3);
                    }
                    .upgrade-btn-wrapper.animating {
                      background: conic-gradient(from var(--angle), #667eea, #764ba2, #667eea, transparent, transparent, #667eea);
                      animation: borderRotate 1.5s linear;
                    }
                    .upgrade-btn-wrapper:hover {
                      background: conic-gradient(from var(--angle), #667eea, #764ba2, #667eea, transparent, transparent, #667eea);
                      animation: borderRotate 1.5s linear infinite;
                    }
                  `}</style>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    padding: '1rem',
                    backgroundColor: badge.bgColor,
                    borderRadius: '0.5rem',
                    border: `1px solid ${badge.borderColor}`
                  }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: badge.bgColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      border: `1px solid ${badge.borderColor}`
                    }}>
                      {badge.icon === 'star' && (
                        <StarIconSolid style={{ width: '20px', height: '20px', color: badge.color }} />
                      )}
                      {badge.icon === 'check' && (
                        <CheckCircleIconSolid style={{ width: '20px', height: '20px', color: badge.color }} />
                      )}
                      {badge.icon === 'user' && (
                        <UserIcon style={{ width: '20px', height: '20px', color: badge.color }} />
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{
                        fontSize: '0.875rem',
                        color: 'rgba(255, 255, 255, 0.6)',
                        marginBottom: '0.25rem',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}>
                        Subscription
                      </div>
                      <div style={{
                        fontSize: '1.125rem',
                        fontWeight: '600',
                        color: badge.color,
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}>
                        {badge.label}
                      </div>
                    </div>
                    {isActive ? (
                      <Link
                        href="/manage-subscription"
                        style={{
                          padding: '0.5rem 1rem',
                          borderRadius: '0.375rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          color: 'rgba(255, 255, 255, 0.8)',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          textDecoration: 'none',
                          transition: 'background-color 0.2s'
                        }}
                      >
                        Manage
                      </Link>
                    ) : (
                      <UpgradeButton />
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>

        {/* Account Settings Card */}
        <div style={{
          backgroundColor: 'rgba(15, 15, 20, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '1rem',
          padding: '2rem',
          marginBottom: '2rem',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: '700',
            color: '#ffffff',
            marginBottom: '1.5rem',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
          }}>
            Account Settings
          </h2>
          
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 0
          }}>
            {/* Username Update */}
            <div style={{
              paddingBottom: '2rem',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              marginBottom: '2rem'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(251, 191, 36, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <UserIcon style={{ width: '20px', height: '20px', color: '#fbbf24' }} />
                </div>
                <div style={{ flex: '1 1 auto', minWidth: '200px' }}>
                  <div style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    marginBottom: '0.25rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Username
                  </div>
                  {editingUsername ? (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={usernameValue}
                        onChange={(e) => setUsernameValue(e.target.value)}
                        maxLength={20}
                        style={{
                          flex: 1,
                          minWidth: '200px',
                          maxWidth: '300px',
                          padding: '0.5rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '0.5rem',
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                        autoFocus
                      />
                      <button
                        onClick={updateUsername}
                        disabled={saving === 'username'}
                        style={{
                          padding: '0.5rem 1rem',
                          backgroundColor: 'rgba(59, 130, 246, 0.6)',
                          border: '1px solid rgba(59, 130, 246, 0.8)',
                          borderRadius: '0.5rem',
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          fontWeight: '600',
                          cursor: saving === 'username' ? 'not-allowed' : 'pointer',
                          opacity: saving === 'username' ? 0.6 : 1,
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                      >
                        {saving === 'username' ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        onClick={() => {
                          setEditingUsername(false);
                          setUsernameValue(user.username || '');
                        }}
                        disabled={saving === 'username'}
                        style={{
                          padding: '0.5rem 1rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '0.5rem',
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          fontWeight: '600',
                          cursor: saving === 'username' ? 'not-allowed' : 'pointer',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div style={{
                      fontSize: '1.125rem',
                      fontWeight: '600',
                      color: '#ffffff',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      wordBreak: 'break-word'
                    }}>
                      {user.username || 'N/A'}
                    </div>
                  )}
                </div>
                {!editingUsername && (
                  <button
                    onClick={() => setEditingUsername(true)}
                    style={{
                      padding: '0.75rem 1.5rem',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '0.5rem',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      flexShrink: 0,
                      flexBasis: '160px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                    }}
                  >
                    Update Username
                  </button>
                )}
              </div>
            </div>

            {/* Call Sign Update */}
            <div style={{
              paddingBottom: '2rem',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              marginBottom: '2rem'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(251, 191, 36, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <IdentificationIcon style={{ width: '20px', height: '20px', color: '#fbbf24' }} />
                </div>
                <div style={{ flex: '1 1 auto', minWidth: '200px', maxWidth: '100%' }}>
                  <div style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    marginBottom: '0.25rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Call Sign
                  </div>
                  {editingCallSign ? (
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={callSignValue}
                        onChange={(e) => setCallSignValue(e.target.value)}
                        maxLength={10}
                        style={{
                          flex: 1,
                          minWidth: '200px',
                          maxWidth: '300px',
                          padding: '0.5rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '0.5rem',
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                        autoFocus
                      />
                      <button
                        onClick={updateCallSign}
                        disabled={saving === 'callsign'}
                        style={{
                          padding: '0.5rem 1rem',
                          backgroundColor: 'rgba(59, 130, 246, 0.6)',
                          border: '1px solid rgba(59, 130, 246, 0.8)',
                          borderRadius: '0.5rem',
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          fontWeight: '600',
                          cursor: saving === 'callsign' ? 'not-allowed' : 'pointer',
                          opacity: saving === 'callsign' ? 0.6 : 1,
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                      >
                        {saving === 'callsign' ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        onClick={() => {
                          setEditingCallSign(false);
                          setCallSignValue(user.callSign || '');
                        }}
                        disabled={saving === 'callsign'}
                        style={{
                          padding: '0.5rem 1rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '0.5rem',
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          fontWeight: '600',
                          cursor: saving === 'callsign' ? 'not-allowed' : 'pointer',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div style={{
                      fontSize: '1.125rem',
                      fontWeight: '600',
                      color: '#ffffff',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      wordBreak: 'break-word'
                    }}>
                      {user.callSign || 'Not set'}
                    </div>
                  )}
                </div>
                {!editingCallSign && (
                  <button
                    onClick={() => setEditingCallSign(true)}
                    style={{
                      padding: '0.75rem 1.5rem',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      borderRadius: '0.5rem',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      flexShrink: 0,
                      flexBasis: '160px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                    }}
                  >
                    Update Call Sign
                  </button>
                )}
              </div>
            </div>

            {/* Email Address */}
            <div style={{
              paddingBottom: '2rem',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              marginBottom: '2rem'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(251, 191, 36, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <EnvelopeIcon style={{ width: '20px', height: '20px', color: '#fbbf24' }} />
                </div>
                <div style={{ flex: '1 1 auto', minWidth: '200px', maxWidth: '100%' }}>
                  <div style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    marginBottom: '0.25rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Email Address
                  </div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap'
                  }}>
                    <div style={{
                      fontSize: '1.125rem',
                      fontWeight: '600',
                      color: '#ffffff',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      wordBreak: 'break-word'
                    }}>
                      {emailVisible ? (user.email || 'N/A') : maskEmail(user.email || '')}
                    </div>
                    <button
                      onClick={() => setEmailVisible(!emailVisible)}
                      style={{
                        padding: '0.25rem',
                        backgroundColor: 'transparent',
                        border: 'none',
                        color: emailVisible ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.4)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'color 0.2s',
                        flexShrink: 0
                      }}
                      title={emailVisible ? 'Hide email' : 'Show email'}
                    >
                      {emailVisible ? (
                        <EyeSlashIcon style={{ width: '20px', height: '20px' }} />
                      ) : (
                        <EyeIcon style={{ width: '20px', height: '20px' }} />
                      )}
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setEmailModalStep('request');
                    setNewEmail('');
                    setCurrentPassword('');
                    setPasswordVisible(false);
                    setEmailVerificationCode('');
                    setEmailModalError(null);
                    setShowChangeEmailModal(true);
                  }}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '0.5rem',
                    color: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    flexShrink: 0,
                    flexBasis: '160px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                  }}
                >
                  Change Email
                </button>
              </div>
            </div>

            {/* Password */}
            <div style={{
              paddingBottom: '2rem',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              marginBottom: '2rem'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(251, 191, 36, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <LockClosedIcon style={{ width: '20px', height: '20px', color: '#fbbf24' }} />
                </div>
                <div style={{ flex: '1 1 auto', minWidth: '200px', maxWidth: '100%' }}>
                  <div style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    marginBottom: '0.25rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Password
                  </div>
                  <div style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255, 255, 255, 0.4)',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Change your account password
                  </div>
                </div>
                <button
                  onClick={() => {
                    setPasswordModalStep('request');
                    setPwdCurrentPassword('');
                    setPwdCurrentPasswordVisible(false);
                    setPwdNewPassword('');
                    setPwdNewPasswordVisible(false);
                    setPwdConfirmNewPassword('');
                    setPwdVerificationCode('');
                    setPasswordModalError(null);
                    setShowChangePasswordModal(true);
                  }}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '0.5rem',
                    color: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    flexShrink: 0,
                    flexBasis: '160px'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
                  }}
                >
                  Change Password
                </button>
              </div>
            </div>

            {/* Discord Connection */}
            <div style={{
              paddingBottom: '2rem',
              marginBottom: '2rem'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
                flexWrap: 'wrap'
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(251, 191, 36, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" style={{ color: '#fbbf24' }}>
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                  </svg>
                </div>
                <div style={{ flex: '1 1 auto', minWidth: '200px', maxWidth: '100%' }}>
                  <div style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    marginBottom: '0.25rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Discord
                  </div>
                  <div style={{
                    fontSize: '1.125rem',
                    fontWeight: '600',
                    color: user.discordConnected ? '#22c55e' : 'rgba(255, 255, 255, 0.6)',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {user.discordConnected ? 'Connected' : 'Not Connected'}
                  </div>
                </div>
                {user.discordConnected ? (
                  <button
                    onClick={disconnectDiscord}
                    disabled={saving === 'discord'}
                    style={{
                      padding: '0.75rem 1.5rem',
                      backgroundColor: 'rgba(239, 68, 68, 0.2)',
                      border: '1px solid rgba(239, 68, 68, 0.4)',
                      borderRadius: '0.5rem',
                      color: '#ef4444',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      cursor: saving === 'discord' ? 'not-allowed' : 'pointer',
                      opacity: saving === 'discord' ? 0.6 : 1,
                      transition: 'all 0.2s',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      flexShrink: 0,
                      flexBasis: '160px'
                    }}
                    onMouseEnter={(e) => {
                      if (saving !== 'discord') {
                        e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.3)';
                        e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (saving !== 'discord') {
                        e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)';
                        e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.4)';
                      }
                    }}
                  >
                    {saving === 'discord' ? 'Disconnecting...' : 'Disconnect Discord'}
                  </button>
                ) : (
                  <a
                    href={`https://discord.com/api/oauth2/authorize?client_id=1005557484271976569&redirect_uri=${encodeURIComponent(typeof window !== 'undefined' ? window.location.origin + '/auth/discord' : '/auth/discord')}&response_type=code&scope=identify&state=${encodeURIComponent('/profile')}`}
                    style={{
                      display: 'inline-block',
                      padding: '0.75rem 1.5rem',
                      backgroundColor: 'rgba(88, 101, 242, 0.6)',
                      border: '1px solid rgba(88, 101, 242, 0.8)',
                      borderRadius: '0.5rem',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      textDecoration: 'none',
                      textAlign: 'center',
                      transition: 'all 0.2s',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      flexShrink: 0,
                      flexBasis: '160px'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(88, 101, 242, 0.8)';
                      e.currentTarget.style.borderColor = 'rgba(88, 101, 242, 1)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(88, 101, 242, 0.6)';
                      e.currentTarget.style.borderColor = 'rgba(88, 101, 242, 0.8)';
                    }}
                  >
                    Connect Discord
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Content Creator Card - Only show if user is a creator or has applied */}
        {creatorStatus && (creatorStatus.hasCreatorProfile || creatorStatus.hasApplication) && (
          <div style={{
            backgroundColor: 'rgba(15, 15, 20, 0.6)',
            border: '1px solid rgba(251, 191, 36, 0.3)',
            borderRadius: '1rem',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)',
            background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.08) 0%, rgba(15, 15, 20, 0.6) 100%)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(251, 191, 36, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <VideoCameraIcon style={{ width: '24px', height: '24px', color: '#fbbf24' }} />
                </div>
                <div>
                  <h2 style={{
                    fontSize: '1.25rem',
                    fontWeight: '700',
                    color: '#ffffff',
                    marginBottom: '0.25rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Content Creator Program
                  </h2>
                  <p style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    {creatorStatus.hasCreatorProfile
                      ? creatorStatus.status === 'removed'
                        ? 'Your creator profile has been removed'
                        : 'View your creator benefits and profile'
                      : 'View your application status'}
                  </p>
                </div>
              </div>
              <Link
                href="/content-creators/me"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
                  border: 'none',
                  borderRadius: '0.5rem',
                  color: '#000',
                  fontSize: '0.875rem',
                  fontWeight: '700',
                  textDecoration: 'none',
                  transition: 'all 0.2s',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}
              >
                {creatorStatus.hasCreatorProfile ? 'View Creator Status' : 'View Application'}
                <ArrowRightIcon style={{ width: '16px', height: '16px' }} />
              </Link>
            </div>
          </div>
        )}

        {/* Content Creator Interest Card - Show if user is NOT a creator and has NOT applied */}
        {creatorStatus && !creatorStatus.hasCreatorProfile && !creatorStatus.hasApplication && (
          <div style={{
            backgroundColor: 'rgba(15, 15, 20, 0.6)',
            border: '1px solid rgba(59, 130, 246, 0.2)',
            borderRadius: '1rem',
            padding: '2rem',
            marginBottom: '2rem',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem'
              }}>
                <div style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(251, 191, 36, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  <VideoCameraIcon style={{ width: '24px', height: '24px', color: '#fbbf24' }} />
                </div>
                <div>
                  <h2 style={{
                    fontSize: '1.125rem',
                    fontWeight: '700',
                    color: '#ffffff',
                    marginBottom: '0.25rem',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Are you a content creator?
                  </h2>
                  <p style={{
                    fontSize: '0.875rem',
                    color: 'rgba(255, 255, 255, 0.6)',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Join our program and get free benefits for streaming or creating content
                  </p>
                </div>
              </div>
              <Link
                href="/content-creators"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  backgroundColor: 'rgba(251, 191, 36, 0.15)',
                  border: '1px solid rgba(251, 191, 36, 0.3)',
                  borderRadius: '0.5rem',
                  color: '#fbbf24',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  textDecoration: 'none',
                  transition: 'all 0.2s',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}
              >
                Learn More
                <ArrowRightIcon style={{ width: '16px', height: '16px' }} />
              </Link>
            </div>
          </div>
        )}

        {/* Danger Zone Card */}
        <div style={{
          backgroundColor: 'rgba(239, 68, 68, 0.05)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '1rem',
          padding: '2rem',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: '700',
            color: '#ef4444',
            marginBottom: '1rem',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}>
            <TrashIcon style={{ width: '24px', height: '24px' }} />
            Danger Zone
          </h2>
          <p style={{
            color: 'rgba(255, 255, 255, 0.6)',
            marginBottom: '1.5rem',
            fontSize: '0.875rem',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
            lineHeight: '1.6'
          }}>
            This will deactivate your account. You can restore your LPC account if it was accidentally or wrongfully deactivated for up to 30 days after deactivation by contacting us via Discord assistance ticket. Otherwise, after 30 days it will be deleted per our <a href="/terms-and-conditions" style={{ color: '#667eea', textDecoration: 'underline' }}>Terms of Service</a>.
          </p>
          <button
            onClick={() => setShowDeactivateModal(true)}
            disabled={saving === 'deactivate'}
            style={{
              padding: '0.75rem 1.5rem',
              backgroundColor: 'rgba(239, 68, 68, 0.2)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '0.5rem',
              color: '#ef4444',
              fontSize: '0.875rem',
              fontWeight: '600',
              cursor: saving === 'deactivate' ? 'not-allowed' : 'pointer',
              opacity: saving === 'deactivate' ? 0.6 : 1,
              transition: 'all 0.2s',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
            }}
            onMouseEnter={(e) => {
              if (saving !== 'deactivate') {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.3)';
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)';
              }
            }}
            onMouseLeave={(e) => {
              if (saving !== 'deactivate') {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.2)';
                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.4)';
              }
            }}
          >
            Deactivate Account
          </button>
        </div>

        {/* Change Email Modal */}
        {showChangeEmailModal && (
          <div
            onClick={(e) => {
              // Only close if clicking directly on the overlay, not on child elements
              if (e.target === e.currentTarget) {
                setShowChangeEmailModal(false);
                setNewEmail('');
                setCurrentPassword('');
                setPasswordVisible(false);
              }
            }}
            onMouseDown={(e) => {
              // Prevent closing when clicking inside the modal
              if (e.target !== e.currentTarget) {
                e.stopPropagation();
              }
            }}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.75)',
              backdropFilter: 'blur(8px)',
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem'
            }}
          >
            <div
              onMouseDown={(e) => {
                // Only stop propagation for mouse events, not for input interactions
                const target = e.target as HTMLElement;
                if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
                  e.stopPropagation();
                }
              }}
              onClick={(e) => {
                // Only stop propagation for click events on the modal container itself
                const target = e.target as HTMLElement;
                if (e.target === e.currentTarget || (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA' && target.tagName !== 'BUTTON')) {
                  e.stopPropagation();
                }
              }}
              onKeyDown={(e) => {
                // Allow all keyboard events to work normally (including Ctrl+C, Ctrl+V)
                // Don't stop propagation for keyboard events
              }}
              style={{
                backgroundColor: 'rgba(15, 15, 20, 0.98)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '1rem',
                padding: '2rem',
                maxWidth: '500px',
                width: '100%',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
                position: 'relative'
              }}
            >
              <button
                onClick={resetEmailModal}
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  background: 'transparent',
                  border: 'none',
                  color: 'rgba(255, 255, 255, 0.6)',
                  cursor: 'pointer',
                  fontSize: '1.5rem',
                  lineHeight: '1',
                  padding: '0.25rem',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '4px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'rgba(255, 255, 255, 0.6)';
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                ×
              </button>
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '700',
                color: '#ffffff',
                marginBottom: '0.5rem',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {emailModalStep === 'request' ? 'Change Email Address' : 'Verify Email Change'}
              </h3>
              <p style={{
                color: 'rgba(255, 255, 255, 0.7)',
                marginBottom: '1.5rem',
                fontSize: '0.875rem',
                lineHeight: '1.6',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {emailModalStep === 'request'
                  ? 'For your security, we will email a 6-digit code to your current address before making this change.'
                  : `We sent a 6-digit code to ${user.email}. Enter it below to apply the change.`}
              </p>

              {emailModalError && (
                <div style={{
                  marginBottom: '1.5rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '0.5rem',
                  color: '#ef4444',
                  fontSize: '0.875rem',
                  lineHeight: '1.5',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  {emailModalError}
                </div>
              )}

              {emailResendNotice && (
                <div style={{
                  marginBottom: '1.5rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'rgba(56, 189, 248, 0.1)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: '0.5rem',
                  color: '#7dd3fc',
                  fontSize: '0.875rem',
                  lineHeight: '1.5',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  {emailResendNotice}
                </div>
              )}

              {emailModalStep === 'request' ? (
                <>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{
                      display: 'block',
                      color: 'rgba(255, 255, 255, 0.8)',
                      marginBottom: '0.5rem',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      Current Email
                    </label>
                    <input
                      type="email"
                      value={user.email || ''}
                      readOnly
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '0.5rem',
                        color: 'rgba(255, 255, 255, 0.6)',
                        fontSize: '0.875rem',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                        cursor: 'not-allowed'
                      }}
                    />
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{
                      display: 'block',
                      color: 'rgba(255, 255, 255, 0.8)',
                      marginBottom: '0.5rem',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      New Email
                    </label>
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="Enter new email address"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '0.5rem',
                        color: '#ffffff',
                        fontSize: '0.875rem',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}
                    />
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{
                      display: 'block',
                      color: 'rgba(255, 255, 255, 0.8)',
                      marginBottom: '0.5rem',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      Current Password
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={passwordVisible ? 'text' : 'password'}
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter your current password"
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          paddingRight: '3rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '0.5rem',
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setPasswordVisible(!passwordVisible)}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'transparent',
                          border: 'none',
                          color: passwordVisible ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.4)',
                          cursor: 'pointer',
                          padding: '0.25rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'color 0.2s'
                        }}
                        title={passwordVisible ? 'Hide password' : 'Show password'}
                      >
                        {passwordVisible ? (
                          <EyeSlashIcon style={{ width: '20px', height: '20px' }} />
                        ) : (
                          <EyeIcon style={{ width: '20px', height: '20px' }} />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{
                      display: 'block',
                      color: 'rgba(255, 255, 255, 0.8)',
                      marginBottom: '0.5rem',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      Changing email to
                    </label>
                    <input
                      type="email"
                      value={newEmail}
                      readOnly
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '0.5rem',
                        color: 'rgba(255, 255, 255, 0.6)',
                        fontSize: '0.875rem',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                        cursor: 'not-allowed'
                      }}
                    />
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{
                      display: 'block',
                      color: 'rgba(255, 255, 255, 0.8)',
                      marginBottom: '0.5rem',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      Verification Code
                    </label>
                    <input
                      ref={emailCodeInputRef}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={emailVerificationCode}
                      onChange={(e) => setEmailVerificationCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '0.5rem',
                        color: '#ffffff',
                        fontSize: '1.25rem',
                        letterSpacing: '0.5em',
                        textAlign: 'center',
                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleResendEmailCode}
                      disabled={saving === 'email' || emailResendCooldown > 0}
                      style={{
                        marginTop: '0.75rem',
                        background: 'transparent',
                        border: 'none',
                        color: emailResendCooldown > 0 ? 'rgba(255, 255, 255, 0.4)' : 'rgba(56, 189, 248, 0.9)',
                        fontSize: '0.8125rem',
                        cursor: saving === 'email' || emailResendCooldown > 0 ? 'not-allowed' : 'pointer',
                        padding: 0,
                        textDecoration: emailResendCooldown > 0 ? 'none' : 'underline',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}
                    >
                      {emailResendCooldown > 0 ? `Resend code in ${emailResendCooldown}s` : 'Resend code'}
                    </button>
                  </div>
                </>
              )}

              <div style={{
                display: 'flex',
                gap: '1rem',
                justifyContent: 'flex-end',
                flexWrap: 'wrap'
              }}>
                <button
                  onClick={resetEmailModal}
                  disabled={saving === 'email'}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '0.5rem',
                    color: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    cursor: saving === 'email' ? 'not-allowed' : 'pointer',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                >
                  Cancel
                </button>
                {emailModalStep === 'request' ? (
                  <button
                    onClick={requestEmailChangeCode}
                    disabled={saving === 'email' || !newEmail.trim() || !currentPassword.trim()}
                    style={{
                      padding: '0.75rem 1.5rem',
                      backgroundColor: saving === 'email' || !newEmail.trim() || !currentPassword.trim()
                        ? 'rgba(34, 197, 94, 0.4)'
                        : 'rgba(34, 197, 94, 0.6)',
                      border: `1px solid ${saving === 'email' || !newEmail.trim() || !currentPassword.trim()
                        ? 'rgba(34, 197, 94, 0.4)'
                        : 'rgba(34, 197, 94, 0.8)'}`,
                      borderRadius: '0.5rem',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      cursor: saving === 'email' || !newEmail.trim() || !currentPassword.trim() ? 'not-allowed' : 'pointer',
                      opacity: saving === 'email' || !newEmail.trim() || !currentPassword.trim() ? 0.6 : 1,
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    {saving === 'email' && (
                      <ArrowPathIcon style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
                    )}
                    {saving === 'email' ? 'Sending...' : 'Send Code'}
                  </button>
                ) : (
                  <button
                    onClick={confirmEmailChange}
                    disabled={saving === 'email' || emailVerificationCode.length !== 6}
                    style={{
                      padding: '0.75rem 1.5rem',
                      backgroundColor: saving === 'email' || emailVerificationCode.length !== 6
                        ? 'rgba(34, 197, 94, 0.4)'
                        : 'rgba(34, 197, 94, 0.6)',
                      border: `1px solid ${saving === 'email' || emailVerificationCode.length !== 6
                        ? 'rgba(34, 197, 94, 0.4)'
                        : 'rgba(34, 197, 94, 0.8)'}`,
                      borderRadius: '0.5rem',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      cursor: saving === 'email' || emailVerificationCode.length !== 6 ? 'not-allowed' : 'pointer',
                      opacity: saving === 'email' || emailVerificationCode.length !== 6 ? 0.6 : 1,
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    {saving === 'email' && (
                      <ArrowPathIcon style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
                    )}
                    {saving === 'email' ? 'Verifying...' : 'Confirm Change'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Change Password Modal */}
        {showChangePasswordModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                resetPasswordModal();
              }
            }}
            onMouseDown={(e) => {
              if (e.target !== e.currentTarget) {
                e.stopPropagation();
              }
            }}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.75)',
              backdropFilter: 'blur(8px)',
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem'
            }}
          >
            <div
              onMouseDown={(e) => {
                const target = e.target as HTMLElement;
                if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA') {
                  e.stopPropagation();
                }
              }}
              onClick={(e) => {
                const target = e.target as HTMLElement;
                if (e.target === e.currentTarget || (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA' && target.tagName !== 'BUTTON')) {
                  e.stopPropagation();
                }
              }}
              style={{
                backgroundColor: 'rgba(15, 15, 20, 0.98)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '1rem',
                padding: '2rem',
                maxWidth: '500px',
                width: '100%',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
                position: 'relative'
              }}
            >
              <button
                onClick={resetPasswordModal}
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  background: 'transparent',
                  border: 'none',
                  color: 'rgba(255, 255, 255, 0.6)',
                  cursor: 'pointer',
                  fontSize: '1.5rem',
                  lineHeight: '1',
                  padding: '0.25rem',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '4px',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'rgba(255, 255, 255, 0.6)';
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                ×
              </button>
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '700',
                color: '#ffffff',
                marginBottom: '0.5rem',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {passwordModalStep === 'request' ? 'Change Password' : 'Verify Password Change'}
              </h3>
              <p style={{
                color: 'rgba(255, 255, 255, 0.7)',
                marginBottom: '1.5rem',
                fontSize: '0.875rem',
                lineHeight: '1.6',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                {passwordModalStep === 'request'
                  ? 'For your security, we will email a 6-digit code to your account address before changing your password.'
                  : `We sent a 6-digit code to ${user.email}. Enter it along with your new password to apply the change.`}
              </p>

              {passwordModalError && (
                <div style={{
                  marginBottom: '1.5rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '0.5rem',
                  color: '#ef4444',
                  fontSize: '0.875rem',
                  lineHeight: '1.5',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  {passwordModalError}
                </div>
              )}

              {pwdResendNotice && (
                <div style={{
                  marginBottom: '1.5rem',
                  padding: '0.75rem 1rem',
                  backgroundColor: 'rgba(56, 189, 248, 0.1)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: '0.5rem',
                  color: '#7dd3fc',
                  fontSize: '0.875rem',
                  lineHeight: '1.5',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                }}>
                  {pwdResendNotice}
                </div>
              )}

              {passwordModalStep === 'request' ? (
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{
                    display: 'block',
                    color: 'rgba(255, 255, 255, 0.8)',
                    marginBottom: '0.5rem',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}>
                    Current Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={pwdCurrentPasswordVisible ? 'text' : 'password'}
                      value={pwdCurrentPassword}
                      onChange={(e) => setPwdCurrentPassword(e.target.value)}
                      placeholder="Enter your current password"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        paddingRight: '3rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '0.5rem',
                        color: '#ffffff',
                        fontSize: '0.875rem',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setPwdCurrentPasswordVisible(!pwdCurrentPasswordVisible)}
                      style={{
                        position: 'absolute',
                        right: '0.75rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: pwdCurrentPasswordVisible ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.4)',
                        cursor: 'pointer',
                        padding: '0.25rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'color 0.2s'
                      }}
                      title={pwdCurrentPasswordVisible ? 'Hide password' : 'Show password'}
                    >
                      {pwdCurrentPasswordVisible ? (
                        <EyeSlashIcon style={{ width: '20px', height: '20px' }} />
                      ) : (
                        <EyeIcon style={{ width: '20px', height: '20px' }} />
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{
                      display: 'block',
                      color: 'rgba(255, 255, 255, 0.8)',
                      marginBottom: '0.5rem',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      Verification Code
                    </label>
                    <input
                      ref={pwdCodeInputRef}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={pwdVerificationCode}
                      onChange={(e) => setPwdVerificationCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '0.5rem',
                        color: '#ffffff',
                        fontSize: '1.25rem',
                        letterSpacing: '0.5em',
                        textAlign: 'center',
                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleResendPasswordCode}
                      disabled={saving === 'password' || pwdResendCooldown > 0}
                      style={{
                        marginTop: '0.75rem',
                        background: 'transparent',
                        border: 'none',
                        color: pwdResendCooldown > 0 ? 'rgba(255, 255, 255, 0.4)' : 'rgba(56, 189, 248, 0.9)',
                        fontSize: '0.8125rem',
                        cursor: saving === 'password' || pwdResendCooldown > 0 ? 'not-allowed' : 'pointer',
                        padding: 0,
                        textDecoration: pwdResendCooldown > 0 ? 'none' : 'underline',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}
                    >
                      {pwdResendCooldown > 0 ? `Resend code in ${pwdResendCooldown}s` : 'Resend code'}
                    </button>
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{
                      display: 'block',
                      color: 'rgba(255, 255, 255, 0.8)',
                      marginBottom: '0.5rem',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      New Password
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={pwdNewPasswordVisible ? 'text' : 'password'}
                        value={pwdNewPassword}
                        onChange={(e) => setPwdNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        style={{
                          width: '100%',
                          padding: '0.75rem',
                          paddingRight: '3rem',
                          backgroundColor: 'rgba(255, 255, 255, 0.1)',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '0.5rem',
                          color: '#ffffff',
                          fontSize: '0.875rem',
                          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setPwdNewPasswordVisible(!pwdNewPasswordVisible)}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'transparent',
                          border: 'none',
                          color: pwdNewPasswordVisible ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.4)',
                          cursor: 'pointer',
                          padding: '0.25rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'color 0.2s'
                        }}
                        title={pwdNewPasswordVisible ? 'Hide password' : 'Show password'}
                      >
                        {pwdNewPasswordVisible ? (
                          <EyeSlashIcon style={{ width: '20px', height: '20px' }} />
                        ) : (
                          <EyeIcon style={{ width: '20px', height: '20px' }} />
                        )}
                      </button>
                    </div>
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{
                      display: 'block',
                      color: 'rgba(255, 255, 255, 0.8)',
                      marginBottom: '0.5rem',
                      fontSize: '0.875rem',
                      fontWeight: '500',
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                    }}>
                      Confirm New Password
                    </label>
                    <input
                      type={pwdNewPasswordVisible ? 'text' : 'password'}
                      value={pwdConfirmNewPassword}
                      onChange={(e) => setPwdConfirmNewPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '0.5rem',
                        color: '#ffffff',
                        fontSize: '0.875rem',
                        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                      }}
                    />
                  </div>
                </>
              )}

              <div style={{
                display: 'flex',
                gap: '1rem',
                justifyContent: 'flex-end',
                flexWrap: 'wrap'
              }}>
                <button
                  onClick={resetPasswordModal}
                  disabled={saving === 'password'}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '0.5rem',
                    color: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    cursor: saving === 'password' ? 'not-allowed' : 'pointer',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                >
                  Cancel
                </button>
                {passwordModalStep === 'request' ? (
                  <button
                    onClick={requestPasswordChangeCode}
                    disabled={saving === 'password' || !pwdCurrentPassword.trim()}
                    style={{
                      padding: '0.75rem 1.5rem',
                      backgroundColor: saving === 'password' || !pwdCurrentPassword.trim()
                        ? 'rgba(34, 197, 94, 0.4)'
                        : 'rgba(34, 197, 94, 0.6)',
                      border: `1px solid ${saving === 'password' || !pwdCurrentPassword.trim()
                        ? 'rgba(34, 197, 94, 0.4)'
                        : 'rgba(34, 197, 94, 0.8)'}`,
                      borderRadius: '0.5rem',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      cursor: saving === 'password' || !pwdCurrentPassword.trim() ? 'not-allowed' : 'pointer',
                      opacity: saving === 'password' || !pwdCurrentPassword.trim() ? 0.6 : 1,
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    {saving === 'password' && (
                      <ArrowPathIcon style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
                    )}
                    {saving === 'password' ? 'Sending...' : 'Send Code'}
                  </button>
                ) : (
                  <button
                    onClick={confirmPasswordChange}
                    disabled={saving === 'password' || pwdVerificationCode.length !== 6 || pwdNewPassword.length < 6 || pwdNewPassword !== pwdConfirmNewPassword}
                    style={{
                      padding: '0.75rem 1.5rem',
                      backgroundColor: saving === 'password' || pwdVerificationCode.length !== 6 || pwdNewPassword.length < 6 || pwdNewPassword !== pwdConfirmNewPassword
                        ? 'rgba(34, 197, 94, 0.4)'
                        : 'rgba(34, 197, 94, 0.6)',
                      border: `1px solid ${saving === 'password' || pwdVerificationCode.length !== 6 || pwdNewPassword.length < 6 || pwdNewPassword !== pwdConfirmNewPassword
                        ? 'rgba(34, 197, 94, 0.4)'
                        : 'rgba(34, 197, 94, 0.8)'}`,
                      borderRadius: '0.5rem',
                      color: '#ffffff',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      cursor: saving === 'password' || pwdVerificationCode.length !== 6 || pwdNewPassword.length < 6 || pwdNewPassword !== pwdConfirmNewPassword ? 'not-allowed' : 'pointer',
                      opacity: saving === 'password' || pwdVerificationCode.length !== 6 || pwdNewPassword.length < 6 || pwdNewPassword !== pwdConfirmNewPassword ? 0.6 : 1,
                      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    {saving === 'password' && (
                      <ArrowPathIcon style={{ width: '16px', height: '16px', animation: 'spin 1s linear infinite' }} />
                    )}
                    {saving === 'password' ? 'Updating...' : 'Confirm Change'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Deactivation Loading Overlay */}
        {deactivating && (
          <div style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            zIndex: 10001,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1.5rem',
            animation: 'deactivateOverlayIn 0.3s ease-out',
          }}>
            <style>{`
              @keyframes deactivateOverlayIn {
                from { opacity: 0; }
                to { opacity: 1; }
              }
              @keyframes deactivateSpin {
                to { transform: rotate(360deg); }
              }
              @keyframes deactivatePulse {
                0%, 100% { opacity: 0.6; }
                50% { opacity: 1; }
              }
            `}</style>
            {deactivating === 'processing' ? (
              <>
                <div style={{
                  width: '48px',
                  height: '48px',
                  border: '3px solid rgba(255, 255, 255, 0.1)',
                  borderTopColor: 'rgba(239, 68, 68, 0.8)',
                  borderRadius: '50%',
                  animation: 'deactivateSpin 0.8s linear infinite',
                }} />
                <p style={{
                  color: 'rgba(255, 255, 255, 0.8)',
                  fontSize: '1rem',
                  fontWeight: '500',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  animation: 'deactivatePulse 1.5s ease-in-out infinite',
                }}>
                  Deactivating your account...
                </p>
              </>
            ) : (
              <>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(239, 68, 68, 0.8)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <p style={{
                  color: 'rgba(255, 255, 255, 0.8)',
                  fontSize: '1rem',
                  fontWeight: '500',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                }}>
                  Account deactivated. Logging you out...
                </p>
              </>
            )}
          </div>
        )}

        {/* Deactivate Account Modal */}
        {showDeactivateModal && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowDeactivateModal(false);
            }}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.75)',
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem'
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: 'rgba(15, 15, 20, 0.98)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '1rem',
                padding: '2rem',
                maxWidth: '600px',
                width: '100%',
                maxHeight: '90vh',
                overflowY: 'auto',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)'
              }}
            >
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '700',
                color: '#ffffff',
                marginBottom: '1rem',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                Deactivate your account
              </h3>
              <div style={{
                fontSize: '1rem',
                fontWeight: '600',
                color: '#ffffff',
                marginBottom: '0.5rem',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                @{user.username}
              </div>
              <div style={{
                fontSize: '1rem',
                fontWeight: '600',
                color: '#ffffff',
                marginBottom: '1rem',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                This will deactivate your account
              </div>
              <p style={{
                color: 'rgba(255, 255, 255, 0.7)',
                marginBottom: '1.5rem',
                fontSize: '0.875rem',
                lineHeight: '1.6',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                You&apos;re about to start the process of deactivating your account. Your display name, username, and public profile will no longer be viewable on linespolice-cad.com, LPC-APP for iOS, or LPC-APP for Android.
              </p>
              <div style={{
                fontSize: '1rem',
                fontWeight: '600',
                color: '#ffffff',
                marginBottom: '0.5rem',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                What else you should know
              </div>
              <ul style={{
                color: 'rgba(255, 255, 255, 0.7)',
                marginBottom: '1.5rem',
                paddingLeft: '1.5rem',
                fontSize: '0.875rem',
                lineHeight: '1.8',
                fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
              }}>
                <li style={{ marginBottom: '0.5rem' }}>
                  You can restore your LPC account if it was accidentally or wrongfully deactivated for up to 30 days after deactivation.
                </li>
                <li style={{ marginBottom: '0.5rem' }}>
                  If you have any active paid subscriptions (e.g., Premium) purchased through the LPC app, they will remain active. You can manage these subscriptions through the platform where you originally subscribed. Subscriptions purchased on linespolice-cad.com will automatically cancel after you deactivate your account. <a href="/terms-and-conditions" style={{ color: '#667eea', textDecoration: 'underline' }}>Learn more about subscriptions</a>
                </li>
                <li style={{ marginBottom: '0.5rem' }}>
                  Upon deactivating your account, your data will be processed per our <a href="/privacy-policy" style={{ color: '#667eea', textDecoration: 'underline' }}>Privacy Policy</a>.
                </li>
                <li style={{ marginBottom: '0.5rem' }}>
                  If you just want to change your username, you don&apos;t need to deactivate your account — edit it in your settings on your <a href="/profile" style={{ color: '#667eea', textDecoration: 'underline' }}>Profile Page</a>.
                </li>
                <li>
                  To use your current email address with a different LPC account, <a href="/profile" style={{ color: '#667eea', textDecoration: 'underline' }}>change that</a> before you deactivate this account.
                </li>
              </ul>
              <div style={{
                display: 'flex',
                gap: '1rem',
                justifyContent: 'flex-end',
                flexWrap: 'wrap'
              }}>
                <button
                  onClick={() => setShowDeactivateModal(false)}
                  disabled={saving === 'deactivate'}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '0.5rem',
                    color: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    cursor: saving === 'deactivate' ? 'not-allowed' : 'pointer',
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={deactivateAccount}
                  disabled={saving === 'deactivate'}
                  style={{
                    padding: '0.75rem 1.5rem',
                    backgroundColor: 'rgba(239, 68, 68, 0.6)',
                    border: '1px solid rgba(239, 68, 68, 0.8)',
                    borderRadius: '0.5rem',
                    color: '#ffffff',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    cursor: saving === 'deactivate' ? 'not-allowed' : 'pointer',
                    opacity: saving === 'deactivate' ? 0.6 : 1,
                    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
                  }}
                >
                  {saving === 'deactivate' ? 'Deactivating...' : 'Deactivate'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <Footer />
      </div>
    </main>
  );
}
