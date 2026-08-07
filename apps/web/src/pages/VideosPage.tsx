import { useEffect, useMemo, useState } from "react";
import { Avatar, Drawer, Input, Select, Space, Table, Tag, Typography } from "antd";
import ReactECharts from "echarts-for-react";
import { Search } from "lucide-react";
import type { DouyinAccount, Video } from "@tiktokcontrol/contracts";
import { api } from "../api";
import MetricValue from "../components/MetricValue";
import PageHeader from "../components/PageHeader";
import { formatDate } from "../format";

export default function VideosPage() {
  const [accounts, setAccounts] = useState<DouyinAccount[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [accountId, setAccountId] = useState<string>();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Video>();
  const [loading, setLoading] = useState(true);

  useEffect(() => { void api.accounts().then(setAccounts); }, []);
  useEffect(() => {
    setLoading(true);
    const timer = window.setTimeout(() => void api.videos(accountId, query).then(setVideos).finally(() => setLoading(false)), 180);
    return () => window.clearTimeout(timer);
  }, [accountId, query]);

  const option = useMemo(() => ({
    tooltip: { trigger: "axis" },
    legend: { data: ["播放", "点赞"], right: 0 },
    grid: { left: 12, right: 12, top: 42, bottom: 10, containLabel: true },
    xAxis: { type: "category", boundaryGap: false, data: selected?.trend.map((point) => point.date), axisTick: { show: false } },
    yAxis: [{ type: "value", splitLine: { lineStyle: { color: "#eef1f4" } } }, { type: "value", splitLine: { show: false } }],
    series: [
      { name: "播放", type: "line", smooth: true, symbol: "none", data: selected?.trend.map((point) => point.plays), lineStyle: { width: 3, color: "#e5484d" }, areaStyle: { color: "rgba(229,72,77,.08)" } },
      { name: "点赞", type: "line", smooth: true, symbol: "none", yAxisIndex: 1, data: selected?.trend.map((point) => point.likes), lineStyle: { width: 2, color: "#2563eb" } },
    ],
  }), [selected]);

  return (
    <div>
      <PageHeader title="视频分析" description="查看视频表现、历史趋势和数据可用状态。" actions={<><Select allowClear placeholder="全部账号" value={accountId} onChange={setAccountId} style={{ minWidth: 180 }} options={accounts.map((account) => ({ label: account.displayName, value: account.id }))} /><Input allowClear prefix={<Search size={16} />} placeholder="搜索视频标题" value={query} onChange={(event) => setQuery(event.target.value)} style={{ width: 240 }} /></>} />
      <section className="content-panel table-panel">
        <Table rowKey="id" loading={loading} dataSource={videos} scroll={{ x: 980 }} pagination={{ pageSize: 8, hideOnSinglePage: true }} onRow={(record) => ({ onClick: () => setSelected(record), className: "clickable-row" })} columns={[
          { title: "视频", key: "video", width: 360, render: (_, video) => <Space size={12}><Avatar shape="square" size={64} src={video.coverUrl} /><div className="video-cell"><strong>{video.caption}</strong><span>{video.accountName} · {formatDate(video.publishedAt)}</span></div></Space> },
          { title: "播放", key: "plays", align: "right", render: (_, video) => <MetricValue metric={video.metrics.plays} /> },
          { title: "点赞", key: "likes", align: "right", render: (_, video) => <MetricValue metric={video.metrics.likes} /> },
          { title: "评论", key: "comments", align: "right", render: (_, video) => <MetricValue metric={video.metrics.comments} /> },
          { title: "分享", key: "shares", align: "right", render: (_, video) => <MetricValue metric={video.metrics.shares} /> },
          { title: "完播率", key: "completion", width: 120, render: (_, video) => <MetricValue metric={video.metrics.completionRate} /> },
          { title: "更新", dataIndex: "lastSyncedAt", key: "lastSyncedAt", render: (value) => <Tag>{formatDate(value)}</Tag> },
        ]} />
      </section>

      <Drawer title="视频数据详情" width={720} open={Boolean(selected)} onClose={() => setSelected(undefined)}>
        {selected && <><div className="video-drawer-head"><img src={selected.coverUrl} alt="视频封面" /><div><Typography.Title level={4}>{selected.caption}</Typography.Title><Typography.Paragraph type="secondary">{selected.accountName} · 发布于 {new Date(selected.publishedAt).toLocaleString("zh-CN")}</Typography.Paragraph></div></div><section className="metric-mini-grid">{(["plays", "likes", "comments", "shares", "favorites", "completionRate"] as const).map((key) => <div key={key}><span>{{ plays: "播放", likes: "点赞", comments: "评论", shares: "分享", favorites: "收藏", completionRate: "完播率" }[key]}</span><MetricValue metric={selected.metrics[key]} /></div>)}</section><Typography.Title level={5} className="drawer-section-title">近7天增量趋势</Typography.Title><ReactECharts option={option} style={{ height: 300 }} /></>}
      </Drawer>
    </div>
  );
}
