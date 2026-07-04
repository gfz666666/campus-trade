import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import { useAuthStore } from '../store/authStore';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function Settings() {
  const { user, fetchUser } = useAuthStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nickname: user?.nickname || '',
    school: user?.school || '',
    bio: user?.bio || '',
    contact: user?.contact || '',
  });
  const [saving, setSaving] = useState(false);

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: e.target.value });

  const handleSave = async () => {
    setSaving(true);
    try {
      await client.put('/users/me', form);
      await fetchUser();
      navigate('/me');
    } catch (e: any) {
      alert(e.response?.data?.detail || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10">
      <Card className="p-6">
        <h1 className="text-xl font-bold mb-4 text-[#EAECEF]">个人设置</h1>
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">昵称</label>
            <Input value={form.nickname} onChange={update('nickname')} />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">学校</label>
            <Input value={form.school} onChange={update('school')} />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">个人简介</label>
            <Input value={form.bio} onChange={update('bio')} />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">联系方式</label>
            <Input value={form.contact} onChange={update('contact')} placeholder="微信/QQ" />
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving ? '保存中...' : '保存'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
