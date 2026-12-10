import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App, Button, Card, Form, Input, Typography } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { api, getErrorMessage } from '../lib/api';
import { authStore } from '../lib/auth';
import type { AuthResponse } from '../types';

export function LoginPage() {
  const [loading,setLoading] = useState(false);
  const navigate = useNavigate();
  const { message } = App.useApp();
  const submit = async (values:{email:string;password:string}) => {
    setLoading(true);
    try {
      const {data} = await api.post<AuthResponse>('/api/auth/login', values);
      authStore.save(data);
      const me = await api.get('/api/auth/me');
      const payload = JSON.parse(atob(data.accessToken.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      const permissions = payload.permission;
      if (!(Array.isArray(permissions) ? permissions.includes('models.manage') : permissions === 'models.manage')) {
        authStore.clear();
        throw new Error('این حساب مجوز مدیریت مدل‌ها را ندارد.');
      }
      message.success(`خوش آمدید ${me.data.name || ''}`);
      navigate('/',{replace:true});
    } catch(error) { message.error(getErrorMessage(error)); }
    finally { setLoading(false); }
  };
  return <div className="login-page">
    <div className="login-decoration"><div className="login-orbit orbit-one"/><div className="login-orbit orbit-two"/><div className="login-copy"><div className="brand-mark large">O</div><Typography.Title level={1}>مدیریت هوشمند،<br/>در یک نگاه.</Typography.Title><Typography.Paragraph>کنترل یکپارچه مدل‌ها، پلن‌ها و دسترسی کاربران در پلتفرم OpenrAI.</Typography.Paragraph></div></div>
    <div className="login-panel"><Card className="login-card" bordered={false}>
      <Typography.Text type="secondary">OPENR ADMINISTRATION</Typography.Text>
      <Typography.Title level={2}>ورود به پنل</Typography.Title>
      <Typography.Paragraph type="secondary">برای ادامه، اطلاعات حساب مدیر را وارد کنید.</Typography.Paragraph>
      <Form layout="vertical" onFinish={submit} requiredMark={false}>
        <Form.Item name="email" label="ایمیل" rules={[{required:true,message:'ایمیل را وارد کنید.'},{type:'email',message:'ایمیل معتبر نیست.'}]}>
          <Input size="large" prefix={<MailOutlined />} placeholder="admin@example.com" autoComplete="username" />
        </Form.Item>
        <Form.Item name="password" label="گذرواژه" rules={[{required:true,message:'گذرواژه را وارد کنید.'}]}>
          <Input.Password size="large" prefix={<LockOutlined />} placeholder="گذرواژه حساب" autoComplete="current-password" />
        </Form.Item>
        <Button type="primary" size="large" htmlType="submit" block loading={loading}>ورود امن</Button>
      </Form>
      <div className="login-foot">اتصال مستقیم و امن به OpenrAPI</div>
    </Card></div>
  </div>;
}
