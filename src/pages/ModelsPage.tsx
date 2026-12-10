import { useEffect, useState } from 'react';
import { App, Button, Card, Form, Input, InputNumber, Modal, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { api, getErrorMessage } from '../lib/api';
import type { AiModel, Provider } from '../types';

export function ModelsPage() {
  const {message}=App.useApp();
  const [models,setModels]=useState<AiModel[]>([]);
  const [providers,setProviders]=useState<Provider[]>([]);
  const [loading,setLoading]=useState(false);
  const [providerOpen,setProviderOpen]=useState(false);
  const [modelOpen,setModelOpen]=useState(false);
  const [priceModel,setPriceModel]=useState<AiModel|null>(null);
  const [providerForm]=Form.useForm();
  const [modelForm]=Form.useForm();
  const [priceForm]=Form.useForm();
  const load=async()=>{setLoading(true);try{const [m,p]=await Promise.all([api.get<AiModel[]>('/api/admin/models/'),api.get<Provider[]>('/api/admin/models/providers')]);setModels(m.data);setProviders(p.data);}catch(e){message.error(getErrorMessage(e));}finally{setLoading(false);}};
  useEffect(()=>{void load();},[]);
  const createProvider=async(v:{code:string;name:string;baseUrl?:string})=>{try{await api.post('/api/admin/models/providers',v);message.success('ارائه‌دهنده ایجاد شد.');setProviderOpen(false);providerForm.resetFields();await load();}catch(e){message.error(getErrorMessage(e));}};
  const createModel=async(v:{providerId:string;code:string;displayName:string;contextWindow?:number;capabilities?:string[]})=>{try{await api.post('/api/admin/models/models',{...v,capabilities:v.capabilities||[]});message.success('مدل ایجاد شد.');setModelOpen(false);modelForm.resetFields();await load();}catch(e){message.error(getErrorMessage(e));}};
  const savePrice=async(v:{inputPricePerMillion:number;outputPricePerMillion:number;currency:string})=>{if(!priceModel)return;try{await api.post('/api/admin/models/prices',{modelId:priceModel.id,...v,effectiveFromUtc:new Date().toISOString()});message.success('قیمت مدل ثبت شد.');setPriceModel(null);priceForm.resetFields();await load();}catch(e){message.error(getErrorMessage(e));}};
  const toggle=async(model:AiModel,value:boolean)=>{try{await api.patch(`/api/admin/models/models/${model.id}/active`,null,{params:{isActive:value}});message.success('وضعیت مدل تغییر کرد.');await load();}catch(e){message.error(getErrorMessage(e));}};
  const toggleProvider=async(provider:Provider,value:boolean)=>{try{await api.patch(`/api/admin/models/providers/${provider.id}/active`,null,{params:{isActive:value}});message.success('وضعیت ارائه‌دهنده تغییر کرد.');await load();}catch(e){message.error(getErrorMessage(e));}};
  return <div className="page-wrap">
    <div className="page-heading"><div><Typography.Title level={2}>مدل‌ها و ارائه‌دهندگان</Typography.Title><Typography.Text type="secondary">مدیریت کاتالوگ مدل‌های هوش مصنوعی، وضعیت و تعرفه‌ها</Typography.Text></div><Space wrap><Button icon={<ReloadOutlined/>} onClick={load}>بازخوانی</Button><Button onClick={()=>setProviderOpen(true)}>افزودن ارائه‌دهنده</Button><Button type="primary" icon={<PlusOutlined/>} onClick={()=>setModelOpen(true)}>افزودن مدل</Button></Space></div>
    <Card title="مدل‌های ثبت‌شده">
      <Table rowKey="id" loading={loading} dataSource={models} scroll={{x:900}} pagination={{pageSize:10}} columns={[
        {title:'مدل',dataIndex:'displayName',render:(v:string,r:AiModel)=><div><b>{v}</b><div className="muted-small">{r.code}</div></div>},
        {title:'Provider',dataIndex:'providerCode',render:(v:string)=><Tag color="blue">{v}</Tag>},
        {title:'Context',dataIndex:'contextWindow',render:(v:number)=>v?.toLocaleString('en-US')||'—'},
        {title:'قیمت ورودی / ۱M',dataIndex:'inputPricePerMillion',render:(v:number,r:AiModel)=>v==null?'—':`${v} ${r.currency||''}`},
        {title:'قیمت خروجی / ۱M',dataIndex:'outputPricePerMillion',render:(v:number,r:AiModel)=>v==null?'—':`${v} ${r.currency||''}`},
        {title:'وضعیت',dataIndex:'isActive',render:(v:boolean)=>v?<Tag color="success">فعال</Tag>:<Tag>غیرفعال</Tag>},
        {title:'عملیات',render:(_:unknown,r:AiModel)=><Space><Button size="small" onClick={()=>setPriceModel(r)}>تعرفه</Button><Switch size="small" checked={r.isActive} onChange={v=>toggle(r,v)} /></Space>}
      ]}/>
    </Card>
    <Card title="ارائه‌دهندگان" style={{marginTop:16}}>
      <Table rowKey="id" loading={loading} dataSource={providers} pagination={false} columns={[
        {title:'نام',dataIndex:'name',render:(v:string)=><b>{v}</b>},{title:'کد',dataIndex:'code'},{title:'Base URL',dataIndex:'baseUrl',render:(v:string)=>v||'—'},{title:'وضعیت',dataIndex:'isActive',render:(v:boolean)=>v?<Tag color="success">فعال</Tag>:<Tag>غیرفعال</Tag>},{title:'فعال‌سازی',render:(_:unknown,r:Provider)=><Switch size="small" checked={r.isActive} onChange={v=>toggleProvider(r,v)}/>}
      ]}/>
    </Card>
    <Modal title="افزودن ارائه‌دهنده" open={providerOpen} onCancel={()=>setProviderOpen(false)} onOk={()=>providerForm.submit()} okText="ایجاد" cancelText="انصراف">
      <Form form={providerForm} layout="vertical" onFinish={createProvider}><Form.Item name="code" label="کد" rules={[{required:true}]}><Input placeholder="openai"/></Form.Item><Form.Item name="name" label="نام" rules={[{required:true}]}><Input placeholder="OpenAI"/></Form.Item><Form.Item name="baseUrl" label="Base URL"><Input placeholder="https://api.example.com/v1"/></Form.Item></Form>
    </Modal>
    <Modal title="افزودن مدل" open={modelOpen} onCancel={()=>setModelOpen(false)} onOk={()=>modelForm.submit()} okText="ایجاد" cancelText="انصراف">
      <Form form={modelForm} layout="vertical" onFinish={createModel}><Form.Item name="providerId" label="ارائه‌دهنده" rules={[{required:true}]}><Select options={providers.map(p=>({value:p.id,label:p.name}))}/></Form.Item><Form.Item name="code" label="کد مدل" rules={[{required:true}]}><Input placeholder="gpt-4.1-mini"/></Form.Item><Form.Item name="displayName" label="نام نمایشی" rules={[{required:true}]}><Input/></Form.Item><Form.Item name="contextWindow" label="ظرفیت Context"><InputNumber min={1} style={{width:'100%'}}/></Form.Item><Form.Item name="capabilities" label="قابلیت‌ها"><Select mode="tags" placeholder="chat, vision, tools"/></Form.Item></Form>
    </Modal>
    <Modal title={`تعرفه مدل ${priceModel?.displayName||''}`} open={!!priceModel} onCancel={()=>setPriceModel(null)} onOk={()=>priceForm.submit()} okText="ثبت تعرفه" cancelText="انصراف">
      <Form form={priceForm} layout="vertical" onFinish={savePrice}><Form.Item name="inputPricePerMillion" label="هزینه ورودی به‌ازای یک میلیون توکن" rules={[{required:true}]}><InputNumber min={0} precision={8} style={{width:'100%'}}/></Form.Item><Form.Item name="outputPricePerMillion" label="هزینه خروجی به‌ازای یک میلیون توکن" rules={[{required:true}]}><InputNumber min={0} precision={8} style={{width:'100%'}}/></Form.Item><Form.Item name="currency" label="ارز" initialValue="USD" rules={[{required:true}]}><Input maxLength={3}/></Form.Item></Form>
    </Modal>
  </div>;
}
