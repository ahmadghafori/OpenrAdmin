import { useEffect, useState } from 'react';
import { App, Button, Card, Input, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import { api, getErrorMessage } from '../lib/api';
import type { AiModel, Plan } from '../types';

export function UsersPage() {
  const {message}=App.useApp();
  const [userId,setUserId]=useState('');
  const [loadedId,setLoadedId]=useState('');
  const [plans,setPlans]=useState<Plan[]>([]);
  const [models,setModels]=useState<AiModel[]>([]);
  const [allowed,setAllowed]=useState<string[]>([]);
  const [loading,setLoading]=useState(false);
  const [savingPlan,setSavingPlan]=useState(false);
  const [planId,setPlanId]=useState<string>();
  const loadCatalog=async()=>{try{const [p,m]=await Promise.all([api.get<Plan[]>('/api/admin/access/plans'),api.get<AiModel[]>('/api/admin/models/')]);setPlans(p.data);setModels(m.data);}catch(e){message.error(getErrorMessage(e));}};
  useEffect(()=>{void loadCatalog();},[]);
  const lookup=async()=>{if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId.trim())){message.warning('شناسه کاربر باید یک UUID معتبر باشد.');return;}setLoading(true);try{const {data}=await api.get<string[]>(`/api/admin/access/users/${userId.trim()}/models`);setAllowed(data);setLoadedId(userId.trim());setPlanId(undefined);message.success('دسترسی‌های کاربر دریافت شد.');}catch(e){message.error(getErrorMessage(e));}finally{setLoading(false);}};
  const assignPlan=async()=>{if(!loadedId||!planId)return;setSavingPlan(true);try{await api.put(`/api/admin/access/users/${loadedId}/plan`,{planId});message.success('پلن کاربر تغییر کرد.');await lookup();}catch(e){message.error(getErrorMessage(e));}finally{setSavingPlan(false);}};
  const setAccess=async(modelId:string,isAllowed:boolean)=>{try{await api.put(`/api/admin/access/users/${loadedId}/models/${modelId}`,{isAllowed});setAllowed(prev=>isAllowed?[...new Set([...prev,modelId])]:prev.filter(x=>x!==modelId));message.success(isAllowed?'دسترسی اختصاصی اعطا شد.':'دسترسی اختصاصی لغو شد.');}catch(e){message.error(getErrorMessage(e));}};
  return <div className="page-wrap">
    <div className="page-heading"><div><Typography.Title level={2}>دسترسی کاربران</Typography.Title><Typography.Text type="secondary">تخصیص پلن و مدیریت مجوز اختصاصی مدل برای هر کاربر</Typography.Text></div></div>
    <Card title="جست‌وجوی کاربر" className="lookup-card">
      <Typography.Paragraph type="secondary">در نسخه فعلی API، endpoint فهرست یا جست‌وجوی کاربران ارائه نشده است؛ برای مدیریت، شناسه UUID کاربر را از منبع کاربران وارد کنید.</Typography.Paragraph>
      <Space.Compact style={{width:'100%'}}><Input value={userId} onChange={e=>setUserId(e.target.value)} onPressEnter={lookup} placeholder="شناسه کاربر (UUID)" /><Button type="primary" icon={<SearchOutlined/>} onClick={lookup} loading={loading}>دریافت دسترسی‌ها</Button></Space.Compact>
    </Card>
    {loadedId&&<><Card title="تغییر پلن کاربر" style={{marginTop:16}}>
      <div className="user-id">{loadedId}</div><Space.Compact style={{width:'100%',maxWidth:620}}><Select showSearch optionFilterProp="label" placeholder="پلن جدید را انتخاب کنید" value={planId} onChange={setPlanId} style={{flex:1}} options={plans.filter(p=>p.isActive).map(p=>({value:p.id,label:`${p.name} · ${p.monthlyPrice} ${p.currency}`}))}/><Button type="primary" disabled={!planId} loading={savingPlan} onClick={assignPlan}>اعمال پلن</Button></Space.Compact>
      <Typography.Paragraph type="secondary" style={{marginTop:12,marginBottom:0}}>با تغییر پلن، اشتراک فعال قبلی توسط API لغو و اشتراک جدید ایجاد می‌شود.</Typography.Paragraph>
    </Card>
    <Card title="دسترسی اختصاصی به مدل‌ها" style={{marginTop:16}}>
      <Typography.Paragraph type="secondary">این تنظیم روی دسترسی محاسبه‌شده از پلن override اعمال می‌شود. روشن کردن یعنی اعطای دسترسی و خاموش کردن یعنی لغو دسترسی اختصاصی.</Typography.Paragraph>
      <Table rowKey="id" dataSource={models} loading={loading} pagination={{pageSize:10}} columns={[
        {title:'مدل',dataIndex:'displayName',render:(v:string,r:AiModel)=><div><b>{v}</b><div className="muted-small">{r.providerCode} · {r.code}</div></div>},
        {title:'وضعیت مدل',dataIndex:'isActive',render:(v:boolean)=>v?<Tag color="success">فعال</Tag>:<Tag>غیرفعال</Tag>},
        {title:'دسترسی نهایی',render:(_:unknown,r:AiModel)=>allowed.includes(r.id)?<Tag color="success">مجاز</Tag>:<Tag color="default">غیرمجاز</Tag>},
        {title:'اعطا / لغو دسترسی',render:(_:unknown,r:AiModel)=><Switch checked={allowed.includes(r.id)} disabled={!r.isActive} onChange={v=>setAccess(r.id,v)}/>}
      ]}/>
    </Card></>}
  </div>;
}
