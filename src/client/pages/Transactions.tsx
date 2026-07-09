import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  App as AntdApp,
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Table,
  Tag,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { api } from '../api/client';
import {
  ACCOUNT_TYPE_CATEGORY,
  ACCOUNT_TYPE_LABEL,
  type Account,
  type Transaction,
  type TransactionInput,
} from '@shared/types';
import dayjs from 'dayjs';

const currency = (n: number) =>
  new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(n ?? 0);

export default function Transactions() {
  const qc = useQueryClient();
  const { message, modal } = AntdApp.useApp();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<TransactionInput & { occurred_at?: dayjs.Dayjs }>();

  const { data: accounts = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: api.listAccounts,
  });
  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => api.listTransactions(200),
  });

  const createMut = useMutation({
    mutationFn: (v: TransactionInput) => api.createTransaction(v),
    onSuccess: () => {
      message.success('流水已记录');
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['summary'] });
      setOpen(false);
      form.resetFields();
    },
    onError: (e) => message.error((e as Error).message),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteTransaction(id),
    onSuccess: () => {
      message.success('流水已撤销');
      qc.invalidateQueries({ queryKey: ['transactions'] });
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['summary'] });
    },
    onError: (e) => message.error((e as Error).message),
  });

  const accountMap = new Map<number, Account>(accounts.map((a) => [a.id, a]));

  const submit = async () => {
    const v = await form.validateFields();
    createMut.mutate({
      account_id: v.account_id,
      amount: v.amount,
      note: v.note,
      occurred_at: v.occurred_at?.toISOString() ?? dayjs().toISOString(),
    });
  };

  return (
    <div className="page-container">
      <Card
        title="流水记录"
        extra={
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              form.resetFields();
              setOpen(true);
            }}
          >
            记一笔
          </Button>
        }
      >
        <Table
          rowKey="id"
          loading={isLoading}
          dataSource={transactions}
          pagination={{ pageSize: 20 }}
          columns={[
            {
              title: '账户',
              dataIndex: 'account_id',
              render: (v: number) => {
                const acc = accountMap.get(v);
                return acc ? (
                  <Space>
                    <Tag color={ACCOUNT_TYPE_CATEGORY[acc.type] === 'asset' ? 'green' : 'red'}>
                      {ACCOUNT_TYPE_LABEL[acc.type]}
                    </Tag>
                    {acc.name}
                  </Space>
                ) : (
                  <Tag>#{v}</Tag>
                );
              },
            },
            {
              title: '金额',
              dataIndex: 'amount',
              align: 'right' as const,
              render: (v: number) => (
                <span className={v >= 0 ? 'amount-positive' : 'amount-negative'} style={{ fontWeight: 600 }}>
                  {v >= 0 ? '+' : ''}
                  {currency(v)}
                </span>
              ),
            },
            {
              title: '变动后余额',
              dataIndex: 'balance_after',
              align: 'right' as const,
              render: (v: number) => currency(v),
            },
            { title: '备注', dataIndex: 'note', render: (v) => v ?? '-' },
            {
              title: '时间',
              dataIndex: 'occurred_at',
              render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm'),
            },
            {
              title: '操作',
              key: 'op',
              render: (_, rec: Transaction) => (
                <Button
                  type="link"
                  size="small"
                  danger
                  onClick={() =>
                    modal.confirm({
                      title: '撤销此流水？',
                      content: '账户余额会回滚到入账前',
                      onOk: () => deleteMut.mutate(rec.id),
                    })
                  }
                >
                  撤销
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="记一笔"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={submit}
        confirmLoading={createMut.isPending}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" initialValues={{ occurred_at: dayjs() }}>
          <Form.Item name="account_id" label="账户" rules={[{ required: true, message: '请选择账户' }]}>
            <Select
              placeholder="选择账户"
              options={accounts.map((a) => ({
                value: a.id,
                label: `${a.name} · ${ACCOUNT_TYPE_LABEL[a.type]} · 余额 ${currency(a.balance)}`,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="amount"
            label="金额"
            rules={[
              { required: true, message: '请输入金额' },
              {
                validator: (_, v) =>
                  v && v !== 0 ? Promise.resolve() : Promise.reject(new Error('金额不能为 0')),
              },
            ]}
            extra="正数=余额增加，负数=余额减少"
          >
            <InputNumber style={{ width: '100%' }} step={0.01} placeholder="如：工资 +10000 / 房贷 -5000" />
          </Form.Item>
          <Form.Item name="note" label="备注">
            <Input.TextArea rows={2} placeholder="可选：用途、来源" />
          </Form.Item>
          <Form.Item name="occurred_at" label="发生时间">
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
