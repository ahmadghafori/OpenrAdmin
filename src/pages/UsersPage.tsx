import { useEffect, useState } from 'react';
import { App, Button, Card, Input, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { api, getErrorMessage } from '../lib/api';
import type { AiModel, Plan } from '../types';

type UserRow = {
  userId: string;
  email: string;
  displayName: string;
  isActive: boolean;
  currentPlanId: string | null;
  currentPlanName: string | null;
};
type ModelOverride = { modelId: string; isAllowed: boolean; updatedAtUtc: string };

export function UsersPage() {
  const { message } = App.useApp();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<UserRow[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [models, setModels] = useState<AiModel[]>([]);
  const [effective, setEffective] = useState<string[]>([]);
  const [overrides, setOverrides] = useState<ModelOverride[]>([]);
  const [loading, setLoading] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planId, setPlanId] = useState<string>();

  const loadCatalog = async () => {
    try {
      const [p, m] = await Promise.all([
        api.get<Plan[]>('/api/admin/access/plans'),
        api.get<AiModel[]>('/api/admin/models/')
      ]);
      setPlans(p.data);
      setModels(m.data);
    } catch (e) {
      message.error('دریافت پلن‌ها و مدل‌ها ناموفق بود: ' + getErrorMessage(e));
    }
  };

  useEffect(() => { void loadCatalog(); }, []);

  const searchUsers = async (term = query) => {
    setLoading(true);
    try {
      const { data } = await api.get<UserRow[]>('/api/admin/access/users', {
        params: { search: term.trim() || undefined, take: 30 }
      });
      setUsers(data);
      if (!data.length) message.info('کاربری با این مشخصات پیدا نشد.');
    } catch (e) {
      message.error('جست‌وجوی کاربران ناموفق بود: ' + getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const loadUser = async (user: UserRow) => {
    setLoading(true);
    try {
      const [access, explicit] = await Promise.all([
        api.get<string[]>(`/api/admin/access/users/${user.userId}/models`),
        api.get<ModelOverride[]>(`/api/admin/access/users/${user.userId}/model-overrides`)
      ]);
      setSelectedUser(user);
      setEffective(access.data);
      setOverrides(explicit.data);
      setPlanId(user.currentPlanId || undefined);
    } catch (e) {
      message.error('دریافت دسترسی‌های کاربر ناموفق بود: ' + getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const assignPlan = async () => {
    if (!selectedUser || !planId) return;
    setSavingPlan(true);
    try {
      await api.put(`/api/admin/access/users/${selectedUser.userId}/plan`, { planId });
      message.success('پلن کاربر تغییر کرد.');
      await searchUsers();
      const refreshed = users.find(x => x.userId === selectedUser.userId);
      await loadUser({ ...selectedUser, currentPlanId: planId, currentPlanName: plans.find(x => x.id === planId)?.name || null });
    } catch (e) {
      message.error(getErrorMessage(e));
    } finally {
      setSavingPlan(false);
    }
  };

  const setAccess = async (modelId: string, isAllowed: boolean) => {
    if (!selectedUser) return;
    try {
      await api.put(`/api/admin/access/users/${selectedUser.userId}/models/${modelId}`, { isAllowed });
      setOverrides(old => {
        const next = old.filter(x => x.modelId !== modelId);
        return [...next, { modelId, isAllowed, updatedAtUtc: new Date().toISOString() }];
      });
      setEffective(old => isAllowed ? [...new Set([...old, modelId])] : old.filter(x => x !== modelId));
      message.success(isAllowed ? 'دسترسی اختصاصی اعطا شد.' : 'دسترسی اختصاصی لغو شد.');
    } catch (e) {
      message.error(getErrorMessage(e));
    }
  };

  const resetAccess = async (modelId: string) => {
    if (!selectedUser) return;
    try {
      await api.delete(`/api/admin/access/users/${selectedUser.userId}/models/${modelId}`);
      const [access, explicit] = await Promise.all([
        api.get<string[]>(`/api/admin/access/users/${selectedUser.userId}/models`),
        api.get<ModelOverride[]>(`/api/admin/access/users/${selectedUser.userId}/model-overrides`)
      ]);
      setEffective(access.data);
      setOverrides(explicit.data);
      message.success('دسترسی اختصاصی حذف شد و تنظیم پلن اعمال شد.');
    } catch (e) {
      message.error(getErrorMessage(e));
    }
  };

  return <div className="page-wrap">
    <div className="page-heading">
      <div>
        <Typography.Title level={2}>دسترسی کاربران</Typography.Title>
        <Typography.Text type="secondary">جست‌وجوی کاربر، تخصیص پلن و مدیریت مجوز اختصاصی هر مدل</Typography.Text>
      </div>
      <Button icon={<ReloadOutlined />} onClick={() => void searchUsers()} loading={loading}>بازخوانی</Button>
    </div>

    <Card title="جست‌وجوی کاربران" className="lookup-card">
      <Space.Compact style={{ width: '100%' }}>
        <Input
          allowClear
          value={query}
          onChange={e => setQuery(e.target.value)}
          onPressEnter={() => void searchUsers()}
          placeholder="ایمیل، نام نمایشی یا شناسه کاربر"
        />
        <Button type="primary" icon={<SearchOutlined />} onClick={() => void searchUsers()} loading={loading}>جست‌وجو</Button>
      </Space.Compact>
      <Table<UserRow>
        rowKey="userId"
        style={{ marginTop: 16 }}
        dataSource={users}
        loading={loading}
        pagination={{ pageSize: 8, showSizeChanger: false }}
        scroll={{ x: 650 }}
        rowClassName={record => selectedUser?.userId === record.userId ? 'selected-user-row' : ''}
        onRow={record => ({ onClick: () => void loadUser(record), style: { cursor: 'pointer' } })}
        columns={[
          { title: 'نام', dataIndex: 'displayName', render: (v: string) => <b>{v}</b> },
          { title: 'ایمیل', dataIndex: 'email' },
          { title: 'پلن فعلی', dataIndex: 'currentPlanName', render: (v: string | null) => v || 'بدون اشتراک' },
          { title: 'وضعیت', dataIndex: 'isActive', render: (v: boolean) => v ? <Tag color="success">فعال</Tag> : <Tag>غیرفعال</Tag> },
          { title: 'انتخاب', render: (_: unknown, row: UserRow) => <Button size="small" type={selectedUser?.userId === row.userId ? 'primary' : 'default'} onClick={() => void loadUser(row)}>مدیریت</Button> }
        ]}
      />
    </Card>

    {selectedUser && <>
      <Card title="تخصیص پلن" style={{ marginTop: 16 }}>
        <div className="user-id">{selectedUser.displayName} · {selectedUser.email}</div>
        <Space.Compact style={{ width: '100%', maxWidth: 680 }}>
          <Select
            showSearch optionFilterProp="label"
            placeholder="پلن را انتخاب کنید"
            value={planId}
            onChange={setPlanId}
            style={{ flex: 1, minWidth: 0 }}
            options={plans.filter(p => p.isActive).map(p => ({ value: p.id, label: `${p.name} · ${p.monthlyPrice} ${p.currency}` }))}
          />
          <Button type="primary" disabled={!planId || planId === selectedUser.currentPlanId} loading={savingPlan} onClick={() => void assignPlan()}>اعمال پلن</Button>
        </Space.Compact>
        <Typography.Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0 }}>
          دسترسی نهایی از ترکیب مدل‌های پلن و استثناهای اختصاصی این کاربر محاسبه می‌شود.
        </Typography.Paragraph>
      </Card>

      <Card title="دسترسی اختصاصی مدل‌ها" style={{ marginTop: 16 }}>
        <Typography.Paragraph type="secondary">
          روشن: اعطای دسترسی حتی خارج از پلن. خاموش: لغو دسترسی حتی اگر پلن آن را مجاز کرده باشد.
          «بازگشت به پلن» استثنا را حذف می‌کند و ارث‌بری از پلن را برمی‌گرداند.
        </Typography.Paragraph>
        <Table<AiModel>
          rowKey="id"
          dataSource={models}
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          scroll={{ x: 760 }}
          columns={[
            { title: 'مدل', dataIndex: 'displayName', render: (v: string, r: AiModel) => <div><b>{v}</b><div className="muted-small">{r.providerCode} · {r.code}</div></div> },
            { title: 'وضعیت', dataIndex: 'isActive', render: (v: boolean) => v ? <Tag color="success">فعال</Tag> : <Tag>غیرفعال</Tag> },
            { title: 'دسترسی مؤثر', render: (_: unknown, r: AiModel) => effective.includes(r.id) ? <Tag color="success">مجاز</Tag> : <Tag>غیرمجاز</Tag> },
            { title: 'استثنای کاربر', render: (_: unknown, r: AiModel) => {
              const override = overrides.find(x => x.modelId === r.id);
              return override ? <Tag color={override.isAllowed ? 'blue' : 'error'}>{override.isAllowed ? 'اجازه اختصاصی' : 'ممنوع اختصاصی'}</Tag> : <Tag>پیروی از پلن</Tag>;
            }},
            { title: 'اعطا / لغو', render: (_: unknown, r: AiModel) => <Switch checked={effective.includes(r.id)} disabled={!r.isActive} onChange={v => void setAccess(r.id, v)} /> },
            { title: 'بازگشت به پلن', render: (_: unknown, r: AiModel) => <Button size="small" disabled={!overrides.some(x => x.modelId === r.id)} onClick={() => void resetAccess(r.id)}>حذف استثنا</Button> }
          ]}
        />
      </Card>
    </>}
  </div>;
}
