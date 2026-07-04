import { useEffect, useState } from 'react';
import { getWallet, recharge, getTransactions } from '../api/wallet';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const typeLabels: Record<string, string> = {
  recharge: '充值',
  freeze: '冻结',
  unfreeze: '解冻',
  transfer: '收款',
  refund: '退款',
};

export function MyWallet() {
  const [wallet, setWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    Promise.all([getWallet(), getTransactions()])
      .then(([w, t]) => { setWallet(w); setTransactions(t); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const handleRecharge = async () => {
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return;
    try {
      await recharge(val);
      setAmount('');
      load();
    } catch (e: any) {
      alert(e.response?.data?.detail || '充值失败');
    }
  };

  if (loading) return <div className="text-center py-20 text-[#848E9C]">加载中...</div>;

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-xl font-bold mb-4 text-[#EAECEF]">我的钱包</h1>

      {/* 余额卡片 */}
      <Card className="mb-6 p-6">
        <div className="text-sm text-[#848E9C] mb-2">可用余额</div>
        <div className="text-4xl font-bold text-[#0ECB81] mb-4">
          ¥{wallet?.balance?.toFixed(2) || '0.00'}
        </div>
        {wallet?.frozen > 0 && (
          <div className="text-sm text-[#848E9C]">
            冻结中: ¥{wallet.frozen.toFixed(2)}
          </div>
        )}
      </Card>

      {/* 充值 */}
      <Card className="mb-6 p-6">
        <h3 className="text-sm font-medium text-[#EAECEF] mb-3">模拟充值</h3>
        <div className="flex gap-3">
          <Input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="输入充值金额"
            className="w-40"
          />
          <Button onClick={handleRecharge}>充值</Button>
        </div>
      </Card>

      {/* 交易记录 */}
      <Card>
        <h3 className="text-sm font-medium text-[#EAECEF] mb-3">交易记录</h3>
        {transactions.length === 0 ? (
          <p className="text-sm text-[#848E9C]">暂无记录</p>
        ) : (
          <div className="flex flex-col gap-2">
            {transactions.map((t: any) => (
              <div key={t.id} className="flex justify-between items-center py-2 border-b border-[#2B3139] last:border-0">
                <div>
                  <span className="text-sm text-[#EAECEF]">{typeLabels[t.type] || t.type}</span>
                  <span className="text-xs text-[#5E6673] ml-2">
                    {new Date(t.created_at).toLocaleString()}
                  </span>
                </div>
                <span className={`text-sm font-medium ${
                  t.amount > 0 && (t.type === 'recharge' || t.type === 'transfer')
                    ? 'text-[#0ECB81]'
                    : t.amount < 0 ? 'text-[#F6465D]' : 'text-[#848E9C]'
                }`}>
                  {t.type === 'freeze' ? '-' : t.amount > 0 ? '+' : ''}¥{Math.abs(t.amount).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
