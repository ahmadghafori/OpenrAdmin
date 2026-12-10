import { useEffect, useState } from 'react';
import { App, Button, Card, Checkbox, Col, Form, Input, InputNumber, Modal, Row, Select, Space, Table, Tag, Typography } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { api, getErrorMessage } from '../lib/api';
import type { AiModel, Plan } from '../types';

export function PlansPage() {
  const {message}=App.useApp();
  const [plans,setPlans]=useState<Plan[]>([]);
  const [models,setModels]=useState<AiModel[]>([]);
  const [loading,setLoading]=useState(false);
  const [createOpen,setCreateOpen]=useState(false);
  const [editing,setEditing]=useState<Plan|null>(null);
  const [selected,setSelected]=useState<string[]>([]);
  const [saving,setSaving]=useState(false);
  const [form]=Form.useForm();
  const load=async()=>{setLoading(true);try{const [p,m]=await Promise.all([api.get<Plan[]>('/api/admin/access/plans'),api.get<AiModel[]>('/api/admin/models/')]);setPlans(p.data);setModels(m.data);}catch(e){message.error(getErrorMessage(e));}finally{setLoading(false);}};
  useEffect(()=>{void load();},[]);
  const create=async(v:{code:string;name:string;monthlyPrice:number;currency:string})=>{try{await api.post('/api/admin/access/plans',v);message.success('پلن ایجاد شد.');setCreateOpen(false);form.resetFields();await load();}catch(e){message.error(getErrorMessage(e));}};
  const openAccess=async(plan:Plan)=>{setEditing(plan);setSelected([]);try{const {data}=await api.get<string[]>(`/api/admin/access/plans/${plan.id}/models`);setSelected(data);}catch(e){message.error(getErrorMessage(e));}};
  const saveAccess=async()=>{if(!editing)return;setSaving(true);try{await api.put(`/api/admin/access/plans/${editing.id}/models`,{modelIds:selected});message.success('دسترسی مدل‌های پلن ذخیره شد.');setEditing(null);await load();}catch(e){message.error(getErrorMessage(e));}finally{setSaving(false);}};
  const activeModels=models.filter(m=>m.isActive);
  return <div className="page-wrap">
    <div className="page-heading"><div><Typography.Title level={2}>پلن‌ها و دسترسی مدل</Typography.Title><Typography.Text type="secondary">تعریف سطح اشتراک و تعیین مدل‌های مجاز هر پلن</Typography.Text></div><Space><Button icon={<ReloadOutlined/>} onClick={load}>بازخوانی</Button><Button type="primary" icon={<PlusOutlined/>} onClick={()=>setCreateOpen(true)}>پلن جدید</Button></Space></div>
    <Row gutter={[16,16]}>
      {plans.map(p=><Col xs={24} md={12} xl={8} key={p.id}><Card className="plan-card" title={<Space><b>{p.name}</b><Tag color={p.isActive?'success':'default'}>{p.isActive?'فعال':'غیرفعال'}</Tag></Space>} extra={<Button type="link" onClick={()=>openAccess(p)}>مدیریت مدل‌ها</Button>}>
        <div className="plan-price"><strong>{p.monthlyPrice.toLocaleString('en-US')}</strong><span>{p.currency} / ماه</span></div><div className="plan-code">کد پلن: {p.code}</div><Button block onClick={()=>openAccess(p)}>تعیین مدل‌های مجاز</Button>
      </Card></Col>)}
      {!plans.length&&!loading&&<Col span={24}><Card><Typography.Text type="secondary">هنوز پلنی ثبت نشده است.</Typography.Text></Card></Col>}
    </Row>
    <Card title="فهرست پلن‌ها" style={{marginTop:18}}><Table rowKey="id" loading={loading} dataSource={plans} pagination={false} columns={[
      {title:'نام پلن',dataIndex:'name',render:(v:string)=><b>{v}</b>},{title:'کد',dataIndex:'code'},{title:'هزینه ماهانه',render:(_:unknown,r:Plan)=>`${r.monthlyPrice} ${r.currency}`},{title:'وضعیت',dataIndex:'isActive',render:(v:boolean)=>v?<Tag color="success">فعال</Tag>:<Tag>غیرفعال</Tag>},{title:'عملیات',render:(_:unknown,r:Plan)=><Button size="small" onClick={()=>openAccess(r)}>مدیریت دسترسی</Button>}
    ]}/></Card>
    <Modal title="ایجاد پلن جدید" open={createOpen} onCancel={()=>setCreateOpen(false)} onOk={()=>form.submit()} okText="ایجاد پلن" cancelText="انصراف">
      <Form form={form} layout="vertical" onFinish={create}><Form.Item name="code" label="کد یکتا" rules={[{required:true}]}><Input placeholder="pro-plus"/></Form.Item><Form.Item name="name" label="نام پلن" rules={[{required:true}]}><Input placeholder="Pro Plus"/></Form.Item><Form.Item name="monthlyPrice" label="هزینه ماهانه" rules={[{required:true}]}><InputNumber min={0} style={{width:'100%'}}/></Form.Item><Form.Item name="currency" label="ارز" initialValue="USD" rules={[{required:true}]}><Input maxLength={3}/></Form.Item></Form>
    </Modal>
    <Modal title={`دسترسی مدل‌های پلن: ${editing?.name||''}`} open={!!editing} onCancel={()=>setEditing(null)} onOk={saveAccess} confirmLoading={saving} okText="ذخیره دسترسی" cancelText="انصراف" width={720}>
      <Typography.Paragraph type="secondary">فقط مدل‌های فعال فهرست شده‌اند. انتخاب مدل‌ها مشخص می‌کند مشترک این پلن به کدام مدل‌ها دسترسی دارد.</Typography.Paragraph>
      <div className="model-check-list"><Checkbox.Group value={selected} onChange={v=>setSelected(v as string[])} style={{width:'100%'}}><Row gutter={[8,12]}>{activeModels.map(m=><Col xs={24} sm={12} key={m.id}><Checkbox value={m.id}><span className="check-model">{m.displayName}<small>{m.providerCode} · {m.code}</small></span></Checkbox></Col>)}</Row></Checkbox.Group></div>
      {!activeModels.length&&<Typography.Text type="secondary">مدل فعال وجود ندارد.</Typography.Text>}
    </Modal>
  </div>;
}
