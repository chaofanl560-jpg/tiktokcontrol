import { useEffect, useState } from "react";
import { App, Avatar, Button, Descriptions, Drawer, Modal, Space, Table, Tag, Tooltip, Typography } from "antd";
import { Link2, RefreshCw } from "lucide-react";
import type { DouyinAccount } from "@tiktokcontrol/contracts";
import { api } from "../api";
import PageHeader from "../components/PageHeader";
import StatusTag from "../components/StatusTag";
import { formatDate, formatNumber } from "../format";

export default function AccountsPage() {
  const { message } = App.useApp();
  const [accounts, setAccounts] = useState<DouyinAccount[]>([]);
  const [selected, setSelected] = useState<DouyinAccount>();
  const [loading, setLoading] = useState(true);

  const load = () => api.accounts().then(setAccounts).finally(() => setLoading(false));
  useEffect(() => { void load(); }, []);

  const authorize = async () => {
    const result = await api.authorizeAccount();
    Modal.info({ title: "抖音账号授权", width: 520, content: <div><p>{result.message}</p><Typography.Text code>{result.authorizationUrl}</Typography.Text></div> });
  };

  const sync = async (account: DouyinAccount) => {
    const result = await api.syncAccount(account.id);
    message.success(result.message);
    await load();
  };

  return (
    <div>
      <PageHeader title="账号管理" description="管理抖音授权、能力状态和数据同步。" actions={<Button type="primary" icon={<Link2 size={16} />} onClick={() => void authorize()}>添加抖音账号</Button>} />
      <section className="content-panel table-panel">
        <Table
          rowKey="id"
          loading={loading}
          dataSource={accounts}
          scroll={{ x: 940 }}
          pagination={false}
          onRow={(record) => ({ onClick: () => setSelected(record), className: "clickable-row" })}
          columns={[
            { title: "账号", key: "account", width: 260, render: (_, account) => <Space><Avatar src={account.avatarUrl} size={42}>{account.displayName.slice(0, 1)}</Avatar><div className="account-cell"><strong>{account.displayName}</strong><span>{account.handle}</span></div></Space> },
            { title: "类型", dataIndex: "accountType", key: "accountType", render: (value) => <Tag>{value === "enterprise" ? "企业号" : "普通账号"}</Tag> },
            { title: "连接状态", dataIndex: "connectionState", key: "connectionState", render: (value) => <StatusTag status={value} /> },
            { title: "粉丝", dataIndex: "followers", key: "followers", align: "right", render: formatNumber },
            { title: "Token到期", dataIndex: "tokenExpiresAt", key: "tokenExpiresAt", render: (value) => formatDate(value) },
            { title: "最后同步", dataIndex: "lastSyncedAt", key: "lastSyncedAt", render: (value) => formatDate(value) },
            { title: "操作", key: "actions", fixed: "right", width: 76, render: (_, account) => <Tooltip title="立即同步"><Button type="text" icon={<RefreshCw size={16} />} aria-label="立即同步" onClick={(event) => { event.stopPropagation(); void sync(account); }} /></Tooltip> },
          ]}
        />
      </section>

      <Drawer title="账号详情" width={560} open={Boolean(selected)} onClose={() => setSelected(undefined)}>
        {selected && (
          <>
            <div className="account-drawer-head"><Avatar src={selected.avatarUrl} size={56} /><div><Typography.Title level={4}>{selected.displayName}</Typography.Title><Typography.Text type="secondary">{selected.handle}</Typography.Text></div></div>
            <Descriptions column={1} size="small" bordered items={[
              { key: "type", label: "账号类型", children: selected.accountType === "enterprise" ? "企业号" : "普通账号" },
              { key: "state", label: "授权状态", children: <StatusTag status={selected.connectionState} /> },
              { key: "expiry", label: "Token到期", children: new Date(selected.tokenExpiresAt).toLocaleString("zh-CN") },
              { key: "sync", label: "最近同步", children: new Date(selected.lastSyncedAt).toLocaleString("zh-CN") },
            ]} />
            <Typography.Title level={5} className="drawer-section-title">能力状态</Typography.Title>
            <div className="capability-list">
              {selected.capabilities.map((item) => <div className="capability-row" key={item.code}><div><strong>{item.name}</strong>{item.reason && <span>{item.reason}</span>}</div><StatusTag status={item.state} /></div>)}
            </div>
          </>
        )}
      </Drawer>
    </div>
  );
}
