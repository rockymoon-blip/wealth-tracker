import { useRef, useState } from 'react';
import { Alert, App as AntdApp, Button, Card, Space, Typography, Upload } from 'antd';
import { DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { api } from '../api/client';
import type { BackupData } from '@shared/types';

export default function Settings() {
  const { message, modal } = AntdApp.useApp();
  const [importing, setImporting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    try {
      const data = await api.exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wealth-tracker-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      message.success('已导出');
    } catch (e) {
      message.error((e as Error).message);
    }
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as BackupData;
        modal.confirm({
          title: '确认导入？',
          content: '当前所有账户与流水会被覆盖',
          okText: '覆盖导入',
          okButtonProps: { danger: true },
          cancelText: '取消',
          onOk: async () => {
            setImporting(true);
            try {
              await api.importBackup(data);
              message.success('导入完成，请刷新页面');
              setTimeout(() => window.location.reload(), 800);
            } catch (e) {
              message.error((e as Error).message);
            } finally {
              setImporting(false);
            }
          },
        });
      } catch {
        message.error('JSON 解析失败');
      }
    };
    reader.readAsText(file);
    return false;
  };

  return (
    <div className="page-container">
      <Card title="数据备份">
        <Alert
          type="info"
          showIcon
          message="数据存储在本地 SQLite 文件"
          description="data/wealth.db 已被 .gitignore 忽略。建议定期导出 JSON 备份到其他位置。"
          style={{ marginBottom: 16 }}
        />
        <Space direction="vertical" size="middle">
          <div>
            <Typography.Text strong>导出全部数据为 JSON</Typography.Text>
            <br />
            <Button icon={<DownloadOutlined />} onClick={handleExport} style={{ marginTop: 8 }}>
              导出备份
            </Button>
          </div>
          <div>
            <Typography.Text strong>从 JSON 恢复</Typography.Text>
            <br />
            <Upload
              accept=".json"
              showUploadList={false}
              beforeUpload={(f) => handleImportFile(f)}
              disabled={importing}
            >
              <Button icon={<UploadOutlined />} loading={importing} style={{ marginTop: 8 }}>
                选择备份文件
              </Button>
            </Upload>
          </div>
        </Space>
      </Card>

      <Card title="关于" style={{ marginTop: 16 }}>
        <Typography.Paragraph>
          <Typography.Text strong>Wealth Tracker</Typography.Text> · 个人资产负债管理工具。
        </Typography.Paragraph>
        <Typography.Paragraph type="secondary">
          本地运行，数据完全存于本机。技术栈：React + TypeScript + Vite + Ant Design + ECharts +
          Express + better-sqlite3。
        </Typography.Paragraph>
        <input ref={inputRef} type="file" accept=".json" hidden />
      </Card>
    </div>
  );
}
