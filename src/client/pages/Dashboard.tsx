import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Col, Row, Statistic, Empty, Button, Spin, Table, Tag } from 'antd';
import { CameraOutlined, ReloadOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { api } from '../api/client';
import { ACCOUNT_TYPE_LABEL, type AccountType } from '@shared/types';
import dayjs from 'dayjs';

const currency = (n: number) =>
  new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' }).format(n ?? 0);

export default function Dashboard() {
  const qc = useQueryClient();
  const { data: summary, isLoading } = useQuery({
    queryKey: ['summary'],
    queryFn: api.getSummary,
  });
  const { data: trend } = useQuery({ queryKey: ['trend'], queryFn: api.getTrend });

  const snapshotMut = useMutation({
    mutationFn: () => api.takeSnapshot(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['trend'] }),
  });

  if (isLoading) {
    return (
      <div className="page-container" style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!summary || (summary.byType.length === 0 && summary.recentTransactions.length === 0)) {
    return (
      <div className="page-container">
        <Empty description="还没有账户数据，先去「账户管理」添加账户吧" />
      </div>
    );
  }

  const pieOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0 },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        avoidLabelOverlap: false,
        itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
        label: { show: false },
        data: summary.byType.map((item) => ({
          name: ACCOUNT_TYPE_LABEL[item.type as AccountType],
          value: Math.abs(item.total),
        })),
      },
    ],
  };

  const lineOption = {
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: (trend ?? []).map((s) => dayjs(s.recorded_at).format('MM-DD HH:mm')),
    },
    yAxis: { type: 'value', axisLabel: { formatter: (v: number) => currency(v) } },
    series: [
      {
        name: '净资产',
        type: 'line',
        smooth: true,
        areaStyle: {},
        data: (trend ?? []).map((s) => Number(s.net_worth.toFixed(2))),
      },
    ],
    grid: { left: 60, right: 20, top: 20, bottom: 40 },
  };

  return (
    <div className="page-container">
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Card>
            <Statistic title="总资产" value={summary.totalAssets} precision={2} formatter={(v) => currency(Number(v))} valueStyle={{ color: '#16a34a' }} />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic title="总负债" value={summary.totalLiabilities} precision={2} formatter={(v) => currency(Number(v))} valueStyle={{ color: '#dc2626' }} />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic title="净资产" value={summary.netWorth} precision={2} formatter={(v) => currency(Number(v))} valueStyle={{ color: summary.netWorth >= 0 ? '#1677ff' : '#dc2626' }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={12}>
          <Card title="资产分布" extra={<Button size="small" onClick={() => snapshotMut.mutate()} icon={<CameraOutlined />} loading={snapshotMut.isPending}>记录快照</Button>}>
            {summary.byType.length > 0 ? (
              <ReactECharts option={pieOption} style={{ height: 280 }} />
            ) : (
              <Empty description="暂无数据" />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="净资产趋势" extra={<Button size="small" icon={<ReloadOutlined />} onClick={() => qc.invalidateQueries({ queryKey: ['trend'] })}>刷新</Button>}>
            {(trend?.length ?? 0) > 0 ? (
              <ReactECharts option={lineOption} style={{ height: 280 }} />
            ) : (
              <Empty description="点击右上「记录快照」开始留痕" />
            )}
          </Card>
        </Col>
      </Row>

      <Card title="最近流水">
        <Table
          rowKey="id"
          size="small"
          dataSource={summary.recentTransactions}
          pagination={false}
          columns={[
            {
              title: '账户',
              dataIndex: 'account_id',
              render: (v) => <Tag color="blue">#{v}</Tag>,
            },
            {
              title: '金额',
              dataIndex: 'amount',
              align: 'right' as const,
              render: (v: number) => (
                <span className={v >= 0 ? 'amount-positive' : 'amount-negative'}>
                  {v >= 0 ? '+' : ''}
                  {currency(v)}
                </span>
              ),
            },
            { title: '备注', dataIndex: 'note', render: (v) => v ?? '-' },
            {
              title: '时间',
              dataIndex: 'occurred_at',
              render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm'),
            },
          ]}
        />
      </Card>
    </div>
  );
}
