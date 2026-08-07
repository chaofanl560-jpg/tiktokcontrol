import { useEffect, useMemo, useState } from "react";
import { Alert, Avatar, Empty, Select, Skeleton, Table, Tag, Typography } from "antd";
import ReactECharts from "echarts-for-react";
import { Clapperboard, Heart, MessageCircle, MousePointerClick, Play, Share2 } from "lucide-react";
import type { DashboardSummary, DouyinAccount, MetricValue } from "@tiktokcontrol/contracts";
import { api } from "../api";
import PageHeader from "../components/PageHeader";
import { formatNumber, formatPercent } from "../format";

const kpiDefinitions: Array<{ key: keyof DashboardSummary["kpis"]; label: string; icon: typeof Play }> = [
  { key: "videos", label: "视频数量", icon: Clapperboard },
  { key: "plays", label: "累计播放", icon: Play },
  { key: "likes", label: "累计点赞", icon: Heart },
  { key: "comments", label: "累计评论", icon: MessageCircle },
  { key: "shares", label: "累计分享", icon: Share2 },
  { key: "pendingReplies", label: "待回复", icon: MousePointerClick },
];

function Kpi({ label, icon: Icon, metric }: { label: string; icon: typeof Play; metric: MetricValue }) {
  return (
    <div className="kpi-item">
      <div className="kpi-icon"><Icon size={18} /></div>
      <div>
        <Typography.Text type="secondary">{label}</Typography.Text>
        <div className="kpi-value">{metric.status === "available" ? formatNumber(metric.value) : "--"}</div>
        {metric.change !== undefined && <span className="positive-change">较上期 +{metric.change}%</span>}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [accounts, setAccounts] = useState<DouyinAccount[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [data, setData] = useState<DashboardSummary>();
  const [loading, setLoading] = useState(true);

  useEffect(() => { void api.accounts().then(setAccounts); }, []);
  useEffect(() => {
    setLoading(true);
    void api.dashboard(selected).then(setData).finally(() => setLoading(false));
  }, [selected]);

  const chartOption = useMemo(() => ({
    tooltip: { trigger: "axis" },
    legend: { data: ["播放", "点赞", "评论"], right: 0, textStyle: { color: "#667085" } },
    grid: { left: 12, right: 12, top: 44, bottom: 8, containLabel: true },
    xAxis: { type: "category", data: data?.trend.map((point) => point.date) ?? [], boundaryGap: false, axisLine: { lineStyle: { color: "#d9dee5" } }, axisTick: { show: false } },
    yAxis: [{ type: "value", splitLine: { lineStyle: { color: "#eef1f4" } } }, { type: "value", splitLine: { show: false } }],
    series: [
      { name: "播放", type: "line", smooth: true, symbol: "none", data: data?.trend.map((point) => point.plays), lineStyle: { width: 3, color: "#e5484d" }, areaStyle: { color: "rgba(229,72,77,.08)" } },
      { name: "点赞", type: "line", smooth: true, symbol: "none", yAxisIndex: 1, data: data?.trend.map((point) => point.likes), lineStyle: { width: 2, color: "#2563eb" } },
      { name: "评论", type: "line", smooth: true, symbol: "none", yAxisIndex: 1, data: data?.trend.map((point) => point.comments), lineStyle: { width: 2, color: "#16a34a" } },
    ],
  }), [data]);

  return (
    <div>
      <PageHeader
        title="数据总览"
        description="集中观察账号表现、数据趋势与待处理互动。"
        actions={<Select mode="multiple" allowClear maxTagCount="responsive" placeholder="全部账号" value={selected} onChange={setSelected} style={{ minWidth: 240 }} options={accounts.map((account) => ({ label: account.displayName, value: account.id }))} />}
      />

      <Alert className="page-alert" type="info" showIcon message="当前为模拟数据模式" description="页面和交互均已接入本地API；取得抖音网站应用权限后，可切换官方接入层。" />

      {loading || !data ? <Skeleton active /> : (
        <>
          <section className="kpi-band">
            {kpiDefinitions.map(({ key, label, icon }) => <Kpi key={key} label={label} icon={icon} metric={data.kpis[key]} />)}
          </section>

          <div className="dashboard-grid">
            <section className="content-panel chart-panel">
              <div className="section-heading">
                <div><Typography.Title level={4}>近7天数据趋势</Typography.Title><Typography.Text type="secondary">数据更新于 {new Date(data.updatedAt).toLocaleString("zh-CN")}</Typography.Text></div>
                <Tag>按日汇总</Tag>
              </div>
              <ReactECharts option={chartOption} style={{ height: 320 }} notMerge />
            </section>

            <section className="content-panel health-panel">
              <div className="section-heading"><Typography.Title level={4}>账号健康</Typography.Title></div>
              <div className="health-list">
                {accounts.map((account) => (
                  <div className="health-row" key={account.id}>
                    <Avatar src={account.avatarUrl}>{account.displayName.slice(0, 1)}</Avatar>
                    <div className="health-main"><strong>{account.displayName}</strong><span>{formatNumber(account.followers)} 粉丝</span></div>
                    <Tag color={account.connectionState === "active" ? "green" : "gold"}>{account.connectionState === "active" ? "正常" : "授权将到期"}</Tag>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="content-panel ranking-panel">
            <div className="section-heading"><div><Typography.Title level={4}>账号表现对比</Typography.Title><Typography.Text type="secondary">按累计播放排序</Typography.Text></div></div>
            {data.accountRanking.length ? (
              <Table rowKey="accountId" pagination={false} scroll={{ x: 620 }} dataSource={data.accountRanking} columns={[
                { title: "账号", dataIndex: "accountName", key: "accountName", render: (value, _row, index) => <span className="ranking-name"><span className={`rank rank-${index + 1}`}>{index + 1}</span>{value}</span> },
                { title: "播放量", dataIndex: "plays", key: "plays", align: "right", render: formatNumber },
                { title: "互动率", dataIndex: "engagementRate", key: "engagementRate", align: "right", render: formatPercent },
                { title: "待回复", dataIndex: "pendingReplies", key: "pendingReplies", align: "right", render: (value) => value ? <Tag color="red">{value} 条</Tag> : <Tag color="green">已清空</Tag> },
              ]} />
            ) : <Empty description="暂无数据" />}
          </section>
        </>
      )}
    </div>
  );
}
