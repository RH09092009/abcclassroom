import { useState, useRef } from 'react';
import { User as UserIcon, Mail, Phone, Camera, Save, Shield, Calendar } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { getInitials, formatDate } from '@/utils/helpers';
import { toast } from '@/components/ui/Toast';

export function ProfilePage() {
  const { profile, user, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = async () => {
    if (!profile) return;
    setLoading(true);
    const { error } = await supabase.from('profiles').update({ name, phone }).eq('id', profile.id);
    setLoading(false);
    if (error) { toast(error.message, 'error'); return; }
    await refreshProfile();
    toast('Profile updated successfully', 'success');
  };

  const handleAvatar = async (file: File) => {
    if (!profile) return;
    if (!file.type.startsWith('image/')) { toast('Please upload an image', 'error'); return; }
    if (file.size > 2 * 1024 * 1024) { toast('Image must be under 2MB', 'error'); return; }
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${profile.id}/avatar.${ext}`;
      const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const url = await supabase.storage.from('avatars').createSignedUrl(path, 31536000);
      const avatarUrl = url.data?.signedUrl ?? null;
      const { error: updErr } = await supabase.from('profiles').update({ avatar: avatarUrl }).eq('id', profile.id);
      if (updErr) throw updErr;
      await refreshProfile();
      toast('Profile photo updated', 'success');
    } catch (err: any) {
      toast(err.message || 'Failed to upload', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-ink-900">Profile Settings</h1>
        <p className="text-sm text-ink-500 mt-1">Manage your account information</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Avatar card */}
        <Card className="p-6 text-center">
          <div className="relative inline-block">
            <div className="h-28 w-28 rounded-full overflow-hidden ring-4 ring-white shadow-card mx-auto bg-primary-100">
              {profile?.avatar ? (
                <img src={profile.avatar} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-primary-700 font-bold text-3xl">
                  {getInitials(profile?.name || 'U')}
                </div>
              )}
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full bg-primary-600 text-white shadow-glow hover:bg-primary-700 transition-colors disabled:opacity-60"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && handleAvatar(e.target.files[0])} />
          </div>
          <p className="font-semibold text-ink-900 mt-4">{profile?.name}</p>
          <p className="text-sm text-ink-500">{profile?.email}</p>
          <Badge variant="primary" className="mt-3 capitalize">{profile?.role}</Badge>
          <div className="mt-4 pt-4 border-t border-ink-100">
            <div className="flex items-center justify-center gap-1.5 text-xs text-ink-400">
              <Calendar className="h-3 w-3" /> Joined {formatDate(profile?.created_at || new Date())}
            </div>
          </div>
        </Card>

        {/* Edit form */}
        <Card className="p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-bold text-ink-900 mb-4">Account Information</h2>
          <div className="space-y-4">
            <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} icon={<UserIcon className="h-4 w-4" />} />
            <Input label="Email" value={profile?.email || ''} disabled icon={<Mail className="h-4 w-4" />} />
            <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} icon={<Phone className="h-4 w-4" />} maxLength={11} />
            <div className="pt-2">
              <Button onClick={handleSave} loading={loading}>
                <Save className="h-4 w-4" /> Save Changes
              </Button>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-ink-100">
            <div className="flex items-center gap-2 mb-3">
              <Shield className="h-5 w-5 text-primary-600" />
              <h3 className="font-semibold text-ink-900">Security</h3>
            </div>
            <p className="text-sm text-ink-500">Your account is secured with a 5-digit passcode. Your data is protected with Row Level Security in our database.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
