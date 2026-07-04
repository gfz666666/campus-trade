import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../api/auth';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';

export function Register() {
  const [form, setForm] = useState({ email: '', password: '', nickname: '', school: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/login?registered=1');
    } catch (err: any) {
      setError(err.response?.data?.detail || '注册失败');
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: e.target.value });

  return (
    <div className="max-w-md mx-auto mt-20">
      <Card className="p-8">
        <h1 className="text-2xl font-bold text-center mb-6 text-[#EAECEF]">注册</h1>
        {error && (
          <div className="bg-[#F6465D]/10 text-[#F6465D] text-sm p-3 rounded-lg mb-4">{error}</div>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">学校邮箱 (.edu.cn)</label>
            <Input
              type="email"
              value={form.email}
              onChange={update('email')}
              placeholder="name@university.edu.cn"
              required
            />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">昵称</label>
            <Input value={form.nickname} onChange={update('nickname')} placeholder="你的昵称" required />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">学校</label>
            <Input value={form.school} onChange={update('school')} placeholder="所在学校" required />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">密码</label>
            <Input
              type="password"
              value={form.password}
              onChange={update('password')}
              placeholder="至少6位"
              required
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full mt-2">
            {loading ? '注册中...' : '注册'}
          </Button>
        </form>
        <p className="text-sm text-[#848E9C] text-center mt-4">
          已有账号？{' '}
          <Link to="/login" className="text-[#F0B90B] hover:underline">
            登录
          </Link>
        </p>
      </Card>
    </div>
  );
}
