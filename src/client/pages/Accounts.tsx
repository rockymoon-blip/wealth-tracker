import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  App as AntdApp,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Table,
  Tag,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { api } from '../api/client';
import {
  ACCOUNT_TYPE_CATEGORY,
  ACCOUNT_TYPE_LABEL,
  type Account,
  type AccountInput,
  type AccountType,
} from '@shared/types';
import dayjs from 'dayjs';

const currency = (n: number) =>
  new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(n ?? 0);

const TYPE_OPTIONS = Object.entries(ACCOUNT_TYPE_LABEL).map(([value, label]) => ({
  value: value as AccountType,
  label,
}));

export default function Accounts() {
  const qc = useQueryClient();
  const { message, modal } = AntdApp.useApp();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [form] = Form.useForm<AccountInput>();

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['accounts'],
    queryFn: api.listAccounts,
  });

  const createMut = useMutation({
    mutationFn: (v: AccountInput) => api.createAccount(v),
    onSuccess: () => {
      message.success('账户已创建');
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['summary'] });
      setOpen(false);
      form.resetFields();
    },
    onError: (e) => message.error((e as Error).message),
  });

  const updateMut = useMutation({
    mutationFn: ({ id, value }: { id: number; value: Partial<AccountInput> }) =>
      api.updateAccount(id, value),
    onSuccess: () => {
      message.success('账户已更新');
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['summary'] });
      setOpen(false);
    },
    onError: (e) => message.error((e as Error).message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteAccount(id),
    onSuccess: () => {
      message.success('账户已归档');
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['summary'] });
    },
    onError: (e) => message.error((e as Error).message),
  });

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setOpen(true);
  };

  const openEdit = (a: Account) => {
    setEditing(a);
    form.setFieldsValue({ name: a.name, type: a.type, currency: a.currency });
    setOpen(true);
  };

  const submit = async () => {
    const value = await form.validateFields();
    if (editing) {
      updateMut.mutate({ id: editing.id, value });
    } else {
      createMut.mutate(value);
    }
  };

  const totalAssets = accounts
    .filter((a) => ACCOUNT_TYPE_CATEGORY[a.type] === 'asset')
    .reduce((s, a) => s + a.balance, 0);
  const totalLiabilities = accounts
    .filter((a) => ACCOUNT_TYPE_CATEGORY[a.type] === 'liability')
    .reduce((s, a) => s + Math.abs(a.balance), 0);

  return (
    <div className="page-container">
      <Card
        title={`账户管理 · 资产 ${currency(totalAssets)} / 负债 ${currency(totalLiabilities)}`}
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新增账户
          </Button>
        }
      >
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={accounts}
          pagination={false}
          columns={[
            { title: '名称', dataIndex: 'name' },
            {
              title: '类型',
              dataIndex: 'type',
              render: (v: AccountType) => {
                const isAsset = ACCOUNT_TYPE_CATEGORY[v] === 'asset';
                return (
                  <Tag color={isAsset ? 'green' : 'red'}>{ACCOUNT_TYPE_LABEL[v]}</Tag>
                );
              },
              filters: TYPE_OPTIONS.map((o) => ({ text: o.label, value: o.value })),
              onFilter: (val, rec: Account) => rec.type === val,
            },
            { title: '币种', dataIndex: 'currency', width: 80 },
            {
              title: '余额',
              dataIndex: 'balance',
              align: 'right' as const,
              render: (v: number, rec) => {
                const isLiability = ACCOUNT_TYPE_CATEGORY[rec.type] === 'liability';
                return (
                  <span className={isLiability ? 'amount-negative' : 'amount-positive'}>
                    {currency(v)}
                  </span>
                );
              },
            },
            {
              title: '创建时间',
              dataIndex: 'created_at',
              render: (v: string) => dayjs(v).format('YYYY-MM-DD'),
            },
            {
              title: '操作',
              key: 'op',
              render: (_, rec) => (
                <>
                  <Button type="link" size="small" onClick={() => openEdit(rec)}>
                    编辑
                  </Button>
                  <Button
                    type="link"
                    size="small"
                    danger
                    onClick={() =>
                      modal.confirm({
                        title: '确认归档此账户？',
                        content: '账户会从列表中隐藏，关联流水仍保留',
                        onOk: () => deleteMut.mutate(rec.id),
                      })
                    }
                  >
                    归档
                  </Button>
                </>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={editing ? '编辑账户' : '新增账户'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={submit}
        confirmLoading={createMut.isPending || updateMut.isPending}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" initialValues={{ currency: 'CNY' }}>
          <Form.Item name="name" label="账户名称" rules={[{ required: true, message: '请输入名称' }]}>
            <Input placeholder="如：招行储蓄卡 / 支付宝 / 房贷" />
          </Form.Item>
          <Form.Item name="type" label="账户类型" rules={[{ required: true, message: '请选择类型' }]}>
            <Select options={TYPE_OPTIONS} placeholder="选择类型" />
          </Form.Item>
          {!editing && (
            <Form.Item name="initialBalance" label="初始余额">
              <InputNumber
                style={{ width: '100%' }}
                placeholder="可为 0，负债账户填负数或正数均可"
                step={0.01}
              />
            </Form.Item>
          )}
          <Form.Item name="currency" label="币种">
            <Select
              options={[
                { value: 'CNY', label: 'CNY 人民币' },
                { value: 'USD', label: 'USD 美元' },
                { value: 'HKD', label: 'HKD 港币' },
                { value: 'EUR', label: 'EUR 欧元' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
