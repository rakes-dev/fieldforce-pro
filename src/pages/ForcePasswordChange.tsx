import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { logAudit } from '../lib/audit';
import { changePassword } from '../lib/api';
import { ShieldAlert, Lock, CheckCircle, AlertCircle, RefreshCw, LogOut, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

export default function ForcePasswordChange() {
  const { user, setRequiresPasswordChange, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const useDefaultTempPassword = () => {
    if (user?.mobile) {
      setCurrentPassword(user.mobile.trim());
    } else {
      setError("Unable to auto-retrieve your mobile number. Please manually enter the mobile number registered by your administrator.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSuccess(false);

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    if (newPassword === currentPassword) {
      setError("Your new password cannot be the same as your temporary password.");
      return;
    }

    setLoading(true);

    try {
      await changePassword(user.id, currentPassword.trim(), newPassword);
      
      await logAudit({
        action: 'first_login_password_change',
        entity: 'users',
        entityId: user.id,
        details: { email: user.email }
      });

      setSuccess(true);
      setTimeout(() => {
        setRequiresPasswordChange(false);
      }, 1500);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to update security credentials. Ensure your temporary password is correct.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white p-10 rounded-[40px] shadow-2xl shadow-slate-200/50 border border-slate-100"
      >
        <div className="flex flex-col items-center">
          <motion.div 
            whileHover={{ scale: 1.1, rotate: 5 }}
            className="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-amber-150"
          >
            <ShieldAlert className="text-white w-8 h-8" />
          </motion.div>
          
          <h1 className="text-2xl font-bold tracking-tighter text-slate-900 mb-2 text-center">Establish Secure Profile</h1>
          <p className="text-slate-500 text-sm mb-6 text-center font-medium leading-relaxed">
            This is your first log in. For security protection, please configure your new permanent password.
          </p>

          {error && (
            <div className="w-full p-4 mb-6 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="w-full p-4 mb-6 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-100 flex items-start gap-2 animate-pulse">
              <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>Security credentials configured successfully! Redirecting you into portal...</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="w-full space-y-5">
            <div className="space-y-1.5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Temporary Password</label>
                <button 
                  type="button" 
                  onClick={useDefaultTempPassword}
                  className="text-[10px] text-accent font-bold hover:underline"
                >
                  Fill default (your mobile number)
                </button>
              </div>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-accent transition-colors" />
                <input 
                  type="password"
                  placeholder="Password matches your mobile number"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">New Password</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-accent transition-colors" />
                <input 
                  type={showPass ? "text" : "password"}
                  placeholder="At least 6 characters"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                />
                <button 
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Confirm Password</label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-accent transition-colors" />
                <input 
                  type={showPass ? "text" : "password"}
                  placeholder="Re-type new password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-3 bg-slate-50 border border-slate-100 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full flex items-center justify-center gap-2 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 active:scale-[0.98] transition-all shadow-xl shadow-slate-200 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Updating Credentials...
                </>
              ) : (
                <>
                  Set Permanent Password
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={() => logout()}
            className="mt-6 text-xs font-bold text-red-500 hover:underline flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out and Abort
          </button>
        </div>
      </motion.div>
    </div>
  );
}