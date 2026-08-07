import { useEffect, useState } from "react";
import { App, Button, Form, Input, Modal, Select, Switch, Table, Tag } from "antd";
import { Plus } from "lucide-react";
import type { ReplyTemplate } from "@tiktokcontrol/contracts";
import { api } from "../api";
import PageHeader from "../components/PageHeader";
import { formatDate } from "../format";

const { TextArea } = Input;

export default function TemplatesPage() {
  const { message } = App.useApp();
  const [templates, setTemplates] = useState<ReplyTemplate[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();
  const load = () => api.templates().then(setTemplates);
  useEffect(() => { void load(); }, []);

  const save = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      await api.createTemplate({ ...values, keywords: values.keywords ?? [], enabled: values.enabled ?? true });
      message.success("话术已创建");
      form.resetFields(); setOpen(false); await load();
    } finally { setSaving(false); }
  };

  return <div><PageHeader title="话术中心" description="维护通用话术和关键词匹配规则。" actions={<Button type="primary" icon={<Plus size={16} />} onClick={() => setOpen(true)}>新增话术</Button>} /><section className="content-panel table-panel"><Table rowKey="id" dataSource={templates} pagination={false} scroll={{ x: 860 }} columns={[
    { title: "话术", key: "name", width: 220, render: (_, item) => <div className="template-name"><strong>{item.name}</strong><span>{item.content}</span></div> },
    { title: "分类", dataIndex: "category", key: "category", render: (value) => <Tag>{value}</Tag> },
    { title: "关键词", dataIndex: "keywords", key: "keywords", render: (values: string[]) => values.map((value) => <Tag key={value}>{value}</Tag>) },
    { title: "使用次数", dataIndex: "usageCount", key: "usageCount", align: "right" },
    { title: "状态", dataIndex: "enabled", key: "enabled", render: (value) => <Tag color={value ? "green" : "default"}>{value ? "启用" : "停用"}</Tag> },
    { title: "更新时间", dataIndex: "updatedAt", key: "updatedAt", render: formatDate },
  ]} /></section><Modal title="新增回复话术" open={open} onCancel={() => setOpen(false)} onOk={() => void save()} confirmLoading={saving} okText="保存"><Form form={form} layout="vertical" initialValues={{ enabled: true }}><Form.Item label="话术名称" name="name" rules={[{ required: true, message: "请输入话术名称" }]}><Input /></Form.Item><Form.Item label="分类" name="category" rules={[{ required: true, message: "请选择分类" }]}><Select options={["通用", "内容咨询", "商品咨询", "商务"].map((value) => ({ label: value, value }))} /></Form.Item><Form.Item label="回复内容" name="content" rules={[{ required: true, message: "请输入回复内容" }]}><TextArea rows={5} maxLength={300} showCount /></Form.Item><Form.Item label="关键词" name="keywords"><Select mode="tags" placeholder="输入关键词后回车" /></Form.Item><Form.Item label="启用" name="enabled" valuePropName="checked"><Switch /></Form.Item></Form></Modal></div>;
}
