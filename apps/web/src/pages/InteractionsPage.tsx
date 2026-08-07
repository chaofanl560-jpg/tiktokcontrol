import { useEffect, useMemo, useState } from "react";
import { App, Avatar, Button, Empty, Input, Segmented, Select, Space, Tag, Typography } from "antd";
import { MessageCircle, Send, UserRound } from "lucide-react";
import type { DouyinAccount, Interaction, ReplyTemplate } from "@tiktokcontrol/contracts";
import { api } from "../api";
import PageHeader from "../components/PageHeader";
import StatusTag from "../components/StatusTag";
import { formatDate } from "../format";

const { TextArea } = Input;

export default function InteractionsPage() {
  const { message } = App.useApp();
  const [accounts, setAccounts] = useState<DouyinAccount[]>([]);
  const [items, setItems] = useState<Interaction[]>([]);
  const [templates, setTemplates] = useState<ReplyTemplate[]>([]);
  const [type, setType] = useState<Interaction["type"]>("comment");
  const [status, setStatus] = useState<string>("pending");
  const [accountId, setAccountId] = useState<string>();
  const [selectedId, setSelectedId] = useState<string>();
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  const load = async () => {
    const data = await api.interactions(type, status || undefined, accountId);
    setItems(data);
    if (!data.some((item) => item.id === selectedId)) setSelectedId(data[0]?.id);
  };

  useEffect(() => { void Promise.all([api.accounts().then(setAccounts), api.templates().then(setTemplates)]); }, []);
  useEffect(() => { void load(); }, [type, status, accountId]);

  const selected = useMemo(() => items.find((item) => item.id === selectedId), [items, selectedId]);
  useEffect(() => { setReply(""); }, [selectedId]);

  const submit = async () => {
    if (!selected || !reply.trim()) return;
    setSending(true);
    try {
      const result = await api.reply(selected.id, reply.trim());
      if (!result.ok) message.error(result.message);
      else { message.success(result.message); await load(); }
    } catch (error) {
      message.error(error instanceof Error ? error.message : "回复失败");
    } finally { setSending(false); }
  };

  return (
    <div>
      <PageHeader title="互动工作台" description="集中处理评论与已开通的企业号私信。" actions={<><Select allowClear placeholder="全部账号" value={accountId} onChange={setAccountId} style={{ minWidth: 180 }} options={accounts.map((account) => ({ label: account.displayName, value: account.id }))} /><Select value={status} onChange={setStatus} style={{ width: 130 }} options={[{ label: "待回复", value: "pending" }, { label: "已回复", value: "replied" }, { label: "失败", value: "failed" }, { label: "全部状态", value: "" }]} /></>} />
      <Segmented className="source-segment" value={type} onChange={(value) => setType(value as Interaction["type"])} options={[{ label: "视频评论", value: "comment" }, { label: "企业号私信", value: "direct_message" }]} />
      <section className="inbox-shell">
        <div className="inbox-list">
          <div className="inbox-list-head"><strong>{type === "comment" ? "评论" : "私信"}</strong><Tag>{items.length} 条</Tag></div>
          {items.length ? items.map((item) => <button key={item.id} className={`inbox-item ${selectedId === item.id ? "active" : ""}`} onClick={() => setSelectedId(item.id)}><Avatar icon={<UserRound size={16} />} /><div className="inbox-item-main"><div><strong>{item.senderName}</strong><span>{formatDate(item.receivedAt)}</span></div><p>{item.content}</p><small>{item.accountName}</small></div><StatusTag status={item.status} /></button>) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前筛选条件下没有互动" />}
        </div>
        <div className="inbox-detail">
          {selected ? <><div className="conversation-head"><div><Typography.Title level={4}>{selected.senderName}</Typography.Title><Typography.Text type="secondary">{selected.accountName}{selected.videoCaption ? ` · ${selected.videoCaption}` : ""}</Typography.Text></div><StatusTag status={selected.status} /></div><div className="message-thread"><div className="message-bubble incoming"><span>{selected.content}</span><small>{formatDate(selected.receivedAt)}</small></div>{selected.reply && <div className="message-bubble outgoing"><span>{selected.reply.content}</span><small>{selected.reply.operatorName} · {formatDate(selected.reply.sentAt)}</small></div>}</div>{selected.status !== "replied" && <div className="reply-composer"><div className="template-select-row"><MessageCircle size={16} /><Select placeholder="选择快捷话术" style={{ flex: 1 }} options={templates.filter((template) => template.enabled).map((template) => ({ label: `${template.category} · ${template.name}`, value: template.id }))} onChange={(id) => setReply(templates.find((template) => template.id === id)?.content ?? "")} /></div><TextArea value={reply} onChange={(event) => setReply(event.target.value)} rows={5} maxLength={300} showCount placeholder="选择话术或输入回复内容" /><div className="reply-actions"><Typography.Text type="secondary">发送前需要人工确认</Typography.Text><Button type="primary" icon={<Send size={16} />} disabled={!reply.trim()} loading={sending} onClick={() => void submit()}>确认发送</Button></div></div>}</> : <Empty description="请选择一条互动" />}
        </div>
      </section>
    </div>
  );
}
