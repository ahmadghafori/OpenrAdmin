import { useEffect, useState } from 'react';
import { Alert, Card, Col, Row, Statistic, Table, Tag, Typography } from 'antd';
import { AppstoreOutlined, CheckCircleOutlined, CloudServerOutlined, RobotOutlined } from '@ant-design/icons';
import { api, getErrorMessage } from '../lib/api';
import type { AiModel, Plan, Provider } from '../types';

export function DashboardPage() {
  const [models,setModels] = useState<AiModel[]>([]);
  const [providers,setProviders] = useState<Provider[]>([]);
  const [plans,setPlans] = useState<Plan[]>([]);
  const [health,setHealth] = useState<'loading'|'ok'|'error'>('loading');
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(true);
  const load = async () => {
    setLoading(true); setError('');
    const [modelResult, providerResult, planResult, healthResult] = await Promise.all([
      api.get<AiModel[]>('/api/admin/models/').then(r => ({ ok: true as const, data: r.data })).catch(error => ({ ok: false as const, error })),
      api.get<Provider[]>('/api/admin/models/providers').then(r => ({ ok: true as const, data: r.data })).catch(error => ({ ok: false as const, error })),
      api.get<Plan[]>('/api/admin/access/plans').then(r => ({ ok: true as const, data: r.data })).catch(error => ({ ok: false as const, error })),
      api.get('/health').then(() => ({ ok: true as const })).catch(error => ({ ok: false as const, error }))
    ]);
    if(modelResult.ok) setModels(modelResult.data);
    if(providerResult.ok) setProviders(providerResult.data);
    if(planResult.ok) setPlans(planResult.data);
    setHealth(healthResult.ok?'ok':'error');
    const failed = [modelResult, providerResult, planResult, healthResult].find(result => !result.ok);
    if(failed && !failed.ok) setError(getErrorMessage(failed.error));
    setLoading(false);
  };
  useEffect(()=>{void load();},[]);
  const activeModels=models.filter(x=>x.isActive).length;
  const activeProviders=providers.filter(x=>x.isActive).length;
  return <div className="page-wrap">
    <div className="page-heading"><div><Typography.Title level={2}>نمای کلی</Typography.Title><Typography.Text type="secondary">وضعیت عملیاتی و خلاصه منابع پلتفرم</Typography.Text></div></div>
    {error && <Alert type="warning" showIcon message="بخشی از داده‌ها بارگذاری نشد" description={error} style={{marginBottom:20}} />}
    <Row gutter={[16,16]}>
      <Col xs={24} sm={12} xl={6}><Card className="metric-card"><Statistic title="کل مدل‌ها" value={models.length} prefix={<RobotOutlined/>} /></Card></Col>
      <Col xs={24} sm={12} xl={6}><Card className="metric-card"><Statistic title="مدل‌های فعال" value={activeModels} valueStyle={{color:'#16a34a'}} prefix={<CheckCircleOutlined/>} /></Card></Col>
      <Col xs={24} sm={12} xl={6}><Card className="metric-card"><Statistic title="ارائه‌دهندگان فعال" value={activeProviders} prefix={<CloudServerOutlined/>} /></Card></Col>
      <Col xs={24} sm={12} xl={6}><Card className="metric-card"><Statistic title="پلن‌ها" value={plans.length} prefix={<AppstoreOutlined/>} /></Card></Col>
    </Row>
    <Row gutter={[16,16]} style={{marginTop:8}}>
      <Col xs={24} xl={15}><Card title="آخرین وضعیت مدل‌ها" extra={<Typography.Link onClick={load}>به‌روزرسانی</Typography.Link>}>
        <Table rowKey="id" size="middle" loading={loading} pagination={{pageSize:5}} dataSource={models.slice(0,8)} columns={[
          {title:'مدل',dataIndex:'displayName',render:(v:string)=><b>{v}</b>},
          {title:'شناسه',dataIndex:'code'},
          {title:'ارائه‌دهنده',dataIndex:'providerCode',render:(v:string)=><Tag color="blue">{v}</Tag>},
          {title:'وضعیت',dataIndex:'isActive',render:(v:boolean)=>v?<Tag color="success">فعال</Tag>:<Tag>غیرفعال</Tag>}
        ]} />
      </Card></Col>
      <Col xs={24} xl={9}><Card title="سلامت سرویس" className="health-card">
        <div className="health-status"><span className={health==='ok'?'health-dot':'health-dot down'}/><div><b>{health==='ok'?'API در دسترس است':health==='loading'?'در حال بررسی':'عدم دسترسی به API'}</b><Typography.Text type="secondary">GET /health</Typography.Text></div></div>
        <div className="health-detail"><span>نشانی سرور</span><b>{import.meta.env.VITE_API_BASE_URL || 'http://api.openr.ir'}</b></div>
        <div className="health-detail"><span>پلن‌های فعال</span><b>{plans.filter(x=>x.isActive).length}</b></div>
        <div className="health-detail"><span>ارائه‌دهندگان</span><b>{providers.length}</b></div>
      </Card></Col>
    </Row>
    <div className="section-heading"><Typography.Title level={4}>مدیریت سریع</Typography.Title><Typography.Text type="secondary">از منوی کناری برای مدیریت دقیق منابع استفاده کنید.</Typography.Text></div>
  </div>;
}
